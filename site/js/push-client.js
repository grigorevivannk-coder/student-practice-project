import { firebaseConfig, vapidKey } from "./firebase-config.js";

const workerUrl = new URL("../firebase-messaging-sw.js", import.meta.url);
const workerScope = new URL("./firebase-cloud-messaging-push-scope/", workerUrl);
let messagingClient;

function getClient() {
  return messagingClient ??= Promise.all([
    import("https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging.js")
  ]).then(async ([appSdk, messagingSdk]) => {
    if (!await messagingSdk.isSupported()) {
      throw new Error("Firebase Messaging не поддерживается в этом браузере.");
    }
    const app = appSdk.getApps().find(app => app.name === "[DEFAULT]") ??
      appSdk.initializeApp(firebaseConfig);
    return { sdk: messagingSdk, messaging: messagingSdk.getMessaging(app) };
  }).catch(error => {
    messagingClient = undefined;
    throw error;
  });
}

export async function registerWorker(serviceWorker) {
  const registration = await serviceWorker.register(workerUrl.href, { scope: workerScope.href });
  if (registration.active?.state === "activated") return registration;

  const worker = registration.installing ?? registration.waiting ?? registration.active;
  if (!worker) throw new Error("Service worker не найден после регистрации.");

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error("Service worker не успел запуститься.")), 15000);
    function finish(error) {
      clearTimeout(timer);
      worker.removeEventListener("statechange", checkState);
      if (error) reject(error);
      else resolve();
    }
    function checkState() {
      if (worker.state === "activated") finish();
      if (worker.state === "redundant") finish(new Error("Service worker не запустился."));
    }
    worker.addEventListener("statechange", checkState);
    checkState();
  });
  return registration;
}

export async function enablePush({
  browser = globalThis, key = vapidKey, loadClient = getClient
} = {}) {
  if (!browser.isSecureContext || !browser.Notification || !browser.navigator?.serviceWorker ||
      !browser.PushManager) {
    throw new Error("Для Push нужен браузер с поддержкой уведомлений и HTTPS или localhost.");
  }
  if (!key) throw new Error("Укажите публичный ключ Web Push в Firebase-конфигурации.");
  const permission = await browser.Notification.requestPermission();
  if (permission !== "granted") throw new Error("Разрешение на уведомления не выдано.");

  const { sdk, messaging } = await loadClient();
  const registration = await registerWorker(browser.navigator.serviceWorker);
  const token = await sdk.getToken(messaging, { vapidKey: key, serviceWorkerRegistration: registration });
  if (!token) throw new Error("FCM-токен не получен.");
  return token;
}

export async function listenForPush(handleMessage) {
  const { sdk, messaging } = await getClient();
  return sdk.onMessage(messaging, payload => {
    handleMessage(
      payload.notification?.title ?? payload.data?.title ?? "Новое уведомление",
      payload.notification?.body ?? payload.data?.body ?? ""
    );
  });
}
