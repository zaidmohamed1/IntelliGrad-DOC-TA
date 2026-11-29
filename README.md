# IntelliGrad Auth Module

Login, Registration, the Doctor section and the TA section of IntelliGrad,
copied from the main app into one standalone project.

```bash
pnpm install
pnpm dev        # http://localhost:5175
```

Set `VITE_API_URL` (and optionally `VITE_SOCKET_URL`) in `.env` to use the real
backend. Without it, the same built-in demo auth as the main app is used.

## Files and images

Chat messages (team channels and private chats) can carry images and files;
task submissions open the same way. All of it goes through
`src/services/fileStorage.ts` and `src/components/FileAttachment.tsx`.

- With `VITE_API_URL`: `POST /files` (multipart `file`, `scope`) → `{ id, url }`.
  The backend must check that the session can read `scope` when serving `url`.
- Without it: file bytes are kept in IndexedDB (`ig-files`); messages only store
  a reference, so files survive refreshes.
- `scope` is `team:<teamId>` or `dm:<conversationId>`. The client also checks it
  before opening a file.

## Flow

- `/signin` — Login (university email, demo error with password `wrongpassword`).
- `/register` → `/basic` → `/academic` → `/interests` → `/review` → `/success`
  — Registration for **Doctor, TA or Student**, with profile picture upload.
- `/register/success` — "Your account has been created successfully." Nothing
  happens automatically; **Sign In to IntelliGrad** signs the new account in.
- Doctor / TA → `/dashboard`, `/supervisor/requests`, `/supervisor/calendar`,
  `/supervisor/chats`, `/supervisor/doctor-ta-chat` (TA also `/supervisor/chats/:teamId/leader`).
- Student → `/profile` and `/notifications` (Doctor/TA pages redirect students here).

## Layout

- `src/portal/` — the module: auth pages, Doctor/TA pages, layouts, routes.
- `src/components`, `context`, `store`, `services`, `data`, `utils`, `hooks`,
  `constants` — the main app's shared code (auth, store, API, Socket.IO, UI).
