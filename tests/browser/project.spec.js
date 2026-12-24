import { test, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";

const mockFile = name => fileURLToPath(new URL(name, import.meta.url));
const javascriptHeaders = { "Content-Type": "text/javascript", "Access-Control-Allow-Origin": "*" };

test.beforeEach(async ({ page }) => {
  await page.route("https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/**", route => {
    const css = route.request().url().endsWith(".css");
    return route.fulfill({
      path: css ? "node_modules/bootstrap/dist/css/bootstrap.min.css" : "node_modules/bootstrap/dist/js/bootstrap.bundle.min.js",
      contentType: css ? "text/css" : "text/javascript"
    });
  });
  await page.route("https://www.gstatic.com/firebasejs/11.10.0/*.js", route => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    if (name === "firebase-app.js") {
      return route.fulfill({
        headers: javascriptHeaders,
        body: "export const initializeApp = options => ({ options }); export const getApps = () => [];"
      });
    }
    if (name === "firebase-messaging.js") {
      return route.fulfill({
        headers: javascriptHeaders,
        body: `
          export const isSupported = async () => true;
          export const getMessaging = app => app;
          export const getToken = async (_app, { serviceWorkerRegistration }) => {
            if (serviceWorkerRegistration.active?.state !== "activated") throw new Error("Worker not active");
            return "browser-test-token";
          };
          export const onMessage = (_app, callback) => {
            window.testPushMessage = callback;
            return () => { delete window.testPushMessage; };
          };
        `
      });
    }
    return route.fulfill({ path: mockFile(name.replace(".js", ".mock.js")), headers: javascriptHeaders });
  });
  await page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm",
    route => route.fulfill({ path: mockFile("supabase.mock.js"), headers: javascriptHeaders }));
});

test("главная страница показывает таблицу и мобильное меню Bootstrap", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.getByRole("table").getByRole("cell", { name: "Bootstrap 5" })).toBeVisible();
  const link = page.getByRole("link", { name: "Firebase Auth" });
  await expect(link).toBeHidden();
  await page.getByRole("button", { name: "Открыть меню" }).click();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page.getByRole("heading", { name: "Firebase Authentication" })).toBeVisible();
});

test("Firebase Google, привязка GitHub, выход и отдельный вход через GitHub", async ({ page }) => {
  await page.goto("./firebase-auth.html");
  await page.getByRole("button", { name: "Войти через Google" }).click();
  await expect(page.locator("#user")).toHaveText("google.com@example.test");
  await page.getByRole("button", { name: "Привязать GitHub" }).click();
  await expect(page.getByRole("button", { name: "GitHub привязан" })).toBeDisabled();
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page.locator("#user")).toBeHidden();
  await page.getByRole("button", { name: "Войти через GitHub" }).click();
  await expect(page.locator("#user")).toHaveText("github.com@example.test");
});

test("Supabase возвращает с Google и GitHub, поддерживает почту и выход", async ({ page }) => {
  await page.goto("./supabase-auth.html");
  for (const [label, provider] of [["Google", "google"], ["GitHub", "github"]]) {
    await page.getByRole("button", { name: "Войти через " + label }).click();
    await expect(page.locator("#user")).toHaveText(provider + "@example.test");
    await page.getByRole("button", { name: "Выйти" }).click();
    await expect(page.locator("#user")).toBeHidden();
  }
  await page.getByLabel("Почта").fill("student@example.test");
  await page.getByLabel("Пароль").fill("test-password");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("status")).toContainText("Подтвердите адрес");
  await page.getByRole("button", { name: "Войти по почте" }).click();
  await expect(page.locator("#user")).toHaveText("student@example.test");
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page.getByRole("button", { name: "Войти по почте" })).toBeEnabled();
});

test("форма добавляет запись и очищает список при выходе", async ({ page }) => {
  await page.goto("./database.html");
  await expect(page.getByRole("button", { name: "Добавить" })).toBeDisabled();
  await page.getByRole("link", { name: "Войти через Firebase" }).click();
  await page.getByRole("button", { name: "Войти через Google" }).click();
  await page.getByRole("link", { name: "Открыть список записей" }).click();
  await expect(page.getByText("Записей пока нет.")).toBeVisible();
  await page.getByLabel("Название").fill("   ");
  await page.getByRole("button", { name: "Добавить" }).click();
  await expect(page.locator("#save-status")).toContainText("Введите название");

  await page.getByLabel("Название").fill(" <b>Тестовая запись</b> ");
  await page.getByLabel("Категория").fill(" Учёба ");
  await page.getByRole("button", { name: "Добавить" }).click();
  await expect(page.locator("#save-status")).toHaveText("Запись сохранена.");
  await expect(page.getByRole("cell", { name: "<b>Тестовая запись</b>" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Учёба" })).toBeVisible();
  await expect(page.getByLabel("Название")).toHaveValue("");
  await page.evaluate(() => window.testFirebaseSession(null));
  await expect(page.locator("#rows tr")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Добавить" })).toBeDisabled();
});

test("сайт и Flutter Web получают токен и сообщение через один service worker", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await page.goto("./push.html");
  await page.getByRole("button", { name: "Включить Push" }).click();
  await expect(page.locator("#token")).toHaveText("browser-test-token");
  await expect(page.locator("#status")).toContainText("Service worker активен");
  const workerScope = await page.evaluate(async () => {
    const registrations = await navigator.serviceWorker.getRegistrations();
    return registrations[0].scope;
  });
  expect(workerScope).toBe(new URL("firebase-cloud-messaging-push-scope/", new URL("./", page.url())).href);
  await page.evaluate(() => window.testPushMessage({ data: { title: "Тест сайта" } }));
  await expect(page.locator("#message")).toHaveText("Тест сайта");

  await page.getByRole("link", { name: "На главную" }).click();
  await page.getByRole("link", { name: "Flutter Web", exact: true }).click();
  await page.locator("flt-semantics-placeholder").evaluate(element => element.click());
  await page.getByRole("button", { name: "Включить Push" }).click();
  const flutterContent = page.locator("flt-semantics");
  await expect(flutterContent.getByText("Service worker активен. FCM-токен получен.")).toBeVisible();
  await expect.poll(() => page.evaluate(() => typeof window.testPushMessage)).toBe("function");
  await page.evaluate(() => window.testPushMessage({ notification: { title: "Тест Flutter", body: "Сообщение" } }));
  await expect(flutterContent.getByText("Последнее сообщение: Тест Flutter · Сообщение")).toBeVisible();
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(1);
});
