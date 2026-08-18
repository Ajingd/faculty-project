# Faculty Performance Appraisal System (FPAS)

A complete web application for managing faculty performance appraisals with multi-role access control, approval workflows, and analytics.

## Tech Stack
- **Frontend**: React.js + Tailwind CSS (CDN-based for easy XAMPP deployment)
- **Backend**: PHP (Custom MVC with REST API)
- **Database**: MySQL
- **Auth**: JWT + bcrypt

## Setup Instructions

### 1. Prerequisites
- XAMPP installed (Apache + MySQL)
- PHP 8.0+ (included with XAMPP)

### 2. Database Setup
1. Start Apache and MySQL from XAMPP Control Panel
2. Open phpMyAdmin: http://localhost/phpmyadmin
3. Create a new database or import: `database/schema.sql`

### 3. Access the Application
- **Main URL**: http://localhost/faculty%20project/
- **API Base**: http://localhost/faculty%20project/backend

### 4. Default Login Credentials

| Role | Employee ID | Password |
|------|-------------|----------|
| Admin | ADMIN001 | admin123 |
| Faculty | FAC001 | faculty123 |
| HOD | FAC002 | faculty123 |
| IQAC | FAC004 | faculty123 |
| Dean | FAC005 | faculty123 |
| Principal | FAC006 | faculty123 |

## Features

### Multi-Role Access
- Faculty, HOD, IQAC, Dean, Principal, Admin

### Approval Workflow
Faculty → HOD → IQAC → Dean → Principal

### Appraisal Sections (A-G)
- **A**: Administrative Responsibilities (Max: 15)
- **B**: Professional Development (Max: 10)
- **C**: Academic Achievement (Max: 25)
- **D**: Research & Innovation (Max: 20)
- **E**: Funded Projects/Consultancy (Max: 10)
- **F**: Student Development (Max: 10)
- **G**: Perception/Society Connect (Max: 10)

### Smart Features
- Auto-scoring engine
- Draft auto-save
- Role-based dashboards
- Analytics & leaderboard
- Report generation
- File upload system

## Project Structure
```
faculty project/
├── index.html              # Main frontend (React CDN)
├── index.php               # Router (frontend + API)
├── setup.bat               # Setup script
├── database/
│   └── schema.sql          # Database schema
├── backend/
│   ├── index.php           # API entry point
│   ├── config/
│   │   └── database.php    # DB connection
│   ├── core/
│   │   ├── JWT.php         # JWT handling
│   │   ├── Router.php      # API router
│   │   └── Controller.php  # Base controller
│   ├── middleware/
│   │   ├── AuthMiddleware.php
│   │   └── RoleMiddleware.php
│   ├── controllers/
│   │   ├── AuthController.php
│   │   ├── StaffController.php
│   │   ├── AppraisalController.php
│   │   ├── ApprovalController.php
│   │   ├── AnalyticsController.php
│   │   └── DocumentController.php
│   └── uploads/            # File uploads
└── frontend/               # React source (npm-based)
    └── src/
```

## API Endpoints

### Auth
- POST /login
- POST /register
- POST /forgot-password
- POST /reset-password

### Staff
- GET /staff/profile
- PUT /staff/update
- GET /staff/list
- POST /staff/create
- PUT /staff/{id}/toggle-active

### Appraisal
- POST /appraisal/save
- POST /appraisal/submit
- GET /appraisal/list
- GET /appraisal/{id}

### Approval
- POST /approval/{id}
- GET /approval/pending

### Analytics
- GET /analytics/dashboard
- GET /analytics/department
- GET /analytics/leaderboard
- GET /analytics/trends

### Reports
- GET /report/{id}/pdf
- GET /report/{id}/certificate

## Troubleshooting

### "Database connection failed"
- Ensure MySQL is running in XAMPP
- Check database name: `fpas_db`
- Verify credentials in `backend/config/database.php`

### "Route not found"
- Ensure Apache is running
- Check URL: http://localhost/faculty%20project/

### CORS errors
- The backend already includes CORS headers
- Ensure you're using the correct base URL

## License
MIT
