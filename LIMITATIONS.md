# Limitations

This file records known limits of the current version. It is documentation only.

## Safety

Safety currently depends on the model following a system prompt, and on a kid-friendly prefix for image prompts. There is no separate input filter, output filter, or fail-closed classifier in code.

A model can still produce an unsuitable answer or image. Parents should stay nearby, especially with younger children.

The system prompt is part of the source. People who can read this repository can also read those instructions.

## Default JWT secret

`server/src/auth.ts` uses `JWT_SECRET` from the environment. If that variable is missing, the server falls back to `dev-secret-change-in-production`.

Anyone who can guess or read that fallback can forge login tokens for that server. Set a long random `JWT_SECRET` in `server/.env` before starting the app. The code still contains the fallback.

## PIN lock

The 4-digit PIN is a kid-lock for one browser on one device.

The PIN hash is stored in that browser's `localStorage`. Clearing site data, using another browser, or opening developer tools can bypass the lock. The PIN does not replace the parent password, and it does not protect the server database.

## Stored data and deletion

The server stores the parent email, password hash, child profile, and full chat JSON, including saved images.

There is no in-app account deletion. Removing a family currently means deleting conversations in the UI and/or deleting the SQLite database files. Details are in [README.md](README.md).

## Hosting

The supported setup is a family self-host with local Ollama, optional images, and no telemetry.

`vercel.json` is in the repository for development experiments. On Vercel, SQLite is stored under `/tmp` and does not persist. That setup is not the initial promise of this project and is not suitable for real children's chats.

## Other current gaps

- Registration is open to anyone who can reach the server.
- The login token is stored in `localStorage`.
- There is no parent screen that lists every chat in one review view; parents use the same chat UI after unlocking with the PIN.
- CORS currently allows the requesting origin.
- The HTML document language is still marked as English, while the app UI is German.
