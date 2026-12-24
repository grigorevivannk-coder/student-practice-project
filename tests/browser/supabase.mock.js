const key = "test-supabase-session";

export function createClient() {
  let onChange;
  let session = JSON.parse(localStorage.getItem(key));

  function change(email) {
    session = email ? { user: { email } } : null;
    localStorage.setItem(key, JSON.stringify(session));
    onChange("SESSION_CHANGED", session);
  }

  return { auth: {
    onAuthStateChange(handler) {
      onChange = handler;
      queueMicrotask(() => handler("INITIAL_SESSION", session));
    },
    async signInWithOAuth({ provider, options: { redirectTo } }) {
      localStorage.setItem(key, JSON.stringify({ user: { email: provider + "@example.test" } }));
      window.location.assign(redirectTo);
      return {};
    },
    async signInWithPassword({ email }) {
      change(email);
      return { data: { session } };
    },
    async signUp() { return { data: { session: null } }; },
    async signOut() { change(null); return {}; }
  } };
}
