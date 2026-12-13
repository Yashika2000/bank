# Shinrai Bank

A small practice online-banking app. **Practice money only, not a real bank.**

- **Web:** React + TypeScript (Vite)
- **API:** Node + TypeScript (Fastify), SQLite (better-sqlite3), argon2 passwords, cookie sessions
- **Shared:** Zod schemas and types used by both sides

What you can do: open an account (starts with 10,000 yen), log in, see your balance, transfer to another
account by branch code and account number, see an account statement, and get a bell notification when money arrives.

The public home page introduces the demo and links to login and signup. Signed-in customers can open their
profile from the header avatar; contact details are clearly labelled sample data. Balance visibility is saved
per account in the current browser and applies across the dashboard, transfers, statements, and profile.
Opening a notification marks that notice as unread; the bell also offers a separate "Mark all as read" action.

## 1. Install the tools

- Node.js 24 (`node --version`)
- pnpm (see https://pnpm.io/installation), then `pnpm --version`

## 2. Install and run

```bash
pnpm install          # installs everything for all three packages

pnpm seed             # optional: creates demo customers aiko, kenji and mika
pnpm dev:api          # terminal 1: API on http://127.0.0.1:3000
pnpm dev:web          # terminal 2: web app on http://localhost:5173
```

Open http://localhost:5173. If you ran the seed, log in as `aiko` with password `demo-password-123`
(the seed prints every account number, so you can transfer between the demo users).

The database is the file `apps/api/bank.db`. Delete it to start from scratch.

### Deploy the complete website on Render

Use a Node Web Service with the repository root as its root directory:

| Setting | Value |
| --- | --- |
| Build command | `pnpm install --frozen-lockfile --prod=false && pnpm build` |
| Start command | `pnpm start` |
| Health check path | `/api/health` |
| Environment | `NODE_ENV=production`, `HOST=0.0.0.0` |

The build creates `apps/web/dist`. The API serves the built website at `/`, its assets at `/assets/`,
and the API under `/api/` on the same domain. Direct links such as `/login` and `/dashboard` work too.
Production startup fails with a clear message if the website build is missing. Render supplies `PORT`.
If a `NODE_VERSION` override is already set in Render, set it to `24` to match the project runtime.

SQLite uses the local filesystem. To retain demo accounts across redeploys, use a persistent disk and
set `DB_PATH` to a file on that disk (for example `/var/data/bank.db` for a disk mounted at `/var/data`).

## 3. Tests and type checks

```bash
pnpm test             # API tests: auth, transfers, statement, notifications
pnpm typecheck        # TypeScript check for all packages
pnpm --filter @bank/web test # Transfer amount validation checks
```

The tests include the important ones from the build guide: 100 transfers at once (money is conserved, nothing goes
negative), the same Idempotency-Key sent twice (money moves once), and a forced error after the balances are
updated (everything is rolled back).

## 4. Where things are

```
packages/shared/src     constants.ts, schemas.ts (Zod), types.ts (API response shapes)
apps/api/src
  app.ts                builds the server (used by server.ts and by the tests)
  server.ts             starts it
  seed.ts               demo data
  db/                   schema.ts (all tables), connection.ts
  lib/                  errors.ts (error codes), time.ts, session.ts, cookies.ts, loginLimiter.ts
  modules/
    auth/               signup, login, logout, sessions, passwords (argon2)
    accounts/           /api/me and the account lookup
    transfers/          ledger.ts (moveMoney) and service.ts (createTransfer): the important part
    statement/          paged statement query
    notifications/      notification rows, list, mark all as read
apps/api/test           vitest tests
apps/web/src
  api/                  fetch wrapper and one function per endpoint
  components/           Header (with the bell), DialogProvider, Field, ProtectedLayout
  hooks/queries.ts      TanStack Query hooks (balance, notifications every 30 s, statement, lookup)
  pages/                Landing, OpenAccount, Login, Dashboard, Transfer, Statement, Profile
  lib/                  formatYen, dates, idempotency key, error text
```

## 5. How the main rules are enforced

- **Money is an integer number of yen.** There are no decimals anywhere.
- **A transfer is one database transaction** (`BEGIN IMMEDIATE`): balances, transfer row, two ledger rows and the
  recipient's notification are saved together or not at all (`transfers/service.ts`).
- **Retries are safe.** The web app sends an `Idempotency-Key` that it creates when the confirm dialog opens.
  The same key with the same request returns the first result; the same key with a different request is rejected.
- **Balances cannot go negative.** The service checks first, and the database has a CHECK constraint as a last defence.
- **The ledger always balances.** Every transfer has one debit and one credit. The opening deposit comes from a
  system account (branch 000), so all balances together always add up to zero.
- **Sessions:** a random id in an httpOnly, SameSite=Strict cookie. They end after 30 minutes without use.
- **Same error shape everywhere:** `{ code, message, details? }`. The web app shows each one in a dialog.

## 6. Notes

- Versions in the `package.json` files are ranges (for example `^5.0.0`). After the first `pnpm install`, the
  `pnpm-lock.yaml` file pins the exact versions. Commit it.
- pnpm 10 blocks install scripts by default. The root `package.json` already allows the ones this project needs
  (`better-sqlite3`, `argon2`, `esbuild`). If you still see a native module error, run `pnpm approve-builds`.
- The browser only ever talks to `localhost:5173`. Vite forwards `/api` to the API, so there is no CORS setup.
- Login is limited to 5 wrong passwords per minute for each username and address. The account lookup is limited
  to 30 requests per minute per address.

## 7. Not included yet (next steps)

PIN to confirm transfers, CSV statement download, live notifications (Server-Sent Events), Docker Compose,
Postgres, Japanese language and dark mode, splitting into separate services.
