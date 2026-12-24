# Деплой «Гримуара» на GitHub Pages и настройка онлайн-комнат

## 1. Публикация на GitHub Pages (рядом с портфолио)

«Гримуар» настроен с относительным `base: './'` и изолированным PWA `scope: './'`, поэтому он **не конфликтует** с основным портфолио `<username>.github.io`:

- Портфолио: `https://<username>.github.io/`
- Гримуар: `https://<username>.github.io/dnd-grimoire/`

### Шаги публикации
1. Создайте новый репозиторий `dnd-grimoire` на GitHub и запушьте проект в ветку `main`.
2. Откройте в репозитории **Settings → Pages → Build and deployment → Source** и выберите **GitHub Actions**.
3. Workflow [.github/workflows/deploy.yml](.github/workflows/deploy.yml) автоматически соберёт и опубликует сайт при каждом `git push` в `main`.
4. На телефонах (iOS Safari: «Поделиться → На экран «Домой»», Android Chrome: «Установить приложение») сайт устанавливается как полноэкранное PWA-приложение.

---

## 2. Настройка бесплатной синхронизации комнат (Firebase Realtime Database)

Занимает ~3 минуты и работает в РФ/СНГ без VPN (бесплатный план Spark: 100 одновременных подключений, не засыпает при простое).

1. Зайдите на [console.firebase.google.com](https://console.firebase.google.com/) и создайте новый проект (Google Analytics можно отключить).
2. В меню слева откройте **Build → Realtime Database → Create Database**.
3. Выберите регион **Europe (europe-west1)** и режим запуска **Start in test mode** (или сразу задайте правила ниже).
4. Скопируйте URL базы вида:
   `https://<имя-проекта>-default-rtdb.europe-west1.firebasedatabase.app`
5. Во вкладке **Rules** задайте правила доступа только для ветки `rooms`:
   ```json
   {
     "rules": {
       "rooms": {
         "$roomCode": {
           ".read": true,
           ".write": true
         }
       }
     }
   }
   ```
6. **Куда вставить URL:**
   - **Вариант 1 (сразу в сборку):** добавьте в GitHub репозитории переменную/секрет или файл `.env.local`:
     ```env
     VITE_FIREBASE_DB_URL=https://<имя-проекта>-default-rtdb.europe-west1.firebasedatabase.app
     ```
   - **Вариант 2 (без пересборки):** нажмите в шапке «Гримуара» кнопку **«Комната» → «Настроить Firebase»** и вставьте URL. При создании комнаты URL автоматически вошьётся в QR-код и ссылку-приглашение, поэтому игрокам ничего вводить не придётся.
