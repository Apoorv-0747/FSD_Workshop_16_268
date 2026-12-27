import express from 'express';
import { body } from 'express-validator';
import {
  getPayrolls,
  generatePayroll,
  bulkGeneratePayroll,
  updatePayrollStatus,
  downloadPayslipPDF,
  deletePayroll,
} from '../controllers/payrollController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.get('/', getPayrolls);

router.post(
  '/generate',
  authorize('admin'),
  [
    body('employeeId').notEmpty().withMessage('Employee ID is required'),
    body('month').isInt({ min: 1, max: 12 }).withMessage('Valid month (1-12) is required'),
    body('year').isInt({ min: 2020, max: 2100 }).withMessage('Valid year is required'),
  ],
  validateRequest,
  generatePayroll
);

router.post(
  '/bulk-generate',
  authorize('admin'),
  [
    body('month').isInt({ min: 1, max: 12 }).withMessage('Valid month (1-12) is required'),
    body('year').isInt({ min: 2020, max: 2100 }).withMessage('Valid year is required'),
  ],
  validateRequest,
  bulkGeneratePayroll
);

router.get('/:id/payslip', downloadPayslipPDF);
router.put('/:id/status', authorize('admin'), updatePayrollStatus);
router.delete('/:id', authorize('admin'), deletePayroll);

export default router;
