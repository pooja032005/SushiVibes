🍣 SushiVibes — Smart Restaurant Reservation & Management System
A full-stack restaurant reservation and management application that combines an immersive Japanese restaurant website with an administrative platform for managing reservations, table allocation, customer relationships, business analytics and reporting.
SushiVibes is a fictional restaurant developed as a portfolio project to demonstrate full-stack development, database design, business automation, REST API development, security and cloud deployment.
🌐 Live Demo
Application	Link
Customer website	Visit SushiVibes
Admin portal	Administrator login
Backend API	Render API
API health check	Check server health
> The application uses free cloud hosting. The backend may take 50 seconds or longer to respond after a period of inactivity. Admin access is restricted; credentials are not published. Please use fictional information when testing reservations.
✨ Features
Customer website
Premium restaurant interface with six animated signature collection themes: Salmon, Emerald, Golden, Midnight, Crimson and Tokyo.
Interactive menu with category filters and dish information.
Restaurant experience and About section.
Responsive layouts for mobile, tablet and desktop.
Online reservation form with input validation, dynamic guest limits, available booking times and advance booking restrictions.
Reservation policies synchronized with restaurant settings.
Administrator portal
Module	Functionality
Dashboard	Reservation statistics, guest counts and recent bookings
Reservations	Review, confirm, reject and cancel reservation requests
Smart table allocation	Assign the smallest suitable available table based on party size and dining duration
Restaurant floor plan	View table availability, occupancy and booking details for selected dates and times
Analytics	Monitor reservation trends, guest activity and operational performance
Business insights	Identify booking patterns and support restaurant planning
Customer management	Customer profiles, reservation history, segmentation and repeat-visit metrics
Reports	Filter and preview reports; export PDF and CSV files
Restaurant settings	Configure opening hours, dining duration, booking intervals, guest limits and online booking availability
Account security	Protected administrator login, password changes and invalidation of older authentication tokens
🛠️ Technology Stack
Layer	Technologies
Frontend	HTML5, CSS3, Vanilla JavaScript
Backend	Node.js, Express.js
Database	MongoDB Atlas, Mongoose
Authentication	JSON Web Tokens (JWT), bcryptjs
API security	Helmet, CORS, express-rate-limit
Reporting	PDFKit, @json2csv/plainjs
Development	Visual Studio Code, PowerShell, Nodemon
Version control	Git, GitHub
Deployment	Netlify (frontend), Render (backend), MongoDB Atlas (database)
🏗️ System Architecture
```mermaid
flowchart TD
    A[Customer Website] --> B[Netlify Frontend]
    C[Admin Portal] --> B
    B -->|HTTPS REST API| D[Render Express Backend]
    D --> E[Authentication and Validation]
    E --> F[Reservation and Business Services]
    F --> G[(MongoDB Atlas)]
    F --> H[PDF and CSV Reports]
    H --> C
```
The frontend automatically selects the local or production API URL based on its hostname. Development and deployed demo data are maintained in separate databases.
📅 Reservation Workflow
```mermaid
flowchart TD
    A[Customer submits reservation] --> B[Validate booking policy and inputs]
    B --> C[Pending reservation]
    C --> D{Admin decision}
    D -->|Reject| E[Rejected]
    D -->|Confirm| F{Suitable table available?}
    F -->|No| G[Remain pending]
    F -->|Yes| H[Allocate table and reserve time slots]
    H --> I[Confirmed]
    I -->|Cancel| J[Cancelled and slots released]
```
Smart Table Allocation
The allocation service considers guest count, table capacity, active table status, reservation date, time and dining duration. Occupancy is tracked in 15-minute blocks. MongoDB transactions and a unique compound index on table and slot start help prevent conflicting bookings during concurrent confirmation requests.
The default restaurant layout contains 12 tables with 54 seats:
Dining section	Tables	Seats per table	Total seats
Couple Dining	4	2	8
Family Dining	4	4	16
Group Dining	1	6	6
Premium Dining	3	8	24
Total	12		54
📂 Project Structure
```text
SushiVibes/
├── frontend/
│   ├── index.html
│   ├── styles.css
│   ├── config.js
│   ├── data.js
│   ├── app.js
│   ├── reservationSettings.js
│   ├── assets/
│   └── admin/
│       ├── login.html
│       ├── dashboard.html
│       ├── reservations.html
│       ├── tables.html
│       ├── analytics.html
│       ├── customers.html
│       ├── reports.html
│       ├── settings.html
│       ├── admin.css
│       └── JavaScript files for admin pages
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── scripts/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── .gitignore
└── README.md
```
🗄️ Database Design
Collection	Purpose
`reservations`	Customer details, booking dates, party size, status and assigned table
`tables`	Table numbers, capacities, dining sections and active status
`tablebookings`	Individual occupied time blocks associated with reservations
`admins`	Administrator accounts, password hashes and token version
`settings`	Restaurant configuration and booking policies
Customer analytics are derived from reservation records. The production demo database is `sushivibes_demo`; the local development database is `sushivibes`.
🚀 Local Installation
Prerequisites
Node.js (project tested with v24.13.0) and npm
Git
MongoDB Atlas account and a dedicated development database user
VS Code with the Live Server extension, or an equivalent local static server
1. Clone the repository
```bash
git clone https://github.com/pooja032005/SushiVibes.git
cd SushiVibes
```
Repository access is required if it is private.
2. Install backend dependencies
```bash
cd backend
npm ci
```
3. Configure environment variables
Create `backend/.env` using `.env.example` as a reference.
```dotenv
NODE_ENV=development
PORT=5000
MONGO_DB_NAME=sushivibes
MONGO_URI=mongodb+srv://YOUR_USER:YOUR_ENCODED_PASSWORD@YOUR_CLUSTER/?retryWrites=true&w=majority
JWT_SECRET=YOUR_GENERATED_SECRET
ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500
TRUST_PROXY=0
```
Generate a JWT secret locally:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
Replace all placeholders, configure Atlas database permissions and allowlist your development IP address. Never commit `.env`, `.env.demo`, passwords or connection strings.
4. Initialize restaurant tables and administrator
Ensure the environment points to your own development database before running initialization scripts.
```bash
node scripts/seedTables.js
```
Temporarily add these variables to your local `.env`:
```dotenv
ADMIN_USERNAME=your_admin_username
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=YOUR_UNIQUE_STRONG_PASSWORD
```
Create the account:
```bash
node scripts/createAdmin.js
```
Remove the temporary admin credentials from `.env` after creation. Store the password securely. Restaurant settings are initialized by the application when needed.
5. Start the backend
```bash
npm run dev
```
Backend: `http://localhost:5000`
Health check: `http://localhost:5000/api/health`
6. Start the frontend
Open `frontend/index.html` with VS Code Live Server on port 5500. Open the admin login page at the corresponding `/admin/login.html` path under the frontend directory.
No frontend build step is required.
🔌 Selected REST API Endpoints
Method	Endpoint	Access
GET	`/api/health`	Public
GET	`/api/settings/public`	Public
POST	`/api/reservations`	Public
POST	`/api/admin/login`	Public, rate limited
GET	`/api/admin/me`	Admin
GET	`/api/admin/dashboard`	Admin
PUT	`/api/admin/change-password`	Admin
GET	`/api/reservations`	Admin
PATCH	`/api/reservations/:id/status`	Admin
GET	`/api/tables/availability`	Admin
GET	`/api/settings`	Admin
PUT	`/api/settings`	Admin
GET	`/api/reports/reservations`	Admin
GET	`/api/reports/:type`	Admin
Protected endpoints require an `Authorization: Bearer <token>` header. Analytics and customer management are also exposed through dedicated API route groups.
🔐 Security Implementation
JWT-based administrator authentication and protected API routes.
Password hashing with bcrypt and strong password validation.
Token version checks to invalidate previous sessions after password changes.
Restricted CORS origins and HTTP security headers using Helmet.
Rate limiting for general API traffic, reservations, login and password changes.
Server-side input validation, request size limits and centralized error handling.
Database access restrictions and environment-based secret management.
Transactional table allocation and unique booking-slot indexes.
Separate development and production demo databases.
These measures are intended for a portfolio deployment and do not constitute an independent security audit. In-memory rate limits are not a distributed rate-limiting solution.
🧪 Testing
The project includes automated backend checks and manual browser testing.
Test script	Purpose
`checkSyntax.js`	Backend JavaScript syntax checks
`checkEnvironment.js`	Local environment configuration checks
`testSecurityHeaders.js`	HTTP security header verification
`testErrorHandling.js`	API error response verification
`testValidation.js`	Invalid reservation input rejection
`testRateLimiting.js`	Reservation request throttling
`testConcurrentBookings.js`	Concurrent reservation confirmation and table allocation
`verifyTableBookings.js`	Booking slot creation and release verification
Run tests against a dedicated development or test database, not a live customer database. Some scripts require a running backend, administrator token or fresh rate-limit counters and may create test records.
Reported development results include 20 invalid-input cases rejected and a concurrent booking scenario in which three eligible tables were allocated uniquely while the fourth confirmation was rejected. Live customer and administrator workflows were manually tested by the developer.
☁️ Cloud Deployment
Service	Configuration
Netlify	Publish directory: `frontend`; no build command required
Render	Root directory: `backend`; build: `npm ci --omit=dev`; start: `npm start`
MongoDB Atlas	Dedicated demo database and restricted database access
The Render health check path is `/api/health`. Production environment variables are configured on Render, including the MongoDB connection string, JWT secret and allowed Netlify origin. Configure trusted proxy settings according to the actual hosting topology before relying on client-IP rate limits.
🔮 Future Enhancements
Email and SMS reservation notifications.
Customer accounts and self-service reservation management.
Waiting list and reservation reminders.
Online ordering and payment integration.
Image and video optimization for improved loading performance.
Distributed rate limiting and expanded automated integration tests.
👩‍💻 Developer
Pooja T J — MCA student and full-stack project developer.
GitHub: @pooja032005
📌 Project Notice
SushiVibes is a fictional restaurant and educational portfolio application, not a commercial restaurant booking service. The deployed site is intended for demonstration using synthetic data. No open-source license is declared in this README.
---
Built with a focus on user experience, secure backend development and practical restaurant business automation.
