# Backend Notification Server

This is the backend service for handling Web Push notifications for the Todo App.

## Setup

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Generate VAPID Keys

```bash
npm run generate-vapid
```

This will generate a public and private key pair for Web Push. Copy the output.

### 3. Configure Environment

Create a `.env` file in the `server` directory:

```bash
cp .env.example .env
```

Add your generated VAPID keys to `.env`:

```
VAPID_PUBLIC_KEY=your_generated_public_key
VAPID_PRIVATE_KEY=your_generated_private_key
VAPID_EMAIL=mailto:your-email@example.com
PORT=3000
```

⚠️ **Security**: Never commit `.env` to git! It contains your private key.

### 4. Update Frontend

Copy the VAPID public key to your frontend code. In your main `script.js`, add:

```javascript
const VAPID_PUBLIC_KEY = 'your_generated_public_key';
```

## Running the Server

### Development

```bash
npm run dev
```

The server will run on `http://localhost:3000` with auto-reload.

### Production

```bash
npm start
```

## API Endpoints

### GET /health

Health check endpoint.

**Response:**

```json
{
    "status": "ok",
    "timestamp": "2026-01-10T12:00:00.000Z",
    "uptime": 123.456
}
```

### GET /vapid-public-key

Get the VAPID public key for client-side subscription.

**Response:**

```json
{
    "publicKey": "BKt7v..."
}
```

### POST /subscribe

Subscribe a client to push notifications.

**Request Body:**

```json
{
    "endpoint": "https://fcm.googleapis.com/...",
    "keys": {
        "auth": "...",
        "p256dh": "..."
    },
    "userId": "optional-user-id"
}
```

**Response:**

```json
{
    "success": true,
    "message": "Subscription saved successfully"
}
```

### POST /unsubscribe

Unsubscribe from push notifications.

**Request Body:**

```json
{
    "endpoint": "https://fcm.googleapis.com/..."
}
```

### POST /send-notification

Send an immediate push notification.

**Request Body:**

```json
{
    "userId": "optional-user-id",
    "title": "Todo Reminder",
    "body": "Your task is due soon!",
    "data": {
        "todoId": "123",
        "url": "/todos/123"
    }
}
```

**Response:**

```json
{
    "success": true,
    "message": "Notification sent to 2 subscriber(s)",
    "stats": {
        "successful": 2,
        "failed": 0,
        "total": 2
    }
}
```

### POST /schedule-notification

Schedule a notification for the future.

**Request Body:**

```json
{
    "userId": "optional-user-id",
    "scheduleTime": "2026-01-11T10:00:00.000Z",
    "title": "Todo Reminder",
    "body": "Your task is due in 1 hour!",
    "data": {}
}
```

### GET /stats

Get subscription statistics.

**Response:**

```json
{
    "totalSubscriptions": 5,
    "rateLimits": 10
}
```

## Security Features

### Rate Limiting

- 100 requests per hour per user/IP
- Prevents abuse and DoS attacks
- Automatically resets every hour

### Subscription Management

- Validates all subscription objects
- Removes expired subscriptions (410 status)
- Secure storage of subscription data

### Environment Variables

- All sensitive keys stored in .env
- Never exposed to client code
- .env excluded from version control

## Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────────┐
│             │         │              │         │                 │
│  Frontend   │────────▶│   Backend    │────────▶│  Push Service   │
│  (Browser)  │         │   (Node.js)  │         │  (FCM/APNS)     │
│             │         │              │         │                 │
└─────────────┘         └──────────────┘         └─────────────────┘
      │                        │                          │
      │ 1. Subscribe           │ 2. Store subscription    │
      │ 2. Request reminder    │ 3. Schedule job          │
      │                        │ 4. Send push             │
      │ 5. Receive notification◀─────────────────────────┘
```

## Production Deployment

### Requirements

- Node.js 18+
- Environment variables configured
- HTTPS required for Service Workers
- Database for persistent storage (optional)

### Hosting Options

- **Heroku**: Easy deployment with free tier
- **Vercel**: Serverless functions
- **AWS**: EC2 or Lambda
- **DigitalOcean**: VPS or App Platform
- **Railway**: Modern hosting with git integration

### Environment Setup

```bash
# Set environment variables in your hosting provider
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_EMAIL=mailto:your-email@example.com
PORT=3000
NODE_ENV=production
```

### Production Considerations

1. **Database**: Replace in-memory storage with PostgreSQL/MongoDB
2. **Redis**: Use for rate limiting and job queues
3. **Monitoring**: Add logging (Winston) and error tracking (Sentry)
4. **HTTPS**: Required for Service Workers and Web Push
5. **CORS**: Configure allowed origins
6. **Load Balancing**: For high traffic
7. **Backup**: Regular backups of subscription data

## Testing

Test the endpoints using curl:

```bash
# Health check
curl http://localhost:3000/health

# Get VAPID public key
curl http://localhost:3000/vapid-public-key

# Send test notification
curl -X POST http://localhost:3000/send-notification \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test",
    "title": "Test Notification",
    "body": "This is a test!"
  }'
```

## Troubleshooting

### "VAPID keys not found"

Run `npm run generate-vapid` and add keys to `.env`

### "No subscriptions found"

User must subscribe in the frontend first

### "Rate limit exceeded"

Wait an hour or restart the server (rate limits are in-memory)

### Push not received

- Check browser notification permissions
- Verify VAPID keys match between frontend and backend
- Check browser console for errors
- Ensure HTTPS in production

## License

MIT
