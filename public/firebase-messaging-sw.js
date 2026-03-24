importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyAYuoK_O-M4pTXVZKKEXkH7VO1cJvL_zTY",
  authDomain: "crisis-mesh.firebaseapp.com",
  projectId: "crisis-mesh",
  storageBucket: "crisis-mesh.firebasestorage.app",
  messagingSenderId: "687043180779",
  appId: "1:687043180779:web:6bf12e83ad3140db04e6ae",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/shield-alert.png'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
