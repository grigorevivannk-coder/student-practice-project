import assert from "node:assert/strict";
import test from "node:test";

const project = process.env.GCLOUD_PROJECT ?? "demo-student-practice";
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const dbHost = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert.match(authHost ?? "", /^(?:127\.0\.0\.1|localhost):\d+$/);
assert.match(dbHost ?? "", /^(?:127\.0\.0\.1|localhost):\d+$/);

async function account(name) {
  const response = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `${name}@example.test`, password: "example-password", returnSecureToken: true })
  });
  assert.equal(response.status, 200);
  return response.json();
}

function request(path, { user, method = "GET", data } = {}) {
  const url = new URL(`http://${dbHost}/${path}.json`);
  url.searchParams.set("ns", `${project}-default-rtdb`);
  if (user) url.searchParams.set("auth", user.idToken);
  return fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data)
  });
}

test("правила разрешают владельцу писать и читать записи и закрывают доступ остальным", async () => {
  const [owner, other] = await Promise.all([account("owner"), account("other")]);
  const list = `users/${owner.localId}/items`;
  const item = `${list}/item1`;
  const data = { name: "Тест", category: "", createdAt: { ".sv": "timestamp" } };
  const write = await request(item, { user: owner, method: "PUT", data });
  assert.equal(write.status, 200, await write.text());
  const read = await request(list, { user: owner });
  assert.equal(read.status, 200);
  const items = await read.json();
  assert.equal(items.item1.name, "Тест");
  assert.equal(items.item1.category, "");
  assert.equal(typeof items.item1.createdAt, "number");

  for (const user of [other, undefined]) {
    assert.equal((await request(list, { user })).status, 401);
    assert.equal((await request(`${list}/foreign`, { user, method: "PUT", data })).status, 401);
  }
  for (const invalid of [{ ...data, name: "" }, { ...data, createdAt: "дата" }, { ...data, extra: true }]) {
    assert.equal((await request(`${list}/invalid`, { user: owner, method: "PUT", data: invalid })).status, 401);
  }
});
