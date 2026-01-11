/**
 * Generate VAPID keys for Web Push
 * Run this script once to generate keys, then add them to .env
 */

import webpush from 'web-push';

console.log('Generating VAPID keys...\n');

const vapidKeys = webpush.generateVAPIDKeys();

console.log('✅ VAPID keys generated successfully!\n');
console.log('Add these to your server/.env file:\n');
console.log('VAPID_PUBLIC_KEY=' + vapidKeys.publicKey);
console.log('VAPID_PRIVATE_KEY=' + vapidKeys.privateKey);
console.log('VAPID_EMAIL=mailto:your-email@example.com');
console.log('\n⚠️  Keep the private key secret!');
console.log('⚠️  Add the public key to your frontend code.');
