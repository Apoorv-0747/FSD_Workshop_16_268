import express from 'express';
import { body } from 'express-validator';
import {
  applyLeave,
  getLeaves,
  updateLeaveStatus,
  deleteLeave,
} from '../controllers/leaveController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.get('/', getLeaves);

router.post(
  '/',
  [
    body('leaveType').isIn(['Casual', 'Sick', 'Earned']).withMessage('Leave type must be Casual, Sick, or Earned'),
    body('startDate').notEmpty().withMessage('Start date is required'),
    body('endDate').notEmpty().withMessage('End date is required'),
    body('reason').trim().notEmpty().withMessage('Reason is required'),
  ],
  validateRequest,
  applyLeave
);

router.put(
  '/:id/status',
  authorize('admin', 'manager'),
  [body('status').isIn(['Approved', 'Rejected']).withMessage('Status must be Approved or Rejected')],
  validateRequest,
  updateLeaveStatus
);

router.delete('/:id', deleteLeave);

export default router;
