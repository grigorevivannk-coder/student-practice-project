import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { enablePush } from "../site/js/push-client.js";

function fakePush(permission = "granted") {
  const calls = [];
  const worker = new EventTarget();
  worker.state = "installing";
  const registration = { installing: worker };
  const browser = {
    isSecureContext: true,
    PushManager: class {},
    Notification: {
      async requestPermission() {
        calls.push("permission");
        return permission;
      }
    },
    navigator: {
      serviceWorker: {
        async register(url, options) {
          calls.push("register");
          assert.match(url, /\/site\/firebase-messaging-sw\.js$/);
          assert.equal(options.scope, new URL("./firebase-cloud-messaging-push-scope/", url).href);
          setImmediate(() => {
            worker.state = "activated";
            worker.dispatchEvent(new Event("statechange"));
          });
          return registration;
        }
      }
    }
  };
  const loadClient = async () => ({
    messaging: {},
    sdk: {
      async getToken(_app, options) {
        calls.push("token");
        assert.equal(worker.state, "activated");
        assert.deepEqual(options, { vapidKey: "test-key", serviceWorkerRegistration: registration });
        return "test-token";
      }
    }
  });
  return { calls, parameters: { browser, key: "test-key", loadClient } };
}

test("регистрация ждёт активации worker перед запросом токена", async () => {
  const { calls, parameters } = fakePush();
  assert.equal(await enablePush(parameters), "test-token");
  assert.deepEqual(calls, ["permission", "register", "token"]);
});

test("при отказе браузера worker не регистрируется", async () => {
  const { calls, parameters } = fakePush("denied");
  await assert.rejects(enablePush(parameters), /Разрешение на уведомления не выдано/);
  assert.deepEqual(calls, ["permission"]);
});

test("пустая конфигурация обнаруживается до запроса разрешения", async () => {
  const { calls, parameters } = fakePush();
  await assert.rejects(enablePush({ ...parameters, key: "" }), /публичный ключ Web Push/);
  assert.deepEqual(calls, []);
});

test("фоновый worker показывает data push один раз и открывает путь Pages", async () => {
  const [worker, settings] = await Promise.all([
    readFile(new URL("../site/firebase-messaging-sw.js", import.meta.url), "utf8"),
    readFile(new URL("../site/js/firebase-settings.js", import.meta.url), "utf8")
  ]);
  const shown = [];
  let click;
  let background;
  let opened;
  const sandbox = vm.createContext({
    URL,
    location: { href: "https://example.github.io/repo/firebase-messaging-sw.js" },
    clients: { openWindow: href => { opened = href; } },
    registration: { showNotification: (...args) => shown.push(args) },
    addEventListener(name, handler) {
      assert.equal(name, "notificationclick");
      click = handler;
    },
    importScripts(path) {
      assert.equal(path, "./js/firebase-settings.js");
      vm.runInContext(settings, sandbox);
    },
    firebase: {
      initializeApp(options) { assert.ok(options.projectId && options.appId); },
      messaging: () => ({ onBackgroundMessage: handler => { background = handler; } })
    }
  });
  sandbox.self = sandbox;
  vm.runInContext(worker, sandbox);
  background({ notification: { title: "Уже показано FCM" } });
  assert.equal(shown.length, 0);
  background({ data: { title: "Тест", body: "Текст" } });
  assert.equal(shown.length, 1);
  assert.equal(shown[0][0], "Тест");
  assert.equal(shown[0][1].body, "Текст");
  let closed = false;
  click({
    notification: { data: shown[0][1].data, close() { closed = true; } },
    stopImmediatePropagation() {},
    waitUntil() {}
  });
  assert.equal(closed, true);
  assert.equal(opened, "https://example.github.io/repo/");
});
