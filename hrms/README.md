# HRMS Workspace — Human Resource Management System

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) Human Resource Management System built for centralized employee management, departments, daily attendance tracking, leave approvals, payroll processing with **PDF salary slip generation**, role-based dashboards, **Chart.js analytics**, and in-app notifications.

![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-38B2AC?style=flat-square&logo=tailwindcss&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT_%2B_bcrypt-blue?style=flat-square)

---

## Features & Functional Modules

### Role-Based Access Control (RBAC)
| Role | Access Scope |
|---|---|
| **Admin / HR** | Full CRUD for employees, departments, payroll, bulk payroll runs, attendance reports, leave approvals, and org-wide analytics. |
| **Manager** | View department team directory, team attendance & monthly report, approve/reject team leave requests, manage own profile/attendance/leaves/payslips. |
| **Employee** | Check in/out daily, view attendance history, apply for leaves & track balances, download personal PDF salary slips, update own profile & password. |

### 7 Core Modules + Bonus Features
1. **Authentication & Authorization** — JWT auth, bcryptjs password hashing, protected routes, role-aware sidebar, change password, and **Forgot/Reset Password** flow *(bonus)*.
2. **Employee Management** — Full CRUD, live search & filters (department, status), detailed profile modal, active/inactive status, salary structure, and **CSV/Excel-ready export** *(bonus)*.
3. **Department Management** — Create/update/delete departments, assign managers, budget tracking, and department-wise employee roster view.
4. **Attendance Management** — One-click check-in & check-out, auto-calculated working hours, status tagging (`Present`, `Late`, `Half Day`), history filters, and monthly attendance report with CSV export.
5. **Leave Management** — Apply for `Casual`, `Sick`, or `Earned` leave, automatic balance verification & deduction on approval, reviewer comments, and request cancellation.
6. **Payroll Management** — Earnings & deductions breakdown, individual and bulk monthly payroll runs, payment status tracking (`Pending` / `Paid`), and **PDF Salary Slip download** via PDFKit *(bonus)*.
7. **Dashboard, Analytics & Notifications** — Role-tailored KPI cards, **interactive Chart.js visualizations** *(bonus)* (7-day attendance bar chart, department distribution doughnut, monthly payroll line chart), and **database-backed in-app notifications bell**.

---

## Tech Stack

- **Frontend (`client/`):** React 19, Vite 6, React Router 7, Axios, Tailwind CSS v4, Chart.js (`react-chartjs-2`), Lucide Icons, React Hot Toast
- **Backend (`server/`):** Node.js, Express 5, Mongoose 9, MongoDB, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, Helmet, CORS, Morgan, PDFKit

---

## Project Structure

```text
hrms/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/axios.js        # Axios instance with JWT interceptors
│   │   ├── components/         # Layout, NotificationBell, Modal, StatCard, StatusBadge
│   │   ├── context/            # AuthContext (session, login/register/logout)
│   │   ├── pages/              # Dashboard, Employees, Departments, Attendance, Leaves, Payroll, Profile, Auth
│   │   └── utils/format.js     # INR currency, date/time, initials helpers
│   ├── .env.example
│   ├── vercel.json             # SPA routing config for Vercel
│   └── vite.config.js
├── server/                     # Node.js + Express REST API
│   ├── src/
│   │   ├── config/db.js        # MongoDB connection
│   │   ├── controllers/        # Business logic per module
│   │   ├── middleware/         # auth (protect/authorize), errorHandler, validate
│   │   ├── models/             # User, Employee, Department, Attendance, Leave, Payroll, Notification
│   │   ├── routes/             # REST API routers
│   │   ├── utils/              # JWT helper, PDF generator, date helpers, notifications
│   │   ├── app.js              # Express app setup
│   │   └── seed.js             # Demo dataset seeder
│   ├── .env.example
│   └── server.js               # Server entry point
├── docs/
│   ├── API_DOCUMENTATION.md    # Complete REST API reference
│   ├── ER_DIAGRAM.md           # Mermaid ER diagram & Mongoose schemas
│   └── DEPLOYMENT.md           # MongoDB Atlas + Render + Vercel guide
├── .gitignore
├── LICENSE
└── README.md
```

---

## Getting Started (Local Setup)

### Prerequisites
- **Node.js** v18+ (tested on Node v24)
- **MongoDB** (local MongoDB Community Server or free **MongoDB Atlas** cluster)

### 1. Clone the repository
```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd hrms
```

### 2. Configure & start the Backend
```bash
cd server
npm install
cp .env.example .env    # On Windows PowerShell: Copy-Item .env.example .env
```
Edit `server/.env` and set your `MONGODB_URI` and a strong `JWT_SECRET`.

Seed realistic demo data (recommended for first run):
```bash
npm run seed
```

Start the API server:
```bash
npm run dev
# Runs on http://localhost:5000
```

### 3. Configure & start the Frontend
Open a second terminal:
```bash
cd client
npm install
cp .env.example .env    # On Windows PowerShell: Copy-Item .env.example .env
npm run dev
# Runs on http://localhost:5173
```

---

## Seeded Demo Credentials

After running `npm run seed` in `server/`:

| Role | Email | Password |
|---|---|---|
| **Admin / HR** | `admin@hrms.com` | `Password@123` |
| **Manager** | `manager@hrms.com` | `Password@123` |
| **Employee** | `employee@hrms.com` | `Password@123` |

*(The login screen also includes one-click demo buttons to autofill these credentials.)*

---

## Documentation

- [ER Diagram & Database Schema](docs/ER_DIAGRAM.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [Deployment Guide (Atlas + Render + Vercel)](docs/DEPLOYMENT.md)

---

## Screenshots

> Add screenshots of your running application inside `docs/screenshots/` and link them below before submission:
> - `Login Page` — `docs/screenshots/login.png`
> - `Admin Dashboard & Charts` — `docs/screenshots/dashboard.png`
> - `Employee Management` — `docs/screenshots/employees.png`
> - `Attendance & Leaves` — `docs/screenshots/attendance.png`
> - `Payroll & PDF Salary Slip` — `docs/screenshots/payroll.png`

---

## License

This project is licensed under the [MIT License](LICENSE).
