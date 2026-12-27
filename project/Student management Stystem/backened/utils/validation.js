export const ALLOWED_BRANCHES = ['CSE', 'CS', 'IT', 'ECE'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\d{10}$/;

/**
 * Validates and normalizes student payload on the server.
 * When isUpdate is true, Student ID is locked to the route parameter.
 */
export function validateStudentInput(payload = {}, { isUpdate = false } = {}) {
  const errors = {};

  const parsedId = Number(payload.id);
  if (!isUpdate) {
    if (payload.id === undefined || payload.id === null || String(payload.id).trim() === '') {
      errors.id = 'Student ID is required.';
    } else if (!Number.isInteger(parsedId) || parsedId <= 0) {
      errors.id = 'Student ID must be a positive whole number.';
    }
  }

  const name = String(payload.name ?? '').trim();
  if (!name) {
    errors.name = 'Name is required.';
  } else if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters long.';
  }

  const email = String(payload.email ?? '').trim().toLowerCase();
  if (!email) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const branch = String(payload.branch ?? '').trim().toUpperCase();
  if (!branch) {
    errors.branch = 'Branch is required.';
  } else if (!ALLOWED_BRANCHES.includes(branch)) {
    errors.branch = `Branch must be one of: ${ALLOWED_BRANCHES.join(', ')}.`;
  }

  const semesterRaw = payload.semester;
  const semester = Number(semesterRaw);
  if (semesterRaw === undefined || semesterRaw === null || String(semesterRaw).trim() === '') {
    errors.semester = 'Semester is required.';
  } else if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    errors.semester = 'Semester must be a whole number between 1 and 8.';
  }

  const mobile = String(payload.mobile ?? '').trim();
  if (!mobile) {
    errors.mobile = 'Mobile number is required.';
  } else if (!MOBILE_REGEX.test(mobile)) {
    errors.mobile = 'Mobile number must be exactly 10 digits.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...(isUpdate ? {} : { id: parsedId }),
      name,
      email,
      branch,
      semester,
      mobile,
    },
  };
}
