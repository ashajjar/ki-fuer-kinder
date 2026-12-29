# KI für Kinder

A German-language chat app for children. It answers questions in a simple, kid-suitable way and is meant to stay conservative: if a question could cause harm, the assistant should refuse and point the child to an adult.

The initial promise of this project:

- Families **self-host** the app.
- Chat and image generation go to a **local Ollama** instance.
- Image generation is **optional**.
- The app includes **no telemetry**.

This repository is the source for that self-hosted family app.

## Safety

The assistant is instructed to be very cautious and to refuse dangerous, adult, illegal, medical, financial, or emotionally heavy topics. That behavior currently comes from a system prompt sent to the model, plus a kid-friendly prefix on image prompts.

Parents stay in the loop. This app is a helper, not a substitute for supervision. Read [LIMITATIONS.md](LIMITATIONS.md) before letting a child use it.

## Requirements

- Node.js 18 or newer
- [Ollama](https://ollama.com/) running locally
- Chat model, default `gpt-oss:20b`:

```bash
ollama pull gpt-oss:20b
```

- Optional image model, default `x/flux2-klein:4b`:

```bash
ollama pull x/flux2-klein:4b
```

If the image model is missing, chat still works. Image requests fail until the model is installed.

## Setup

```bash
git clone <repository-url>
cd ki-fuer-kinder
cp server/.env.example server/.env
```

Edit `server/.env` and set a long random `JWT_SECRET`. Then:

```bash
npm install
npm start
```

- Frontend: [http://localhost:3000](http://localhost:3000)
- API: [http://localhost:3001](http://localhost:3001)

Create a parent account in the app, set a 4-digit PIN, and keep the password and PIN with the parent.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | API port |
| `JWT_SECRET` | see [LIMITATIONS.md](LIMITATIONS.md) | Signs parent login tokens. Set a unique value. |
| `DB_PATH` | `./data/app.db` | SQLite database path |
| `OLLAMA_URL` | `http://localhost:11434` | Local Ollama URL |
| `OLLAMA_MODEL` | `gpt-oss:20b` | Chat model |
| `OLLAMA_IMAGE_MODEL` | `x/flux2-klein:4b` | Optional image model |
| `OLLAMA_IMAGE_WIDTH` | `512` | Image width, clamped to 256–1024 |
| `OLLAMA_IMAGE_HEIGHT` | `512` | Image height, clamped to 256–1024 |

Copy values from `server/.env.example`. Keep `server/.env` and `server/data/` private.

## What is stored

The app keeps family data on the machine that runs the server, plus a few keys in the browser.

**Server database (`server/data/app.db` by default)**

- Parent email address
- Password hash
- Account creation time
- Child profile: display name and avatar
- Full chat history as JSON, including generated images that were saved with messages

**Browser (`localStorage`)**

- Login token: `ki-fuer-kinder:auth-token`
- PIN lock for this browser: `ki-fuer-kinder:lock:v1:<userId>`
- Older installs may still have leftover keys `ki-fuer-kinder:chat:v1` and `ki-fuer-kinder:profile:v1`

Chat messages are sent to the configured Ollama URL. With the default local URL, they stay on that machine. The app itself does not send analytics.

## How to delete data

There is no account-deletion button yet.

- Delete a single conversation with the **×** button in the sidebar.
- Log out to remove the login token from that browser.
- To remove a family completely, stop the server and delete the SQLite files (`app.db`, `app.db-wal`, `app.db-shm`) under `server/data/`, or the path set in `DB_PATH`.
- In the browser, clear site data for this app to remove the PIN hash, token, and any leftover local keys.

Deleting the database removes every account on that server.

## Scripts

```bash
npm start          # API + frontend
npm run start:client
npm run server
npm test
npm run build
```

## Limitations

Known gaps, including the default JWT secret and the browser PIN lock, are listed in [LIMITATIONS.md](LIMITATIONS.md).

## License

Copyright (C) 2026 Ahmad Hajjar

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as published by the Free Software Foundation, version 3 of the License.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the [LICENSE](LICENSE) file for more details.

If you run a modified version of this app as a network service, AGPL-3.0 requires you to offer the corresponding source to the people who use that service.
