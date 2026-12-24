import { enablePush, listenForPush } from "./push-client.js";

const button = document.querySelector("#enable");
const status = document.querySelector("#status");
const token = document.querySelector("#token");
const message = document.querySelector("#message");
let listening;

function listen() {
  listening ??= listenForPush((title, body) => {
    message.textContent = [title, body].filter(Boolean).join(" · ");
  }).catch(error => {
    listening = undefined;
    throw error;
  });
  return listening;
}

button.addEventListener("click", async () => {
  button.disabled = true;
  token.hidden = true;
  status.textContent = "Подключаем уведомления…";
  try {
    token.textContent = await enablePush();
    token.hidden = false;
    await listen();
    status.textContent = "Service worker активен. FCM-токен получен.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

if (globalThis.Notification?.permission === "granted") {
  listen().catch(error => { status.textContent = error.message; });
}
