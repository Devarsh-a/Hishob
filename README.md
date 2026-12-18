# Hishob

Personal budget tracker.

## Install dependencies

Use Node.js 24 LTS. Run the following from the repository root in the
same operating system where you plan to run Hishob (Windows PowerShell
for a Windows MongoDB service).

```sh
npm ci
npm ci --prefix client
```

The Vite client uses port 3000 and writes to `client/build` for Electron.
Only public client settings should use the `REACT_APP_` prefix.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run server + client in dev mode |
| `npm run desktop` | Build client and launch Electron |
| `npm run desktop:dev` | Run Electron in dev mode with hot reload |
| `npm run desktop:dist` | Package into Windows installer |
| `npm run dist` | Build client + package with electron-builder |

## Project Structure

```
server.js                 Express API entry point
electron/main.js          Electron main process
client/                   React frontend
config/                   Database connection
controllers/              Route handlers
routers/                  Express routes
models/                   Mongoose schemas
middleware/               Express middleware
```

## First run

Run `npm run setup` in the project root to generate a random JWT signing
secret once. It keeps any existing secret. Add your MongoDB connection
string to the root `.env` file alongside the generated line.

```
MONGODB_URL=<your_mongodb_uri>
PORT=5000
JWT_EXPIRES_IN=7d
```

The port and session lifetime shown above are optional defaults.
`MONGODB_URI` also works. Start with `npm run dev` or `npm run desktop`.

## When a session ends

Sign in again with your usual email and password. Hishob issues a fresh token.
The signing secret has no expiry. Changing it signs everyone out.
To sign in less often on a private device, set `JWT_EXPIRES_IN=30d` once,
restart the server and sign in again. This extends the lifetime of newly
issued tokens, including any copies of them.

The Windows installer excludes `.env`. Before installing the new desktop
build, follow [Windows database setup and recovery](WINDOWS-SECURITY.md).
The protected Windows profile takes precedence over development settings
for the database URL and signing secret.
