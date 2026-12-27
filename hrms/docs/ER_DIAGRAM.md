# Database Schema & ER Diagram

The HRMS backend uses **MongoDB** with **Mongoose** schemas across **7 collections**.

## Entity-Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o| EMPLOYEES : "has profile"
    EMPLOYEES }o--o| DEPARTMENTS : "belongs to"
    DEPARTMENTS }o--o| EMPLOYEES : "managed by"
    EMPLOYEES }o--o| EMPLOYEES : "reports to"
    EMPLOYEES ||--o{ ATTENDANCE : "logs"
    EMPLOYEES ||--o{ LEAVES : "requests"
    USERS ||--o{ LEAVES : "reviews"
    EMPLOYEES ||--o{ PAYROLL : "receives"
    USERS ||--o{ PAYROLL : "generates"
    USERS ||--o{ NOTIFICATIONS : "receives"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hashed"
        string role "admin | manager | employee"
        string status "Active | Inactive"
        ObjectId employee FK
        string resetPasswordToken
        date resetPasswordExpires
        date lastLogin
    }

    EMPLOYEES {
        ObjectId _id PK
        string employeeId UK
        ObjectId user FK
        string name
        string email UK
        string phone
        ObjectId department FK
        ObjectId manager FK
        string designation
        string employmentType
        date joiningDate
        object salaryStructure
        object leaveBalance
        string status "Active | Inactive"
    }

    DEPARTMENTS {
        ObjectId _id PK
        string name UK
        string code UK
        string description
        ObjectId manager FK
        number budget
    }

    ATTENDANCE {
        ObjectId _id PK
        ObjectId employee FK
        string date "YYYY-MM-DD"
        date checkIn
        date checkOut
        number workingHours
        string status "Present | Late | Half Day | Absent | On Leave"
    }

    LEAVES {
        ObjectId _id PK
        ObjectId employee FK
        string leaveType "Casual | Sick | Earned"
        date startDate
        date endDate
        number days
        string reason
        string status "Pending | Approved | Rejected"
        ObjectId reviewedBy FK
        date reviewedAt
        string reviewerComment
    }

    PAYROLL {
        ObjectId _id PK
        ObjectId employee FK
        number month "1-12"
        number year
        string payPeriod
        object earnings "basic, hra, allowances, bonus"
        object deductions "pf, tax, other"
        number grossEarnings
        number totalDeductions
        number netPay
        number workingDays
        number presentDays
        string status "Pending | Paid"
        date paymentDate
        ObjectId generatedBy FK
    }

    NOTIFICATIONS {
        ObjectId _id PK
        ObjectId recipient FK
        string title
        string message
        string type "info | success | warning | error"
        string link
        boolean read
    }
```

## Key Indexes & Constraints

| Collection | Index / Constraint | Purpose |
|---|---|---|
| `users` | `email` unique | Prevent duplicate login accounts |
| `employees` | `employeeId` unique, `email` unique | Ensure unique staff identifiers |
| `departments` | `name` unique, `code` unique | Avoid duplicate departments |
| `attendances` | `{ employee: 1, date: 1 }` unique | Strictly one attendance record per employee per day |
| `payrolls` | `{ employee: 1, month: 1, year: 1 }` unique | Prevent duplicate salary slips for the same pay period |
| `notifications` | `{ recipient: 1 }` | Fast unread bell queries |
