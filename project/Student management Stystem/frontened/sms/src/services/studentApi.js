import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function fetchStudents(params = {}) {
  const { data } = await api.get('/students', { params });
  return data;
}

export async function fetchStudentById(id) {
  const { data } = await api.get(`/students/${id}`);
  return data;
}

export async function createStudent(student) {
  const { data } = await api.post('/students', student);
  return data;
}

export async function updateStudentById(id, student) {
  const { data } = await api.put(`/students/${id}`, student);
  return data;
}

export async function deleteStudentById(id) {
  const { data } = await api.delete(`/students/${id}`);
  return data;
}
