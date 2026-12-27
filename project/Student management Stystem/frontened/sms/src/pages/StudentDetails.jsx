import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteStudentById, fetchStudentById } from '../services/studentApi';

export default function StudentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadStudent = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchStudentById(id);
        if (active) setStudent(data);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Student record not found.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStudent();
    return () => {
      active = false;
    };
  }, [id]);

  const handleDelete = async () => {
    if (!student) return;
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name} (ID: ${student.id})?`
    );
    if (!confirmed) return;

    try {
      await deleteStudentById(student.id);
      navigate('/', { state: { message: `Student ${student.name} deleted successfully.` } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete student.');
    }
  };

  return (
    <div className="page-shell">
      <header className="app-header">
        <div className="header-inner">
          <div>
            <h1>Student Management System</h1>
            <p className="header-subtitle">Student Profile & Academic Record</p>
          </div>
          <Link to="/" className="btn btn-light">
            ← Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="details-container">
        {loading ? (
          <div className="card empty-state">
            <p>Loading student profile...</p>
          </div>
        ) : error ? (
          <div className="card empty-state">
            <p className="empty-title">Unable to load student</p>
            <p className="empty-subtitle">{error}</p>
            <Link to="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Return to Student List
            </Link>
          </div>
        ) : (
          <section className="card details-card">
            <div className="details-top">
              <div className="avatar-circle">
                {student.name
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase())
                  .join('')}
              </div>
              <div>
                <span className={`branch-badge branch-${student.branch.toLowerCase()}`}>
                  {student.branch}
                </span>
                <h2 className="details-name">{student.name}</h2>
                <p className="muted-cell">Student ID: #{student.id}</p>
              </div>
            </div>

            <div className="details-grid">
              <div className="detail-item">
                <span className="detail-label">Student ID</span>
                <strong className="detail-value">#{student.id}</strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">Branch</span>
                <strong className="detail-value">{student.branch}</strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">Semester</span>
                <strong className="detail-value">Semester {student.semester}</strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">Mobile Number</span>
                <strong className="detail-value">{student.mobile}</strong>
              </div>
              <div className="detail-item detail-full">
                <span className="detail-label">Email Address</span>
                <strong className="detail-value">{student.email}</strong>
              </div>
            </div>

            <div className="details-actions">
              <Link
                to="/"
                state={{ editStudent: student }}
                className="btn btn-primary"
              >
                Edit Student
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                className="btn btn-danger"
              >
                Delete Student
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
