const fs = require('fs');
const path = require('path');

const targetPathProd = path.join(__dirname, './src/environments/environment.prod.ts');
const targetPathDev = path.join(__dirname, './src/environments/environment.ts');
const envDirectory = path.join(__dirname, './src/environments');
const targetSwPath = path.join(__dirname, './public/firebase-messaging-sw.js');

const requiredFirebaseVars = [
  'FIREBASE_API_KEY',
  'FIREBASE_AUTH_DOMAIN',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_STORAGE_BUCKET',
  'FIREBASE_MESSAGING_SENDER_ID',
  'FIREBASE_APP_ID',
  'FIREBASE_VAPID_KEY'
];
const missingVars = requiredFirebaseVars.filter((v) => !process.env[v]);
if (missingVars.length > 0) {
  console.warn(`[set-env] AVISO: Variables Firebase no configuradas en entorno (${missingVars.join(', ')}). Se usarán valores simulados para completar el build.`);
}

const envConfigFile = `
export const environment = {
  production: true,
  supabaseUrl: '${process.env.SUPABASE_URL || 'https://btfafaujqwldptlfpmfb.supabase.co'}',
  supabaseAnonKey: '${process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ0ZmFmYXVqcXdsZHB0bGZwbWZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxMzA0NDcsImV4cCI6MjA5MTcwNjQ0N30.EZLtSMPNLVwBFip0xA2_ZVcmxMVd3_SJupAsbdPTrOQ'}',
  firebase: {
    apiKey: '${process.env.FIREBASE_API_KEY || 'AIzaSyDemoPlaceholderKey1234567890'}',
    authDomain: '${process.env.FIREBASE_AUTH_DOMAIN || 'fitcoach-app.firebaseapp.com'}',
    projectId: '${process.env.FIREBASE_PROJECT_ID || 'fitcoach-app'}',
    storageBucket: '${process.env.FIREBASE_STORAGE_BUCKET || 'fitcoach-app.appspot.com'}',
    messagingSenderId: '${process.env.FIREBASE_MESSAGING_SENDER_ID || '123456789012'}',
    appId: '${process.env.FIREBASE_APP_ID || '1:123456789012:web:abcdef123456'}',
    vapidKey: '${process.env.FIREBASE_VAPID_KEY || 'BMockVapidKeyPlaceholderForBuildValidation1234567890'}'
  }
};
`;

const firebaseSwContent = `
importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: '${process.env.FIREBASE_API_KEY || 'AIzaSyDemoPlaceholderKey1234567890'}',
  projectId: '${process.env.FIREBASE_PROJECT_ID || 'fitcoach-app'}',
  messagingSenderId: '${process.env.FIREBASE_MESSAGING_SENDER_ID || '123456789012'}',
  appId: '${process.env.FIREBASE_APP_ID || '1:123456789012:web:abcdef123456'}'
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[FCM SW] Background message:', payload);
  
  const notificationTitle = payload.notification?.title || 'FitCoach';
  const notificationOptions = {
    body: payload.notification?.body || 'Tienes una nueva notificación',
    icon: '/assets/icons/icon-192x192.png',
    badge: '/assets/icons/badge-96x96.png',
    tag: payload.data?.deepLink || 'default',
    data: payload.data || {},
    requireInteraction: false,
    actions: [
      { action: 'open', title: 'Ver ahora' }
    ]
  };
  
  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const deepLink = event.notification.data?.deepLink || '/client/dashboard';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(deepLink) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(deepLink);
    })
  );
});
`;

if (!fs.existsSync(envDirectory)) {
  fs.mkdirSync(envDirectory, { recursive: true });
}

fs.writeFileSync(targetPathProd, envConfigFile);
fs.writeFileSync(targetPathDev, envConfigFile);
fs.writeFileSync(targetSwPath, firebaseSwContent.trim() + '\n');
console.log(`Environment files generated at ${envDirectory}`);
console.log(`Firebase messaging service worker generated at ${targetSwPath}`);
