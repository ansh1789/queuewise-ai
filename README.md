# QueueWise AI — Smart Queue & Appointment Management System

QueueWise AI is a full-stack **MERN + Socket.IO + Google Gemini AI** platform designed to reduce physical waiting times for service organizations such as hospitals, clinics, banks, government offices, college administration desks, and customer support centers.

---

## Live Demo

- **Frontend (Live App):** [https://queuewise-ai-six.vercel.app](https://queuewise-ai-six.vercel.app)
- **Backend API (Health Check):** [https://queuewise-ai-ajq4.onrender.com/api/health](https://queuewise-ai-ajq4.onrender.com/api/health)
- **Hosted Stack:** Vercel (Frontend) + Render (Backend & Socket.IO) + MongoDB Atlas (Database) + Google Gemini API (`gemini-3.5-flash-lite`)

> **Note:** The backend runs on Render's free tier, so if it has been idle for 15+ minutes, the very first request may take **~30–50 seconds** to wake up. Once awake, all real-time features respond instantly.

### Demo Accounts (Password for all: `Password123!`)
- **Customer:** `ananya@example.com` or `vikram@example.com`
- **Staff:** `priya.staff@queuewise.ai`, `rohan.staff@queuewise.ai`, `neha.staff@queuewise.ai`
- **Admin:** `admin@queuewise.ai`

---

## Key Features

- **Role-Based Access Control (RBAC)**: Separate dashboards and API permissions for **Customer**, **Staff**, and **Administrator** accounts.
- **Multi-Step Appointment Booking**: Select a service, date, and real-time available time slot with double-booking prevention and daily capacity enforcement.
- **Concurrency-Safe Digital Tokens**: Atomic MongoDB counters generate unique sequential tokens per service and date (e.g., `QW-001`, `QW-002`). Partial unique indexes guarantee at most **one** active `SERVING` token per queue.
- **Real-Time Queue Tracking (Socket.IO)**: Live updates broadcast currently serving tokens, queue positions, and wait estimates across authenticated rooms without refreshing. Customer PII is strictly excluded from public queue rooms.
- **Deterministic Waiting-Time Engine**: Calculated on the backend using remaining service duration, queue length, and blended historical completed durations (never guessed by Gemini).
- **Google Gemini AI Integration (`@google/genai`)**:
  - **QueueWise AI Assistant**: Answers user questions grounded only in active services and that user's own appointments/tokens.
  - **Smart Slot Suggestions**: Recommends least-busy slots strictly chosen and validated against real available database slots.
  - **Admin Queue Insights**: Generates operational insights and staffing recommendations from anonymized MongoDB aggregations.
  - Graceful fallback when `GEMINI_API_KEY` is unavailable or rate-limited.
- **In-App Notifications**: MongoDB-backed notification center delivered live over Socket.IO for bookings, cancellations, reschedules, turn-approaching alerts, and token calls.
- **Admin Analytics & Reports**: Recharts visualizations for daily trends, service distribution, actual vs configured duration, peak-hour load, and status breakdowns with date-range filtering.

---

## Architecture Overview

```text
React Frontend (Vite + Tailwind + Recharts)
        │  ▲
  Axios │  │ Socket.IO Client (authenticated rooms)
        ▼  │
Express Backend (Node.js + REST API + RBAC + Validators)
   ├── Controllers (thin HTTP layer)
   ├── Services (business logic, wait-time engine, queue ops, Gemini AI)
   ├── Socket.IO Server (user rooms, public queue rooms, staff rooms)
   └── Mongoose Models (User, Service, Appointment, QueueToken, QueueCounter, Notification)
        │
        ▼
MongoDB (Local or MongoDB Atlas)
```

---

## Folder Structure

```text
QUEUE-WISE/
├── client/                  # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── components/common/
│   │   ├── context/         # AuthContext, SocketContext, NotificationContext
│   │   ├── pages/
│   │   │   ├── auth/        # Login, Register
│   │   │   ├── customer/    # Dashboard, Booking, Confirmation, My Appointments, Live Queue, AI Assistant
│   │   │   ├── staff/       # Dashboard, Manage Queue, Current Serving, Appointments, Services
│   │   │   ├── admin/       # Dashboard, Analytics & AI, Queues, Services, Appointments, Staff, Customers
│   │   │   └── common/      # Notifications, Profile
│   │   ├── routes/          # ProtectedRoute RBAC guard
│   │   ├── services/        # Axios instance & Socket.IO client
│   │   └── utils/           # Formatting helpers & status styles
│   ├── .env.example
│   └── package.json
├── server/                  # Node.js + Express + Socket.IO backend
│   ├── config/              # env.js, db.js
│   ├── controllers/
│   ├── middleware/          # auth, errorHandler, rateLimiter, validate
│   ├── models/              # User, Service, Appointment, QueueToken, QueueCounter, Notification
│   ├── routes/
│   ├── services/            # auth, service, appointment, queue, waitTime, notification, analytics, ai
│   ├── sockets/             # Authenticated Socket.IO rooms
│   ├── utils/               # ApiError, asyncHandler, dateUtils, seed.js
│   ├── validators/          # express-validator schemas
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Environment Configuration

### 1. Backend (`server/.env`)

Copy `server/.env.example` to `server/.env` and set your credentials:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/queuewise_ai
JWT_SECRET=replace_with_a_long_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

#### How to obtain credentials:
- **MongoDB Atlas (`MONGO_URI`)**: Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com), add a database user, allow your IP, and copy the connection string (or use a local MongoDB instance at `mongodb://127.0.0.1:27017/queuewise_ai`).
- **JWT Secret (`JWT_SECRET`)**: Generate a strong random string (e.g., `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
- **Google Gemini API Key (`GEMINI_API_KEY`)**: Generate a key in [Google AI Studio](https://aistudio.google.com/app/apikey). Keep it strictly in `server/.env` — never expose it in frontend code.

### 2. Frontend (`client/.env`)

Copy `client/.env.example` to `client/.env` (optional for local dev since Vite proxies `/api` and `/socket.io`):

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## Local Setup & Running

### Prerequisites
- Node.js 18+ (tested on Node v24)
- MongoDB running locally or a MongoDB Atlas URI

### 1. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Seed sample data (optional, recommended for demos)

```bash
cd server
npm run seed
```

#### Seeded demo accounts (Password for all: `Password123!`)
| Role | Email | Assigned Services / Notes |
| --- | --- | --- |
| **ADMIN** | `admin@queuewise.ai` | Full system access |
| **STAFF** | `priya.staff@queuewise.ai` | General Consultation, Customer Support |
| **STAFF** | `rohan.staff@queuewise.ai` | Document Verification, Banking Services |
| **STAFF** | `neha.staff@queuewise.ai` | Banking Services, College Administration, Customer Support |
| **CUSTOMER** | `ananya@example.com` | Customer portal |
| **CUSTOMER** | `vikram@example.com` | Customer portal |

> Public registration (`/register`) always assigns the `CUSTOMER` role. Staff accounts can only be created by an Administrator.

### 3. Start backend & frontend

Terminal 1 (Backend):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd client
npm run dev
```

Open **http://localhost:5173** in your browser. Backend health check is at **http://localhost:5000/api/health**.

---

## REST API Endpoints

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `CUSTOMER` account |
| `POST` | `/api/auth/login` | Public | Authenticate and set httpOnly JWT cookie + return token |
| `GET` | `/api/auth/me` | Auth | Get current authenticated user |
| `PUT` | `/api/auth/me` | Auth | Update profile (`name`, `phone`) |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |

### Services
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/services` | Public | List active services (supports `search`, `category`, `assigned=me`, `includeInactive=true`) |
| `GET` | `/api/services/:id` | Public | Get service details |
| `GET` | `/api/services/:id/slots?date=YYYY-MM-DD` | Public | Real-time slot availability |
| `POST` | `/api/services` | Admin | Create service |
| `PUT` | `/api/services/:id` | Admin | Update / activate / deactivate service & assigned staff |
| `DELETE` | `/api/services/:id` | Admin | Soft-deactivate service |

### Appointments
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/appointments` | Customer / Admin | Book appointment & atomically generate token |
| `GET` | `/api/appointments/my` | Auth | Current user's appointments & live estimates |
| `GET` | `/api/appointments` | Staff / Admin | List appointments (staff scoped to assigned services) |
| `GET` | `/api/appointments/:id` | Owner / Staff / Admin | Get appointment confirmation & details |
| `PUT` | `/api/appointments/:id/reschedule` | Owner / Admin | Reschedule confirmed appointment |
| `PUT` | `/api/appointments/:id/cancel` | Owner / Admin | Cancel confirmed appointment & release token |

### Queue Management
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/queue/:serviceId?date=YYYY-MM-DD` | Auth | Get live queue (sanitized for customers, detailed for assigned staff/admin) |
| `GET` | `/api/queue/my-token` | Auth | Get active & recent tokens with calculated wait estimates |
| `GET` | `/api/queue/estimate/:tokenId` | Owner / Staff / Admin | Get deterministic wait-time calculation |
| `POST` | `/api/queue/call-next` | Staff / Admin | Atomically call next `WAITING` token |
| `POST` | `/api/queue/complete` | Staff / Admin | Mark `SERVING` token as `COMPLETED` |
| `POST` | `/api/queue/skip` | Staff / Admin | Skip `SERVING` or `WAITING` token |
| `POST` | `/api/queue/recall` | Staff / Admin | Recall `SKIPPED` token or re-announce `SERVING` token |

### Notifications
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/notifications` | Auth | Get notifications & unread count |
| `PUT` | `/api/notifications/:id/read` | Auth | Mark single notification read |
| `PUT` | `/api/notifications/read-all` | Auth | Mark all notifications read |

### AI Integration (Google Gemini)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/ai/chat` | Auth | Chat with QueueWise AI Assistant (scoped to user's own data) |
| `POST` | `/api/ai/suggest-slot` | Auth | Recommend best available slot strictly from real slots |
| `GET` | `/api/ai/admin-insights?range=30d` | Admin | Generate insights from anonymized aggregated metrics |

### Admin
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Admin | Overview KPIs and today's live queues |
| `GET` | `/api/admin/analytics` | Admin | Aggregated chart data (`today`, `7d`, `30d`, `custom`) |
| `GET` | `/api/admin/users` | Admin | Customer/user directory with appointment counts |
| `GET` | `/api/admin/staff` | Admin | Staff directory with assigned services |
| `POST` | `/api/admin/staff` | Admin | Create new staff account |
| `PUT` | `/api/admin/users/:id/status` | Admin | Activate or deactivate user account |

---

## Security Highlights

- Passwords hashed with `bcryptjs` (salt rounds: 10) and excluded from queries by default.
- JWT authentication delivered via `httpOnly` cookie + Bearer header support (in-memory on client, never `localStorage`).
- Public registration hardcodes `role: 'CUSTOMER'`.
- Staff service authorization enforced on both REST endpoints and Socket.IO staff rooms.
- Helmet security headers, strict CORS with credentials, `express-validator` input validation, and rate limiting on auth/API/AI routes.
- Zero Gemini API keys or secrets exposed to the frontend bundle.

---

## License

MIT — Developed as a full-stack MERN & AI engineering project.
