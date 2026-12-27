import { useEffect, useState } from 'react';

const BRANCH_OPTIONS = ['CSE', 'CS', 'IT', 'ECE'];

const INITIAL_FORM = {
  id: '',
  name: '',
  email: '',
  branch: 'CSE',
  semester: '1',
  mobile: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\d{10}$/;

export default function StudentForm({ editingStudent, onSubmit, onCancelEdit, submitting }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editingStudent) {
      setFormData({
        id: String(editingStudent.id),
        name: editingStudent.name,
        email: editingStudent.email,
        branch: editingStudent.branch,
        semester: String(editingStudent.semester),
        mobile: String(editingStudent.mobile),
      });
      setErrors({});
    } else {
      setFormData(INITIAL_FORM);
      setErrors({});
    }
  }, [editingStudent]);

  const validate = () => {
    const nextErrors = {};

    if (!editingStudent) {
      const idNum = Number(formData.id);
      if (!formData.id.trim()) {
        nextErrors.id = 'Student ID is required.';
      } else if (!Number.isInteger(idNum) || idNum <= 0) {
        nextErrors.id = 'Enter a positive whole number.';
      }
    }

    if (!formData.name.trim()) {
      nextErrors.name = 'Name is required.';
    } else if (formData.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters.';
    }

    if (!formData.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!BRANCH_OPTIONS.includes(formData.branch)) {
      nextErrors.branch = 'Select a valid branch.';
    }

    const semNum = Number(formData.semester);
    if (!formData.semester.trim()) {
      nextErrors.semester = 'Semester is required.';
    } else if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      nextErrors.semester = 'Semester must be between 1 and 8.';
    }

    if (!formData.mobile.trim()) {
      nextErrors.mobile = 'Mobile number is required.';
    } else if (!MOBILE_REGEX.test(formData.mobile.trim())) {
      nextErrors.mobile = 'Mobile number must be exactly 10 digits.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      id: Number(formData.id),
      name: formData.name.trim(),
      email: formData.email.trim(),
      branch: formData.branch,
      semester: Number(formData.semester),
      mobile: formData.mobile.trim(),
    };

    const result = await onSubmit(payload);
    if (result?.success) {
      setFormData(INITIAL_FORM);
      setErrors({});
    } else if (result?.errors) {
      setErrors(result.errors);
    }
  };

  return (
    <section className="card form-card">
      <div className="card-header">
        <h2>{editingStudent ? `Edit Student #${editingStudent.id}` : 'Add New Student'}</h2>
        <p className="card-subtitle">
          {editingStudent
            ? 'Modify the details below and save your changes.'
            : 'Fill in all required fields to register a student.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="student-form">
        <div className="form-group">
          <label htmlFor="student-id">Student ID *</label>
          <input
            id="student-id"
            name="id"
            type="number"
            min="1"
            value={formData.id}
            onChange={handleChange}
            disabled={Boolean(editingStudent)}
            placeholder="e.g. 108"
            className={errors.id ? 'input-error' : ''}
          />
          {errors.id && <span className="field-error">{errors.id}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="student-name">Full Name *</label>
          <input
            id="student-name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Rahul Sharma"
            className={errors.name ? 'input-error' : ''}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="student-email">Email Address *</label>
          <input
            id="student-email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="e.g. rahul@gmail.com"
            className={errors.email ? 'input-error' : ''}
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="student-branch">Branch *</label>
            <select
              id="student-branch"
              name="branch"
              value={formData.branch}
              onChange={handleChange}
              className={errors.branch ? 'input-error' : ''}
            >
              {BRANCH_OPTIONS.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
            {errors.branch && <span className="field-error">{errors.branch}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="student-semester">Semester (1–8) *</label>
            <input
              id="student-semester"
              name="semester"
              type="number"
              min="1"
              max="8"
              value={formData.semester}
              onChange={handleChange}
              className={errors.semester ? 'input-error' : ''}
            />
            {errors.semester && <span className="field-error">{errors.semester}</span>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="student-mobile">Mobile Number (10 digits) *</label>
          <input
            id="student-mobile"
            name="mobile"
            type="tel"
            maxLength={10}
            value={formData.mobile}
            onChange={handleChange}
            placeholder="e.g. 9876543210"
            className={errors.mobile ? 'input-error' : ''}
          />
          {errors.mobile && <span className="field-error">{errors.mobile}</span>}
        </div>

        <div className="form-actions">
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting
              ? 'Saving...'
              : editingStudent
              ? 'Update Student'
              : 'Add Student'}
          </button>

          {editingStudent && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
