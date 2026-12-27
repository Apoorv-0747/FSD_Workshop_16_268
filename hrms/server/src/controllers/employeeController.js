import Employee from '../models/Employee.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import { createNotification } from '../utils/notify.js';

// @desc    Get employees (Admin sees all; Manager sees own department team)
// @route   GET /api/employees
// @access  Private (admin, manager)
export const getEmployees = async (req, res, next) => {
  try {
    const { search, department, status, role } = req.query;
    const filter = {};

    if (req.user.role === 'manager') {
      const managerDept = req.user.employee?.department?._id || req.user.employee?.department;
      const managedDepts = await Department.find({ manager: req.user.employee?._id }).select('_id');
      const deptIds = [
        ...(managerDept ? [managerDept] : []),
        ...managedDepts.map((d) => d._id),
      ];
      if (deptIds.length > 0) {
        filter.department = { $in: deptIds };
      } else {
        filter._id = req.user.employee?._id;
      }
    } else if (department) {
      filter.department = department;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { employeeId: regex },
        { designation: regex },
      ];
    }

    let employees = await Employee.find(filter)
      .populate('department', 'name code')
      .populate('manager', 'name employeeId designation')
      .populate('user', 'role status lastLogin')
      .sort({ createdAt: -1 });

    if (role) {
      employees = employees.filter((emp) => emp.user?.role === role);
    }

    res.json({
      success: true,
      count: employees.length,
      data: employees,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single employee profile
// @route   GET /api/employees/:id
// @access  Private (admin, manager in dept, or self)
export const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate('department', 'name code manager description')
      .populate('manager', 'name employeeId designation email')
      .populate('user', 'role status lastLogin');

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const isSelf = req.user.employee && String(req.user.employee._id || req.user.employee) === String(employee._id);
    const isAdmin = req.user.role === 'admin';
    const isManager = req.user.role === 'manager' && (
      String(req.user.employee?.department?._id || req.user.employee?.department) === String(employee.department?._id)
    );

    if (!isAdmin && !isSelf && !isManager) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this employee profile' });
    }

    res.json({ success: true, data: employee });
  } catch (error) {
    next(error);
  }
};

// @desc    Add new employee (+ creates login User account)
// @route   POST /api/employees
// @access  Private (admin)
export const createEmployee = async (req, res, next) => {
  try {
    const {
      employeeId,
      name,
      email,
      password,
      role = 'employee',
      phone,
      department,
      manager,
      designation,
      employmentType,
      joiningDate,
      dateOfBirth,
      gender,
      address,
      emergencyContact,
      salaryStructure,
      leaveBalance,
      status = 'Active',
    } = req.body;

    const existingEmail = await Employee.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(409).json({ success: false, message: 'An employee with this email already exists' });
    }

    let finalEmpId = employeeId?.trim().toUpperCase();
    if (!finalEmpId) {
      const count = await Employee.countDocuments();
      finalEmpId = `EMP${String(101 + count + Math.floor(Math.random() * 10)).padStart(3, '0')}`;
    } else {
      const existingId = await Employee.findOne({ employeeId: finalEmpId });
      if (existingId) {
        return res.status(409).json({ success: false, message: `Employee ID ${finalEmpId} is already in use` });
      }
    }

    const employee = await Employee.create({
      employeeId: finalEmpId,
      name,
      email: email.toLowerCase(),
      phone: phone || '',
      department: department || null,
      manager: manager || null,
      designation,
      employmentType: employmentType || 'Full-Time',
      joiningDate: joiningDate || new Date(),
      dateOfBirth: dateOfBirth || null,
      gender: gender || 'Prefer not to say',
      address: address || '',
      emergencyContact: emergencyContact || {},
      ...(salaryStructure && { salaryStructure }),
      ...(leaveBalance && { leaveBalance }),
      status,
    });

    const userAccount = await User.create({
      name,
      email: email.toLowerCase(),
      password: password || 'Welcome@123',
      role: ['admin', 'manager', 'employee'].includes(role) ? role : 'employee',
      status,
      employee: employee._id,
    });

    employee.user = userAccount._id;
    await employee.save();

    await createNotification({
      recipient: userAccount._id,
      title: 'Welcome to the team!',
      message: `Your profile (${finalEmpId}) was created by HR. Please update your password after logging in.`,
      type: 'success',
      link: '/profile',
    });

    const populated = await Employee.findById(employee._id)
      .populate('department', 'name code')
      .populate('manager', 'name employeeId')
      .populate('user', 'role status');

    res.status(201).json({
      success: true,
      message: 'Employee added successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update employee record
// @route   PUT /api/employees/:id
// @access  Private (admin)
export const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const allowedFields = [
      'name',
      'email',
      'phone',
      'department',
      'manager',
      'designation',
      'employmentType',
      'joiningDate',
      'dateOfBirth',
      'gender',
      'address',
      'emergencyContact',
      'salaryStructure',
      'leaveBalance',
      'status',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if ((field === 'department' || field === 'manager' || field === 'dateOfBirth') && !req.body[field]) {
          employee[field] = null;
        } else {
          employee[field] = req.body[field];
        }
      }
    });

    await employee.save();

    // Sync linked user account
    if (employee.user) {
      const userUpdates = {};
      if (req.body.name) userUpdates.name = req.body.name;
      if (req.body.email) userUpdates.email = req.body.email.toLowerCase();
      if (req.body.status) userUpdates.status = req.body.status;
      if (req.body.role && ['admin', 'manager', 'employee'].includes(req.body.role)) {
        userUpdates.role = req.body.role;
      }
      if (Object.keys(userUpdates).length > 0) {
        await User.findByIdAndUpdate(employee.user, userUpdates);
      }
    }

    const populated = await Employee.findById(employee._id)
      .populate('department', 'name code')
      .populate('manager', 'name employeeId')
      .populate('user', 'role status');

    res.json({
      success: true,
      message: 'Employee updated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete employee record (and linked user)
// @route   DELETE /api/employees/:id
// @access  Private (admin)
export const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    // Prevent deleting oneself
    if (req.user.employee && String(req.user.employee._id || req.user.employee) === String(employee._id)) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own active admin profile' });
    }

    // Clear department manager reference if applicable
    await Department.updateMany({ manager: employee._id }, { $set: { manager: null } });

    if (employee.user) {
      await User.findByIdAndDelete(employee.user);
    }
    await employee.deleteOne();

    res.json({
      success: true,
      message: 'Employee deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export employees to CSV (bonus Excel-compatible export)
// @route   GET /api/employees/export/csv
// @access  Private (admin, manager)
export const exportEmployeesCSV = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'manager' && req.user.employee?.department) {
      filter.department = req.user.employee.department._id || req.user.employee.department;
    }

    const employees = await Employee.find(filter)
      .populate('department', 'name')
      .populate('user', 'role')
      .sort({ employeeId: 1 });

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const headers = [
      'Employee ID', 'Name', 'Email', 'Phone', 'Department', 'Designation',
      'Role', 'Employment Type', 'Joining Date', 'Status', 'Net Monthly Salary (INR)',
    ];

    const rows = employees.map((e) => [
      e.employeeId,
      e.name,
      e.email,
      e.phone,
      e.department?.name || 'Unassigned',
      e.designation,
      e.user?.role || 'employee',
      e.employmentType,
      e.joiningDate ? new Date(e.joiningDate).toISOString().split('T')[0] : '',
      e.status,
      e.netMonthlySalary,
    ].map(escapeCsv).join(','));

    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="employees_export.csv"');
    res.send(csv);
  } catch (error) {
    next(error);
  }
};
