import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const basePath = (process.env.PAGES_BASE_PATH ?? "/preview").replace(/\/$/, "") + "/";
const root = resolve("dist");
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".wasm": "application/wasm"
};

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (!path.startsWith(basePath)) throw new Error("Unmatched path");
    const relative = path.slice(basePath.length) + (path.endsWith("/") ? "index.html" : "");
    const file = resolve(root, relative);
    if (!file.startsWith(root + sep)) throw new Error("Invalid path");

    let body;
    if (relative === "js/supabase-config.js") {
      body = 'export const supabaseUrl = "https://example.supabase.co", supabaseAnonKey = "test-key";';
    } else if (relative === "js/firebase-settings.js") {
      body = (await readFile(file, "utf8")) + '\nglobalThis.projectFirebase.vapidKey = "test-key";';
    } else if (relative === "firebase-messaging-sw.js") {
      body = (await readFile(file, "utf8")).replace(
        /https:\/\/www\.gstatic\.com\/firebasejs\/11\.10\.0\/firebase-\w+-compat\.js/g,
        "./firebase-compat-fixture.js"
      );
    } else if (relative === "firebase-compat-fixture.js") {
      body = "self.firebase = { initializeApp() {}, messaging: () => ({ onBackgroundMessage() {} }) };";
    } else {
      body = await readFile(file);
    }

    res.writeHead(200, {
      "Content-Type": contentTypes[extname(file)] ?? "application/octet-stream",
      "Cache-Control": "no-store"
    }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1");
