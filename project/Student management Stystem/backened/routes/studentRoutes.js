import express from 'express';
import {
  getAllStudents,
  getStudentById,
  addStudent,
  updateStudent,
  deleteStudent,
} from '../data/studentStore.js';
import { validateStudentInput, ALLOWED_BRANCHES } from '../utils/validation.js';

const router = express.Router();

// GET /api/students - Fetch all students (supports optional ?search= & ?branch= filters)
router.get('/', (req, res) => {
  const search = String(req.query.search ?? '').trim().toLowerCase();
  const branch = String(req.query.branch ?? '').trim().toUpperCase();

  let results = [...getAllStudents()];

  if (branch && ALLOWED_BRANCHES.includes(branch)) {
    results = results.filter((student) => student.branch.toUpperCase() === branch);
  }

  if (search) {
    results = results.filter(
      (student) =>
        String(student.id).includes(search) ||
        student.name.toLowerCase().includes(search)
    );
  }

  res.json(results);
});

// GET /api/students/:id - Fetch a single student by ID
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid Student ID format.' });
  }

  const student = getStudentById(id);
  if (!student) {
    return res.status(404).json({ message: `No student found with ID ${id}.` });
  }

  res.json(student);
});

// POST /api/students - Add a new student
router.post('/', (req, res) => {
  const { isValid, errors, sanitized } = validateStudentInput(req.body, { isUpdate: false });
  if (!isValid) {
    const firstError = Object.values(errors)[0];
    return res.status(400).json({ message: firstError, errors });
  }

  if (getStudentById(sanitized.id)) {
    return res.status(409).json({
      message: `Student ID ${sanitized.id} already exists. Please use a unique ID.`,
      errors: { id: 'Student ID must be unique.' },
    });
  }

  const created = addStudent(sanitized);
  res.status(201).json({
    message: 'Student added successfully.',
    student: created,
  });
});

// PUT /api/students/:id - Update an existing student
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid Student ID format.' });
  }

  if (!getStudentById(id)) {
    return res.status(404).json({ message: `No student found with ID ${id}.` });
  }

  const { isValid, errors, sanitized } = validateStudentInput(req.body, { isUpdate: true });
  if (!isValid) {
    const firstError = Object.values(errors)[0];
    return res.status(400).json({ message: firstError, errors });
  }

  const updated = updateStudent(id, sanitized);
  res.json({
    message: 'Student updated successfully.',
    student: updated,
  });
});

// DELETE /api/students/:id - Delete a student by ID
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid Student ID format.' });
  }

  const removed = deleteStudent(id);
  if (!removed) {
    return res.status(404).json({ message: `No student found with ID ${id}.` });
  }

  res.json({
    message: 'Student deleted successfully.',
    student: removed,
  });
});

export default router;
