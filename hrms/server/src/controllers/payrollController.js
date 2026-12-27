import Payroll from '../models/Payroll.js';
import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';
import { getMonthLabel } from '../utils/dateHelpers.js';
import { createNotification } from '../utils/notify.js';
import { streamPayslipPDF } from '../utils/pdfGenerator.js';

const computeTotals = (earnings = {}, deductions = {}) => {
  const grossEarnings =
    Number(earnings.basic || 0) +
    Number(earnings.hra || 0) +
    Number(earnings.allowances || 0) +
    Number(earnings.bonus || 0);
  const totalDeductions =
    Number(deductions.pf || 0) +
    Number(deductions.tax || 0) +
    Number(deductions.other || 0);
  const netPay = Math.max(grossEarnings - totalDeductions, 0);
  return { grossEarnings, totalDeductions, netPay };
};

// @desc    Get payroll records (Admin sees all; Manager/Employee see own)
// @route   GET /api/payroll
// @access  Private
export const getPayrolls = async (req, res, next) => {
  try {
    const { month, year, status, employeeId } = req.query;
    const filter = {};

    if (req.user.role !== 'admin') {
      const myEmpId = req.user.employee?._id || req.user.employee;
      filter.employee = myEmpId;
    } else if (employeeId) {
      filter.employee = employeeId;
    }

    if (month) filter.month = Number(month);
    if (year) filter.year = Number(year);
    if (status) filter.status = status;

    const payrolls = await Payroll.find(filter)
      .populate({
        path: 'employee',
        select: 'employeeId name email designation department',
        populate: { path: 'department', select: 'name code' },
      })
      .populate('generatedBy', 'name')
      .sort({ year: -1, month: -1, createdAt: -1 });

    res.json({
      success: true,
      count: payrolls.length,
      data: payrolls,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate payroll for a single employee
// @route   POST /api/payroll/generate
// @access  Private (admin)
export const generatePayroll = async (req, res, next) => {
  try {
    const { employeeId, month, year, bonus = 0, otherDeductions, notes = '' } = req.body;
    const emp = await Employee.findById(employeeId);

    if (!emp) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const m = Number(month);
    const y = Number(year);

    const existing = await Payroll.findOne({ employee: emp._id, month: m, year: y });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Payroll already exists for ${emp.name} for ${getMonthLabel(m, y)}`,
      });
    }

    const s = emp.salaryStructure || {};
    const earnings = {
      basic: Number(req.body.basic ?? s.basic ?? 0),
      hra: Number(req.body.hra ?? s.hra ?? 0),
      allowances: Number(req.body.allowances ?? s.allowances ?? 0),
      bonus: Number(bonus || 0),
    };
    const deductions = {
      pf: Number(req.body.pf ?? s.pfDeduction ?? 0),
      tax: Number(req.body.tax ?? s.taxDeduction ?? 0),
      other: Number(otherDeductions ?? s.otherDeductions ?? 0),
    };

    const { grossEarnings, totalDeductions, netPay } = computeTotals(earnings, deductions);

    // Count recorded attendance days in that month
    const monthPrefix = `${y}-${String(m).padStart(2, '0')}-`;
    const attCount = await Attendance.countDocuments({
      employee: emp._id,
      date: { $regex: `^${monthPrefix}` },
      status: { $in: ['Present', 'Late', 'Half Day'] },
    });

    const payroll = await Payroll.create({
      employee: emp._id,
      month: m,
      year: y,
      payPeriod: getMonthLabel(m, y),
      earnings,
      deductions,
      grossEarnings,
      totalDeductions,
      netPay,
      workingDays: 22,
      presentDays: attCount > 0 ? attCount : 22,
      status: 'Pending',
      generatedBy: req.user._id,
      notes,
    });

    if (emp.user) {
      await createNotification({
        recipient: emp.user,
        title: `Salary Slip Generated — ${getMonthLabel(m, y)}`,
        message: `Your payslip for ${getMonthLabel(m, y)} (Net Pay: INR ${netPay.toLocaleString('en-IN')}) is ready to view and download.`,
        type: 'info',
        link: '/payroll',
      });
    }

    const populated = await Payroll.findById(payroll._id).populate({
      path: 'employee',
      select: 'employeeId name email designation department',
      populate: { path: 'department', select: 'name code' },
    });

    res.status(201).json({
      success: true,
      message: 'Payroll record generated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk generate payroll for all active employees for a given month/year
// @route   POST /api/payroll/bulk-generate
// @access  Private (admin)
export const bulkGeneratePayroll = async (req, res, next) => {
  try {
    const m = Number(req.body.month);
    const y = Number(req.body.year);

    const employees = await Employee.find({ status: 'Active' });
    let created = 0;
    let skipped = 0;

    for (const emp of employees) {
      const exists = await Payroll.findOne({ employee: emp._id, month: m, year: y });
      if (exists) {
        skipped += 1;
        continue;
      }

      const s = emp.salaryStructure || {};
      const earnings = {
        basic: Number(s.basic || 0),
        hra: Number(s.hra || 0),
        allowances: Number(s.allowances || 0),
        bonus: 0,
      };
      const deductions = {
        pf: Number(s.pfDeduction || 0),
        tax: Number(s.taxDeduction || 0),
        other: Number(s.otherDeductions || 0),
      };
      const { grossEarnings, totalDeductions, netPay } = computeTotals(earnings, deductions);

      const monthPrefix = `${y}-${String(m).padStart(2, '0')}-`;
      const attCount = await Attendance.countDocuments({
        employee: emp._id,
        date: { $regex: `^${monthPrefix}` },
        status: { $in: ['Present', 'Late', 'Half Day'] },
      });

      await Payroll.create({
        employee: emp._id,
        month: m,
        year: y,
        payPeriod: getMonthLabel(m, y),
        earnings,
        deductions,
        grossEarnings,
        totalDeductions,
        netPay,
        workingDays: 22,
        presentDays: attCount > 0 ? attCount : 22,
        status: 'Pending',
        generatedBy: req.user._id,
      });

      if (emp.user) {
        await createNotification({
          recipient: emp.user,
          title: `Salary Slip Ready — ${getMonthLabel(m, y)}`,
          message: `Your monthly salary slip for ${getMonthLabel(m, y)} has been generated.`,
          type: 'info',
          link: '/payroll',
        });
      }
      created += 1;
    }

    res.status(201).json({
      success: true,
      message: `Payroll run complete: ${created} generated, ${skipped} already existed.`,
      created,
      skipped,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark payroll as Paid / Pending
// @route   PUT /api/payroll/:id/status
// @access  Private (admin)
export const updatePayrollStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Paid'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Pending or Paid' });
    }

    const payroll = await Payroll.findById(req.params.id).populate('employee', 'name user');
    if (!payroll) {
      return res.status(404).json({ success: false, message: 'Payroll record not found' });
    }

    payroll.status = status;
    payroll.paymentDate = status === 'Paid' ? new Date() : null;
    await payroll.save();

    if (status === 'Paid' && payroll.employee?.user) {
      await createNotification({
        recipient: payroll.employee.user,
        title: `Salary Credited — ${payroll.payPeriod}`,
        message: `Your net salary of INR ${payroll.netPay.toLocaleString('en-IN')} has been marked as paid.`,
        type: 'success',
        link: '/payroll',
      });
    }

    res.json({
      success: true,
      message: `Payroll marked as ${status}`,
      data: payroll,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download PDF Salary Slip (bonus feature)
// @route   GET /api/payroll/:id/payslip
// @access  Private (admin or owning employee)
export const downloadPayslipPDF = async (req, res, next) => {
  try {
    const payroll = await Payroll.findById(req.params.id).populate({
      path: 'employee',
      select: 'employeeId name email designation department',
      populate: { path: 'department', select: 'name code' },
    });

    if (!payroll) {
      return res.status(404).json({ success: false, message: 'Payroll record not found' });
    }

    const myEmpId = String(req.user.employee?._id || req.user.employee || '');
    const isOwner = String(payroll.employee?._id) === myEmpId;
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ success: false, message: 'Not authorized to download this salary slip' });
    }

    streamPayslipPDF(res, payroll);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete payroll record
// @route   DELETE /api/payroll/:id
// @access  Private (admin)
export const deletePayroll = async (req, res, next) => {
  try {
    const payroll = await Payroll.findByIdAndDelete(req.params.id);
    if (!payroll) {
      return res.status(404).json({ success: false, message: 'Payroll record not found' });
    }
    res.json({ success: true, message: 'Payroll record deleted' });
  } catch (error) {
    next(error);
  }
};
