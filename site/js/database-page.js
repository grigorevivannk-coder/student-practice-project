const field = id => document.getElementById(id);
const form = field("item-form");
const fields = field("item-fields");
const rows = field("rows");
const empty = field("empty");
const status = field("status");
const saveStatus = field("save-status");

try {
  const [{ app, auth, onAuthStateChanged }, databaseSdk] = await Promise.all([
    import("./firebase.js"),
    import("https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js")
  ]);
  const { getDatabase, ref, push, set, onValue, serverTimestamp } = databaseSdk;
  const db = getDatabase(app);
  let current;
  let unsubscribe;

  onAuthStateChanged(auth, user => {
    if (user?.uid === current?.uid && current) return;
    unsubscribe?.();
    form.reset();
    rows.replaceChildren();
    empty.hidden = true;
    saveStatus.textContent = "";
    field("auth-link").hidden = Boolean(user);
    fields.disabled = !user;
    status.textContent = user ? "Загружаем записи…" : "Войдите через Firebase, чтобы увидеть свои записи.";

    current = user && { uid: user.uid, items: ref(db, `users/${user.uid}/items`) };
    if (!current) return;
    const session = current;
    unsubscribe = onValue(session.items, snapshot => {
      if (current !== session) return;
      rows.replaceChildren();
      snapshot.forEach(child => {
        const { name, category, createdAt } = child.val();
        const row = rows.insertRow(0);
        const date = new Date(createdAt);
        for (const value of [name, category, Number.isFinite(date.getTime()) ? date.toLocaleString("ru-RU") : ""]) {
          row.insertCell().textContent = value ?? "";
        }
      });
      empty.hidden = rows.childElementCount > 0;
      status.textContent = `Записи пользователя ${user.email || user.uid}`;
    }, error => {
      if (current === session) status.textContent = `Ошибка чтения: ${error.message}`;
    });
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const session = current;
    if (!session || fields.disabled) return;
    const name = field("name").value.trim();
    const category = field("category").value.trim();
    if (!name || name.length > 120 || category.length > 80) {
      saveStatus.textContent = "Введите название до 120 символов и категорию до 80 символов.";
      return;
    }
    fields.disabled = true;
    saveStatus.textContent = "Сохраняем запись…";
    try {
      await set(push(session.items), { name, category, createdAt: serverTimestamp() });
      if (current !== session) return;
      form.reset();
      saveStatus.textContent = "Запись сохранена.";
    } catch (error) {
      if (current === session) saveStatus.textContent = `Ошибка записи: ${error.message}`;
    } finally {
      if (current === session) fields.disabled = false;
    }
  });
} catch (error) {
  status.textContent = `Не удалось подключить Realtime Database: ${error.message}`;
}
