import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import { getDateKey, calculateWorkingHours } from '../utils/dateHelpers.js';

// @desc    Check in for today
// @route   POST /api/attendance/checkin
// @access  Private
export const checkIn = async (req, res, next) => {
  try {
    const employeeId = req.user.employee?._id || req.user.employee;
    if (!employeeId) {
      return res.status(400).json({ success: false, message: 'No employee profile linked to this account' });
    }

    const today = getDateKey();
    const existing = await Attendance.findOne({ employee: employeeId, date: today });

    if (existing && existing.checkIn) {
      return res.status(409).json({
        success: false,
        message: 'You have already checked in today',
        data: existing,
      });
    }

    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    const isLate = hour > 9 || (hour === 9 && minute > 45);
    const status = isLate ? 'Late' : 'Present';

    const record = await Attendance.findOneAndUpdate(
      { employee: employeeId, date: today },
      {
        $set: {
          checkIn: now,
          status,
          notes: req.body?.notes || '',
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).populate('employee', 'name employeeId designation');

    res.status(201).json({
      success: true,
      message: `Checked in at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${status})`,
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check out for today
// @route   POST /api/attendance/checkout
// @access  Private
export const checkOut = async (req, res, next) => {
  try {
    const employeeId = req.user.employee?._id || req.user.employee;
    if (!employeeId) {
      return res.status(400).json({ success: false, message: 'No employee profile linked to this account' });
    }

    const today = getDateKey();
    const record = await Attendance.findOne({ employee: employeeId, date: today });

    if (!record || !record.checkIn) {
      return res.status(400).json({ success: false, message: 'You need to check in before checking out' });
    }

    if (record.checkOut) {
      return res.status(409).json({ success: false, message: 'You have already checked out today' });
    }

    const now = new Date();
    const hours = calculateWorkingHours(record.checkIn, now);

    record.checkOut = now;
    record.workingHours = hours;
    if (hours < 4) {
      record.status = 'Half Day';
    }
    if (req.body?.notes) {
      record.notes = record.notes ? `${record.notes} | ${req.body.notes}` : req.body.notes;
    }

    await record.save();
    await record.populate('employee', 'name employeeId designation');

    res.json({
      success: true,
      message: `Checked out successfully. Working hours: ${hours} hrs`,
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's today attendance status
// @route   GET /api/attendance/today
// @access  Private
export const getTodayAttendance = async (req, res, next) => {
  try {
    const employeeId = req.user.employee?._id || req.user.employee;
    if (!employeeId) {
      return res.json({ success: true, data: null });
    }

    const today = getDateKey();
    const record = await Attendance.findOne({ employee: employeeId, date: today });
    res.json({ success: true, date: today, data: record });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance history (role-scoped)
// @route   GET /api/attendance
// @access  Private
export const getAttendanceHistory = async (req, res, next) => {
  try {
    const { employeeId, month, year, status, scope } = req.query;
    const filter = {};

    const myEmpId = req.user.employee?._id || req.user.employee;

    if (req.user.role === 'employee' || scope === 'me') {
      filter.employee = myEmpId;
    } else if (req.user.role === 'manager') {
      if (employeeId) {
        filter.employee = employeeId;
      } else {
        const managerDept = req.user.employee?.department?._id || req.user.employee?.department;
        const managedDepts = await Department.find({ manager: myEmpId }).select('_id');
        const deptIds = [...(managerDept ? [managerDept] : []), ...managedDepts.map((d) => d._id)];
        const teamEmps = await Employee.find({ department: { $in: deptIds } }).select('_id');
        filter.employee = { $in: teamEmps.map((e) => e._id) };
      }
    } else if (employeeId) {
      filter.employee = employeeId;
    }

    if (status) {
      filter.status = status;
    }

    if (month && year) {
      const m = String(month).padStart(2, '0');
      filter.date = { $regex: `^${year}-${m}-` };
    } else if (year) {
      filter.date = { $regex: `^${year}-` };
    }

    const records = await Attendance.find(filter)
      .populate({
        path: 'employee',
        select: 'employeeId name designation department',
        populate: { path: 'department', select: 'name code' },
      })
      .sort({ date: -1, createdAt: -1 })
      .limit(300);

    res.json({
      success: true,
      count: records.length,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate monthly attendance summary report
// @route   GET /api/attendance/report
// @access  Private (admin, manager)
export const getMonthlyReport = async (req, res, next) => {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();
    const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;

    const empFilter = { status: 'Active' };
    if (req.user.role === 'manager') {
      const myEmpId = req.user.employee?._id || req.user.employee;
      const managerDept = req.user.employee?.department?._id || req.user.employee?.department;
      const managedDepts = await Department.find({ manager: myEmpId }).select('_id');
      const deptIds = [...(managerDept ? [managerDept] : []), ...managedDepts.map((d) => d._id)];
      empFilter.department = { $in: deptIds };
    }

    const employees = await Employee.find(empFilter)
      .populate('department', 'name code')
      .sort({ employeeId: 1 });

    const records = await Attendance.find({
      employee: { $in: employees.map((e) => e._id) },
      date: { $regex: `^${monthPrefix}` },
    });

    const summaryByEmp = new Map();
    records.forEach((rec) => {
      const key = String(rec.employee);
      if (!summaryByEmp.has(key)) {
        summaryByEmp.set(key, {
          present: 0,
          late: 0,
          halfDay: 0,
          absent: 0,
          onLeave: 0,
          totalHours: 0,
        });
      }
      const stat = summaryByEmp.get(key);
      if (rec.status === 'Present') stat.present += 1;
      else if (rec.status === 'Late') stat.late += 1;
      else if (rec.status === 'Half Day') stat.halfDay += 1;
      else if (rec.status === 'Absent') stat.absent += 1;
      else if (rec.status === 'On Leave') stat.onLeave += 1;
      stat.totalHours = Number((stat.totalHours + (rec.workingHours || 0)).toFixed(2));
    });

    const report = employees.map((emp) => {
      const stats = summaryByEmp.get(String(emp._id)) || {
        present: 0,
        late: 0,
        halfDay: 0,
        absent: 0,
        onLeave: 0,
        totalHours: 0,
      };
      return {
        employee: {
          _id: emp._id,
          employeeId: emp.employeeId,
          name: emp.name,
          designation: emp.designation,
          department: emp.department?.name || 'Unassigned',
        },
        ...stats,
        daysAttended: stats.present + stats.late + stats.halfDay,
      };
    });

    res.json({
      success: true,
      month,
      year,
      data: report,
    });
  } catch (error) {
    next(error);
  }
};
