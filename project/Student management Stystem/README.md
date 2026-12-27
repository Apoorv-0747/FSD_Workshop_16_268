# Student Management System (React.js + Node.js / Express)

A full-stack **Student Management System** built for the **Full Stack Development Workshop** assignment (B.Tech CSE). Supports complete **CRUD operations**, client- and server-side validation, case-insensitive search, branch filtering, pagination, a dedicated Student Details page via React Router, and optional JSON file persistence using Node's `fs` module.

---

## Features

### Core Modules
1. **Add Student** — Validates Student ID (unique positive integer), Name, Email format, Branch (`CSE`, `CS`, `IT`, `ECE`), Semester (`1–8`), and 10-digit Mobile Number on both client and server.
2. **Display All Students** — Clean responsive table fetched via `GET /api/students` with empty state handling (`"No student found"`).
3. **Update Student** — Clicking **Edit** loads the record into the form (locking Student ID) and updates via `PUT /api/students/:id`.
4. **Delete Student** — Confirmation prompt followed by `DELETE /api/students/:id` and instant UI refresh.
5. **Search Student** — Case-insensitive search by Student ID or Student Name.

### Bonus Features Implemented (5/5)
- **Pagination** for student records (`5` students per page)
- **Filter by Branch** dropdown (`All`, `CSE`, `CS`, `IT`, `ECE`)
- **JSON File Persistence** using Node.js `fs` module (`backened/data/students.json`, auto-created at runtime; set `PERSIST_DATA=false` to run strictly in-memory)
- **Separate Student Details Page** using React Router (`/students/:id`)

---

## Tech Stack
- **Frontend (`frontened/sms/`):** React 19, Vite, React Router DOM, Axios, Responsive CSS
- **Backend (`backened/`):** Node.js, Express 5, CORS, in-memory JavaScript array + optional `fs` JSON persistence

---

## Folder Structure

```text
Student management Stystem/
├── backened/
│   ├── data/
│   │   └── studentStore.js     # In-memory array + optional JSON persistence (fs)
│   ├── routes/
│   │   └── studentRoutes.js    # REST API CRUD endpoints
│   ├── utils/
│   │   └── validation.js       # Server-side input validation
│   ├── expressserver.js        # Express entry point (port 5000)
│   └── package.json
├── frontened/sms/
│   ├── src/
│   │   ├── components/
│   │   │   ├── StudentForm.jsx     # Add / Edit form with validation
│   │   │   ├── StudentList.jsx     # Table + pagination + row actions
│   │   │   └── SearchStudent.jsx   # Search bar + branch filter
│   │   ├── pages/
│   │   │   └── StudentDetails.jsx  # React Router details view (/students/:id)
│   │   ├── services/
│   │   │   └── studentApi.js       # Axios API wrapper
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## How to Run Locally

### 1. Start the Backend (`http://localhost:5000`)
```bash
cd "project/Student management Stystem/backened"
npm install
npm start
```
*(Optional: run strictly in-memory without saving `students.json`)*
```powershell
$env:PERSIST_DATA="false"; npm start
```

### 2. Start the Frontend (`http://localhost:5173`)
Open a second terminal:
```bash
cd "project/Student management Stystem/frontened/sms"
npm install
npm run dev
```

---

## REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Check server status & persistence mode |
| `GET` | `/api/students` | Fetch all students (supports `?search=&branch=`) |
| `GET` | `/api/students/:id` | Fetch a single student by ID |
| `POST` | `/api/students` | Add a new student (validates & rejects duplicate ID with `409`) |
| `PUT` | `/api/students/:id` | Update an existing student record |
| `DELETE` | `/api/students/:id` | Delete a student record |

**Sample `POST /api/students` Body:**
```json
{
  "id": 108,
  "name": "Rahul Sharma",
  "email": "rahul@gmail.com",
  "branch": "CSE",
  "semester": 3,
  "mobile": "9876543210"
}
```

---

## Verification Checklist
- Add valid student → `201 Created`, appears in table immediately
- Add duplicate Student ID → `409 Conflict` with error banner
- Submit empty/invalid form → client & server validation messages shown
- Search by ID or Name (case-insensitive) → matching records shown or `"No student found"`
- Filter by branch (`CSE`, `CS`, `IT`, `ECE`) → filtered table + pagination reset
- Edit student → form pre-fills, `PUT` updates record immediately
- Click student name / **View** → opens `/students/:id` details page
- Delete student → confirmation prompt + `DELETE` removes record
