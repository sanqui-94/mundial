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
3. Build settings ("Configuración de compilación"):

   | Setting | Value |
   |---|---|
   | Framework preset | Next.js |
   | Branch | `main` |
   | Node.js version | 22.x |
   | Package manager | **pnpm** |
   | Build command | `pnpm run build` |
   | Output directory | `.next` |

   - Hostinger invokes pnpm **through corepack**, where pnpm refuses to self-switch
     versions. `package.json#packageManager` must therefore match Hostinger's pnpm
     (currently **11.5.3**) or the install fails with a version-pin error. Locally
     any pnpm ≥ 10 invoked directly self-switches to the pin automatically.
   - `pnpm run build` runs `prisma generate && next build`; the Prisma Linux engine
     is fetched during install on Hostinger, so local macOS builds are irrelevant.
   - pnpm 11 config lives in `pnpm-workspace.yaml`: `allowBuilds` approves the
     Prisma postinstall scripts (the old `package.json#pnpm.onlyBuiltDependencies`
     is ignored), and `minimumReleaseAgeExclude` whitelists two transitive deps
     published <24h before first deploy (pnpm 11's supply-chain age policy rejects
     them otherwise; the exclusions can be dropped after a future lockfile refresh).

### 3. Environment variables (in the panel, before first deploy)

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon **pooled** connection string (same DB as dev — already seeded) |
| `AUTH_SECRET` | Fresh secret for prod: `openssl rand -base64 32` (do not reuse the dev one) |
| `AUTH_URL` | `https://<your-domain>` — must include the `https://` scheme |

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
