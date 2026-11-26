# API Documentation

**Base URL:** `http://localhost:5000/api/v1` (production: `https://<your-api>.onrender.com/api/v1`)

A ready-to-import Postman collection is in [`postman_collection.json`](./postman_collection.json).
Its **Login** requests save the token into a collection variable automatically.

## Conventions

**Authentication** — send the JWT from login/register in every protected request:

```
Authorization: Bearer <token>
```

**Success response**

```json
{
  "success": true,
  "message": "Ticket created",
  "data": { ... },
  "meta": { "total": 42, "page": 1, "limit": 10, "totalPages": 5, "hasNextPage": true, "hasPrevPage": false }
}
```

`message` and `meta` are only present when relevant (`meta` on paginated lists).

**Error response**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "title", "message": "title length must be at least 5 characters long" }]
}
```

| Status | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | Validation failed, invalid id, invalid status transition |
| 401 | Missing / invalid / expired token, wrong credentials |
| 403 | Logged in but not allowed (wrong role, ticket no longer editable) |
| 404 | Not found — also returned when a user requests a ticket that isn't theirs |
| 409 | Email already registered |
| 429 | Rate limit hit |
| 500 | Unexpected server error (details hidden in production) |

**Roles:** `user` (raises tickets) and `admin` (support team).

---

## Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | – | API + database status (used by Render / Docker health checks) |

## Auth

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | – | Create an account (role is always `user`) |
| POST | `/auth/login` | – | Log in, returns `{ user, token }` |
| GET | `/auth/me` | any | Current user |
| PATCH | `/auth/me` | any | Update own name |
| PATCH | `/auth/change-password` | any | Change password, returns a new token |

`POST /auth/register`
```json
{ "name": "Riya Shah", "email": "riya@example.com", "password": "Password1" }
```
Password: 8–72 chars, at least one letter and one number.

`POST /auth/login`
```json
{ "email": "riya@example.com", "password": "Password1" }
```
Response `200`:
```json
{
  "success": true,
  "message": "Logged in successfully",
  "data": {
    "user": { "_id": "665f...", "name": "Riya Shah", "email": "riya@example.com", "role": "user", "isActive": true },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

`PATCH /auth/change-password`
```json
{ "currentPassword": "Password1", "newPassword": "NewPassword2" }
```

Login and register are rate limited (20 failed attempts per 15 minutes per IP by default).

## Tickets

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/tickets` | any | List tickets. Users see only their own, admins see all |
| POST | `/tickets` | any | Create a ticket |
| GET | `/tickets/:id` | owner / admin | Ticket details |
| PATCH | `/tickets/:id` | owner (while `open`) / admin | Edit title, description, category, priority |
| DELETE | `/tickets/:id` | owner (while `open`) / admin | Delete ticket + its comments |
| PATCH | `/tickets/:id/status` | admin | Change status |
| PATCH | `/tickets/:id/priority` | admin | Change priority |
| PATCH | `/tickets/:id/assign` | admin | Assign to an admin or unassign |
| GET | `/tickets/:id/comments` | owner / admin | Conversation, oldest first |
| POST | `/tickets/:id/comments` | owner / admin | Add a comment |
| GET | `/tickets/:id/activity` | owner / admin | Activity timeline (event log) |

### `GET /tickets` query parameters

| Param | Values | Default |
|---|---|---|
| page | ≥ 1 | 1 |
| limit | 1–50 | 10 |
| status | open, in_progress, resolved, closed | – |
| priority | low, medium, high, urgent | – |
| category | technical, billing, account, feature_request, general | – |
| search | text, matches title, description or ticket number (case-insensitive) | – |
| sortBy | createdAt, updatedAt, lastActivityAt, priority, status, title | createdAt |
| order | asc, desc | desc |
| assignedTo | *(admin)* `me`, `unassigned` or a user id | – |
| createdBy | *(admin)* user id | – |

Example: `GET /tickets?status=open&priority=urgent&sortBy=priority&order=desc&page=1&limit=10`

### `POST /tickets`
```json
{
  "title": "Cannot download invoice",
  "description": "The download button on the billing page does nothing when clicked.",
  "category": "billing",
  "priority": "high"
}
```
`category` defaults to `general`, `priority` defaults to `medium`. Any other field
(`status`, `createdBy`, …) is stripped, so a user can't create a ticket that is already resolved.

Response `201`:
```json
{
  "success": true,
  "message": "Ticket created",
  "data": {
    "_id": "6660...",
    "ticketNumber": "TKT-00012",
    "title": "Cannot download invoice",
    "description": "The download button on the billing page does nothing when clicked.",
    "category": "billing",
    "priority": "high",
    "status": "open",
    "createdBy": { "_id": "665f...", "name": "Riya Shah", "email": "riya@example.com", "role": "user" },
    "assignedTo": null,
    "commentCount": 0,
    "createdAt": "2026-11-26T10:00:00.000Z",
    "updatedAt": "2026-11-26T10:00:00.000Z"
  }
}
```

### `PATCH /tickets/:id/status`
```json
{ "status": "in_progress" }
```
Allowed transitions: see [DATABASE.md](./DATABASE.md#ticket-status-workflow). An invalid move
returns `400`. Moving an unassigned ticket to `in_progress` auto-assigns it to the admin.

### `PATCH /tickets/:id/priority`
```json
{ "priority": "urgent" }
```

### `PATCH /tickets/:id/assign`
```json
{ "assignedTo": "665f1c..." }
```
Send `null` to unassign. The target must be an active admin.

### `POST /tickets/:id/comments`
```json
{ "message": "We have found the issue and are deploying a fix." }
```
Not allowed on `closed` tickets.

## Dashboard

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/dashboard/stats` | any | Counts by status / priority / category + 5 recent tickets. Admins also get `unassigned`, `assignedToMe`, `avgResolutionHours`, `totalUsers`, `recentActivity` |

## Notifications

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/notifications?page=1&limit=10&unread=true` | any | Own notifications. `meta.unreadCount` is always included |
| PATCH | `/notifications/:id/read` | any | Mark one as read |
| PATCH | `/notifications/read-all` | any | Mark all as read |

## Users (admin)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/users?role=user&search=riya&page=1` | admin | Users with `ticketCount` and `openTicketCount` |
| PATCH | `/users/:id/status` | admin | `{ "isActive": false }` to deactivate (can't deactivate yourself) |

---

## Events

Every state change publishes a domain event on the internal event bus. Listeners react to them:

| Event | Published when | Activity log | In-app notification | Email |
|---|---|---|---|---|
| `ticket.created` | ticket submitted | ✓ | all admins | – |
| `ticket.updated` | owner/admin edits details | ✓ | assignee (or owner if admin edited) | – |
| `ticket.status_changed` | admin changes status | ✓ | owner | owner |
| `ticket.resolved` | status becomes `resolved` | – (covered by status change) | owner | owner |
| `ticket.priority_changed` | admin changes priority | ✓ | owner | – |
| `ticket.assigned` | admin (un)assigns | ✓ | new assignee | – |
| `comment.added` | anyone comments | ✓ | owner (if admin wrote) / assignee or all admins (if owner wrote) | owner, when support replies |
| `ticket.deleted` | ticket deleted | ✓ | – | – |

People are never notified about their own actions.
