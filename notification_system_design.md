# Notification System Design (Stage 1)

## 1. Overview

Campus notification service for student updates on placements, events, and results.

## 2. API Design

### 2.1 Get Notifications

**GET /notifications**

Headers:

```text
Authorization: Bearer <token>
Content-Type: application/json
```

Response:

```json
{
  "notifications": [
    {
      "id": "string",
      "studentId": "number",
      "type": "Placement",
      "message": "string",
      "isRead": false,
      "createdAt": "2026-05-02T10:00:00Z"
    }
  ]
}
```

### 2.2 Mark Notification as Read

**PATCH /notifications/:id/read**

Headers:

```text
Authorization: Bearer <token>
Content-Type: application/json
```

Response:

```json
{
  "message": "Notification marked as read"
}
```

### 2.3 Create Notification

**POST /notifications**

Headers:

```text
Authorization: Bearer <token>
Content-Type: application/json
```

Request:

```json
{
  "studentId": 1042,
  "type": "Placement",
  "message": "Company hiring"
}
```

Response:

```json
{
  "message": "Notification created successfully",
  "notificationId": "string"
}
```

### 2.4 Bulk Notify

**POST /notifications/notify-all**

Headers:

```text
Authorization: Bearer <token>
Content-Type: application/json
```

Request:

```json
{
  "studentIds": ["id1", "id2"],
  "message": "Placement drive",
  "type": "Placement"
}
```

Response:

```json
{
  "message": "Bulk notification queued"
}
```

## 3. Data Schema

The notification record stays small and focused so it is easy to store, query, and update.

```json
{
  "id": "UUID",
  "studentId": "number",
  "type": "Placement | Event | Result",
  "message": "string",
  "isRead": "boolean",
  "createdAt": "timestamp"
}
```

## 4. Naming Conventions

* Use REST endpoints with plural nouns, such as `/notifications`
* Keep JSON field names lowercase and readable
* Use clear names for request and response fields instead of short or unclear ones

## 5. Real-Time Notification Mechanism

Use WebSockets or Server-Sent Events (SSE) for live delivery.

Flow:

1. The client opens a long-lived connection to the server.
2. The server pushes new notifications as soon as they are created.
3. The UI updates instantly, so the app does not need to keep polling.

## 6. Logging Strategy

Every endpoint should write logs for the main events during the request life cycle:

* request received
* validation success or failure
* response sent
* errors

Use:

```text
Log("backend", "info", "controller", "message")
```

## 7. Database Choice

We use a **relational database (PostgreSQL)**.

### Why PostgreSQL?
- Structured data (notifications have fixed schema)
- Strong consistency (important for read/unread state)
- Supports indexing for fast queries
- Scales using read replicas

## 8. Database Schema (SQL)

```sql
CREATE TABLE notifications (
   id UUID PRIMARY KEY,
   student_id INT,
   type VARCHAR(20),
   message TEXT,
   is_read BOOLEAN DEFAULT FALSE,
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 9. Indexing Strategy

```sql
CREATE INDEX idx_student_unread 
ON notifications(student_id, is_read, created_at DESC);
```

### Why this index?

* Filters by student_id
* Filters unread notifications
* Keeps results sorted by latest

## 10. Scaling Strategy

### Problem:

As users grow:

* High read load
* Slow queries
* DB overload

### Solutions:

1. **Read Replicas**

  * Separate read traffic from write traffic

2. **Caching (Redis)**

  * Store frequently accessed notifications
  * Reduce database load

3. **Pagination**

  * Fetch limited records (e.g., 20 per request)

4. **Partitioning**

  * Split table by student_id or date

## 11. Sample Queries

### Get unread notifications

```sql
SELECT id, message, created_at
FROM notifications
WHERE student_id = 1042 AND is_read = FALSE
ORDER BY created_at DESC;
```

### Get placement notifications in last 7 days

```sql
SELECT student_id
FROM notifications
WHERE type = 'Placement'
AND created_at >= NOW() - INTERVAL '7 days';
```

## 12. Query Optimization Analysis

### Given Query

```sql
SELECT * FROM notifications
WHERE student_id = 1042 AND is_read = false
ORDER BY created_at DESC;
```

### Problems with the Query

1. **SELECT *** fetches unnecessary columns
  → increases data transfer and slows response

2. **No proper indexing**
  → database scans large number of rows

3. **Sorting overhead**
  → ORDER BY becomes expensive without index support

### Optimized Query

```sql
SELECT id, message, created_at
FROM notifications
WHERE student_id = 1042 AND is_read = FALSE
ORDER BY created_at DESC;
```

### Index Optimization

```sql
CREATE INDEX idx_student_unread 
ON notifications(student_id, is_read, created_at DESC);
```

### Why This Works

* Filters efficiently using student_id and is_read
* Uses index for sorting, so the database avoids extra work
* Reduces query execution time significantly

### Should We Index Every Column?

❌ No

Reasons:

* Increases storage overhead
* Slows down INSERT and UPDATE operations
* Not all columns are useful in queries

✔ Only index columns that are searched or filtered often

### Additional Query (Required)

Find students who received placement notifications in last 7 days:

```sql
SELECT student_id
FROM notifications
WHERE type = 'Placement'
AND created_at >= NOW() - INTERVAL '7 days';
```

## 13. Performance Improvement Strategy

### Problem

Notifications are fetched from the database on every request, causing:
- High database load
- Slow response time
- Poor scalability

### Optimized Approach

#### 1. Caching (Redis)

- Store frequently accessed notifications in cache
- Especially unread notifications
- Reduces repeated database queries

Flow:
1. Check cache
2. If present → return data
3. If not → fetch from DB → update cache

#### 2. Pagination

- Limit number of notifications per request
- Example: 20 notifications per page

Benefit:
- Reduces data transfer
- Faster response time

#### 3. Precomputed Unread Count

- Store unread count separately
- Avoid recalculating each time

#### 4. Read Replicas

- Use separate DB instances for read operations
- Main DB handles writes

#### 5. Lazy Loading / On-Demand Fetch

- Load notifications only when user opens notification panel
- Not on every app load

#### 6. Efficient Indexing

- Ensure queries use indexes (student_id, is_read)

### Benefits

- Reduced database load  
- Faster API response  
- Better scalability  
- Improved user experience

## 14. Redesign of notify_all System

### Problem in Current Approach

The current implementation is:

```text
for student_id in student_ids:
    send_email(student_id, message)
    save_to_db(student_id, message)
    push_to_app(student_id, message)
```

### Issues

1. Sequential processing is slow for a large number of users
2. One failure can affect the rest of the loop
3. There is no retry mechanism
4. The work is tightly coupled
5. It is not scalable

### Improved Design

Use an asynchronous, queue-based architecture.

### Proposed Flow

1. API receives the request
2. Push each notification job to a message queue
3. Worker services process jobs independently

### Components

- Queue such as Kafka, RabbitMQ, or SQS
- Worker services:
  - Email Worker
  - DB Worker
  - Push Notification Worker

### Improved Pseudocode

```text
enqueue(student_ids, message)

worker:
while queue not empty:
    job = get_job()
    save_to_db(job)
    send_email(job)
    push_to_app(job)
```

### Failure Handling

- If email fails, retry with backoff
- One failed job should not block other users

### Key Benefits

- Parallel processing
- High scalability
- Fault tolerance
- Retry support
- Loose coupling

### Important Design Decision

DB write should happen before sending the notification so that the data stays consistent.

Queue-based system improves scalability and reliability.
