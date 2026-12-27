import { useEffect, useMemo, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import StudentForm from './components/StudentForm';
import SearchStudent from './components/SearchStudent';
import StudentList from './components/StudentList';
import StudentDetails from './pages/StudentDetails';
import {
  createStudent,
  deleteStudentById,
  fetchStudents,
  updateStudentById,
} from './services/studentApi';
import './App.css';

const PAGE_SIZE = 5;

function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [notification, setNotification] = useState(null);

  const showNotice = (type, text) => {
    setNotification({ type, text });
  };

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const data = await fetchStudents();
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      showNotice(
        'error',
        err.response?.data?.message ||
          'Could not connect to backend server. Make sure it is running on port 5000.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  // Support navigating back from StudentDetails to Edit or show Delete confirmation toast
  useEffect(() => {
    if (location.state?.editStudent) {
      setEditingStudent(location.state.editStudent);
      navigate('/', { replace: true, state: {} });
    } else if (location.state?.message) {
      showNotice('success', location.state.message);
      navigate('/', { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return students.filter((student) => {
      const matchesBranch =
        branchFilter === 'ALL' || student.branch.toUpperCase() === branchFilter;
      const matchesSearch =
        !query ||
        String(student.id).includes(query) ||
        student.name.toLowerCase().includes(query);
      return matchesBranch && matchesSearch;
    });
  }, [students, searchQuery, branchFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedStudents = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, safePage]);

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (editingStudent) {
        await updateStudentById(editingStudent.id, payload);
        showNotice('success', `Student ${payload.name} (#${editingStudent.id}) updated successfully.`);
        setEditingStudent(null);
      } else {
        await createStudent(payload);
        showNotice('success', `Student ${payload.name} (#${payload.id}) added successfully.`);
      }
      await loadStudents();
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Operation failed. Please try again.';
      const fieldErrors = err.response?.data?.errors || null;
      showNotice('error', message);
      return { success: false, errors: fieldErrors };
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (student) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name} (ID: ${student.id})?`
    );
    if (!confirmed) return;

    try {
      await deleteStudentById(student.id);
      if (editingStudent?.id === student.id) {
        setEditingStudent(null);
      }
      showNotice('success', `Student ${student.name} (#${student.id}) deleted.`);
      await loadStudents();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to delete student.');
    }
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleBranchChange = (value) => {
    setBranchFilter(value);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setBranchFilter('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="page-shell">
      <header className="app-header">
        <div className="header-inner">
          <div>
            <h1>Student Management System</h1>
            <p className="header-subtitle">
              Full Stack Development Workshop • React.js &amp; Node.js (Express)
            </p>
          </div>
          <div className="stats-pill">
            <span>Total Students:</span>
            <strong>{students.length}</strong>
          </div>
        </div>
      </header>

      <main className="main-container">
        {notification && (
          <div
            role="alert"
            className={`notice notice-${notification.type}`}
          >
            <span>{notification.text}</span>
            <button
              type="button"
              onClick={() => setNotification(null)}
              aria-label="Dismiss message"
              className="notice-close"
            >
              ×
            </button>
          </div>
        )}

        <div className="workspace-grid">
          <StudentForm
            editingStudent={editingStudent}
            onSubmit={handleFormSubmit}
            onCancelEdit={() => setEditingStudent(null)}
            submitting={submitting}
          />

          <section className="card table-card">
            <div className="card-header row-header">
              <div>
                <h2>Student Records</h2>
                <p className="card-subtitle">
                  Showing {filteredStudents.length} of {students.length} record(s)
                </p>
              </div>
            </div>

            <SearchStudent
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              branchFilter={branchFilter}
              onBranchChange={handleBranchChange}
              onReset={handleResetFilters}
            />

            <StudentList
              students={paginatedStudents}
              totalFiltered={filteredStudents.length}
              loading={loading}
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              onEdit={(student) => setEditingStudent(student)}
              onDelete={handleDelete}
              editingId={editingStudent?.id}
            />
          </section>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/students/:id" element={<StudentDetails />} />
    </Routes>
  );
}
