# Fork notes, slot C: fresh-clone SITE source

One question in this fork. Five parts below.

## 1. Pick, with reason and cost

Pick: keep the halt, make the message actionable.

Reason: SITE is production identity, not a build convenience. It feeds canonical URLs, the sitemap, and the `.build-origin.json` record that later gates and deploy checks read. A build with no SITE from any source has no correct value to use, so it should stop and say exactly how to supply one: `SITE=https://<canonical-domain> npm run build`, or write `SITE=<canonical-domain>` into `.env`. The resolver already ranks the sources (`.claude/skills/dev-build-astro/kit/pattern-site-url.cjs:2`); the halt text at pattern-site-url.cjs:4 names the sources but not the remedy.

Cost: a fresh clone still does not build until a person or agent supplies SITE. Agent verification runs need that one env value every time. That cost is accepted because the alternative values are either wrong (localhost) or a new committed authority (part 2).

Deploy paths where a build lacks SITE today, from inspection:

- D1 Static Workers preview triggers lack SITE. Production bring-up sets it on the production trigger (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3245`, which sets `SITE` via `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:333`), but the preview trigger is created right after with the same build command and no SITE-setting call (deploy-core.ts:3246). Workers Builds is not Pages, so no `CF_PAGES_URL` arrives either. A preview build of a fresh clone halts today unless a file supplies SITE.
- D2 Local and agent builds lack SITE. That is the seed case: setup writes SITE only to the gitignored `.env` (`.claude/skills/dev-build-astro/subroutines/phases/setup.md:82`), and the production-mode `loadEnv` in the config template never reads `.env.development` (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:45`).
- Covered, not gaps: static Workers production (deploy-core.ts:3245), EmDash production (deploy-core.ts:2943 sets `SITE` on the trigger, :3639 repeats it at go-live, :3044 injects it for the local EmDash build; EmDash deletes preview triggers instead of creating them, deploy-core.ts auditEmdashTriggers section), and Pages platform builds (`CF_PAGES_URL` auto-injected, `.claude/skills/dev-build-astro/kit/pattern-env.example:23`; the Pages deploy skill itself consumes a built `dist` and runs no build, `.claude/skills/dev-cf-pages-deploy/SKILL.md` satellite mode section).

## 2. Each rejected option, with reason

- R1 Commit the production URL in a URL-only `.env.production`. Rejected for this leaf. It creates a second authority for the domain: setup already writes the handoff `site_url` to `.env` and calls the handoff the authority (setup.md:82), so a domain change must move two files or the committed one silently wins on every clone. `pattern-gitignore` ignores `.env` and whitelists only `.env.development`; whitelisting `.env.production` creates a committed file whose name invites a later secret, and one committed secret in it is a leak, not a build error. It also changes D1 silently: preview Workers builds would stop halting and instead build with the production URL, so preview canonicals and sitemaps name the production host (see P3).
- R2 Fall back to `.env.development` for production builds. Rejected by all slots and by me. It ships `http://localhost:4321` (`.claude/skills/dev-build-astro/kit/pattern-env.development:4`) into canonicals, sitemap entries, and the build-origin record. It turns a loud halt into wrong production artifacts.
- R3 Read SITE from an existing committed authority (deploy config, wrangler config). Rejected: no such authority exists in the inspected kit. `.env.example` ships `SITE=` blank (pattern-env.example:20). Inventing a new committed file is R1 with extra machinery.
- R4 Derive SITE from the git remote or package metadata. Rejected: no inspected file records the canonical URL in either place, and a repo name is not a domain. This guesses the one value the halt exists to protect.

## 3. Evidence (tier, source, date)

All read 2026-10-27.

- E1, tier 1 (live kit code): pattern-site-url.cjs:2 resolves process SITE, then CF_PAGES_URL, then file SITE; :4 throws `SITE_URL_MISSING` naming sources, no remedy.
- E2, tier 1 (live kit code): pattern-astro-config-template.mjs:45 loads env for `process.env.NODE_ENV ?? 'production'`, so `.env.development` never feeds a plain `astro build`; pattern-env.development:4 holds only the localhost value.
- E3, tier 1 (live kit docs): setup.md:82 writes SITE only to gitignored `.env` with the handoff as authority; pattern-gitignore ignores `.env` and whitelists only `.env.development`; kit/README.md env table (Multi-Environment URL Strategy section) states local `astro build` halts when no source resolves.
- E4, tier 1 (live deploy code): dev-cf-workers-deploy/scripts/deploy-core.ts:3245 sets SITE on the static production trigger (through cf-rest.ts:333); the preview trigger created at :3246 gets no such call. That is D1, the one deploy build path lacking SITE today.
- E5, tier 1 (live deploy code): EmDash is covered at deploy-core.ts:2943 (trigger vars), :3044 (local build env), and :3639 (go-live trigger vars); EmDash deletes preview triggers (auditEmdashTriggers section).
- E6, tier 1 (live kit and deploy docs): pattern-env.example:23 states Pages injects `CF_PAGES_URL`; dev-cf-pages-deploy/SKILL.md satellite mode treats `07-build/dist/` as immutable input and never builds, so that skill has no SITE-less build of its own.
- E7, tier 1 (live checker code): scripts/lib/architecture/site-url-check.js:18 compares the downstream `site-url.cjs` byte-for-byte with the kit pattern, so any message-text change to the pattern makes every downstream copy stale (carries the A/C cost in the fork file).
- E8, tier 2 (unverified intake): INTAKE.md #422 section: Stopsol has no `.env*` file at all and Archival has only committed `.env.development`/`.env.example`; both halt on a fresh clone. Expected behavior is explicitly undecided between building and an explained halt.

## 4. Pitfalls, with what removes each

- P1 The message change re-stales every site the first leaf just upgraded. Leaf 1 (with the taken migrator rewrite) installs byte-equal `site-url.cjs` copies; leaf 2 then changes the pattern text, and Check 27 fails every copy (E7). Worse, the migrator classifies a byte-different helper as a mismatch, so a later run can halt instead of refreshing it. Removed by: leaf 2 ships the migrator treating a stale-but-recognized `site-url.cjs` as refreshable (recopy byte-equal), in the same leaf as the text change, and the acceptance run does upgrade-then-build on one fixture site.
- P2 The actionable message teaches the wrong remedy. If it suggests the localhost value or a placeholder domain for a production build, the build passes and records that URL as production identity. Removed by: the message names only the canonical-domain forms (`SITE=https://<domain>` inline or in `.env`) and says the built output carries this URL as its canonical origin.
- P3 The committed-file option, if revived later, fixes D1 by accident with the wrong host. Preview builds would emit production canonicals. Removed by: deciding preview SITE separately (Q-a below) before any committed production file lands; a committed `.env.production` must never be the preview answer.
- P4 The fresh-clone proof passes because the shell leaked SITE. Agent and CI shells often carry SITE, and the baseline migrator injects `SITE: 'http://localhost'` for its own builds (scripts/migrate-to-baseline.js, `defaultSiteEnv` section), so neither proves the clone case. Removed by: the proof runs with SITE and CF_PAGES_URL unset, in a copy with no `.env` or `.env.production`, and asserts the output names the remedy and is not `require is not defined` (leaf 1's criterion, still holding).
- P5 Stopsol-type sites have no `.env.example` to consult (E8), so a message that only says "set SITE" leaves the reader hunting for the domain. Removed by: the message also points at where the canonical domain lives (hosting dashboard or the site's deploy config), not only at the variable name.

## 5. Questions the fork does not ask

- Q-a What SITE should static Workers preview builds use, now that D1 shows they have none? The preview host does not exist before the version upload, so the choices are production URL, skip-the-build, or a deploy-skill change to set SITE on the preview trigger (deploy-core.ts:3246). This is a deploy decision, not a clone decision, and the fork's two options both leave it unanswered.
- Q-b Should the remedy text live in `pattern-site-url.cjs` (P1 byte cost on every site) or in the config template, which could catch the throw and rethrow with the remedy while keeping the `SITE_URL_MISSING` code? The fork treats the message as a helper change and prices it; the template route may avoid re-staling every helper copy.
- Q-c For agent verification builds that only need "does it build", is a throwaway `SITE=https://example.invalid` acceptable, given the build-origin record then names that origin and later gates read the record? If yes, the halt message can offer it as the verification form, separate from the production form.
