# Brief 1 — kit docs, gitignore whitelist, template comment (criteria 1, 2, 7)

## 1. Goal

Kit sites commit a URL-only `.env.production` holding `SITE=<canonical>`. Your
unit makes the kit whitelist that file and teaches every dev-build-astro doc
that setup writes `SITE=<site_url>` to `.env.production` instead of `.env`.
Plan decisions D7, D8 and criteria 1, 2 (the clone gate) and 7.

## 2. Numbered acceptance criteria

- C1: `.gitignore` holding `.env*` followed by `kit/pattern-gitignore` leaves
  `.env.production` unignored while `.env`, `.env.local`,
  `.env.production.local` stay ignored.
- C2 (clone gate): `git add` on a fixture project with that `.gitignore`
  tracks `.env.production`.
- C7: `setup.md` contains `.env.production` and never `.env as SITE` or
  `Write `[output_path]/.env``; no dev-build-astro `.md` matches
  `/written to .*\.env as SITE|writes? `?\.env`? (with|containing|holding)
  `?SITE|SITE.*written to <[^>]*>\/\.env\b/`; `kit/README.md` and
  `kit/pattern-env.example` contain `.env.production`, and env.example never
  says `The build writes .env`.
- Planned tests (already committed, red today): run command in section 7.
  They must go green by your diff alone. A planned test that stays red or is
  wrong is a mismatch — return it, never edit the test.

## 3. Read-first list

- `kit/pattern-gitignore`, `kit/pattern-env.example`
- `kit/README.md` — env table ~line 220, "Multi-Environment URL Strategy" tier 3 + workflow
- `subroutines/phases/setup.md` — frontmatter, Input `site_url` row, tree listing, `.env` write instruction
- `subroutines/phases/version-migration.md` — Input + invocation line
- `subroutines/phases/environment-check.md`, `subroutines/phases/post-build-gate.md` (SITE_URL row)
- `SKILL.md` — frontmatter `site_url`, Subroutines row for `phases/version-migration`
- `kit/pattern-astro-config-template.mjs` lines ~43-50 (comment) and `test/mpa-navigation/kit-config.mjs` (same comment byte)
- `.claude/skills/dev-build-astro/test/committed-site-env.test.mjs` (assertions you must satisfy; read-only)
- The skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (all under `.claude/skills/dev-build-astro/`):

1. `kit/pattern-gitignore`: add the line `!.env.production` beside
   `!.env.development`, under a comment saying it holds URL-only config
   (follow the existing comment style).
2. `kit/pattern-env.example`: describe `.env.production` as the committed
   production SITE source; drop any `The build writes .env` phrasing.
3. `kit/README.md`: env table — `.env.production` row committed, holding
   `SITE=<site_url>` written by the build from the handoff; fix `.env` row
   (it no longer receives SITE; keep it ignored for secrets); tier-3 row and
   the production go-live workflow line name `.env.production`.
4. `subroutines/phases/setup.md`: the write instruction becomes `.env.production`
   holding `SITE=<site_url>`; delete the `.env` write; fix the tree listing
   and `site_url` input row to say `.env.production`.
5. `SKILL.md`: frontmatter `site_url` description says it is written to
   `<output_path>/.env.production` as `SITE`; the Subroutines table row for
   `phases/version-migration` names inputs `output_path, site_url`.
6. `subroutines/phases/version-migration.md`: Input gains `site_url`
   (optional, the approved canonical URL); the invocation line gains
   `[--site-url <url>]`; add the note: without `site_url` the migrator
   writes no `.env.production` and the site keeps halting `SITE_URL_MISSING`
   until SITE is supplied.
7. `subroutines/phases/environment-check.md`: note the existing-project
   branch passes `site_url` to version-migration when the handoff carries it
   (one line is enough).
8. `subroutines/phases/post-build-gate.md`: the row saying the build
   supplies SITE through `.env` becomes `.env.production`.
9. The stale-claim docs (each holds `written to <output_path>/.env as SITE`
   or equivalent): `subroutines/analytics/apply-config.md`,
   `subroutines/analytics/consent-lifecycle.md`,
   `subroutines/analytics/ga4-direct.md`, `subroutines/analytics/gtm.md`,
   `subroutines/phases/build-verify.md`,
   `subroutines/phases/team-data-integration.md`,
   `subroutines/phases/whole-skill-default.md`,
   `subroutines/targeted/failing-checks.md`,
   `subroutines/targeted/missing-fields.md`,
   `subroutines/targeted/rendered-review.md`. Change each claim so SITE is
   written to `.env.production` (smallest edit that satisfies the regex in
   C7; keep surrounding prose).
10. `kit/pattern-astro-config-template.mjs` comment ~line 45: the tier-3
    comment `.env (build-provided)` → `.env.production (committed
    build-provided)` or equivalent wording naming `.env.production`.
11. `test/mpa-navigation/kit-config.mjs`: update the same comment to match
    the template byte-for-byte — `run.js` drift-checks this file against the
    template, so copy the exact comment line.

No interfaces consumed from other units; none exported. No code besides
items 10-11 comments.

## 5. Do-not, reasons and exceptions

- Do not edit any test file except the `kit-config.mjs` comment (it is a
  byte-mirror of the template, not an expectation). Tests are locked; a red
  or wrong planned test is a mismatch you return, never fix.
- Do not change `kit/pattern-site-url.cjs`, `pattern-astro-config-template.mjs`
  code (comment only), or any resolution order — helper bytes and precedence
  are frozen by the leaf design.
- Do not un-ignore `.env` or `.env.local`; only `.env.production` joins the
  committed set. `.env.development` stays the dev source.
- Do not rewrite doc prose beyond what the criterion and design require —
  smallest true edit per file.
- Do not touch files outside the owned list; other units own
  `scripts/migrate-to-baseline.js` and `scripts/lib/architecture/site-url-check.js`.
- Return a mismatch with evidence instead of widening scope; the exception
  is a revised brief from A authorizing the change.

Restated: scope is doc/gitignore text plus one matched comment pair; a
conflict returns a mismatch, never a silent widening.

## 6. Ordered steps

1. Edit `kit/pattern-gitignore` (accepts C1, C2 clone gate).
2. Edit `kit/pattern-env.example` and `kit/README.md` env sections (C7).
3. Edit `setup.md` (C7 setup assertions).
4. Edit `SKILL.md` frontmatter + Subroutines row (C7).
5. Edit `version-migration.md`, `environment-check.md`, `post-build-gate.md`.
6. Sweep the 11 stale-claim files with the regex in C7 until zero matches.
7. Edit the template comment, then copy the exact comment text into
   `kit-config.mjs`.
8. Run section-7 commands; commit only your chunk (one commit).

Advisory size: ~17 files, under ~70 turns.

## 7. Commands

Install deps first:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Targeted tests (from plan; run in your worktree root):

- `bun test ./.claude/skills/dev-build-astro/test/committed-site-env.test.mjs -t 'whitelists'` (seconds)
- `bun test ./.claude/skills/dev-build-astro/test/committed-site-env.test.mjs -t 'criterion 2'` (minutes: installs + builds a real fixture clone)
- `bun test ./.claude/skills/dev-build-astro/test/committed-site-env.test.mjs -t 'criterion 7'` (seconds)

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the
printed `check <label>: <exit> <path>` line. Run each once; a red rerun is
evidence, not a flaky pass to chase.

## 8. Done-when, evidence and report

Done when all three commands exit 0 on your worktree commit and `git status`
is clean. Your commit that changes `test/mpa-navigation/kit-config.mjs` (a
test-file path under akrogon's path rule) ends with a `Test-Change:` trailer
in the final trailer block, e.g.
`Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/kit-config.mjs kit template comment wording changed; mirror kept byte-equal, no expectation changed`.

Report these fill-in lines (equivalent wording fine):

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
