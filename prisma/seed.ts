import { PrismaClient, KnockoutRound, AnswerType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * Teams per group, read from the FIFA World Cup 2026 — Round of 32 bracket image.
 *
 * ⚠️  VERIFY THESE before relying on them. The 2026 field is not fully decided
 * and flags were read from a low-res image. `code` is an ISO 3166-1 alpha-2
 * (or gb-sct / gb-eng) used to build a flag URL from flagcdn.com.
 * Fix any wrong names/codes here, then re-run `pnpm db:seed`.
 */
const GROUPS: Record<string, { name: string; code: string }[]> = {
  A: [
    { name: "Mexico", code: "mx" },
    { name: "South Africa", code: "za" },
    { name: "South Korea", code: "kr" },
    { name: "Czechia", code: "cz" },
  ],
  B: [
    { name: "Canada", code: "ca" },
    { name: "Bosnia and Herzegovina", code: "ba" },
    { name: "Qatar", code: "qa" },
    { name: "Switzerland", code: "ch" },
  ],
  C: [
    { name: "Brazil", code: "br" },
    { name: "Morocco", code: "ma" },
    { name: "Haiti", code: "ht" },
    { name: "Scotland", code: "gb-sct" },
  ],
  D: [
    { name: "United States", code: "us" },
    { name: "Paraguay", code: "py" },
    { name: "Australia", code: "au" },
    { name: "Türkiye", code: "tr" },
  ],
  E: [
    { name: "Germany", code: "de" },
    { name: "Curaçao", code: "cw" },
    { name: "Côte d'Ivoire", code: "ci" },
    { name: "Ecuador", code: "ec" },
  ],
  F: [
    { name: "Netherlands", code: "nl" },
    { name: "Japan", code: "jp" },
    { name: "Sweden", code: "se" },
    { name: "Tunisia", code: "tn" },
  ],
  G: [
    { name: "Belgium", code: "be" },
    { name: "Egypt", code: "eg" },
    { name: "Iran", code: "ir" },
    { name: "New Zealand", code: "nz" },
  ],
  H: [
    { name: "Spain", code: "es" },
    { name: "Cape Verde", code: "cv" },
    { name: "Saudi Arabia", code: "sa" },
    { name: "Uruguay", code: "uy" },
  ],
  I: [
    { name: "France", code: "fr" },
    { name: "Senegal", code: "sn" },
    { name: "Norway", code: "no" },
    { name: "Iraq", code: "iq" },
  ],
  J: [
    { name: "Argentina", code: "ar" },
    { name: "Algeria", code: "dz" },
    { name: "Austria", code: "at" },
    { name: "Jordan", code: "jo" },
  ],
  K: [
    { name: "Portugal", code: "pt" },
    { name: "DR Congo", code: "cd" },
    { name: "Uzbekistan", code: "uz" },
    { name: "Colombia", code: "co" },
  ],
  L: [
    { name: "England", code: "gb-eng" },
    { name: "Croatia", code: "hr" },
    { name: "Ghana", code: "gh" },
    { name: "Panama", code: "pa" },
  ],
};

const flagUrl = (code: string) => `https://flagcdn.com/w80/${code}.png`;

/**
 * Round of 32 matchups as generic slot codes, read top-to-bottom from the
 * bracket image (left side first, then right side). Order = bracket position.
 */
const R32: [string, string][] = [
  // left side
  ["1E", "3ABCDF"], // M1
  ["1I", "3CDFGH"], // M2
  ["2A", "2B"], // M3
  ["1F", "2C"], // M4
  ["2K", "2L"], // M5
  ["1H", "2J"], // M6
  ["1D", "3BEFIJ"], // M7
  ["1G", "3AEHIJ"], // M8
  // right side
  ["1C", "2F"], // M9
  ["2E", "2I"], // M10
  ["1A", "3CEFHI"], // M11
  ["1L", "3EHIJK"], // M12
  ["1J", "2H"], // M13
  ["2D", "2G"], // M14
  ["1B", "3EFGIJ"], // M15
  ["1K", "3DEIJL"], // M16
];

const GLOBAL_QUESTIONS: {
  slug: string;
  label: string;
  answerType: AnswerType;
}[] = [
  { slug: "top-scorer", label: "Top scorer (Golden Boot)", answerType: AnswerType.player },
  { slug: "dirtiest-player", label: "Dirtiest player (most fouls)", answerType: AnswerType.player },
  { slug: "total-penalties", label: "Total penalties in the tournament", answerType: AnswerType.number },
  { slug: "total-red-cards", label: "Total red cards in the tournament", answerType: AnswerType.number },
];

async function seedGroupsAndTeams() {
  for (const [code, teams] of Object.entries(GROUPS)) {
    const group = await prisma.group.upsert({
      where: { code },
      update: { name: `Group ${code}` },
      create: { code, name: `Group ${code}` },
    });

    for (const team of teams) {
      await prisma.team.upsert({
        where: { name: team.name },
        update: { flagUrl: flagUrl(team.code), groupId: group.id },
        create: { name: team.name, flagUrl: flagUrl(team.code), groupId: group.id },
      });
    }
  }
  console.log("✓ 12 groups + 48 teams");
}

/**
 * Build the full knockout tree. R32 uses real slot codes; later rounds
 * reference winners of prior matches generically ("Winner M1"). Teams are
 * filled in later by the admin (option A — real-team picks).
 */
async function seedKnockoutBracket() {
  // Wipe + rebuild bracket so re-seeding is deterministic. Safe because no
  // predictions reference these until the tournament is live.
  await prisma.knockoutResult.deleteMany();
  await prisma.knockoutPrediction.deleteMany();
  await prisma.knockoutMatch.deleteMany();

  type MatchDef = { round: KnockoutRound; slotHome: string; slotAway: string };
  const defs: MatchDef[] = [];

  // R32 (M1..M16)
  for (const [slotHome, slotAway] of R32) {
    defs.push({ round: KnockoutRound.R32, slotHome, slotAway });
  }

  // Helper to add a round whose slots are "Winner M{n}" of the previous round.
  const addWinnerRound = (round: KnockoutRound, fromStart: number, pairs: number) => {
    for (let i = 0; i < pairs; i++) {
      const a = fromStart + i * 2;
      const b = a + 1;
      defs.push({ round, slotHome: `Winner M${a}`, slotAway: `Winner M${b}` });
    }
  };

  addWinnerRound(KnockoutRound.R16, 1, 8); // M17..M24 from M1..M16
  addWinnerRound(KnockoutRound.QF, 17, 4); // M25..M28 from M17..M24
  addWinnerRound(KnockoutRound.SF, 25, 2); // M29..M30 from M25..M28
  addWinnerRound(KnockoutRound.F, 29, 1); // M31 from M29..M30

  await prisma.knockoutMatch.createMany({
    data: defs.map((d, i) => ({
      round: d.round,
      label: `Match ${i + 1}`,
      ordering: i + 1,
      slotHome: d.slotHome,
      slotAway: d.slotAway,
    })),
  });

  console.log(`✓ ${defs.length} knockout matches (R32→F)`);
}

async function seedGlobalQuestions() {
  for (const q of GLOBAL_QUESTIONS) {
    await prisma.globalQuestion.upsert({
      where: { slug: q.slug },
      update: { label: q.label, answerType: q.answerType },
      create: q,
    });
  }
  console.log(`✓ ${GLOBAL_QUESTIONS.length} global questions`);
}

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME ?? "Admin";

  if (!email || !password) {
    console.log("• Skipped admin seed (set SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD)");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { email },
    update: { isAdmin: true },
    create: { email, name, passwordHash, isAdmin: true },
  });
  console.log(`✓ Admin user: ${email}`);
}

async function main() {
  await seedGroupsAndTeams();
  await seedKnockoutBracket();
  await seedGlobalQuestions();
  await seedAdmin();
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
