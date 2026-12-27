import express from 'express';
import cors from 'cors';
import studentRoutes from './routes/studentRoutes.js';
import { getAllStudents, isPersistenceEnabled } from './data/studentStore.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check & root info
app.get('/', (_req, res) => {
  res.json({
    message: 'Student Management System API is running.',
    endpoints: {
      list: 'GET /api/students',
      getOne: 'GET /api/students/:id',
      create: 'POST /api/students',
      update: 'PUT /api/students/:id',
      remove: 'DELETE /api/students/:id',
    },
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    totalStudents: getAllStudents().length,
    persistence: isPersistenceEnabled() ? 'json-file' : 'in-memory',
  });
});

// Mount student CRUD routes
app.use('/api/students', studentRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Server error:', err.message);
  res.status(500).json({ message: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Student Management Server running at http://localhost:${PORT}`);
});
