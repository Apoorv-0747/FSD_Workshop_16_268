import Leave from '../models/Leave.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import User from '../models/User.js';
import { calculateLeaveDays } from '../utils/dateHelpers.js';
import { createNotification, createBulkNotifications } from '../utils/notify.js';

// @desc    Apply for leave
// @route   POST /api/leaves
// @access  Private
export const applyLeave = async (req, res, next) => {
  try {
    const employeeId = req.user.employee?._id || req.user.employee;
    if (!employeeId) {
      return res.status(400).json({ success: false, message: 'No employee profile linked to this account' });
    }

    const { leaveType, startDate, endDate, reason } = req.body;
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      return res.status(400).json({ success: false, message: 'End date cannot be earlier than start date' });
    }

    const days = calculateLeaveDays(start, end);
    if (days <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid leave duration' });
    }

    const employee = await Employee.findById(employeeId).populate('department', 'name manager');
    const balanceKey = leaveType.toLowerCase();
    const availableBalance = employee.leaveBalance?.[balanceKey] ?? 0;

    if (days > availableBalance) {
      return res.status(400).json({
        success: false,
        message: `Insufficient ${leaveType} leave balance. Available: ${availableBalance} day(s), Requested: ${days} day(s).`,
      });
    }

    const leave = await Leave.create({
      employee: employeeId,
      leaveType,
      startDate: start,
      endDate: end,
      days,
      reason,
      status: 'Pending',
    });

    // Notify Admins and Department Manager
    const admins = await User.find({ role: 'admin', status: 'Active' }).select('_id');
    const recipientIds = admins.map((a) => a._id);

    if (employee.department?.manager) {
      const deptMgr = await Employee.findById(employee.department.manager).select('user');
      if (deptMgr?.user) recipientIds.push(deptMgr.user);
    }

    await createBulkNotifications(
      recipientIds.filter((id) => String(id) !== String(req.user._id)),
      {
        title: `New ${leaveType} Leave Request`,
        message: `${employee.name} (${employee.employeeId}) requested ${days} day(s) of ${leaveType} leave.`,
        type: 'info',
        link: '/leaves',
      }
    );

    const populated = await Leave.findById(leave._id).populate({
      path: 'employee',
      select: 'employeeId name designation department',
      populate: { path: 'department', select: 'name code' },
    });

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get leaves (Admin sees all; Manager sees team + own; Employee sees own)
// @route   GET /api/leaves
// @access  Private
export const getLeaves = async (req, res, next) => {
  try {
    const { status, leaveType, scope } = req.query;
    const filter = {};
    const myEmpId = req.user.employee?._id || req.user.employee;

    if (req.user.role === 'employee' || scope === 'me') {
      filter.employee = myEmpId;
    } else if (req.user.role === 'manager') {
      const managerDept = req.user.employee?.department?._id || req.user.employee?.department;
      const managedDepts = await Department.find({ manager: myEmpId }).select('_id');
      const deptIds = [...(managerDept ? [managerDept] : []), ...managedDepts.map((d) => d._id)];
      const teamEmps = await Employee.find({ department: { $in: deptIds } }).select('_id');
      const empIds = [...teamEmps.map((e) => e._id), myEmpId].filter(Boolean);
      filter.employee = { $in: empIds };
    }

    if (status) filter.status = status;
    if (leaveType) filter.leaveType = leaveType;

    const leaves = await Leave.find(filter)
      .populate({
        path: 'employee',
        select: 'employeeId name designation department leaveBalance',
        populate: { path: 'department', select: 'name code' },
      })
      .populate('reviewedBy', 'name role')
      .sort({ createdAt: -1 });

    // Include caller's own current leave balance for convenience
    let myBalance = null;
    if (myEmpId) {
      const emp = await Employee.findById(myEmpId).select('leaveBalance');
      myBalance = emp?.leaveBalance || null;
    }

    res.json({
      success: true,
      count: leaves.length,
      leaveBalance: myBalance,
      data: leaves,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or reject leave request
// @route   PUT /api/leaves/:id/status
// @access  Private (admin, manager)
export const updateLeaveStatus = async (req, res, next) => {
  try {
    const { status, reviewerComment = '' } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Approved or Rejected' });
    }

    const leave = await Leave.findById(req.params.id).populate({
      path: 'employee',
      populate: { path: 'department', select: 'name manager' },
    });

    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({ success: false, message: `Leave request has already been ${leave.status.toLowerCase()}` });
    }

    // Manager scope check: cannot approve own leave or outside department
    if (req.user.role === 'manager') {
      const myEmpId = String(req.user.employee?._id || req.user.employee);
      if (String(leave.employee._id) === myEmpId) {
        return res.status(403).json({ success: false, message: 'Managers cannot approve their own leave requests' });
      }
      const myDept = String(req.user.employee?.department?._id || req.user.employee?.department || '');
      const empDept = String(leave.employee.department?._id || '');
      const isDeptManager = String(leave.employee.department?.manager || '') === myEmpId;
      if (myDept !== empDept && !isDeptManager) {
        return res.status(403).json({ success: false, message: 'You can only review leave requests for your department' });
      }
    }

    // Deduct balance upon approval
    if (status === 'Approved') {
      const emp = await Employee.findById(leave.employee._id);
      const balanceKey = leave.leaveType.toLowerCase();
      const currentBal = emp.leaveBalance?.[balanceKey] ?? 0;
      if (leave.days > currentBal) {
        return res.status(400).json({
          success: false,
          message: `Cannot approve: employee only has ${currentBal} ${leave.leaveType} leave day(s) remaining`,
        });
      }
      emp.leaveBalance[balanceKey] = currentBal - leave.days;
      await emp.save();
    }

    leave.status = status;
    leave.reviewedBy = req.user._id;
    leave.reviewedAt = new Date();
    leave.reviewerComment = reviewerComment;
    await leave.save();

    // Notify employee
    if (leave.employee?.user) {
      await createNotification({
        recipient: leave.employee.user,
        title: `Leave Request ${status}`,
        message: `Your ${leave.leaveType} leave request (${leave.days} day(s)) was ${status.toLowerCase()} by ${req.user.name}.${reviewerComment ? ` Note: ${reviewerComment}` : ''}`,
        type: status === 'Approved' ? 'success' : 'warning',
        link: '/leaves',
      });
    }

    const updated = await Leave.findById(leave._id)
      .populate({
        path: 'employee',
        select: 'employeeId name designation department leaveBalance',
        populate: { path: 'department', select: 'name code' },
      })
      .populate('reviewedBy', 'name role');

    res.json({
      success: true,
      message: `Leave request ${status.toLowerCase()} successfully`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete/cancel own pending leave request
// @route   DELETE /api/leaves/:id
// @access  Private
export const deleteLeave = async (req, res, next) => {
  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    const myEmpId = String(req.user.employee?._id || req.user.employee || '');
    const isOwner = String(leave.employee) === myEmpId;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this leave request' });
    }

    if (leave.status !== 'Pending' && !isAdmin) {
      return res.status(400).json({ success: false, message: 'Only pending leave requests can be cancelled' });
    }

    await leave.deleteOne();
    res.json({ success: true, message: 'Leave request cancelled' });
  } catch (error) {
    next(error);
  }
};
