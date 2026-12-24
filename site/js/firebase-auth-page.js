const status = document.querySelector("#status");
const userInfo = document.querySelector("#user");
const google = document.querySelector("#google");
const github = document.querySelector("#github");
const logout = document.querySelector("#logout");

try {
  const {
    auth, googleProvider, githubProvider, signInWithPopup, signOut,
    onAuthStateChanged, linkWithPopup
  } = await import("./firebase.js");
  let user;
  let busy = false;

  function render() {
    const linked = user?.providerData.some(provider => provider.providerId === "github.com");
    google.hidden = Boolean(user);
    google.disabled = busy || user === undefined;
    github.disabled = busy || user === undefined || Boolean(linked);
    github.textContent = linked ? "GitHub привязан" : user ? "Привязать GitHub" : "Войти через GitHub";
    logout.hidden = !user;
    logout.disabled = busy;
    userInfo.hidden = !user;
    userInfo.textContent = user ? user.displayName || user.email || user.uid : "";
  }

  async function run(action) {
    busy = true;
    render();
    try {
      await action();
    } catch (error) {
      status.textContent = error.code === "auth/account-exists-with-different-credential"
        ? "Этот адрес уже используется. Войдите через Google и нажмите «Привязать GitHub»."
        : `Ошибка Firebase: ${error.code ?? error.message}`;
    } finally {
      busy = false;
      render();
    }
  }

  onAuthStateChanged(auth, sessionUser => {
    user = sessionUser;
    status.textContent = user ? "Вход выполнен." : "Вы не вошли в аккаунт.";
    render();
  });
  google.addEventListener("click", () => run(() => signInWithPopup(auth, googleProvider)));
  github.addEventListener("click", () => run(async () => {
    if (user) {
      user = (await linkWithPopup(user, githubProvider)).user;
      status.textContent = "Аккаунт GitHub привязан.";
    } else {
      await signInWithPopup(auth, githubProvider);
    }
  }));
  logout.addEventListener("click", () => run(() => signOut(auth)));
} catch (error) {
  status.textContent = `Не удалось подключить Firebase: ${error.message}`;
}
