import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, 'students.json');

// Optional JSON file persistence (bonus task). Set PERSIST_DATA=false to run strictly in-memory.
const USE_FILE_PERSISTENCE = process.env.PERSIST_DATA !== 'false';

const INITIAL_STUDENTS = [
  {
    id: 101,
    name: 'Rahul Sharma',
    email: 'rahul.sharma@abes.ac.in',
    branch: 'CSE',
    semester: 3,
    mobile: '9876543210',
  },
  {
    id: 102,
    name: 'Priya Verma',
    email: 'priya.verma@abes.ac.in',
    branch: 'IT',
    semester: 5,
    mobile: '9812345670',
  },
  {
    id: 103,
    name: 'Aman Gupta',
    email: 'aman.gupta@abes.ac.in',
    branch: 'CS',
    semester: 4,
    mobile: '9898765432',
  },
  {
    id: 104,
    name: 'Sneha Patel',
    email: 'sneha.patel@abes.ac.in',
    branch: 'ECE',
    semester: 6,
    mobile: '9765432109',
  },
  {
    id: 105,
    name: 'Rohan Singh',
    email: 'rohan.singh@abes.ac.in',
    branch: 'CSE',
    semester: 2,
    mobile: '9988776655',
  },
  {
    id: 106,
    name: 'Ananya Mishra',
    email: 'ananya.mishra@abes.ac.in',
    branch: 'IT',
    semester: 7,
    mobile: '9123456780',
  },
  {
    id: 107,
    name: 'Vikram Nair',
    email: 'vikram.nair@abes.ac.in',
    branch: 'ECE',
    semester: 1,
    mobile: '9345678901',
  },
];

function loadInitialStudents() {
  if (!USE_FILE_PERSISTENCE) {
    return INITIAL_STUDENTS.map((student) => ({ ...student }));
  }

  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read students.json, falling back to default array:', err.message);
  }

  const seeded = INITIAL_STUDENTS.map((student) => ({ ...student }));
  saveStudents(seeded);
  return seeded;
}

function saveStudents(list) {
  if (!USE_FILE_PERSISTENCE) return;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist students.json:', err.message);
  }
}

// Primary in-memory JavaScript array
let students = loadInitialStudents();

export function getAllStudents() {
  return students;
}

export function getStudentById(id) {
  return students.find((student) => student.id === id) || null;
}

export function addStudent(student) {
  students.push(student);
  saveStudents(students);
  return student;
}

export function updateStudent(id, updates) {
  const index = students.findIndex((student) => student.id === id);
  if (index === -1) return null;
  students[index] = { ...students[index], ...updates, id };
  saveStudents(students);
  return students[index];
}

export function deleteStudent(id) {
  const index = students.findIndex((student) => student.id === id);
  if (index === -1) return null;
  const [removed] = students.splice(index, 1);
  saveStudents(students);
  return removed;
}

export function isPersistenceEnabled() {
  return USE_FILE_PERSISTENCE;
}
