import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Employee from './models/Employee.js';
import Department from './models/Department.js';
import Attendance from './models/Attendance.js';
import Leave from './models/Leave.js';
import Payroll from './models/Payroll.js';
import Notification from './models/Notification.js';
import { getDateKey, getMonthLabel } from './utils/dateHelpers.js';

const seed = async () => {
  await connectDB();
  console.log('Clearing existing HRMS demo collections...');

  await Promise.all([
    Notification.deleteMany({}),
    Payroll.deleteMany({}),
    Leave.deleteMany({}),
    Attendance.deleteMany({}),
    Department.deleteMany({}),
    Employee.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('Seeding departments...');
  const departments = await Department.insertMany([
    {
      name: 'Engineering',
      code: 'ENG',
      description: 'Software development, cloud infrastructure, QA, and technical architecture.',
      budget: 1800000,
    },
    {
      name: 'Human Resources',
      code: 'HR',
      description: 'Talent acquisition, employee relations, onboarding, and payroll operations.',
      budget: 650000,
    },
    {
      name: 'Design',
      code: 'DSN',
      description: 'Product design, UI/UX research, design systems, and brand identity.',
      budget: 520000,
    },
    {
      name: 'Finance',
      code: 'FIN',
      description: 'Accounting, budgeting, compliance, auditing, and financial planning.',
      budget: 740000,
    },
    {
      name: 'Sales & Marketing',
      code: 'SLM',
      description: 'Revenue growth, enterprise partnerships, campaigns, and customer acquisition.',
      budget: 980000,
    },
  ]);

  const deptByCode = Object.fromEntries(departments.map((d) => [d.code, d]));

  console.log('Seeding users and employees...');
  const employeeSpecs = [
    {
      employeeId: 'EMP101',
      name: 'Ananya Verma',
      email: 'admin@hrms.com',
      password: 'Password@123',
      role: 'admin',
      phone: '9876543210',
      dept: 'HR',
      designation: 'HR Director & Admin',
      employmentType: 'Full-Time',
      joiningDate: '2023-03-15',
      gender: 'Female',
      address: '42 Indiranagar, Bengaluru',
      salary: { basic: 70000, hra: 21000, allowances: 14000, pfDeduction: 4200, taxDeduction: 8500, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP102',
      name: 'Rohan Mehta',
      email: 'manager@hrms.com',
      password: 'Password@123',
      role: 'manager',
      phone: '9876501122',
      dept: 'ENG',
      designation: 'Engineering Manager',
      employmentType: 'Full-Time',
      joiningDate: '2023-07-01',
      gender: 'Male',
      address: '18 Koramangala, Bengaluru',
      salary: { basic: 65000, hra: 19500, allowances: 13000, pfDeduction: 3900, taxDeduction: 7200, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP103',
      name: 'Rahul Sharma',
      email: 'employee@hrms.com',
      password: 'Password@123',
      role: 'employee',
      phone: '9876543211',
      dept: 'ENG',
      designation: 'Software Developer',
      employmentType: 'Full-Time',
      joiningDate: '2025-01-10',
      gender: 'Male',
      address: '77 HSR Layout, Bengaluru',
      salary: { basic: 36000, hra: 10800, allowances: 7200, pfDeduction: 2160, taxDeduction: 2200, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP104',
      name: 'Priya Nair',
      email: 'priya.nair@hrms.com',
      password: 'Password@123',
      role: 'employee',
      phone: '9876512345',
      dept: 'ENG',
      designation: 'Frontend Engineer',
      employmentType: 'Full-Time',
      joiningDate: '2024-09-02',
      gender: 'Female',
      address: '11 Whitefield, Bengaluru',
      salary: { basic: 34000, hra: 10200, allowances: 6800, pfDeduction: 2040, taxDeduction: 1900, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP105',
      name: 'Vikram Singh',
      email: 'vikram.singh@hrms.com',
      password: 'Password@123',
      role: 'manager',
      phone: '9822334455',
      dept: 'DSN',
      designation: 'Head of Product Design',
      employmentType: 'Full-Time',
      joiningDate: '2023-11-20',
      gender: 'Male',
      address: '5 Bandra West, Mumbai',
      salary: { basic: 58000, hra: 17400, allowances: 11600, pfDeduction: 3480, taxDeduction: 5800, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP106',
      name: 'Sneha Kulkarni',
      email: 'sneha.kulkarni@hrms.com',
      password: 'Password@123',
      role: 'employee',
      phone: '9845098765',
      dept: 'DSN',
      designation: 'UI/UX Designer',
      employmentType: 'Full-Time',
      joiningDate: '2024-05-14',
      gender: 'Female',
      address: '29 Aundh, Pune',
      salary: { basic: 32000, hra: 9600, allowances: 6400, pfDeduction: 1920, taxDeduction: 1500, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP107',
      name: 'Arjun Patel',
      email: 'arjun.patel@hrms.com',
      password: 'Password@123',
      role: 'employee',
      phone: '9898123456',
      dept: 'FIN',
      designation: 'Senior Financial Analyst',
      employmentType: 'Full-Time',
      joiningDate: '2024-02-01',
      gender: 'Male',
      address: '88 Navrangpura, Ahmedabad',
      salary: { basic: 42000, hra: 12600, allowances: 8400, pfDeduction: 2520, taxDeduction: 3100, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP108',
      name: 'Meera Joshi',
      email: 'meera.joshi@hrms.com',
      password: 'Password@123',
      role: 'employee',
      phone: '9811223344',
      dept: 'HR',
      designation: 'Talent Acquisition Specialist',
      employmentType: 'Full-Time',
      joiningDate: '2024-08-19',
      gender: 'Female',
      address: '14 Saket, New Delhi',
      salary: { basic: 28000, hra: 8400, allowances: 5600, pfDeduction: 1680, taxDeduction: 1000, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP109',
      name: 'Kabir Malhotra',
      email: 'kabir.malhotra@hrms.com',
      password: 'Password@123',
      role: 'employee',
      phone: '9871112233',
      dept: 'SLM',
      designation: 'Account Executive',
      employmentType: 'Full-Time',
      joiningDate: '2025-02-03',
      gender: 'Male',
      address: '6 DLF Phase 3, Gurugram',
      salary: { basic: 30000, hra: 9000, allowances: 6000, pfDeduction: 1800, taxDeduction: 1200, otherDeductions: 0 },
    },
    {
      employeeId: 'EMP110',
      name: 'Divya Rao',
      email: 'divya.rao@hrms.com',
      password: 'Password@123',
      role: 'employee',
      phone: '9844001122',
      dept: 'SLM',
      designation: 'Marketing Coordinator',
      employmentType: 'Intern',
      joiningDate: '2026-01-05',
      gender: 'Female',
      address: '21 Jubilee Hills, Hyderabad',
      salary: { basic: 18000, hra: 5400, allowances: 3600, pfDeduction: 0, taxDeduction: 0, otherDeductions: 0 },
      status: 'Active',
    },
  ];

  const createdEmployees = [];
  const createdUsers = [];

  for (const spec of employeeSpecs) {
    const emp = await Employee.create({
      employeeId: spec.employeeId,
      name: spec.name,
      email: spec.email,
      phone: spec.phone,
      department: deptByCode[spec.dept]._id,
      designation: spec.designation,
      employmentType: spec.employmentType,
      joiningDate: new Date(spec.joiningDate),
      gender: spec.gender,
      address: spec.address,
      salaryStructure: spec.salary,
      status: spec.status || 'Active',
    });

    const user = await User.create({
      name: spec.name,
      email: spec.email,
      password: spec.password,
      role: spec.role,
      status: spec.status || 'Active',
      employee: emp._id,
    });

    emp.user = user._id;
    await emp.save();

    createdEmployees.push(emp);
    createdUsers.push(user);
  }

  // Assign department managers
  const empByIdCode = Object.fromEntries(createdEmployees.map((e) => [e.employeeId, e]));
  await Department.findByIdAndUpdate(deptByCode.HR._id, { manager: empByIdCode.EMP101._id });
  await Department.findByIdAndUpdate(deptByCode.ENG._id, { manager: empByIdCode.EMP102._id });
  await Department.findByIdAndUpdate(deptByCode.DSN._id, { manager: empByIdCode.EMP105._id });
  await Department.findByIdAndUpdate(deptByCode.FIN._id, { manager: empByIdCode.EMP107._id });
  await Department.findByIdAndUpdate(deptByCode.SLM._id, { manager: empByIdCode.EMP109._id });

  // Assign reporting manager on team employees
  await Employee.updateMany(
    { employeeId: { $in: ['EMP103', 'EMP104'] } },
    { $set: { manager: empByIdCode.EMP102._id } }
  );
  await Employee.updateMany(
    { employeeId: 'EMP106' },
    { $set: { manager: empByIdCode.EMP105._id } }
  );

  // Seed last 10 days of realistic attendance records
  console.log('Seeding attendance history...');
  const attendanceDocs = [];
  for (let dayOffset = 1; dayOffset <= 10; dayOffset += 1) {
    const d = new Date();
    d.setDate(d.getDate() - dayOffset);
    // Skip Sunday for realism
    if (d.getDay() === 0) continue;
    const dateKey = getDateKey(d);

    createdEmployees.forEach((emp, idx) => {
      // Simulate occasional absence or late arrival
      if ((dayOffset + idx) % 9 === 0) return;
      const isLate = (dayOffset + idx) % 5 === 0;
      const checkIn = new Date(d);
      checkIn.setHours(isLate ? 10 : 9, isLate ? 15 : 10 + (idx % 15), 0, 0);
      const checkOut = new Date(d);
      checkOut.setHours(18, 5 + (idx % 20), 0, 0);
      const hours = Number(((checkOut - checkIn) / (1000 * 60 * 60)).toFixed(2));

      attendanceDocs.push({
        employee: emp._id,
        date: dateKey,
        checkIn,
        checkOut,
        workingHours: hours,
        status: isLate ? 'Late' : 'Present',
      });
    });
  }
  await Attendance.insertMany(attendanceDocs);

  // Seed leave requests
  console.log('Seeding leave requests...');
  const now = new Date();
  const addDays = (n) => {
    const d = new Date(now);
    d.setDate(d.getDate() + n);
    return d;
  };

  await Leave.insertMany([
    {
      employee: empByIdCode.EMP103._id,
      leaveType: 'Casual',
      startDate: addDays(3),
      endDate: addDays(4),
      days: 2,
      reason: 'Attending a family function in Jaipur.',
      status: 'Pending',
    },
    {
      employee: empByIdCode.EMP104._id,
      leaveType: 'Sick',
      startDate: addDays(-6),
      endDate: addDays(-5),
      days: 2,
      reason: 'Seasonal fever and doctor consultation.',
      status: 'Approved',
      reviewedBy: createdUsers[1]._id,
      reviewedAt: addDays(-7),
      reviewerComment: 'Take care and rest well.',
    },
    {
      employee: empByIdCode.EMP106._id,
      leaveType: 'Earned',
      startDate: addDays(10),
      endDate: addDays(12),
      days: 3,
      reason: 'Planned annual vacation.',
      status: 'Pending',
    },
    {
      employee: empByIdCode.EMP109._id,
      leaveType: 'Casual',
      startDate: addDays(-3),
      endDate: addDays(-3),
      days: 1,
      reason: 'Personal banking errand.',
      status: 'Rejected',
      reviewedBy: createdUsers[0]._id,
      reviewedAt: addDays(-4),
      reviewerComment: 'Quarter-end client demo scheduled that day.',
    },
  ]);

  // Seed payroll records for the past 3 months
  console.log('Seeding payroll records...');
  const payrollDocs = [];
  for (let mOffset = 0; mOffset < 3; mOffset += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - mOffset, 1);
    const month = d.getMonth() + 1;
    const year = d.getFullYear();
    const isPaid = mOffset > 0;

    for (const emp of createdEmployees) {
      const s = emp.salaryStructure;
      const earnings = {
        basic: s.basic,
        hra: s.hra,
        allowances: s.allowances,
        bonus: mOffset === 1 && emp.employeeId === 'EMP103' ? 5000 : 0,
      };
      const deductions = {
        pf: s.pfDeduction,
        tax: s.taxDeduction,
        other: s.otherDeductions,
      };
      const grossEarnings = earnings.basic + earnings.hra + earnings.allowances + earnings.bonus;
      const totalDeductions = deductions.pf + deductions.tax + deductions.other;
      const netPay = grossEarnings - totalDeductions;

      payrollDocs.push({
        employee: emp._id,
        month,
        year,
        payPeriod: getMonthLabel(month, year),
        earnings,
        deductions,
        grossEarnings,
        totalDeductions,
        netPay,
        workingDays: 22,
        presentDays: 20 + (emp.employeeId.charCodeAt(5) % 3),
        status: isPaid ? 'Paid' : 'Pending',
        paymentDate: isPaid ? new Date(year, month - 1, 28) : null,
        generatedBy: createdUsers[0]._id,
      });
    }
  }
  await Payroll.insertMany(payrollDocs);

  // Seed notifications
  console.log('Seeding notifications...');
  await Notification.insertMany([
    {
      recipient: createdUsers[0]._id,
      title: '2 Pending Leave Requests',
      message: 'Rahul Sharma and Sneha Kulkarni have submitted leave requests awaiting review.',
      type: 'warning',
      link: '/leaves',
      read: false,
    },
    {
      recipient: createdUsers[1]._id,
      title: 'Team Leave Pending Approval',
      message: 'Rahul Sharma (EMP103) requested 2 days of Casual leave.',
      type: 'info',
      link: '/leaves',
      read: false,
    },
    {
      recipient: createdUsers[2]._id,
      title: 'Salary Slip Ready',
      message: `Your monthly salary slip for ${getMonthLabel(now.getMonth() + 1, now.getFullYear())} is available to download as PDF.`,
      type: 'success',
      link: '/payroll',
      read: false,
    },
    {
      recipient: createdUsers[2]._id,
      title: 'Welcome to HRMS Workspace',
      message: 'Remember to check in and check out daily from the Attendance page.',
      type: 'info',
      link: '/attendance',
      read: true,
    },
  ]);

  console.log('\nHRMS Demo Seed Complete!');
  console.log('-------------------------------------------');
  console.log('Demo Accounts (Password: Password@123)');
  console.log('  Admin / HR : admin@hrms.com');
  console.log('  Manager    : manager@hrms.com');
  console.log('  Employee   : employee@hrms.com');
  console.log('-------------------------------------------');

  await mongoose.connection.close();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
