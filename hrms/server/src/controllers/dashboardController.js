import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import Attendance from '../models/Attendance.js';
import Leave from '../models/Leave.js';
import Payroll from '../models/Payroll.js';
import { getDateKey, MONTH_NAMES } from '../utils/dateHelpers.js';

// @desc    Get dashboard summary & chart analytics tailored to user role
// @route   GET /api/dashboard/stats
// @access  Private
export const getDashboardStats = async (req, res, next) => {
  try {
    const today = getDateKey();
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const myEmpId = req.user.employee?._id || req.user.employee;

    // Last 7 days date keys for attendance trend chart
    const last7Dates = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7Dates.push(getDateKey(d));
    }

    if (req.user.role === 'employee') {
      const monthPrefix = `${currentYear}-${String(currentMonth).padStart(2, '0')}-`;
      const [employee, todayAtt, monthAtt, myLeaves, latestPayslip] = await Promise.all([
        Employee.findById(myEmpId).populate('department', 'name code'),
        Attendance.findOne({ employee: myEmpId, date: today }),
        Attendance.find({ employee: myEmpId, date: { $regex: `^${monthPrefix}` } }),
        Leave.find({ employee: myEmpId }).sort({ createdAt: -1 }).limit(5),
        Payroll.findOne({ employee: myEmpId }).sort({ year: -1, month: -1 }),
      ]);

      const daysPresent = monthAtt.filter((a) => ['Present', 'Late', 'Half Day'].includes(a.status)).length;
      const totalHours = Number(monthAtt.reduce((sum, a) => sum + (a.workingHours || 0), 0).toFixed(1));
      const pendingLeaves = await Leave.countDocuments({ employee: myEmpId, status: 'Pending' });

      return res.json({
        success: true,
        role: 'employee',
        stats: {
          daysPresentThisMonth: daysPresent,
          hoursThisMonth: totalHours,
          pendingLeaves,
          leaveBalance: employee?.leaveBalance || { casual: 0, sick: 0, earned: 0 },
          latestNetPay: latestPayslip?.netPay || 0,
          latestPayPeriod: latestPayslip?.payPeriod || 'No slip yet',
          todayAttendance: todayAtt,
        },
        recentLeaves: myLeaves,
      });
    }

    // Admin / Manager view
    const empFilter = {};
    if (req.user.role === 'manager') {
      const managerDept = req.user.employee?.department?._id || req.user.employee?.department;
      const managedDepts = await Department.find({ manager: myEmpId }).select('_id');
      const deptIds = [...(managerDept ? [managerDept] : []), ...managedDepts.map((d) => d._id)];
      empFilter.department = { $in: deptIds };
    }

    const employees = await Employee.find(empFilter).select('_id status department');
    const activeEmpIds = employees.filter((e) => e.status === 'Active').map((e) => e._id);

    const [
      departments,
      todayAttendanceRecords,
      pendingLeavesCount,
      recentLeaves,
      trendRecords,
      payrollMonthlyAgg,
      currentMonthPayroll,
    ] = await Promise.all([
      Department.find().select('name code'),
      Attendance.find({ date: today, employee: { $in: activeEmpIds } }),
      Leave.countDocuments({ status: 'Pending', employee: { $in: employees.map((e) => e._id) } }),
      Leave.find({ employee: { $in: employees.map((e) => e._id) } })
        .populate({ path: 'employee', select: 'name employeeId department', populate: { path: 'department', select: 'name' } })
        .sort({ createdAt: -1 })
        .limit(5),
      Attendance.find({
        date: { $in: last7Dates },
        employee: { $in: activeEmpIds },
      }),
      Payroll.aggregate([
        { $match: { year: currentYear } },
        {
          $group: {
            _id: '$month',
            totalNetPay: { $sum: '$netPay' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Payroll.aggregate([
        { $match: { month: currentMonth, year: currentYear } },
        {
          $group: {
            _id: null,
            totalNetPay: { $sum: '$netPay' },
            paidCount: { $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, 1, 0] } },
            pendingCount: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const presentToday = todayAttendanceRecords.filter((a) => ['Present', 'Late', 'Half Day'].includes(a.status)).length;
    const lateToday = todayAttendanceRecords.filter((a) => a.status === 'Late').length;
    const onLeaveToday = todayAttendanceRecords.filter((a) => a.status === 'On Leave').length;
    const absentToday = Math.max(activeEmpIds.length - presentToday - onLeaveToday, 0);

    // Department-wise employee distribution
    const deptCountsMap = new Map();
    departments.forEach((d) => deptCountsMap.set(String(d._id), { name: d.name, code: d.code, count: 0 }));
    employees.forEach((e) => {
      const key = e.department ? String(e.department) : null;
      if (key && deptCountsMap.has(key)) {
        deptCountsMap.get(key).count += 1;
      }
    });
    const departmentDistribution = [...deptCountsMap.values()].filter((d) => d.count > 0 || req.user.role === 'admin');

    // 7-day attendance trend
    const attendanceTrend = last7Dates.map((dateStr) => {
      const dayRecords = trendRecords.filter((r) => r.date === dateStr);
      const present = dayRecords.filter((r) => ['Present', 'Late', 'Half Day'].includes(r.status)).length;
      const absent = Math.max(activeEmpIds.length - present, 0);
      const d = new Date(`${dateStr}T00:00:00`);
      const label = d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
      return { date: dateStr, label, present, absent };
    });

    // Monthly payroll trend for current year
    const payrollSummary = payrollMonthlyAgg.map((row) => ({
      month: MONTH_NAMES[row._id - 1]?.slice(0, 3) || String(row._id),
      totalNetPay: row.totalNetPay,
      count: row.count,
    }));

    const currPayroll = currentMonthPayroll[0] || { totalNetPay: 0, paidCount: 0, pendingCount: 0 };

    res.json({
      success: true,
      role: req.user.role,
      stats: {
        totalEmployees: employees.length,
        activeEmployees: activeEmpIds.length,
        departmentCount: departments.length,
        presentToday,
        lateToday,
        absentToday,
        pendingLeaves: pendingLeavesCount,
        monthlyPayrollTotal: currPayroll.totalNetPay,
        payrollPaidCount: currPayroll.paidCount,
        payrollPendingCount: currPayroll.pendingCount,
      },
      charts: {
        departmentDistribution,
        attendanceTrend,
        payrollSummary,
      },
      recentLeaves,
    });
  } catch (error) {
    next(error);
  }
};
