import { Link } from 'react-router-dom';

export default function StudentList({
  students,
  totalFiltered,
  loading,
  currentPage,
  totalPages,
  onPageChange,
  onEdit,
  onDelete,
  editingId,
}) {
  if (loading) {
    return (
      <div className="empty-state">
        <p>Loading student records...</p>
      </div>
    );
  }

  if (totalFiltered === 0) {
    return (
      <div className="empty-state">
        <p className="empty-title">No student found</p>
        <p className="empty-subtitle">
          Try adjusting your search or branch filter, or add a new student record.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="table-wrap">
        <table className="student-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Branch</th>
              <th>Semester</th>
              <th>Mobile</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr
                key={student.id}
                className={editingId === student.id ? 'row-editing' : ''}
              >
                <td className="mono-id">#{student.id}</td>
                <td>
                  <Link to={`/students/${student.id}`} className="student-link">
                    {student.name}
                  </Link>
                </td>
                <td className="muted-cell">{student.email}</td>
                <td>
                  <span className={`branch-badge branch-${student.branch.toLowerCase()}`}>
                    {student.branch}
                  </span>
                </td>
                <td>Sem {student.semester}</td>
                <td className="mono-cell">{student.mobile}</td>
                <td>
                  <div className="action-buttons">
                    <Link
                      to={`/students/${student.id}`}
                      className="btn-action btn-view"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => onEdit(student)}
                      className="btn-action btn-edit"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(student)}
                      className="btn-action btn-delete"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">
            Page {currentPage} of {totalPages} ({totalFiltered} records)
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => onPageChange(currentPage - 1)}
              className="btn-page"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                className={`btn-page ${currentPage === page ? 'active' : ''}`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => onPageChange(currentPage + 1)}
              className="btn-page"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </>
  );
}
