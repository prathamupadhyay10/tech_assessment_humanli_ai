# Helpdesk — Support Ticket Management System

A mini helpdesk where **users raise support tickets** and the **support team (admins) triages,
discusses and resolves them**, with role-based access, an enforced ticket workflow and an
event-driven activity / notification system.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![JWT](https://img.shields.io/badge/Auth-JWT-orange)
![Jest](https://img.shields.io/badge/Tests-Jest%20%2B%20Supertest-C21325?logo=jest&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)

| | Link |
|---|---|
| 🌐 **Live app** | https://tech-assessment-humanli-ai.onrender.com |
| ⚙️ **API health** | https://tech-assessment-humanli-ai.onrender.com/api/v1/health |
| 📘 **API docs** | [docs/API.md](docs/API.md) · [Postman collection](docs/postman_collection.json) |
| 🗄️ **Database design** | [docs/DATABASE.md](docs/DATABASE.md) |

**Demo accounts**

| Role | Email | Password |
|---|---|---|
| Admin (support) | `admin@helpdesk.com` | `Admin@12345` |
| User | `user@helpdesk.com` | `User@12345` |

> Frontend and API are one service on Render's free tier, which sleeps when idle, so the first visit may take ~50 s.

---

## Contents

1. [Requirements checklist](#1-requirements-checklist)
2. [Reviewing in 5 minutes](#2-reviewing-in-5-minutes)
3. [Architecture](#3-architecture)
4. [Event-driven workflow](#4-event-driven-workflow)
5. [Database design](#5-database-design)
6. [API overview](#6-api-overview)
7. [Security](#7-security)
8. [Testing](#8-testing)
9. [Running locally](#9-running-locally)
10. [Environment variables](#10-environment-variables)
11. [Deployment](#11-deployment)
12. [Implementation decisions & trade-offs](#12-implementation-decisions--trade-offs)
13. [Project structure](#13-project-structure)
14. [What I would add next](#14-what-i-would-add-next)

---

## 1. Requirements checklist

Every point from the assignment brief, and where it lives in the code.

### A. User authentication

| Requirement | Status | Implementation |
|---|:-:|---|
| Register & log in | ✅ | `POST /auth/register`, `POST /auth/login` — [auth.service.js](backend/src/services/auth.service.js) |
| Secure JWT authentication | ✅ | Signed tokens with expiry, bcrypt (12 rounds) password hashing — [middlewares/auth.js](backend/src/middlewares/auth.js) |
| Two roles: User & Admin | ✅ | `role` enum on [User.js](backend/src/models/User.js); signup always creates `user`, admins come from the seed script |
| Role-based access | ✅ | `authorize('admin')` on routes + ownership checks in services; frontend route guards — [RouteGuards.jsx](frontend/src/components/RouteGuards.jsx) |

### B. Ticket management (users)

| Requirement | Status | Implementation |
|---|:-:|---|
| Create tickets | ✅ | `POST /tickets` with title, description, category, priority |
| View own tickets | ✅ | `GET /tickets` returns only the caller's tickets for users |
| Edit & delete "where appropriate" | ✅ | Allowed only while the ticket is `open` (once support starts work it's locked) |
| Track status | ✅ | Status badge, activity timeline, notifications on every change |
| Comment on tickets | ✅ | `POST /tickets/:id/comments` |
| Relevant ticket fields | ✅ | `ticketNumber` (TKT-00042), title, description, category, priority, status, assignee, timestamps, `resolvedAt` |

### C. Admin management

| Requirement | Status | Implementation |
|---|:-:|---|
| View all tickets | ✅ | `GET /tickets` returns everything for admins |
| Filter by status & priority | ✅ | Plus category, assignee (`me` / `unassigned`), requester, full-text search |
| Update status & priority | ✅ | `PATCH /tickets/:id/status`, `PATCH /tickets/:id/priority` with an enforced status workflow |
| View details & comments | ✅ | Ticket page with conversation + activity timeline |
| Manage tickets of different users | ✅ | Assign tickets to admins, Users page with per-user ticket counts → filtered ticket list, activate / deactivate users |

### D. Comments

| Requirement | Status | Implementation |
|---|:-:|---|
| Users comment on their tickets | ✅ | Ownership enforced in [comment.service.js](backend/src/services/comment.service.js) |
| Admins respond to any ticket | ✅ | Support replies are highlighted in the thread |
| Linked to ticket and user | ✅ | `Comment { ticket → Ticket, author → User }` |

### 4. Event handling & action management

| Event | Status | Actions triggered |
|---|:-:|---|
| Ticket Created | ✅ | activity log + notify all admins |
| Ticket Updated | ✅ | activity log + notify assignee (or owner if an admin edited) |
| Status Changed | ✅ | activity log + notify owner + email owner |
| Comment Added | ✅ | activity log + notify the other side + email owner when support replies |
| Ticket Resolved | ✅ | notify owner + "resolved" email |
| *Extra:* Priority Changed, Assigned, Deleted | ✅ | activity log + notifications |

Details in [section 4](#4-event-driven-workflow).

### 5. Technical expectations

| Expectation | How it's met |
|---|---|
| Well-structured backend | Routes → middlewares → controllers → **services** → models; business rules live only in services |
| REST API design | Resource URLs, correct verbs & status codes, `/api/v1` versioning, one response envelope, pagination meta |
| Secure authN / authZ | JWT + bcrypt, user re-validated on every request, route-level and resource-level authorization |
| Database design | 6 collections, compound indexes for every hot query, atomic counters — [docs/DATABASE.md](docs/DATABASE.md) |
| Validation & error handling | Joi on body/query/params, central error handler mapping Mongo/JWT errors to clean 4xx responses |
| Access control & data protection | 404 for other users' tickets, password never serialised, NoSQL-injection sanitiser, rate limiting, helmet, CORS whitelist |
| Separation of responsibilities | Side effects (logs, notifications, email) are decoupled from business logic through the event bus |

### 6. Bonus features

| Bonus | Status |
|---|:-:|
| Search & pagination | ✅ |
| Sorting & filtering | ✅ (sort by newest, oldest, activity, priority, title) |
| Dashboard with ticket statistics | ✅ (by status / priority / category, unassigned, assigned to me, avg. resolution time, latest activity) |
| Email notifications | ✅ (Brevo HTTPS API or any SMTP server) |
| API testing & automated tests | ✅ 26 Jest + Supertest tests and a Postman collection with test scripts |
| React frontend | ✅ fully responsive — mobile, tablet and desktop |
| Docker support | ✅ Dockerfiles + `docker compose up` for the whole stack |

### 7. Submission

| Item | Where |
|---|---|
| Source code | this repository |
| README (project, setup, tech, decisions) | this file |
| API documentation / Postman | [docs/API.md](docs/API.md), [docs/postman_collection.json](docs/postman_collection.json) |
| Database design explanation | [docs/DATABASE.md](docs/DATABASE.md) |
| Live deployment | links at the top |

---

## 2. Reviewing in 5 minutes

1. Open the **live app** and log in as the **user** → *New ticket* → submit. You get a readable number like `TKT-00005`.
2. In a private window, log in as the **admin**. The bell shows *"New ticket … raised by Demo User"*.
3. Open the ticket → click **In Progress**. It's auto-assigned to you, and the activity timeline updates.
4. Reply in the conversation, then click **Resolved**.
5. Back in the user window: notification + green "resolved" banner. The ticket can no longer be edited by the user.
6. Try the **filters / search / sort** on the ticket list, and the **dashboard** stats.
7. Resize the browser (or DevTools → device toolbar): sidebar becomes a drawer, the table becomes cards.
8. Import the **Postman collection** → run *Auth → Login as Admin / User* → every other request is ready, including a **Security checks** folder (401, 403, NoSQL injection, role escalation).

---

## 3. Architecture

```mermaid
flowchart LR
    subgraph Client["React SPA (Vite)"]
        UI[Pages & components] --> CTX[AuthContext]
        UI --> AX[Axios client<br/>JWT interceptor]
    end

    AX -- "HTTPS · Bearer JWT" --> MW

    subgraph API["Express API"]
        MW["helmet · CORS · rate limit<br/>sanitize · authenticate<br/>authorize · Joi validate"] --> C[Controllers]
        C --> S[Services<br/>business rules]
        S -- publish --> BUS((Event bus))
        BUS --> L1[Activity log listener]
        BUS --> L2[Notification listener]
        BUS --> L3[Email listener]
        ERR[Central error handler]
    end

    S --> DB[(MongoDB)]
    L1 --> DB
    L2 --> DB
    L3 --> MAIL[Brevo API / SMTP]
```

**Request lifecycle** — e.g. `PATCH /api/v1/tickets/:id/status`

1. `helmet`, `cors`, JSON body (20 kb limit), `sanitize` (strips `$`/`.` keys), rate limiter
2. `authenticate` — verifies the JWT, **re-loads the user** (blocked if deactivated or the password changed after the token was issued)
3. `authorize('admin')` — role check
4. `validate(schema)` — Joi validates params + body, strips unknown fields
5. Controller → `ticketService.changeStatus()` → checks the allowed transition → saves → publishes events
6. Listeners run asynchronously; the response is `{ success, message, data }`
7. Any thrown error ends up in one error handler that returns a consistent `{ success: false, message, errors? }`

**One deployment** — in production the same Express service also serves the built React app
(`frontend/dist`): `/api/*` goes to the API, every other path returns `index.html` so React Router
can handle it. One URL, one deploy, and the browser talks to the API **same-origin**, so no CORS
configuration is needed. The frontend can still be hosted separately by setting `VITE_API_URL`
and `CORS_ORIGINS`.

---

## 4. Event-driven workflow

Services announce **what happened**; they don't know or care **who reacts**.

```mermaid
sequenceDiagram
    participant Admin
    participant API as Ticket service
    participant Bus as Event bus
    participant Log as Activity listener
    participant Notif as Notification listener
    participant Mail as Email listener

    Admin->>API: PATCH /tickets/:id/status { resolved }
    API->>API: validate transition, save
    API-->>Bus: ticket.status_changed
    API-->>Bus: ticket.resolved
    API->>Admin: 200 OK (doesn't wait for listeners)
    Bus->>Log: write "changed status In Progress → Resolved"
    Bus->>Notif: notify ticket owner
    Bus->>Mail: send "your ticket is resolved"
```

| Event | Activity log | In-app notification | Email |
|---|:-:|---|---|
| `ticket.created` | ✓ | all admins | – |
| `ticket.updated` | ✓ | assignee, or owner if an admin edited | – |
| `ticket.status_changed` | ✓ | owner | owner |
| `ticket.resolved` | (covered by status change) | owner | owner |
| `ticket.priority_changed` | ✓ | owner | – |
| `ticket.assigned` | ✓ | new assignee | – |
| `comment.added` | ✓ | owner if support replied, otherwise assignee / all admins | owner, when support replies |
| `ticket.deleted` | ✓ | – | – |

Design points:

- **Decoupled** — adding Slack or SMS alerts means one new listener file; ticket code stays untouched.
- **Failure-isolated** — each listener runs in its own `try/catch`. If the mail provider is down, the user's request still succeeds and the failure is logged.
- **Non-blocking** — listeners run after the response is on its way.
- **Nobody is notified about their own action.**
- **Testable & shutdown-safe** — `bus.flush()` waits for pending listeners (used by tests and on `SIGTERM`).
- **Scaling path** — it's an in-process `EventEmitter`, which is right for a single instance. Swapping [`eventBus.js`](backend/src/events/eventBus.js) for Redis Pub/Sub or a queue (BullMQ / RabbitMQ) would not require touching any service.

Code: [`backend/src/events/`](backend/src/events)

---

## 5. Database design

MongoDB with Mongoose. Full explanation, index list and workflow rules: **[docs/DATABASE.md](docs/DATABASE.md)**.

```mermaid
erDiagram
    USER ||--o{ TICKET : "raises (createdBy)"
    USER ||--o{ TICKET : "works on (assignedTo)"
    TICKET ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    TICKET ||--o{ ACTIVITY_LOG : records
    USER ||--o{ ACTIVITY_LOG : performs
    USER ||--o{ NOTIFICATION : receives
    TICKET ||--o{ NOTIFICATION : about

    USER {
        string name
        string email UK
        string password "bcrypt, never returned"
        string role "user or admin"
        bool isActive
    }
    TICKET {
        string ticketNumber UK "TKT-00042"
        string title
        string description
        string category
        string priority
        number priorityWeight "for correct sorting"
        string status
        ObjectId createdBy FK
        ObjectId assignedTo FK
        number commentCount
        date resolvedAt
    }
    COMMENT {
        ObjectId ticket FK
        ObjectId author FK
        string message
    }
    ACTIVITY_LOG {
        ObjectId ticket FK
        string ticketNumber
        ObjectId actor FK
        string action
        string message
    }
    NOTIFICATION {
        ObjectId recipient FK
        ObjectId ticket FK
        string type
        bool isRead
    }
```

**Ticket status workflow** (enforced on the server; the UI only offers valid moves)

```mermaid
stateDiagram-v2
    [*] --> open
    open --> in_progress
    open --> resolved
    open --> closed
    in_progress --> open
    in_progress --> resolved
    in_progress --> closed
    resolved --> in_progress : reopen
    resolved --> closed
    closed --> open : reopen
```

---

## 6. API overview

Base URL `/api/v1` · Auth header `Authorization: Bearer <token>` · Full reference: **[docs/API.md](docs/API.md)**

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | public | API + DB status |
| POST | `/auth/register` · `/auth/login` | public | get a JWT |
| GET / PATCH | `/auth/me` | logged in | profile |
| PATCH | `/auth/change-password` | logged in | rotates the token |
| GET / POST | `/tickets` | logged in | list (filter, search, sort, paginate) / create |
| GET / PATCH / DELETE | `/tickets/:id` | owner or admin | details / edit / delete |
| PATCH | `/tickets/:id/status` · `/priority` · `/assign` | admin | workflow |
| GET / POST | `/tickets/:id/comments` | owner or admin | conversation |
| GET | `/tickets/:id/activity` | owner or admin | event timeline |
| GET | `/dashboard/stats` | logged in | role-aware statistics |
| GET / PATCH | `/notifications` · `/:id/read` · `/read-all` | logged in | in-app notifications |
| GET / PATCH | `/users` · `/users/:id/status` | admin | user management |

```http
GET /api/v1/tickets?status=open&priority=urgent&search=invoice&sortBy=priority&order=desc&page=1&limit=10
```

```json
{
  "success": true,
  "data": [ { "ticketNumber": "TKT-00012", "title": "Cannot download invoice", "status": "open", "priority": "urgent" } ],
  "meta": { "total": 1, "page": 1, "limit": 10, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false }
}
```

---

## 7. Security

| Threat | Mitigation |
|---|---|
| Password leaks | bcrypt (12 rounds); `select: false` + `toJSON` transform so the hash is never serialised |
| Stolen / stale tokens | expiring JWT; user re-loaded on every request; tokens issued before a password change are rejected; deactivated users are locked out immediately |
| Privilege escalation | role is never read from the request (`{ "role": "admin" }` on signup is stripped); admin routes behind `authorize('admin')` |
| Broken object-level access (IDOR) | ownership checked in the service layer; other users' tickets return **404**, so ids can't be probed |
| Account enumeration | identical error for unknown email and wrong password |
| NoSQL injection | Joi type validation + sanitiser that removes `$`/`.` keys (e.g. `{ "email": { "$ne": null } }` → 400) |
| ReDoS / broken regex in search | user input is escaped before building the search RegExp |
| Brute force & abuse | global rate limit + stricter limit on login/register; `trust proxy` so limits use the real client IP |
| Mass assignment | `stripUnknown` — clients can't set `status`, `createdBy`, `ticketNumber`… |
| Common web attacks | `helmet` headers, CORS whitelist, 20 kb body limit, `x-powered-by` disabled |
| Information disclosure | central error handler hides stack traces and internal messages in production |
| Secrets in git | `.env` ignored; app refuses to boot without required variables; `JWT_SECRET` ≥ 32 chars enforced in production; tests never read the local `.env` |

---

## 8. Testing

```bash
cd backend
npm test               # 26 tests
npm run test:coverage
```

Integration tests hit the real Express app over HTTP (Supertest) against a throwaway **in-memory MongoDB**, so there's no mocking and no database setup.

| Suite | What it proves |
|---|---|
| `auth.test.js` (10) | register / login, duplicate email → 409, validation errors, `role: "admin"` on signup is ignored, wrong password → 401, NoSQL injection → 400, missing / forged token → 401 |
| `ticket.test.js` (13) | ticket numbers, users can't see others' tickets (404), user vs admin listing, invalid id → 400, only admins change status (403), auto-assign on pickup, invalid transitions → 400, filtering, owner edit rules, delete, comment permissions, events write activity logs and notifications |
| `mail.test.js` (3) | sender parsing, email skipped cleanly when no provider is configured |

The [Postman collection](docs/postman_collection.json) has a test script on most requests, plus a **Security checks** folder.

---

## 9. Running locally

**Prerequisites:** Node.js 18+, and MongoDB (local, Docker or a free Atlas cluster).

```bash
# 1. API
cd backend
cp .env.example .env        # set MONGODB_URI and JWT_SECRET
npm install
npm run seed:demo           # admin + demo user + sample tickets   (npm run seed → admin only)
npm run dev                 # http://localhost:5000/api/v1/health

# 2. Web app (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173  (Vite proxies /api to :5000, no .env needed)
```

**Production build locally** (exactly what Render runs — one server for API + app):

```bash
npm run build               # from the repo root: installs both parts, builds the React app
npm start                   # http://localhost:5000
```

Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

**With Docker** (MongoDB + API + web):

```bash
cp backend/.env.example backend/.env      # set JWT_SECRET
docker compose up --build
docker compose exec api npm run seed:demo
# web → http://localhost:3000   api → http://localhost:5000
```

---

## 10. Environment variables

### `backend/.env`

| Variable | Required | Default | Notes |
|---|:-:|---|---|
| `NODE_ENV` | | `development` | `production` hides error details |
| `PORT` | | `5000` | |
| `MONGODB_URI` | ✅ | | MongoDB connection string |
| `DNS_SERVERS` | | | e.g. `8.8.8.8,1.1.1.1` — only if Atlas fails locally with `querySrv ECONNREFUSED` (ISP DNS can't resolve `mongodb+srv` records) |
| `JWT_SECRET` | ✅ | | ≥ 32 characters in production |
| `JWT_EXPIRES_IN` | | `1d` | |
| `BCRYPT_SALT_ROUNDS` | | `12` | |
| `CORS_ORIGINS` | | `http://localhost:5173` | only needed if the frontend is on a different domain |
| `CLIENT_URL` | | `RENDER_EXTERNAL_URL`, else `http://localhost:5173` | used for links in emails |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_MAX` | | `900000` / `300` / `20` | |
| `MAIL_PROVIDER` | | auto | `brevo` or `smtp`; emails are off when nothing is configured |
| `BREVO_API_KEY` | | | for `brevo` (HTTPS, works on hosts that block SMTP) |
| `SMTP_HOST` `SMTP_PORT` `SMTP_SECURE` `SMTP_USER` `SMTP_PASS` | | | for `smtp`, e.g. Gmail + App Password |
| `MAIL_FROM` | | | `"Helpdesk Support <you@example.com>"` |
| `SEED_ADMIN_NAME` / `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | | see `.env.example` | used by `npm run seed` |

### `frontend/.env`

| Variable | Notes |
|---|---|
| `VITE_API_URL` | optional — defaults to same-origin `/api/v1`; set it only when the frontend is hosted on another domain |

---

## 11. Deployment

| Part | Platform | Settings |
|---|---|---|
| App + API | Render web service (free) | runtime Node · root directory *(blank)* · build `npm run build` · start `npm start` · health check `/api/v1/health` · blueprint in [render.yaml](render.yaml) |
| Database | MongoDB Atlas (M0 free) | Network access `0.0.0.0/0` (Render has no fixed IPs) |
| Email | Brevo transactional API | Render's free tier blocks outbound SMTP ports, so production email goes over HTTPS |

Environment variables on Render: `NODE_ENV=production`, `NODE_VERSION=20`, `MONGODB_URI`, `JWT_SECRET`,
`JWT_EXPIRES_IN` (+ the optional mail variables). No CORS or client URL settings are needed, because
the app and the API share one origin and Render provides `RENDER_EXTERNAL_URL` for email links.

After the first deploy, seed the production database once from your machine (`MONGODB_URI` pointing at Atlas, then `npm run seed:demo` in `backend/`).

---

## 12. Implementation decisions & trade-offs

| Decision | Why | Trade-off / alternative |
|---|---|---|
| **Service layer** holds all business rules | each rule exists in exactly one place; controllers stay thin and easy to read | a little more boilerplate |
| **Event bus** for side effects | keeps ticket logic clean; listeners are independent and can fail safely | in-process only, so it would move to Redis / a queue when scaling horizontally |
| **MongoDB** | tickets are natural documents; aggregation pipeline for dashboard stats; flexible schema for future fields | no foreign keys, so cascades (ticket → comments, notifications) are handled in code |
| **Comments in their own collection** | ticket lists stay light; a long thread can't hit the 16 MB document limit | one extra query on the ticket page |
| **Readable ticket numbers** via an atomic counter | support staff need an id they can read out on a call; `$inc` + upsert is race-free | one extra tiny collection |
| **`priorityWeight` field** | sorting the string would give *high → low → medium → urgent* | denormalised field kept in sync by a save hook |
| **404 instead of 403** for other users' tickets | doesn't reveal which ids exist | slightly less explicit error for the client |
| **Owners can edit only `open` tickets** | once support is working on it, changes go through comments, not silent edits | admins can still edit anything |
| **Auto-assign on "In Progress"** | the admin who picks up a ticket owns it, so nothing is left unowned | can be reassigned manually |
| **JWT in `localStorage` + `Authorization` header** | the API stays usable by any client (Postman, a mobile app, a separately hosted frontend) and bearer tokens are immune to CSRF | XSS exposure, reduced by React escaping, no `dangerouslySetInnerHTML`, helmet and short expiry; next step would be httpOnly refresh-token cookies |
| **Polling notifications (30 s, only while the tab is visible)** | simple, works on free hosting, good enough for a helpdesk | not instant; Socket.IO could subscribe to the same events |
| **One service serves API + React build** | one URL and one deploy, same-origin requests (no CORS), the free tier hosts everything | the frontend sleeps with the API on the free tier; for scale, move `dist/` to a CDN and set `VITE_API_URL` |
| **Brevo API + SMTP fallback** | Render's free tier blocks SMTP ports; HTTPS isn't blocked | depends on a third-party provider |
| **Joi** over express-validator | declarative schemas reused for body, query and params; `stripUnknown` blocks mass assignment | – |
| **Hand-written CSS, no UI kit** | full control over responsive behaviour and a small bundle | more CSS to maintain |
| **Filters stored in the URL** | survive refresh, shareable, dashboard cards deep-link into filtered lists | – |

---

## 13. Project structure

```
.
├── backend
│   ├── server.js                  # boots DB + HTTP server, graceful shutdown
│   ├── scripts/seed.js            # first admin (+ demo data)
│   ├── src
│   │   ├── app.js                 # middleware pipeline, routes, error handler
│   │   ├── config/                # env validation, DB connection, constants
│   │   ├── models/                # User, Ticket, Comment, ActivityLog, Notification, Counter
│   │   ├── validators/            # Joi schemas
│   │   ├── middlewares/           # auth, validate, sanitize, rateLimiter, errorHandler
│   │   ├── routes/                # URL → middleware chain → controller
│   │   ├── controllers/           # thin HTTP layer
│   │   ├── services/              # business logic
│   │   ├── events/                # event bus, event names, listeners/
│   │   └── utils/                 # ApiError, asyncHandler, pagination, logger
│   └── tests/                     # Jest + Supertest
├── frontend
│   └── src
│       ├── api/                   # axios instance + resource clients
│       ├── context/               # auth & toast state
│       ├── components/            # layout, notification bell, ticket form, badges…
│       ├── pages/                 # dashboard, tickets, ticket detail, users, profile…
│       ├── hooks/  utils/  styles/
├── docs
│   ├── API.md
│   ├── DATABASE.md
│   └── postman_collection.json
├── package.json                   # root scripts: build both parts, start the server
├── docker-compose.yml
└── render.yaml
```

---

## 14. What I would add next

- Refresh-token rotation with an httpOnly cookie
- File attachments on tickets (S3 / Cloudinary)
- Internal, admin-only notes
- SLA timers and escalation (e.g. urgent tickets need a first reply within 1 hour)
- Real-time updates with Socket.IO and a Redis-backed event bus for multiple instances
- Frontend tests with Vitest + React Testing Library, and CI with GitHub Actions
