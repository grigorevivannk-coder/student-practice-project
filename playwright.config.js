import { defineConfig } from "@playwright/test";

const basePath = (process.env.PAGES_BASE_PATH ?? "/preview").replace(/\/$/, "");
export default defineConfig({
  testDir: "./tests/browser",
  use: {
    baseURL: `http://127.0.0.1:4173${basePath}/`,
    browserName: "chromium",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH }
  },
  webServer: {
    command: "node tests/browser/server.js",
    url: `http://127.0.0.1:4173${basePath}/`,
    timeout: 15000
  }
});
