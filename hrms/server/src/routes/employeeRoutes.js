import express from 'express';
import { body } from 'express-validator';
import {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  exportEmployeesCSV,
} from '../controllers/employeeController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.get('/export/csv', authorize('admin', 'manager'), exportEmployeesCSV);

router.get('/', authorize('admin', 'manager'), getEmployees);

router.post(
  '/',
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Employee name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('designation').trim().notEmpty().withMessage('Designation is required'),
  ],
  validateRequest,
  createEmployee
);

router.get('/:id', getEmployeeById);
router.put('/:id', authorize('admin'), updateEmployee);
router.delete('/:id', authorize('admin'), deleteEmployee);

export default router;
