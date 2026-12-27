# HRMS REST API Documentation

**Base URL:** `http://localhost:5000/api`  
**Authentication:** Pass JWT token in header for all protected endpoints:
```http
Authorization: Bearer <your_jwt_token>
```

---

## Health Check
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Returns API status & timestamp |

---

## 1. Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register new employee account + linked Employee record |
| `POST` | `/auth/login` | Public | Authenticate user and receive JWT + user profile |
| `GET` | `/auth/me` | Protected | Fetch authenticated user profile |
| `PUT` | `/auth/profile` | Protected | Update own personal details (name, phone, address, DOB, gender) |
| `PUT` | `/auth/change-password` | Protected | Update password with current password verification |
| `POST` | `/auth/forgot-password` | Public | Generate hashed 30-min password reset token |
| `POST` | `/auth/reset-password/:token` | Public | Reset password using valid reset token |

**Sample Login Request:**
```json
{
  "email": "admin@hrms.com",
  "password": "Password@123"
}
```

---

## 2. Employees (`/api/employees`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/employees` | Admin, Manager | List employees with `?search=&department=&status=&role=` filters |
| `GET` | `/employees/export/csv` | Admin, Manager | Download employee roster as CSV |
| `GET` | `/employees/:id` | Admin, Dept Manager, Self | View employee profile details |
| `POST` | `/employees` | Admin | Add new employee (+ creates login User account) |
| `PUT` | `/employees/:id` | Admin | Update employee details, role, status, or salary structure |
| `DELETE` | `/employees/:id` | Admin | Delete employee and linked user account |

---

## 3. Departments (`/api/departments`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/departments` | Protected | List all departments with employee counts |
| `GET` | `/departments/:id` | Protected | Get department details and assigned employees |
| `POST` | `/departments` | Admin | Create a new department |
| `PUT` | `/departments/:id` | Admin | Update department info or assign manager |
| `DELETE` | `/departments/:id` | Admin | Delete department (unassigns employees safely) |

---

## 4. Attendance (`/api/attendance`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/attendance/checkin` | Protected | Record today's check-in timestamp (`Present` / `Late`) |
| `POST` | `/attendance/checkout` | Protected | Record check-out and auto-calculate working hours |
| `GET` | `/attendance/today` | Protected | Fetch logged-in user's attendance for today |
| `GET` | `/attendance` | Protected | Fetch history (`?month=&year=&status=&employeeId=&scope=me`) |
| `GET` | `/attendance/report` | Admin, Manager | Monthly attendance summary report per employee |

---

## 5. Leaves (`/api/leaves`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/leaves` | Protected | Role-scoped leave list + caller's leave balances |
| `POST` | `/leaves` | Protected | Apply for `Casual`, `Sick`, or `Earned` leave (validates balance) |
| `PUT` | `/leaves/:id/status` | Admin, Manager | Approve or reject leave (auto-deducts balance & notifies employee) |
| `DELETE` | `/leaves/:id` | Owner, Admin | Cancel a pending leave request |

---

## 6. Payroll (`/api/payroll`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/payroll` | Protected | Admin sees all slips; Managers/Employees see own slips |
| `POST` | `/payroll/generate` | Admin | Generate monthly slip for one employee |
| `POST` | `/payroll/bulk-generate` | Admin | Generate monthly slips for all active employees |
| `PUT` | `/payroll/:id/status` | Admin | Mark slip as `Paid` or `Pending` (notifies employee) |
| `GET` | `/payroll/:id/payslip` | Admin, Owner | Stream downloadable **PDF Salary Slip** |
| `DELETE` | `/payroll/:id` | Admin | Delete payroll record |

---

## 7. Dashboard & Notifications
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/dashboard/stats` | Protected | Role-tailored KPI metrics and Chart.js dataset series |
| `GET` | `/notifications` | Protected | Get recent notifications & unread count |
| `PUT` | `/notifications/:id/read` | Protected | Mark single notification as read |
| `PUT` | `/notifications/read-all` | Protected | Mark all notifications as read |

---

## Standard Error Response Format
```json
{
  "success": false,
  "message": "Clear human-readable error message"
}
```
Common HTTP Status Codes: `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`.
