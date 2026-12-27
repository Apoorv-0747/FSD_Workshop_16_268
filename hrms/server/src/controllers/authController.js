import crypto from 'crypto';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import generateToken from '../utils/generateToken.js';
import { createNotification } from '../utils/notify.js';

const buildSafeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  employee: user.employee,
  lastLogin: user.lastLogin,
  createdAt: user.createdAt,
});

// @desc    Register a new user (self-registration creates Employee account + linked Employee profile)
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, designation } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }

    // Generate next employee ID safely
    const count = await Employee.countDocuments();
    const employeeId = `EMP${String(101 + count).padStart(3, '0')}`;

    const employee = await Employee.create({
      employeeId,
      name,
      email: email.toLowerCase(),
      phone: phone || '',
      designation: designation || 'Associate',
      status: 'Active',
    });

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: 'employee', // Always employee on public registration; Admin creates privileged accounts
      employee: employee._id,
      lastLogin: new Date(),
    });

    employee.user = user._id;
    await employee.save();

    await createNotification({
      recipient: user._id,
      title: 'Welcome to HRMS Workspace',
      message: `Your employee account (${employeeId}) has been created successfully.`,
      type: 'success',
      link: '/profile',
    });

    const populatedUser = await User.findById(user._id).populate({
      path: 'employee',
      populate: { path: 'department', select: 'name code' },
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token: generateToken(user._id, user.role),
      user: buildSafeUser(populatedUser),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password')
      .populate({
        path: 'employee',
        populate: { path: 'department', select: 'name code manager' },
      });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.status !== 'Active') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact HR/Admin.' });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'Login successful',
      token: generateToken(user._id, user.role),
      user: buildSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current authenticated user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  res.json({
    success: true,
    user: buildSafeUser(req.user),
  });
};

// @desc    Update own profile (limited safe fields)
// @route   PUT /api/auth/profile
// @access  Private
export const updateOwnProfile = async (req, res, next) => {
  try {
    const { name, phone, address, emergencyContact, dateOfBirth, gender } = req.body;

    if (name) {
      req.user.name = name;
      await req.user.save();
    }

    if (req.user.employee) {
      const emp = await Employee.findById(req.user.employee._id || req.user.employee);
      if (emp) {
        if (name) emp.name = name;
        if (phone !== undefined) emp.phone = phone;
        if (address !== undefined) emp.address = address;
        if (emergencyContact !== undefined) emp.emergencyContact = emergencyContact;
        if (dateOfBirth !== undefined) emp.dateOfBirth = dateOfBirth || null;
        if (gender !== undefined) emp.gender = gender;
        await emp.save();
      }
    }

    const updated = await User.findById(req.user._id).populate({
      path: 'employee',
      populate: { path: 'department', select: 'name code manager' },
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: buildSafeUser(updated),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password while logged in
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Request password reset token (bonus feature)
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account with that email exists, a reset link has been generated.',
      });
    }

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    res.json({
      success: true,
      message: 'Password reset link generated (demo mode: shown below instead of emailing).',
      ...(process.env.NODE_ENV !== 'production' && { resetToken, resetUrl }),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or has expired' });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (error) {
    next(error);
  }
};
