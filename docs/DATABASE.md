# Database Design

**Database:** MongoDB (via Mongoose ODM)

## Why MongoDB?

- A ticket and its metadata map naturally to a single document, and the shape of a ticket is
  likely to grow over time (attachments, tags, SLA fields). A document store handles that without migrations.
- The access patterns are simple and well known: "tickets of a user", "tickets by status/priority",
  "comments of a ticket". All of them are served by single-collection queries with compound indexes.
- The aggregation pipeline gives us dashboard statistics (counts per status / priority / category,
  average resolution time) in one round trip.

**Trade-off:** MongoDB doesn't enforce foreign keys. Referential integrity is handled in the service
layer, e.g. deleting a ticket also deletes its comments and notifications.

## Entity relationship

```
┌──────────────┐ 1        * ┌───────────────┐ 1        * ┌──────────────┐
│    User      │───────────▶│    Ticket     │───────────▶│   Comment    │
│──────────────│ createdBy  │───────────────│  ticket    │──────────────│
│ _id          │            │ _id           │            │ _id          │
│ name         │ 1        * │ ticketNumber  │            │ ticket  (FK) │
│ email (uniq) │───────────▶│ title         │            │ author  (FK) │──▶ User
│ password     │ assignedTo │ description   │            │ message      │
│ role         │            │ category      │            │ createdAt    │
│ isActive     │            │ priority      │            └──────────────┘
│ lastLoginAt  │            │ priorityWeight│
│ timestamps   │            │ status        │ 1        * ┌──────────────┐
└──────────────┘            │ createdBy (FK)│───────────▶│ ActivityLog  │
       │                    │ assignedTo(FK)│            │──────────────│
       │ 1                  │ commentCount  │            │ ticket  (FK) │
       │                    │ resolvedAt    │            │ ticketNumber │
       │                    │ closedAt      │            │ actor   (FK) │──▶ User
       │                    │ lastActivityAt│            │ action       │
       │ *                  │ timestamps    │            │ message      │
┌──────────────┐            └───────────────┘            │ meta         │
│ Notification │                                         │ createdAt    │
│──────────────│                                         └──────────────┘
│ recipient(FK)│──▶ User
│ ticket   (FK)│──▶ Ticket          ┌──────────────┐
│ type         │                    │   Counter    │  (one doc: _id="ticket", seq=N)
│ message      │                    │──────────────│  used to generate TKT-00001, TKT-00002…
│ isRead       │                    │ _id, seq     │
│ readAt       │                    └──────────────┘
└──────────────┘
```

## Collections

### users
| Field | Type | Notes |
|---|---|---|
| name | String | 2–50 chars |
| email | String | unique, lowercased |
| password | String | bcrypt hash, `select: false` so it's never returned by accident |
| role | `user` \| `admin` | always `user` on signup; admins come from the seed script |
| isActive | Boolean | deactivated users can't log in and their tokens stop working |
| passwordChangedAt | Date | tokens issued before this are rejected |
| lastLoginAt | Date | |

Indexes: `email` (unique), `{ role, isActive }` (used to find admins for notifications/assignment).

### tickets
| Field | Type | Notes |
|---|---|---|
| ticketNumber | String | human friendly id `TKT-00042`, unique |
| title | String | 5–120 chars |
| description | String | 10–5000 chars |
| category | enum | technical, billing, account, feature_request, general |
| priority | enum | low, medium, high, urgent |
| priorityWeight | Number | 1–4, kept in sync with `priority` so sorting by priority is correct (alphabetical would put "high" before "low" before "medium") |
| status | enum | open, in_progress, resolved, closed |
| createdBy | ObjectId → users | owner |
| assignedTo | ObjectId → users \| null | admin working on it |
| commentCount | Number | denormalized counter, updated with `$inc` |
| resolvedAt / closedAt | Date | used for "average resolution time" |
| lastActivityAt | Date | bumped on every change or comment, used for "recently active" sort |

Indexes:
- `{ createdBy: 1, createdAt: -1 }` — "My tickets" page (the most common query)
- `{ status: 1, priority: 1, createdAt: -1 }` — admin filters
- `{ assignedTo: 1, status: 1 }` — "assigned to me" / "unassigned"
- `ticketNumber` (unique)

### comments
Stored in their own collection (not embedded in the ticket) because:
- a busy ticket can collect many comments and MongoDB documents are capped at 16 MB,
- the ticket list never needs comments, so embedding would make every list query heavier.

Index: `{ ticket: 1, createdAt: 1 }` — loads a conversation in order.

### activitylogs
Append-only audit trail, written **only** by the activity event listener. Stores `ticketNumber`
as well as the reference, so the history still makes sense after a ticket is deleted.

Indexes: `{ ticket: 1, createdAt: 1 }` (ticket timeline), `{ createdAt: -1 }` (admin feed).

### notifications
One document per recipient. Index `{ recipient: 1, isRead: 1, createdAt: -1 }` covers both the
unread badge count and the notification list.

### counters
Single document `{ _id: "ticket", seq: N }`. `findOneAndUpdate` with `$inc` + `upsert` is atomic,
so two tickets created at the same moment can never get the same number.

## Ticket status workflow

```
         ┌───────────────┐
         ▼               │
      [open] ───▶ [in_progress] ───▶ [resolved] ───▶ [closed]
        │  ▲         │      ▲            │               │
        │  └─────────┘      └────────────┘ (reopen)      │
        └──────────────▶ resolved / closed               │
        ▲                                                │
        └──────────────────── reopen ────────────────────┘
```

| From | Allowed next status |
|---|---|
| open | in_progress, resolved, closed |
| in_progress | open, resolved, closed |
| resolved | in_progress (reopen), closed |
| closed | open (reopen) |

Rules enforced in `ticket.service.js`:
- Only admins can change status / priority / assignee.
- Owners can edit or delete a ticket only while it is `open`.
- Moving an unassigned ticket to `in_progress` assigns it to that admin.
- No comments on `closed` tickets.
