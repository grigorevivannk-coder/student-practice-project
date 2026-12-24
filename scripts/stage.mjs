import { cpSync, existsSync, lstatSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const build = join(root, "flutter_app", "build", "web");
const output = join(root, "dist");
for (const file of ["index.html", "flutter_bootstrap.js", "main.dart.js"]) {
  if (!existsSync(join(build, file))) throw new Error(`Отсутствует результат flutter build web: ${file}`);
}
const index = readFileSync(join(build, "index.html"), "utf8");
if (!/<base href="\/(?:[^/"]+\/)*flutter\/">/.test(index)) {
  throw new Error("Соберите Flutter с --base-href /flutter/ или /REPOSITORY/flutter/.");
}
if (existsSync(output)) {
  if (!lstatSync(output).isDirectory()) throw new Error("Ожидалась обычная папка dist.");
  rmSync(output, { recursive: true });
}
cpSync(join(root, "site"), output, { recursive: true });
cpSync(build, join(output, "flutter"), { recursive: true });
