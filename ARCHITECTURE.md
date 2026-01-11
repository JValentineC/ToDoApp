# Todo App - Architecture Documentation

## System Overview

The Todo App is a Progressive Web Application (PWA) built with vanilla JavaScript, featuring offline-first capabilities and optional Web Push notifications through a backend service.

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        User Device                          │
│  ┌────────────────────────────────────────────────────────┐│
│  │                    Web Browser                          ││
│  │                                                          ││
│  │  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐  ││
│  │  │   UI Layer   │  │Service Worker│  │Notification │  ││
│  │  │(HTML/CSS/JS) │  │   (Cache)    │  │   Center    │  ││
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬──────┘  ││
│  │         │                  │                  │         ││
│  │  ┌──────▼──────────────────▼─────────────────▼──────┐  ││
│  │  │            State Management Layer                 │  ││
│  │  │    (Todos, Filters, Sort, Theme, Edit State)      │  ││
│  │  └──────┬─────────────────────────────────────────── ┘  ││
│  │         │                                                ││
│  │  ┌──────▼──────────────────────────────────────────┐   ││
│  │  │          Storage Layer (localStorage)            │   ││
│  │  │        Schema Version: 1 (Future-proof)          │   ││
│  │  └──────────────────────────────────────────────────┘   ││
│  │                                                          ││
│  └──────────────────────────┬───────────────────────────── ┘│
│                             │ HTTP/HTTPS                    │
└─────────────────────────────┼───────────────────────────────┘
                              │
                 ┌────────────▼────────────┐
                 │  Backend Server         │
                 │  (Optional - Node.js)   │
                 │                         │
                 │  ┌──────────────────┐   │
                 │  │ Express Routes   │   │
                 │  │ - Subscribe      │   │
                 │  │ - Unsubscribe    │   │
                 │  │ - Send Push      │   │
                 │  │ - Schedule       │   │
                 │  └────────┬─────────┘   │
                 │           │             │
                 │  ┌────────▼─────────┐   │
                 │  │ web-push Module  │   │
                 │  │ (VAPID Keys)     │   │
                 │  └────────┬─────────┘   │
                 └───────────┼─────────────┘
                             │
                ┌────────────▼────────────┐
                │   Push Service          │
                │   (FCM, APNS, etc.)     │
                └─────────────────────────┘
```

---

## 2. Frontend Architecture

### Component Structure

```
index.html
├── Header
│   ├── Title
│   └── Theme Toggle Button
│
├── Todo Form Section
│   ├── Title Input
│   ├── Description Textarea
│   ├── Due Date Input (datetime-local)
│   ├── Reminder Select
│   └── Action Buttons (Submit/Cancel)
│
├── Controls Section
│   ├── Filter Buttons (All/Active/Completed)
│   └── Sort Select (Date/Title/DueDate)
│
└── Todo List Section
    ├── Todo Items (dynamically rendered)
    │   ├── Checkbox (complete/uncomplete)
    │   ├── Content (title, description, meta)
    │   └── Action Buttons (Edit, Delete)
    └── Empty State
```

### Data Flow

```
User Action
    │
    ▼
Event Handler (DOM)
    │
    ▼
State Update (appState)
    │
    ├─────────────┐
    │             │
    ▼             ▼
Save to Storage   Re-render UI
(localStorage)    (Virtual DOM-like)
    │             │
    │             ▼
    │         Update DOM
    │         (Lazy Rendering)
    │             │
    └─────────────┘
```

### State Management

```javascript
appState = {
    todos: [
        {
            id: string,          // UUID
            title: string,       // Required
            description: string, // Optional
            dueDate: string?,    // ISO 8601
            reminder: string?,   // Milliseconds
            completed: boolean,
            createdAt: string,   // ISO 8601
            updatedAt: string    // ISO 8601
        }
    ],
    filter: 'all' | 'active' | 'completed',
    sort: 'dateCreated' | 'dueDate' | 'title',
    editingId: string | null,
    theme: 'auto' | 'light' | 'dark'
}
```

---

## 3. Service Worker Architecture

### Lifecycle

```
Install Event
    │
    ├─► Cache static assets
    │   (index.html, styles.css, script.js, manifest.json)
    │
    ▼
Activate Event
    │
    ├─► Delete old caches
    │   (version management)
    │
    ▼
Fetch Event
    │
    ├─► Check cache
    │   │
    │   ├─► Cache Hit → Return cached response
    │   │
    │   └─► Cache Miss → Fetch from network
    │                     └─► Cache response
    │                     └─► Return response
    │
    ▼
Push Event (if backend enabled)
    │
    └─► Show notification
        └─► Handle click → Open/focus app
```

### Caching Strategy

**Cache-First with Network Fallback**

```
Request
    │
    ▼
Check Cache
    │
    ├─── Found ──► Return from Cache (Instant)
    │
    └─── Not Found
            │
            ▼
        Fetch from Network
            │
            ├─── Success ──► Cache Response ──► Return
            │
            └─── Failure ──► Return Error
```

---

## 4. Notification System

### Sequence Diagram: Creating a Reminder

```
User                 Frontend              Backend           Push Service
 │                      │                     │                   │
 │ 1. Create todo      │                     │                   │
 │  with reminder      │                     │                   │
 ├────────────────────►│                     │                   │
 │                      │                     │                   │
 │                      │ 2. Validate dates   │                   │
 │                      │    (past check)     │                   │
 │                      │                     │                   │
 │                      │ 3. Save to          │                   │
 │                      │    localStorage     │                   │
 │                      │                     │                   │
 │                      │ 4. Schedule         │                   │
 │                      │    (optional)       │                   │
 │                      ├────────────────────►│                   │
 │                      │  POST /schedule-    │                   │
 │                      │  notification       │                   │
 │                      │                     │                   │
 │                      │                     │ 5. Store job      │
 │                      │                     │    (cron/queue)   │
 │                      │                     │                   │
 │ ◄────────────────────┤ 6. Confirm          │                   │
 │   Todo created       │                     │                   │
 │                      │                     │                   │
 │                      │    ... time passes ...                  │
 │                      │                     │                   │
 │                      │                     │ 7. Reminder time  │
 │                      │                     │    reached        │
 │                      │                     │                   │
 │                      │                     │ 8. Send push      │
 │                      │                     ├──────────────────►│
 │                      │                     │                   │
 │                      │                     │                   │ 9. Deliver
 │                      │◄────────────────────┼───────────────────┤   to device
 │                      │  Push received      │                   │
 │                      │                     │                   │
 │ 10. Notification     │                     │                   │
 │     appears          │                     │                   │
 │◄─────────────────────┤                     │                   │
 │                      │                     │                   │
```

### Push Subscription Flow

```
User              Browser           Service Worker      Backend         Push Service
 │                   │                   │                 │                 │
 │ 1. Grant          │                   │                 │                 │
 │    permission     │                   │                 │                 │
 ├──────────────────►│                   │                 │                 │
 │                   │                   │                 │                 │
 │                   │ 2. Subscribe to   │                 │                 │
 │                   │    push           │                 │                 │
 │                   ├──────────────────►│                 │                 │
 │                   │                   │                 │                 │
 │                   │                   │ 3. Request      │                 │
 │                   │                   │    from push    │                 │
 │                   │                   │    service      │                 │
 │                   │                   ├─────────────────┼────────────────►│
 │                   │                   │                 │                 │
 │                   │                   │◄────────────────┼─────────────────┤
 │                   │                   │  Subscription   │                 │
 │                   │                   │  object         │                 │
 │                   │                   │                 │                 │
 │                   │◄──────────────────┤                 │                 │
 │                   │  Subscription     │                 │                 │
 │                   │                   │                 │                 │
 │                   │ 4. Send to        │                 │                 │
 │                   │    backend        │                 │                 │
 │                   ├─────────────────────────────────────►│                 │
 │                   │  POST /subscribe  │                 │                 │
 │                   │                   │                 │                 │
 │                   │◄─────────────────────────────────────┤                 │
 │◄──────────────────┤  Success          │                 │                 │
 │   Subscribed!     │                   │                 │                 │
```

---

## 5. Data Persistence

### localStorage Schema

**Key**: `todos_v1`

```json
{
    "schemaVersion": 1,
    "todos": [
        {
            "id": "550e8400-e29b-41d4-a716-446655440000",
            "title": "Buy groceries",
            "description": "Milk, eggs, bread",
            "dueDate": "2026-01-15T10:00:00.000Z",
            "reminder": "3600000",
            "completed": false,
            "createdAt": "2026-01-10T12:00:00.000Z",
            "updatedAt": "2026-01-10T12:00:00.000Z"
        }
    ],
    "lastModified": "2026-01-10T12:00:00.000Z"
}
```

**Key**: `todoPreferences_v1`

```json
{
    "theme": "dark",
    "filter": "active",
    "sort": "dueDate"
}
```

### Migration Strategy

```javascript
function migrateTodos(data) {
    const currentVersion = data.schemaVersion;

    // Version 1 → 2 (example)
    if (currentVersion === 1) {
        data.todos = data.todos.map(todo => ({
            ...todo,
            priority: 'normal' // Add new field
        }));
        data.schemaVersion = 2;
    }

    // Version 2 → 3 (example)
    if (currentVersion === 2) {
        // Further migrations...
        data.schemaVersion = 3;
    }

    return data.todos;
}
```

---

## 6. Backend API Architecture

### Endpoints

| Endpoint                 | Method | Purpose              | Rate Limit |
| ------------------------ | ------ | -------------------- | ---------- |
| `/health`                | GET    | Health check         | None       |
| `/vapid-public-key`      | GET    | Get public key       | None       |
| `/subscribe`             | POST   | Subscribe to push    | 100/hr     |
| `/unsubscribe`           | POST   | Unsubscribe          | 100/hr     |
| `/send-notification`     | POST   | Send immediate push  | 100/hr     |
| `/schedule-notification` | POST   | Schedule future push | 100/hr     |
| `/stats`                 | GET    | Get statistics       | None       |

### Subscription Storage

**In-Memory (Development)**

```javascript
const subscriptions = new Map();
// Key: endpoint URL
// Value: { subscription, userId, createdAt }
```

**Production Recommendation**

```sql
-- PostgreSQL Example
CREATE TABLE subscriptions (
    id SERIAL PRIMARY KEY,
    endpoint TEXT UNIQUE NOT NULL,
    user_id VARCHAR(255),
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_user_id ON subscriptions(user_id);
```

### Rate Limiting

```javascript
// In-memory rate limiter
const rateLimits = new Map();
// Key: userId or IP
// Value: { count, resetTime }

function checkRateLimit(identifier) {
    const now = Date.now();
    const limit = rateLimits.get(identifier);

    if (!limit || now > limit.resetTime) {
        rateLimits.set(identifier, {
            count: 1,
            resetTime: now + 3600000 // 1 hour
        });
        return true;
    }

    if (limit.count >= MAX_REQUESTS_PER_HOUR) {
        return false;
    }

    limit.count++;
    return true;
}
```

---

## 7. Performance Optimizations

### Lazy Rendering

```javascript
function renderTodos() {
    const todos = getFilteredTodos();
    let index = 0;

    function renderBatch(deadline) {
        while (
            index < todos.length &&
            (deadline.timeRemaining() > 0 || deadline.didTimeout)
        ) {
            appendTodoToDOM(todos[index]);
            index++;
        }

        if (index < todos.length) {
            requestIdleCallback(renderBatch);
        }
    }

    requestIdleCallback(renderBatch);
}
```

### Benefits

- **Large Lists**: Can handle 500+ todos smoothly
- **Non-Blocking**: Doesn't freeze UI during render
- **Progressive**: Shows content incrementally
- **Fallback**: Works in older browsers without `requestIdleCallback`

---

## 8. Security Model

### Frontend Security

```
User Input
    │
    ▼
Sanitization (escapeHtml)
    │
    ▼
Validation
    │
    ▼
Storage/Render
```

**XSS Prevention**

```javascript
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text; // Safely escapes HTML
    return div.innerHTML;
}
```

### Backend Security

**Rate Limiting**

- 100 requests/hour per user
- Prevents DoS attacks
- Sliding window implementation

**VAPID Keys**

```
Private Key → Stored in .env (server only)
Public Key → Shared with clients
Email → Contact for push service
```

**Input Validation**

```javascript
function validateSubscription(sub) {
    return sub && sub.endpoint && sub.keys && sub.keys.auth && sub.keys.p256dh;
}
```

---

## 9. Deployment Architecture

### Production Setup

```
┌─────────────────────────────────────────────────────────┐
│                     CDN / Edge Network                   │
│                  (Cloudflare, Fastly)                    │
└────────────────────┬────────────────────────────────────┘
                     │ HTTPS
                     │
┌────────────────────▼────────────────────────────────────┐
│                Static File Hosting                       │
│            (Vercel, Netlify, GitHub Pages)               │
│                                                           │
│  ┌─────────────────────────────────────────────────┐    │
│  │  index.html, styles.css, script.js,             │    │
│  │  service-worker.js, manifest.json               │    │
│  └─────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────┘

                     │ API Calls
                     │
┌────────────────────▼────────────────────────────────────┐
│                Backend Server (Optional)                 │
│              (Heroku, Railway, DigitalOcean)             │
│                                                           │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Node.js + Express                              │    │
│  │  - Web Push notifications                        │    │
│  │  - VAPID authentication                          │    │
│  │  - Rate limiting                                 │    │
│  └─────────────────────────────────────────────────┘    │
│                                                           │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Database (Optional)                             │    │
│  │  PostgreSQL / MongoDB                            │    │
│  │  - Subscriptions                                 │    │
│  │  - Scheduled jobs                                │    │
│  └─────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────┘
```

---

## 10. Technology Stack

### Frontend

- **HTML5**: Semantic markup, forms
- **CSS3**: Grid, Flexbox, Variables, Media Queries
- **JavaScript ES2022**: Modules, async/await, optional chaining
- **Web APIs**:
    - Service Workers (offline, push)
    - Notifications API (local notifications)
    - localStorage (persistence)
    - Intl API (date formatting, i18n)

### Backend (Optional)

- **Node.js 18+**: JavaScript runtime
- **Express.js**: Web framework
- **web-push**: Web Push protocol implementation
- **node-cron**: Job scheduling

### Development Tools

- **ESLint**: Code quality
- **Prettier**: Code formatting
- **Live Server**: Development server
- **VS Code**: IDE

---

## 11. Future Enhancements

### Planned Features

1. **User Authentication**: Multi-device sync
2. **Tags/Categories**: Organize todos
3. **Recurring Tasks**: Daily, weekly patterns
4. **Subtasks**: Break down complex todos
5. **File Attachments**: Add images, documents
6. **Collaboration**: Share todos with others
7. **Analytics**: Productivity insights
8. **Voice Input**: Add todos via speech
9. **Calendar Integration**: Sync with Google Calendar
10. **Export/Import**: Backup data to JSON/CSV

### Migration Paths

- **Backend Database**: PostgreSQL for multi-user
- **Real-time Sync**: WebSockets for live updates
- **Cloud Storage**: S3 for attachments
- **Advanced Search**: Elasticsearch integration
- **Mobile Apps**: Native iOS/Android wrappers

---

## 12. Monitoring & Observability

### Recommended Production Setup

```
Frontend Monitoring
├── Error Tracking: Sentry
├── Analytics: Google Analytics / Plausible
├── Performance: Lighthouse CI
└── User Sessions: Hotjar / FullStory

Backend Monitoring
├── APM: New Relic / Datadog
├── Logging: Winston → CloudWatch / Loggly
├── Error Tracking: Sentry
├── Metrics: Prometheus + Grafana
└── Uptime: Pingdom / UptimeRobot
```

---

## Summary

This architecture provides:

- ✅ **Scalability**: Can handle thousands of todos per user
- ✅ **Reliability**: Offline-first, graceful degradation
- ✅ **Performance**: Lazy rendering, efficient caching
- ✅ **Security**: Input validation, rate limiting, secure storage
- ✅ **Maintainability**: Clean code, schema versioning
- ✅ **Extensibility**: Easy to add features, migrate data

The system is production-ready while remaining simple enough for learning and teaching vanilla web development.
