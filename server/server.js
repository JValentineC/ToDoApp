/**
 * Backend Server for Todo App Notifications
 * Handles Web Push notifications using VAPID keys
 */

import express from 'express';
import webpush from 'web-push';
import cors from 'cors';
import { config } from 'dotenv';
import cron from 'node-cron';

// Load environment variables
config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting storage (in-memory for demo, use Redis in production)
const rateLimits = new Map();
const MAX_REQUESTS_PER_HOUR = 100;

// Subscription storage (in-memory for demo, use database in production)
const subscriptions = new Map();

// Configure VAPID details
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidEmail = process.env.VAPID_EMAIL || 'mailto:your-email@example.com';

if (!vapidPublicKey || !vapidPrivateKey) {
    console.error(
        'VAPID keys not found! Run: npm run generate-vapid to generate keys'
    );
    process.exit(1);
}

webpush.setVapidDetails(vapidEmail, vapidPublicKey, vapidPrivateKey);

// ===================================
// Rate Limiting
// ===================================

function checkRateLimit(identifier) {
    const now = Date.now();
    const hour = 3600000;

    if (!rateLimits.has(identifier)) {
        rateLimits.set(identifier, { count: 1, resetTime: now + hour });
        return true;
    }

    const limit = rateLimits.get(identifier);

    if (now > limit.resetTime) {
        rateLimits.set(identifier, { count: 1, resetTime: now + hour });
        return true;
    }

    if (limit.count >= MAX_REQUESTS_PER_HOUR) {
        return false;
    }

    limit.count++;
    return true;
}

// ===================================
// Routes
// ===================================

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Get VAPID public key
app.get('/vapid-public-key', (req, res) => {
    res.json({
        publicKey: vapidPublicKey
    });
});

// Subscribe to push notifications
app.post('/subscribe', (req, res) => {
    const subscription = req.body;
    const userId = req.body.userId || 'anonymous';

    // Rate limiting
    if (!checkRateLimit(userId)) {
        return res.status(429).json({
            error: 'Rate limit exceeded',
            message: 'Too many subscription requests. Please try again later.'
        });
    }

    // Validate subscription
    if (
        !subscription ||
        !subscription.endpoint ||
        !subscription.keys ||
        !subscription.keys.auth ||
        !subscription.keys.p256dh
    ) {
        return res.status(400).json({
            error: 'Invalid subscription',
            message: 'Subscription object is malformed'
        });
    }

    // Store subscription (in production, use a database)
    const subscriptionId = subscription.endpoint;
    subscriptions.set(subscriptionId, {
        subscription,
        userId,
        createdAt: new Date().toISOString()
    });

    console.log(`New subscription from user: ${userId}`);
    console.log(`Total subscriptions: ${subscriptions.size}`);

    res.status(201).json({
        success: true,
        message: 'Subscription saved successfully'
    });
});

// Unsubscribe from push notifications
app.post('/unsubscribe', (req, res) => {
    const { endpoint } = req.body;

    if (!endpoint) {
        return res.status(400).json({
            error: 'Invalid request',
            message: 'Endpoint is required'
        });
    }

    if (subscriptions.has(endpoint)) {
        subscriptions.delete(endpoint);
        console.log(`Subscription removed: ${endpoint}`);
    }

    res.json({
        success: true,
        message: 'Unsubscribed successfully'
    });
});

// Send notification (scheduled by client or cron)
app.post('/send-notification', async (req, res) => {
    const { userId, title, body, data } = req.body;

    // Rate limiting
    if (!checkRateLimit(userId || 'anonymous')) {
        return res.status(429).json({
            error: 'Rate limit exceeded',
            message: 'Too many notification requests. Please try again later.'
        });
    }

    // Validate request
    if (!title || !body) {
        return res.status(400).json({
            error: 'Invalid request',
            message: 'Title and body are required'
        });
    }

    // Find subscriptions for this user
    const userSubscriptions = Array.from(subscriptions.values()).filter(
        sub => !userId || sub.userId === userId
    );

    if (userSubscriptions.length === 0) {
        return res.status(404).json({
            error: 'No subscriptions found',
            message: 'No subscriptions found for this user'
        });
    }

    const payload = JSON.stringify({
        title,
        body,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">✅</text></svg>',
        data: data || {}
    });

    const results = await Promise.allSettled(
        userSubscriptions.map(({ subscription }) =>
            webpush.sendNotification(subscription, payload).catch(error => {
                // Remove invalid subscriptions
                if (error.statusCode === 410) {
                    subscriptions.delete(subscription.endpoint);
                    console.log(
                        'Removed expired subscription:',
                        subscription.endpoint
                    );
                }
                throw error;
            })
        )
    );

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    console.log(
        `Sent notifications: ${successful} successful, ${failed} failed`
    );

    res.json({
        success: true,
        message: `Notification sent to ${successful} subscriber(s)`,
        stats: { successful, failed, total: results.length }
    });
});

// Schedule notification (for future reminders)
app.post('/schedule-notification', (req, res) => {
    const { userId, scheduleTime, title, body, data } = req.body;

    // Rate limiting
    if (!checkRateLimit(userId || 'anonymous')) {
        return res.status(429).json({
            error: 'Rate limit exceeded'
        });
    }

    // Validate request
    if (!scheduleTime || !title || !body) {
        return res.status(400).json({
            error: 'Invalid request',
            message: 'scheduleTime, title, and body are required'
        });
    }

    const scheduledDate = new Date(scheduleTime);
    const now = new Date();

    if (scheduledDate < now) {
        return res.status(400).json({
            error: 'Invalid schedule time',
            message: 'Schedule time must be in the future'
        });
    }

    // Schedule the notification
    const delay = scheduledDate - now;
    setTimeout(() => {
        console.log(`Sending scheduled notification for user: ${userId}`);
        // Send notification (reuse the logic from /send-notification)
        const userSubscriptions = Array.from(subscriptions.values()).filter(
            sub => !userId || sub.userId === userId
        );

        const payload = JSON.stringify({
            title,
            body,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">✅</text></svg>',
            data: data || {}
        });

        userSubscriptions.forEach(({ subscription }) => {
            webpush.sendNotification(subscription, payload).catch(error => {
                if (error.statusCode === 410) {
                    subscriptions.delete(subscription.endpoint);
                }
                console.error('Push failed:', error);
            });
        });
    }, delay);

    res.json({
        success: true,
        message: 'Notification scheduled successfully',
        scheduledFor: scheduledDate.toISOString()
    });
});

// Get subscription count (for monitoring)
app.get('/stats', (req, res) => {
    res.json({
        totalSubscriptions: subscriptions.size,
        rateLimits: rateLimits.size
    });
});

// ===================================
// Cron Jobs (Optional)
// ===================================

// Clean up expired rate limits every hour
cron.schedule('0 * * * *', () => {
    const now = Date.now();
    let cleaned = 0;

    rateLimits.forEach((limit, identifier) => {
        if (now > limit.resetTime + 3600000) {
            rateLimits.delete(identifier);
            cleaned++;
        }
    });

    console.log(`Cleaned up ${cleaned} expired rate limit entries`);
});

// ===================================
// Error Handling
// ===================================

app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: err.message
    });
});

// ===================================
// Start Server
// ===================================

app.listen(PORT, () => {
    console.log(`✅ Todo App Notification Server running on port ${PORT}`);
    console.log(`📧 VAPID Email: ${vapidEmail}`);
    console.log(`🔑 VAPID Public Key: ${vapidPublicKey.substring(0, 20)}...`);
    console.log(`\nEndpoints:`);
    console.log(`  GET  /health - Health check`);
    console.log(`  GET  /vapid-public-key - Get VAPID public key`);
    console.log(`  POST /subscribe - Subscribe to notifications`);
    console.log(`  POST /unsubscribe - Unsubscribe from notifications`);
    console.log(`  POST /send-notification - Send immediate notification`);
    console.log(`  POST /schedule-notification - Schedule future notification`);
    console.log(`  GET  /stats - Get subscription statistics`);
});
