# ArsMessage

ArsMessage — локальный full-stack мессенджер на **Node.js + Express + Socket.IO + Prisma + SQLite** и **React + Vite**. Проект сделан как реальный локальный demo-мессенджер: регистрация, вход, профили, аватары, приватные чаты, группы, каналы, официальный служебный чат, медиа, голосовые, круглые видео-сообщения, реакции, статусы доставки/прочтения, приватность и админ-панель.

Проект не использует платные внешние сервисы. База SQLite создаётся локально в `backend/prisma/dev.db`, загруженные файлы лежат в `backend/src/uploads`.

## Что добавлено в этой версии

- **Официальный чат ArsMessage** создаётся автоматически для каждого пользователя.
- В официальный чат приходят служебные сообщения и коды.
- Команда `/code` выдаёт 6-значный код для обычной синей галочки.
- Команда `/verify 123456` или отправка самого кода подтверждает профиль.
- Если в официальный чат отправить значение `JWT_SECRET` из `backend/.env`, пользователь получает **admin-режим** и **жёлтую галочку**.
- Команда `/admin JWT_SECRET` тоже включает admin-режим.
- Секретное сообщение после успешной проверки заменяется на `[admin secret hidden]`.
- Добавлена страница `/admin`.
- Админ может писать от имени **ArsMessage** в официальный чат, конкретный чат/канал или всем пользователям сразу.
- Admin broadcast и сообщения ArsMessage отправляются в `user:<id>` room, поэтому прилетают на все открытые устройства пользователя.
- Админ может мягко удалить пользователя, чат или канал: сущность помечается удалённой, а не уничтожается из базы.
- При удалении канала владелец получает уведомление в системный чат ArsMessage: `Ваш канал "[канал]" удалён по причине: [причина]`.
- Админ может восстановить мягко удалённых пользователей и чаты.
- Админ может забанить пользователя. Для участников переписок такой аккаунт отображается как **Deleted Account** с ghost-аватаркой.
- Удалённый канал/чат отображается как **Deleted Channel** / **Deleted Chat** с ghost-аватаркой и причиной удаления.
- Добавлены **каналы**.
- В настройках канала можно менять название, описание, username, публичность, подписи сообщений, реакции, slow mode, invite link и админов.
- Группу теперь можно создать **без участников**.
- В сообщениях работает профиль по клику на аватар или имя отправителя.
- Карточка профиля показывает аватар, username, статус, bio/описание, email, дату рождения и дату создания с учётом приватности.
- Настройки приватности расширены в стиле Telegram: online, last seen, фото, bio, email, дата рождения, кто может писать/приглашать/форвардить, read receipts, typing и discoverability.
- Добавлены языки интерфейса: русский, English, українська, қазақша.
- В сайдбаре/хотбаре отображаются галочки профилей и `✓` у выбранного чата.
- В UI добавлены обычные, официальные и admin-галочки.
- Жёлтая галочка означает admin.
- Круглые видео-сообщения/“кружки” сохранены и дополнительно исправлены: backend принимает MIME `video/webm` с codec-параметрами, а frontend показывает понятную ошибку, если камера заблокирована незащищённым LAN-origin.

## Структура

```text
arsmessage/
  backend/
    src/
      server.js
      app.js
      prisma/client.js
      routes/
      controllers/
      middleware/
      sockets/
      services/
      utils/
      uploads/
        avatars/
        media/
        voice/
        video-notes/
        documents/
    prisma/schema.prisma
    package.json
    .env.example
  frontend/
    src/
      main.jsx
      App.jsx
      api/
      components/
      pages/
      hooks/
      context/
      styles/
      assets/
    package.json
    vite.config.js
  README.md
```

## Возможности

### Аккаунты и профили

- Регистрация и вход.
- JWT-аутентификация.
- bcrypt-хеширование паролей.
- Постоянный вход через localStorage.
- Редактирование display name, username, bio, status text, даты рождения и языка интерфейса.
- Загрузка и удаление аватара.
- Просмотр своего и чужого профиля.
- Карточка профиля по клику на аватар/имя в сообщении.
- Карточка показывает аватар, описание/bio, email и дату рождения, если это разрешено настройками приватности.
- Обычная галочка профиля.
- Жёлтая admin-галочка.
- Служебный аккаунт ArsMessage.
- Мягко удалённые и забаненные пользователи для собеседников отображаются как **Deleted Account** с ghost-аватаркой.

### Чаты

- Приватные чаты.
- Группы, включая пустые группы без участников.
- Каналы.
- Официальный служебный чат ArsMessage.
- Переименование группы/канала.
- Описание канала.
- Telegram-like настройки канала: username, public/private, invite link, подписи сообщений, реакции, slow mode.
- Админы канала с отдельными правами: post, edit, delete, invite, pin, manage.
- Пин/архив/мьют чатов.
- Last message preview.
- Unread counters.
- Soft-delete чатов и каналов через admin-панель с причиной удаления.
- Удалённые каналы остаются в списке как **Deleted Channel**, чтобы участники видели, что случилось.

### Сообщения

- Текстовые сообщения.
- Изображения, видео, аудио, документы.
- Голосовые сообщения.
- Круглые видео-сообщения / video notes.
- Reply.
- Forward.
- Edit.
- Delete for me / delete for everyone.
- Pin message.
- Reactions.
- Search inside chat.
- Статусы: sending, sent, delivered, read.
- Рабочие галочки статуса доставки в UI.

### Реальное время

Socket.IO поддерживает:

- отправку сообщений;
- обновление сообщений;
- удаление сообщений;
- typing indicators;
- реакции;
- read receipts;
- online/offline presence;
- обновления чатов;
- событие `user:updated` после получения галочки/admin;
- событие `chat:deleted` после soft-delete чата.

### Приватность

- Кто видит online.
- Кто видит last seen.
- Кто видит фото профиля.
- Кто видит bio.
- Кто видит email.
- Кто видит дату рождения.
- Кто может писать.
- Кто может приглашать.
- Кто может форвардить.
- Read receipts on/off.
- Typing indicators on/off.
- Discover by username on/off.
- Contacts.
- Blocking.

### Admin-панель

Путь: `http://localhost:5173/admin`

Включение admin-режима:

1. Зарегистрируйтесь или войдите.
2. Откройте чат **ArsMessage**.
3. Отправьте значение `JWT_SECRET` из `backend/.env`, например если там:

```env
JWT_SECRET="replace_this_with_a_secure_secret"
```

то в официальный чат отправляется:

```text
replace_this_with_a_secure_secret
```

Можно также отправить:

```text
/admin replace_this_with_a_secure_secret
```

После этого профиль получит жёлтую admin-галочку, а страница `/admin` станет доступна.

В admin-панели можно:

- смотреть статистику;
- отправлять сообщение от имени ArsMessage всем пользователям;
- отправлять сообщение от имени ArsMessage в конкретный чат/канал;
- удалять пользователей мягким удалением;
- восстанавливать пользователей;
- удалять чаты/каналы мягким удалением;
- восстанавливать чаты/каналы.

> Важно: это локальная demo-механика. Для публичного продакшена выдачу admin-прав через `JWT_SECRET` нужно заменить на нормальный bootstrap/role-management flow, audit logs и 2FA.

## Установка backend

Требования:

- Node.js 18+
- npm

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

Health check:

```bash
curl http://localhost:5000/api/health
```

## Установка frontend

Во втором терминале:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## Переменные окружения

Файл `backend/.env.example`:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace_this_with_a_secure_secret"
PORT=5000
CLIENT_URL="http://localhost:5173,http://127.0.0.1:5173"
UPLOAD_DIR="src/uploads"
```

Для нормального локального теста замените `JWT_SECRET` на длинную случайную строку.

## REST API

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

### Users

- `GET /api/users/search?q=`
- `GET /api/users/:id`
- `PATCH /api/users/me`
- `POST /api/users/me/avatar`
- `DELETE /api/users/me/avatar`

### Privacy

- `GET /api/privacy`
- `PATCH /api/privacy`

### Chats

- `GET /api/chats`
- `GET /api/chats/official/me`
- `POST /api/chats/private`
- `POST /api/chats/group`
- `POST /api/chats/channel`
- `GET /api/chats/:chatId`
- `PATCH /api/chats/:chatId`
- `POST /api/chats/:chatId/members`
- `DELETE /api/chats/:chatId/members/:userId`
- `GET /api/chats/:chatId/settings`
- `PATCH /api/chats/:chatId/settings`
- `POST /api/chats/:chatId/admins`
- `DELETE /api/chats/:chatId/admins/:userId`
- `GET /api/chats/:chatId/messages`
- `POST /api/chats/:chatId/messages`

### Messages

- `PATCH /api/messages/:messageId`
- `DELETE /api/messages/:messageId`
- `POST /api/messages/:messageId/read`
- `POST /api/messages/:messageId/reactions`
- `DELETE /api/messages/:messageId/reactions/:reaction`
- `POST /api/messages/:messageId/pin`

### Uploads

- `POST /api/uploads/media`
- `POST /api/uploads/voice`
- `POST /api/uploads/video-note`
- `POST /api/uploads/document`

### Contacts

- `GET /api/contacts`
- `POST /api/contacts/:userId`
- `DELETE /api/contacts/:userId`

### Blocks

- `GET /api/blocks`
- `POST /api/blocks/:userId`
- `DELETE /api/blocks/:userId`

### Admin

Все admin-эндпоинты требуют JWT пользователя с `isAdmin=true`.

- `GET /api/admin/stats`
- `GET /api/admin/users`
- `DELETE /api/admin/users/:userId`
- `POST /api/admin/users/:userId/restore`
- `POST /api/admin/users/:userId/ban`
- `POST /api/admin/users/:userId/unban`
- `GET /api/admin/chats`
- `DELETE /api/admin/chats/:chatId`
- `POST /api/admin/chats/:chatId/restore`
- `POST /api/admin/official-messages`

Пример отправки официального broadcast-сообщения:

```json
{
  "content": "Техническое уведомление ArsMessage",
  "broadcast": true
}
```

Пример отправки в конкретный чат:

```json
{
  "content": "Сообщение в этот чат от ArsMessage",
  "chatId": "CHAT_ID"
}
```

## Socket.IO events

Client to server:

- `auth:join`
- `chat:join`
- `chat:leave`
- `message:send`
- `message:edit`
- `message:delete`
- `message:read`
- `typing:start`
- `typing:stop`
- `reaction:add`
- `reaction:remove`
- `presence:update`

Server to client:

- `message:new`
- `message:updated`
- `message:deleted`
- `message:read`
- `typing:update`
- `reaction:updated`
- `presence:online`
- `presence:offline`
- `chat:updated`
- `chat:deleted`
- `user:updated`
- `error`

## Prisma

Backend использует Prisma `^6.2.0`, потому что в проекте оставлены enum-поля и SQLite. Если после старой версии проекта возникает `P1012` про enum и SQLite, удалите старые зависимости и lock-файл:

```bash
cd backend
rm -rf node_modules package-lock.json
npm install
npx prisma generate
npx prisma migrate dev --name init
```

Если вы уже запускали старую базу до этих обновлений схемы, проще пересоздать локальную demo-БД:

```bash
cd backend
rm -f prisma/dev.db
npx prisma migrate dev --name init
```

В Windows PowerShell:

```powershell
cd backend
Remove-Item prisma/dev.db -ErrorAction SilentlyContinue
npx prisma migrate dev --name init
```

В Windows PowerShell:

```powershell
cd backend
Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
npm install
npx prisma generate
npx prisma migrate dev --name init
```

Основные модели:

- `User`
- `PrivacySettings`
- `Chat`
- `ChatMember`
- `Message`
- `Attachment`
- `Contact`
- `BlockedUser`
- `MessageReaction`
- `ReadReceipt`
- `MessageDeletion`
- `ServiceCode`

Enums:

- `ChatType`: `PRIVATE`, `GROUP`, `CHANNEL`, `OFFICIAL`
- `MessageType`
- `PrivacyVisibility`
- `MessageStatus`
- `AttachmentType`

## Проверка вручную

1. Запустите backend и frontend.
2. Зарегистрируйте пользователя A.
3. Убедитесь, что появился чат ArsMessage.
4. Напишите `/code`, получите код, отправьте его обратно и проверьте синюю галочку.
5. Отправьте `JWT_SECRET` из `.env` в официальный чат и проверьте жёлтую admin-галочку.
6. Откройте `/admin`.
7. Отправьте broadcast от имени ArsMessage.
8. Создайте пустую группу.
9. Создайте канал.
10. Отправьте текст, медиа, voice и круговое video note.
11. Нажмите на аватар отправителя в сообщении и проверьте карточку профиля.
12. Проверьте edit/delete/reply/forward/reactions/pin.
13. Проверьте soft-delete пользователя и чата из admin-панели.
14. Удалите канал из admin-панели с причиной и проверьте уведомление в официальном чате ArsMessage у владельца.
15. Забаньте пользователя и проверьте, что в переписках он стал `Deleted Account` с ghost-аватаркой.
16. Откройте настройки канала и проверьте username, public/private, invite link, slow mode и админов.
17. Проверьте restore/unban пользователя и restore чата.
18. Переключите язык интерфейса в настройках.
19. Проверьте тёмную/светлую тему и мобильный layout.

## Troubleshooting

### Prisma не видит DATABASE_URL

Скопируйте `.env.example` в `.env` внутри папки `backend`.

### Prisma P1012 про enum в SQLite

Убедитесь, что установлены зависимости из текущего `backend/package.json`, где `prisma` и `@prisma/client` имеют версию `^6.2.0`.

### Не появляется admin-панель

Проверьте, что вы отправляете именно значение `JWT_SECRET` из `backend/.env`, без кавычек и лишних пробелов. После успешной проверки профиль должен получить жёлтую галочку, а Socket.IO пришлёт `user:updated`.

### Камера или микрофон не запускаются

Разрешите доступ браузеру. На `localhost` MediaRecorder обычно работает без HTTPS, но в некоторых браузерах настройки приватности могут блокировать запись.

Если frontend открыт как `http://10.x.x.x:5173` или другой LAN-IP, браузер может заблокировать `getUserMedia`, потому что камера/микрофон требуют secure context. Для проверки на этом же ПК откройте `http://localhost:5173`. Для записи с другого устройства в LAN нужен HTTPS/dev certificate или запуск браузера с dev-флагами для небезопасного origin.

### Кружок записался, но не отправляется

В этой версии backend нормализует MIME-типы `video/webm;codecs=...` до `video/webm`, потому что разные браузеры добавляют codec-параметры к Blob от `MediaRecorder`. Если ошибка остаётся, проверьте Network: запрос должен идти на `/api/uploads/video-note`, поле файла должно называться `file`, а размер blob должен быть больше 0.

### Frontend не подключается к backend

Проверьте, что backend запущен на порту `5000`. В dev-режиме CORS автоматически разрешает `localhost`, `127.0.0.1` и приватные LAN-IP вроде `10.66.66.159:5173`. Frontend по умолчанию обращается к backend на `http://<текущий-host>:5000`; при необходимости задайте `VITE_API_URL` в `frontend/.env.local`.

### LAN-IP запуск и CORS

Если открываете frontend как `http://10.66.66.159:5173`, backend должен быть доступен как `http://10.66.66.159:5000`. По умолчанию frontend сам выбирает текущий host и порт `5000`. Чтобы задать API явно, создайте `frontend/.env.local`:

```env
VITE_API_URL="http://10.66.66.159:5000"
```

Для production перечислите origins через запятую в `backend/.env`:

```env
CLIENT_URL="http://localhost:5173,http://10.66.66.159:5173"
```

### Upload отклоняется

Backend проверяет MIME-типы и размер файлов. Используйте распространённые изображения, видео, аудио, документы, ZIP, JSON или CSV.

## Замечания по безопасности

ArsMessage в этом архиве — локальный demo-проект. В нём есть bcrypt, JWT, CORS, Helmet, rate limiting, upload validation и фильтрация приватных данных. Для production нужны дополнительные меры: HTTPS, refresh-token rotation, полноценные роли без выдачи через JWT_SECRET, audit logs, CSRF strategy при cookie-auth, scan uploads, backup strategy и deployment-specific rate limits.

## Account removal appeal flow

This build adds a real appeal flow for deleted or banned accounts.

- When an admin deletes a user, ArsMessage sends the user a system event and stores an official-system notice before the account is invalidated.
- The affected user is redirected to `/account-removed` and sees: `Ваш аккаунт удалён. Можно подать апелляцию.`
- When an admin bans a user, the same screen is shown with blocked-account wording.
- The browser stores only the removal notice locally, removes the auth token, and keeps a public appeal form available.
- The appeal form posts to `POST /api/appeals`, so it still works after the account token has been removed.
- Admins can review appeals in `/admin` under the **Appeals** tab, mark them reviewed, reject them, or approve and restore the account.

New API endpoints:

```text
POST /api/appeals
GET /api/admin/appeals
PATCH /api/admin/appeals/:appealId
```

Because the Prisma schema now includes `AccountAppeal`, reset the local demo database or run a new migration after updating:

```powershell
cd arsmessage/backend
Remove-Item prisma/dev.db -ErrorAction SilentlyContinue
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

## Update: add members from the chat header

This build adds a direct **Add members** button in the chat header for groups and channels.

- Group owners/admins can add new members after creating an empty group.
- Channel owners/admins, or admins with `canInviteUsers`, can add normal channel subscribers.
- The modal supports contacts and global user search by username/display name.
- Existing members, the current user, system accounts, deleted users, and banned users are filtered out.
- Invite privacy is respected: users can restrict invitations to everyone, contacts, or nobody.
- When members are added or removed, the backend emits `chat:updated` to all affected users via Socket.IO.
- Channel admins are still managed separately in **Channel settings → Admins**.
