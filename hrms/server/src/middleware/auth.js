import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized — token missing' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret_change_in_production');
    const user = await User.findById(decoded.id).populate({
      path: 'employee',
      populate: { path: 'department', select: 'name code manager' },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Not authorized — user not found' });
    }

    if (user.status !== 'Active') {
      return res.status(403).json({ success: false, message: 'Your account is inactive. Contact HR/Admin.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Not authorized — invalid or expired token' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied — requires role: ${roles.join(', ')}`,
      });
    }
    next();
  };
};
