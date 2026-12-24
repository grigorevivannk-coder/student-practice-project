import { supabaseUrl, supabaseAnonKey } from "./supabase-config.js";

const field = id => document.getElementById(id);
const form = field("auth-form");
const fields = field("auth-fields");
const logout = field("logout");
const status = field("status");
const userInfo = field("user");
const callbackUrl = new URL(location.pathname, location.origin).href;

if (!supabaseUrl || !supabaseAnonKey) {
  status.textContent = "Укажите URL проекта и публичный ключ в настройках Supabase.";
} else {
  try {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    const { auth } = createClient(supabaseUrl, supabaseAnonKey);
    let session;
    let busy = false;

    function render() {
      form.hidden = Boolean(session);
      fields.disabled = busy || session === undefined;
      logout.hidden = !session;
      logout.disabled = busy;
      userInfo.hidden = !session;
      userInfo.textContent = session ? session.user.email || session.user.id : "";
    }

    async function run(action, successMessage) {
      busy = true;
      render();
      try {
        const { data, error } = await action();
        if (error) throw error;
        if (successMessage && !data?.session) status.textContent = successMessage;
      } catch (error) {
        status.textContent = `Ошибка Supabase: ${error.message}`;
      } finally {
        busy = false;
        render();
      }
    }

    auth.onAuthStateChange((_event, currentSession) => {
      session = currentSession;
      status.textContent = session ? "Вход выполнен." : "Вы не вошли в аккаунт.";
      render();
    });
    for (const provider of ["google", "github"]) {
      field(provider).addEventListener("click", () => run(() => auth.signInWithOAuth({
        provider, options: { redirectTo: callbackUrl }
      })));
    }
    form.addEventListener("submit", event => {
      event.preventDefault();
      const email = field("email").value.trim();
      const password = field("password").value;
      if (event.submitter === field("signup")) {
        run(() => auth.signUp({
          email, password, options: { emailRedirectTo: callbackUrl }
        }), "Регистрация отправлена. Подтвердите адрес по ссылке из письма.");
      } else {
        run(() => auth.signInWithPassword({ email, password }));
      }
    });
    logout.addEventListener("click", () => run(() => auth.signOut({ scope: "local" })));
  } catch (error) {
    status.textContent = `Не удалось подключить Supabase: ${error.message}`;
  }
}
