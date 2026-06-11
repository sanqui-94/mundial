# Mundial Predictor — Roadmap

World Cup 2026 prediction pool for ~15 friends.
Stack: **Next.js 16 (App Router) · React 19 · Tailwind 4 · Prisma 6 · Neon Postgres · Auth.js v5 · pnpm**.

---

## ✅ Done (this session)

### Foundation
- [x] Scaffolded Next.js 16 app (TypeScript, App Router, `src/`, Tailwind 4, pnpm).
- [x] Installed deps: `@prisma/client` + `prisma` (**pinned to v6** — v7 forces driver adapters), `next-auth@beta` (v5), `bcryptjs`, `zod`.
- [x] Configured pnpm build approval for Prisma; `build` script runs `prisma generate`.

### Data model (`prisma/schema.prisma`)
- [x] Full model: `User`, `Group`, `Team`, `GroupPrediction`/`GroupResult`,
      `KnockoutMatch`/`KnockoutPrediction`/`KnockoutResult`,
      `GlobalQuestion`/`GlobalPrediction`/`GlobalResult`.
- [x] 48 teams · 12 groups (A–L).
- [x] Knockout supports **R32 → R16 → QF → SF → F** with generic slot labels
      (`slotHome`/`slotAway`), nullable real-team fields, and per-match
      `opensAt`/`lockedAt` (option A: progressive unlock, real-team picks).

### Auth (build step 1)
- [x] Auth.js v5 credentials provider, JWT sessions, `id` + `isAdmin` on session
      (`src/auth.ts`, `src/types/next-auth.d.ts`).
- [x] `/register` + `/login` pages, zod-validated bcrypt server actions
      (`src/lib/actions/auth.ts`), React 19 `useActionState` forms.
- [x] Route guards: `requireUser()` / `requireAdmin()` (`src/lib/auth-helpers.ts`).
- [x] Landing page + minimal `/dashboard` with sign-out.

### Database + seed (build step 2)
- [x] `prisma/seed.ts`: 12 groups, 48 teams (verified by Santiago), full 31-match
      knockout tree, 4 global questions, admin account.
- [x] Schema pushed to Neon (`pnpm db:push`) and seeded (`pnpm db:seed`).
- [x] Production build passes; dev server boots, routes render 200.

**Admin login:** `sanqui.94@gmail.com` / `sanqui-mundial-26` (change after first login).

---

## 🔜 To do (rest of project, in build order)

### 3. Group predictions — `/predict/groups` ✅ DONE
- [x] Server component loads 12 groups + teams + this user's existing picks.
- [x] Per group: pick 1st and 2nd; 2nd dropdown excludes the 1st pick.
- [x] Server action `saveGroupPrediction` upserts on `@@unique([userId, groupId])`,
      re-validates team membership + distinctness + lock server-side.
- [x] **Lock logic**: per-group `lockedAt` → card renders read-only (`isLocked` in
      `src/lib/lock.ts`). **Decision: per-group locks** (a single global date is just
      setting all 12 to the same value).
- [x] Dashboard tile links in; `done` counter on the page.
- Note: no lock dates set yet (no admin UI), so all groups are currently open.

### 4. Admin results + scoring (group stage) ✅ DONE
- [x] `/admin/results/groups`: admin sets `GroupResult` (1st/2nd per group),
      upsert via `saveGroupResult` (`src/lib/actions/results.ts`), admin-gated.
- [x] **Scoring engine (calc-on-read)** `src/lib/scoring.ts`:
      both exact = 3; one position exact **or** right pair swapped = 1.5; else 0.
- [x] `/leaderboard`: name + total points only (no peeking at picks),
      current user highlighted, ties broken alphabetically.
- [x] Dashboard: leaderboard tile added; admin button now points to
      `/admin/results/groups` (proper `/admin` hub comes in step 7).

### 5. Knockout predictions — `/predict/knockout` ✅ DONE
- [x] `/admin/knockout`: admin assigns real `homeTeam`/`awayTeam` +
      `opensAt`/`lockedAt` per match (datetimes entered in browser TZ, stored UTC).
      Changing teams deletes picks for teams no longer in the matchup.
- [x] User picks winner from the **two** assigned teams (`saveKnockoutPrediction`
      validates teams assigned, winner plays, open + not locked).
- [x] **Progressive reveal**: admin-driven — matches without assigned teams show
      dashed slot placeholders ("1E", "Winner M3"); a match opens once teams are
      assigned, `opensAt` (if set) passed, and not locked (`isMatchOpen` in lock.ts).
- [x] Scoring: correct winner = 2 pts, folded into `getLeaderboard()`
      (verified end-to-end: pick + result → +2 on leaderboard).
- [x] `/admin/results/knockout`: set `KnockoutResult` per assigned match.
- [x] Dashboard: Knockouts tile live; admin link row (group results /
      knockout matches / knockout results).

### 6. Global predictions — `/predict/globals` ✅ DONE
- [x] 4 questions, each with own `lockedAt` (locked → read-only answer).
- [x] Player questions: text answer; number questions: numeric input
      (whole numbers enforced server-side).
- [x] Scoring: player exact = 3 (**case/accent-insensitive**: "mbappe" matches
      "Mbappé"); number exact = 3, within ±1 = 1. Verified e2e (+4 on leaderboard).
- [x] `/admin/results/globals`: set `GlobalResult` per question
      (shared `GlobalQuestionCard` with `admin` flag).
- [x] Dashboard: Global questions tile live + admin link.

### 7. Admin tooling + polish ✅ DONE
- [x] `/admin` hub (gated by `requireAdmin`): tiles with status counts
      (results set, matches assigned, players registered).
- [x] `/admin/lock-dates`: per-group `lockedAt` + "all groups at once" row +
      per-question locks (`setLockDate` in `src/lib/actions/locks.ts`).
      Empty value = clear/keep open. Knockout dates stay in `/admin/knockout`.
- [x] `/dashboard`: completion badges per section (x/12 groups, x/assigned
      knockouts, x/4 globals); single Admin panel link.
- [x] `/leaderboard`: points breakdown table — Groups / Knockouts / Globals / Total.
- [x] Shared nav for authed pages: routes moved into `src/app/(app)/` route group
      (URLs unchanged), `(app)/layout.tsx` + `AppNav` (active link, admin link,
      sign-out). Per-page "← Dashboard" links removed.

### 8. Deploy — prep done, panel steps pending
Target: **hPanel Node.js Web App** (GitHub-import deploy), reusing the existing
seeded Neon DB. Full instructions in `DEPLOY.md`.
- [x] Prod build verified locally (`pnpm build` + `pnpm start -p 3100`, all routes OK).
- [x] pnpm-on-Hostinger: panel has a pnpm package-manager option but runs it via
      corepack, so `packageManager` is pinned to Hostinger's version (**11.5.3**);
      local pnpm self-switches to the pin. pnpm 11 migrations: build approvals →
      `allowBuilds` in pnpm-workspace.yaml; two fresh transitive deps excluded from
      the new `minimumReleaseAge` policy (removable after a lockfile refresh).
      Install + full build verified locally under 11.5.3, lockfile unchanged.
- [x] `trustHost: true` already set in `src/auth.ts` (works behind Hostinger proxy).
- [x] `.env.example` committed (un-gitignored); `.env` stays ignored.
- [ ] Push repo to private GitHub repo.
- [ ] Create Node.js app in hPanel, set commands + env vars
      (`DATABASE_URL`, fresh `AUTH_SECRET`, `AUTH_URL`), deploy.
- [ ] Smoke test in prod per DEPLOY.md checklist; change admin password;
      clean dev test users from Neon before inviting friends.

---

## Open questions / decisions pending
- **Third-place slot resolution** for knockout is admin-manual (option A) — fine for 15 friends.

## Decisions settled
- **Group scoring (swapped pair):** both teams right but in swapped order = 1.5
  (same as one exact position) — rewards picking the right two qualifiers.
- **Groups lock:** per-group `lockedAt` (a global date = set all 12 the same).
- **Scoring trigger:** computed on read — no stored `points` column.
- **Knockout picks:** option A — admin assigns real teams, users pick the winner.

## Known notes
- Seed prints a harmless `MODULE_TYPELESS_PACKAGE_JSON` warning (ESM reparse). Left as-is.
- Prisma warns `package.json#prisma` is deprecated (removed in v7); fine on v6.
- `.env` holds real Neon creds + `AUTH_SECRET` — keep out of git (already gitignored).
