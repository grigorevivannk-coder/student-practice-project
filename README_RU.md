# Учебный проект

Сайт содержит меню, HTML-таблицу и страницы Firebase Auth, Supabase Auth, Realtime Database и Web Push. Flutter Web открывается из меню. Сайт и Flutter используют один Firebase Web App и один FCM service worker в пределах опубликованного сайта.

## Настройки сервисов

1. В [Firebase Console](https://console.firebase.google.com/project/student-practice-project-3c1ad/overview) откройте **Authentication → Sign-in method** и включите Google и GitHub. Для GitHub укажите данные OAuth App с callback `https://student-practice-project-3c1ad.firebaseapp.com/__/auth/handler`. В **Authentication → Settings → Authorized domains** добавьте домен GitHub Pages и `localhost` для локальной проверки.
2. Создайте или выберите Realtime Database. Проверьте её URL в [site/js/firebase-settings.js](site/js/firebase-settings.js). Из корня проекта после входа в Firebase CLI загрузите правила командой `npx firebase deploy --only database`.
3. В Firebase откройте **Project settings → Cloud Messaging → Web Push certificates**. Вставьте публичный ключ в `vapidKey` в [site/js/firebase-settings.js](site/js/firebase-settings.js). Если ключа ещё нет, воспользуйтесь **Generate key pair**. [Документация Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging/web/get-started)
4. В [Supabase Dashboard](https://supabase.com/dashboard/projects) откройте проект и нажмите **Connect**. Вставьте **Project URL** и **Publishable key** (или публичный **anon key**) в [site/js/supabase-config.js](site/js/supabase-config.js). В **Authentication → Providers** включите Email, Google и GitHub. Для Google и GitHub используйте callback Supabase `https://PROJECT_REF.supabase.co/auth/v1/callback`. Создайте отдельное GitHub OAuth App для Supabase.
5. В Supabase откройте **Authentication → URL Configuration** и укажите адрес опубликованного сайта в **Site URL**. В **Redirect URLs** добавьте полный адрес `supabase-auth.html` для каждого окружения. Например, `https://USERNAME.github.io/REPOSITORY/supabase-auth.html` и `http://localhost:5000/supabase-auth.html`. [Документация Supabase по redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)

Секреты OAuth задаются в консолях Firebase и Supabase. Для файлов проекта нужны только публичные настройки.

## Сборка и тесты

Нужны Node.js 22, Java 21 для Firebase Emulator Suite и Flutter 3.35.7.

```powershell
npm ci
npm test
npm run test:database
npx playwright install chromium

cd flutter_app
flutter pub get
flutter analyze
flutter test
flutter build web --release --pwa-strategy=none --no-web-resources-cdn --base-href /preview/flutter/
cd ..

npm run stage
npm run test:browser
```

- `npm test` проверяет разрешение уведомлений, регистрацию worker и фоновый обработчик FCM.
- `npm run test:database` запускает эмуляторы Auth и Realtime Database и проверяет чтение, запись, валидацию и доступ по UID.
- `npm run test:browser` проверяет меню, таблицу, сценарии Firebase и Supabase, форму списка и связь Flutter Web с Push на пути `/preview/`. Внешние SDK заменяются тестовыми ответами. Браузер регистрирует service worker.
- `flutter test` проверяет показ токена и сообщения, обработку отказа и освобождение подписки.

## Публикация

**GitHub Pages.** Загрузите проект в репозиторий с основной веткой `main`. В **Settings → Pages → Build and deployment → Source** выберите **GitHub Actions**. После push в `main` или запуска **Run workflow** в Actions workflow соберёт и опубликует оба приложения. Рабочий URL появится в задаче `deploy`. [Документация GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

**Firebase Hosting.** Для адреса в корне домена соберите Flutter с `--base-href /flutter/` вместо `/preview/flutter/`, затем из корня выполните `npm run stage`. Для локальной проверки запустите `npx firebase emulators:start --only hosting` и откройте `http://localhost:5000/`. Для публикации выполните `npx firebase login` и `npx firebase deploy --only hosting:main,database`. Публикация использует target `main` из `.firebaserc`.

## Проверка после публикации

- Откройте главную страницу на телефоне или в мобильном режиме браузера. Проверьте меню, таблицу и ссылку **Flutter Web**.
- В Firebase и Supabase по очереди войдите через Google и GitHub и выйдите. В Supabase дополнительно зарегистрируйте тестового пользователя, подтвердите адрес при необходимости и войдите по почте и паролю.
- После входа через Firebase добавьте запись на странице **Realtime DB** и перезагрузите страницу. Под другой учётной записью предыдущая запись не должна появиться.
- На странице **Push** и в **Flutter Web** нажмите **Включить Push**. Проверьте токен и активный `firebase-messaging-sw.js` в DevTools → Application → Service Workers. На одном домене оба приложения используют общий токен.
- В **Firebase Console → Messaging** отправьте тестовое уведомление на полученный токен. Проверьте сообщение в открытой вкладке сайта и отдельно в Flutter. Для фоновой проверки переключитесь на другую вкладку и повторите отправку. [Документация Firebase по приёму сообщений](https://firebase.google.com/docs/cloud-messaging/web/receive-messages)
