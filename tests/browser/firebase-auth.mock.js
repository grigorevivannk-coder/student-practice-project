const storageKey = "test-firebase-user";
let onChange;

export const getAuth = () => ({});
export class GoogleAuthProvider {
  providerId = "google.com";
}
export class GithubAuthProvider {
  providerId = "github.com";
}
export function onAuthStateChanged(_auth, handler) {
  onChange = handler;
  queueMicrotask(() => handler(JSON.parse(localStorage.getItem(storageKey))));
  window.testFirebaseSession = changeUser;
}

function changeUser(user) {
  localStorage.setItem(storageKey, JSON.stringify(user));
  onChange(user);
}

export async function signInWithPopup(_auth, provider) {
  const user = {
    uid: "u1",
    email: provider.providerId + "@example.test",
    providerData: [provider]
  };
  changeUser(user);
  return { user };
}

export async function linkWithPopup(user, provider) {
  const updated = { ...user, providerData: [...user.providerData, provider] };
  changeUser(updated);
  return { user: updated };
}

export async function signOut() {
  changeUser(null);
}
