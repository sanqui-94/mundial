# Deploying to Hostinger (hPanel Node.js Web App)

Production setup: Hostinger Node.js app (Business/Cloud plan) running a persistent
`next start`, pointed at the existing seeded Neon database.

## One-time setup

### 1. Push the repo to GitHub

Hostinger deploys from a GitHub repo (redeploys trigger on push). Commit everything
and push to a private repo. `.env` is gitignored — secrets never go to GitHub.

### 2. Create the app in hPanel

1. hPanel → **Websites → Add Website → Node.js Apps**.
2. Choose **Import Git Repository**, authorize GitHub, pick the `mundial` repo.
3. Hostinger auto-detects Next.js but defaults to npm. **Override the commands**
   (this repo is pnpm-only; `package.json#packageManager` pins pnpm for corepack):

   | Setting | Value |
   |---|---|
   | Node.js version | 22.x (any LTS ≥ 20 with corepack works) |
   | Install command | `corepack enable pnpm && pnpm install --frozen-lockfile` |
   | Build command | `pnpm build` |
   | Start command | `pnpm start -p $PORT` |

   - `pnpm build` runs `prisma generate && next build`; the Prisma Linux engine is
     fetched during install on Hostinger, so building locally on macOS is irrelevant.
   - Note the start command is `pnpm start -p $PORT` — **no `--`**. pnpm passes the
     `--` through literally and `next start` then misreads the args (verified locally).
   - If corepack is unavailable on the image, use
     `npm i -g pnpm@10 && pnpm install --frozen-lockfile` as the install command.

### 3. Environment variables (in the panel, before first deploy)

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon **pooled** connection string (same DB as dev — already seeded) |
| `AUTH_SECRET` | Fresh secret for prod: `openssl rand -base64 32` (do not reuse the dev one) |
| `AUTH_URL` | `https://<your-domain>` |

No seed vars needed in prod — the Neon DB is already pushed + seeded.
`trustHost: true` is set in `src/auth.ts`, so Auth.js works behind Hostinger's proxy.

### 4. Deploy + smoke test

Click **Deploy**, then verify on the live URL:

- [ ] `/register` — create a fresh account, land on dashboard
- [ ] `/login` — sign out / sign in again
- [ ] `/predict/groups` — make a pick, reload, pick persisted
- [ ] `/leaderboard` renders
- [ ] Log in as admin → `/admin` hub loads
- [ ] **Change the admin password** (seeded one is in ROADMAP.md)

## Redeploys

Push to the GitHub default branch → Hostinger rebuilds and restarts automatically.
The app can also be restarted manually from hPanel.

## Notes

- Dev test data (test users/predictions) lives in the same DB and will show on the
  prod leaderboard — delete test users via Prisma Studio (`pnpm db:studio`) before
  inviting friends.
- All pages are dynamic (`force-dynamic` / auth’d), so no ISR/cache concerns with a
  single instance.
