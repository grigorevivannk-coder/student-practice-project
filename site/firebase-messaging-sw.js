const siteUrl = new URL("./", self.location.href).href;

self.addEventListener("notificationclick", event => {
  if (event.notification.data?.practicePush !== true) return;
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil(self.clients.openWindow(siteUrl));
});

importScripts(
  "./js/firebase-settings.js",
  "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js"
);
firebase.initializeApp(self.projectFirebase.options);
firebase.messaging().onBackgroundMessage(payload => {
  // FCM уже показывает уведомления с notification в фоне.
  if (payload.notification) return;
  return self.registration.showNotification(payload.data?.title ?? "Новое уведомление", {
    body: payload.data?.body ?? "Получено push-сообщение",
    data: { practicePush: true }
  });
});
