# Plan: cache-proof

Debate off (`debate: no`); synthesized directly from brief and design. The design has `Open for the plan: none`. Dependency `blocked-by: fresh-bringup` is satisfied: fresh-bringup merged its launch wiring and `fresh-bringup-live.ts` is on this branch's base.

## Read-first

- `issues/open/cache-proof/cache-proof/readiness.yaml` — the grant: inventory shape, cleanup order and absence reads, P1 edit calls bound to proofs.
- `issues/chart/emdash-speed/forks/cache-lifetime.md` — Taken decisions, expected gaps G1/G5, proof records G1c and PG1-PG3.
- `issues/chart/emdash-speed/slots/pg-edits-probe.ts` — working admin-API caller, bearer from project `.env`, `anon()` reader of `cf-cache-status`/`age`.
- `.claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts` — live script template: inventory, inert bootstrap, inputs, fill, package, `cliMain` launch, cleanup order, report.
- `.claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts` — second live script, same template.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` — fixture project: `astro.config.mjs` routeRules (maxAge 300, swr 86400), `seed/seed.json` (menus with `collection` refs to locations, settings, `spring_sale` offer, `/old-offer` redirect), `src/pages/*` routes, `src/offers/spring-sale/variants.ts`, `wrangler.jsonc`.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-*-route.astro` — the cacheHint dependency set each route emits (entry, site, primary menu, footer menu, settings).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` ~2990-3060 — `runEmdashBringUp` writes the wrangler config with `crons: ["* * * * *"]` (every-minute scheduled handler) and `EMDASH_CRON`.
- `package.json` `test:migrate-deploy-workers:typecheck` — pin list for live scripts under `test/live`.
- `learnings/LESSONS.md` — no reusable lesson for this leaf.

## Decisions

- **D1. Product is one live script plus a small pure report module; one wave, serial-solo.** `test/live/cache-proof-live.ts` (orchestration, copied shape from `fresh-bringup-live.ts`) + `test/live/cache-proof-report.ts` (pure logic: `classifyStatus`, `computeVerdicts`, `proveCriteria`, `assembleReport`, exported types `P1Row`, `P2Row`, `Measurement`, `Verdict`). Splitting the verdict/report logic out is what makes the script's own behavior unit-testable without a deploy. No launch-core or kit changes.
- **D2. Naming and marker.** Worker `probe-<YYYYMMDD>-cache-proof-<n>`, `PROBE_INDEX = 1`; derived D1 `<worker>-emdash`, KV `<worker>-emdash-session`, R2 `<worker>-emdash-media`, repo `Tamdoma/<worker>`; gate names per the grant. One project inventory JSON written before the first create, filled after each create; cleanup and absence reads use the inventory, not a prefix.
- **D3. Launch path is exactly fresh-bringup's:** scratch under `<repo>/.temp` (gitignored), GitHub repo create → cp `emdash-kit/site` → seed.json `redirects` dropped (TARGET_NOT_EMPTY guard) → `bun install` → inert Worker deploy for the tag → git init/push → `deploy.yaml`/`registry` inputs (`builds: {}`, `liveness_routes: ["/"]`, `location: enam`) → fill via `startLocalEmDash` dev-bypass → `export.ts` package → `cliMain --launch`. Launch's `claimSetup` saves the admin bearer into `<project>/.env` (`EMDASH_TOKEN=`); the script reads it there, registers it with `registerSecret`, and passes it only inside the run process.
- **D4. Fixture mutation (setup, before push):** add `src/pages/cache-control.astro` — a route that reads no entry, menu, or settings, sets one own tag via `Astro.cache.set({ tags: ["cache-proof-control"] })`, and returns a body containing a run marker — and add `'/cache-control': { maxAge: 300, swr: 86400 }` to `astro.config.mjs` routeRules. It is outside every lifetime verdict.
- **D5. P1 matrix, 12 edit types, each a row.** Per row: warm affected pages plus the unaffected check (HIT, record `age`), apply the edit through the admin API (bearer + `X-EmDash-Request`, `redirect: "manual"`), then read `cf-cache-status` and body on each affected page until the edit shows or a per-row bound (~120 s, logged per read) is hit, and re-read the unaffected check before its natural expiry. Affected/unaffected per edit:
  - `save`, `offer_save`: `PUT /content/<coll>/<id> {data, _rev}`; affected `/about` resp. `/spring-sale` + `/spring-sale/v/alt` + `/spring-sale/v/base`; unaffected `/locations/north-town`.
  - `create`+`publish`: `POST /content/blog {slug, draft}` then `POST .../publish {_rev}` on a probe entry; affected `/blog/<slug>` (cold MISS, body visible); unaffected `/about`.
  - `save` (entry family): same PUT on the new blog entry; affected `/blog/<slug>`.
  - `delete`: `DELETE .../<id>` then `.../permanent` on that entry; affected `/blog/<slug>` warmed to 404 purge (re-read 404, no stale body).
  - `slug_change`: probe `locations` entry added to the primary menu first, warmed, then `PUT /content/locations/<id> {slug, _rev}`; affected the old route (gone) and menu labels/hrefs on every warmed CMS page — expected fail G5, recorded not fixed.
  - `menu`: `PUT /menus/primary/items/<id> {label}`; affected every warmed CMS page; unaffected `/cache-control`.
  - `settings`: `POST /settings {tagline}`; affected every warmed CMS page; unaffected `/cache-control`.
  - `scheduled`: create draft, `POST .../schedule {scheduledAt: now+90s}`; cron is `* * * * *` (deploy-core.ts:2753); affected the new entry's route within ~3 min bound.
  - `redirect_create`: `POST /redirects {source: /cp-redirect, destination: /about}` after warming `/cp-redirect`'s cached 404; affected `/cp-redirect` only — expected gap G1.
  - `redirect_change`: `PUT /redirects/<id> {destination: /spring-sale}` (PG1); affected `/cp-redirect`.
  - `redirect_delete`: `DELETE /redirects/<id>`; affected `/cp-redirect` (cached 301 lingers ~7 min per landing-hub; expected G1).
- **D6. P2 rows:** `after: purge` — the warm HIT → edit → first re-read statuses (expect MISS→HIT refill, no STALE); `after: expiry` — statuses after a route's copy passes 300 s (STALE/UPDATING presence recorded; absence is a valid recorded result per the criterion).
- **D7. P4 status mix** over cold/warm/expired per family: `home` (`/`), `page` (`/about`), `collection` (`/locations/north-town`, `/blog/<probe>`), `offer` (`/spring-sale`), `variant` (`/spring-sale/v/alt`, `/v/base`), `control` (`/cache-control`, tagged in the mix but no verdict), `sitemap` (`/sitemap.xml`, measured, verdict "measured" not pass/fail). Warm everything right after launch, interleave P1 rows, take expired reads once each family's warm copy passes 300 s, then P2-after-expiry on one family and final re-reads.
- **D8. Report.** Script writes `<evidence>/report.json` — every P1 row (edit, affected paths, per-read status/age/marker, timing), P2 rows, the P4 mix table, `verdicts` per family, `criteria` c1-c4 statuses, cleanup steps with absence evidence, blockers — and `report.md` alongside it holding the family→lifetime verdict table plus the G1/G5 gap lines and upstream offers verbatim. The implementer copies both into the leaf's `implementation/` in the registered checkout. Report preserves raw rows verbatim (no prose-only summaries — recorded lesson).
- **D9. Cleanup is the fresh-bringup order verbatim,** refreshed from evidence first: trigger DELETE + list 0 → builds polled every 15 s (10 min bound) until every `build_outcome` terminal, pending at bound stops Worker/Access deletes as a recorded blocker → connection DELETE + second DELETE 404 code 12022 → gate app/token deletes + list reads absent → `wrangler delete` + 404/10007 → `wrangler d1 delete` + 404/7404 → KV delete + list absent → R2 objects + bucket + list absent → repo DELETE + GET 404.
- **D10. Restart boundaries:** one pass per grant; PROBE_INDEX bumps for the single permitted rerun. The script is staged so a crash after launch can be re-run manually from the recorded inventory, but the plan does not add resume machinery — a failed pass records blockers with ids, cleans up, and stops.
- **D11. Test placement.** `cache-proof-live.test.ts` lives in `test/live/` next to the scripts it covers. `bun test` discovers `*.test.ts` recursively, so `test:emdash-conversion` (a `bun test ./.claude/skills/dev-build-emdash/test/` dir run) will pick it up — acceptable: it is a fast pure-logic test with no network. `package.json` `test:migrate-deploy-workers:typecheck` gains `test/live/cache-proof-live.ts` and `test/live/cache-proof-report.ts` (same pin media-range used). `test/live/README.md` is created naming all three scripts and the not-in-verify convention. No `.gitignore` change: scratch lives under `.temp/`, already ignored.

## Interfaces needed

- Admin API calls bound to proofs: content GET/PUT/POST/publish/schedule/unpublish/DELETE/permanent on `/_emdash/api/content/<coll>/<id>`; `PUT /menus/<name>/items/<id>`; `POST /settings`; `POST/PUT/DELETE /redirects`; all with `Authorization: Bearer <EMDASH_TOKEN>` + `X-EmDash-Request`, `redirect: "manual"`.
- Anonymous GET reading `cf-cache-status`, `age`, `location`, status, body marker.
- `cache-proof-report.ts` exports: `classifyStatus(status: string | null): "hit"|"miss"|"stale"|"updating"|"other"|"absent"`; `computeVerdicts(families: string[], rows: P1Row[]): Record<string, Verdict>`; `proveCriteria(input: {p1, p2, measurements, verdicts}): Criteria`; `assembleReport(input): Report`.
- Reused unchanged: `cliMain` launch, `startLocalEmDash`, `export.ts`, `_shared/libraries/secret-env`, the CF/GitHub callers and cleanup helpers copied from `fresh-bringup-live.ts`.

## Waves

### Wave 1 (serial-solo)

**U1 — everything.** Owns `test/live/cache-proof-report.ts`, `test/live/cache-proof-live.ts`, `test/live/README.md`, `package.json` (the two typecheck pins), and the leaf's `implementation/report.{json,md}`. Runs the live pass under the grant, writes the verdict table, cleans up. One unit → serial-solo per the rule.

## Done-criteria → proof

| # | Observation | Boundary + before/after | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (P1 rows) | `bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts` → `report.json` `criteria.c1` | Live edge: per edit type, affected pages MISS/refilled with the edit visible within the measured time, or the stale page + duration named; unaffected check still HIT with rising age. Catches: a purge path that silently misses a dependency. | minutes (inside one ~30-60 min run) | script or kit diff; rerun = bumped PROBE_INDEX |
| 2 (P2) | same run → `criteria.c2`, `p2` rows | After-purge statuses and after-expiry statuses recorded verbatim; STALE/UPDATING presence or absence is the datum. | same run | same |
| 3 (P4 mix) | same run → `status_mix` table | Cold/warm/expired `cf-cache-status` per family. Catches: claiming SWR relief where visitors only ever see MISS. | same run | same |
| 4 (verdicts) | `bun test ./.claude/skills/dev-build-emdash/test/live/cache-proof-live.test.ts` + run's `report.md` verdict table | Pure logic: family fails when any row in its dependency set misses the edit; control excluded; report cites the P1 rows and names G1/G5 with upstream offers. Catches: a green-looking run mapped to wrong verdicts. | seconds (unit) | report-logic diff |
| 5 (cleanup) | same run → `cleanup` block in `report.json` | Every inventory entry's delete plus its authenticated absence read, incl. second connection DELETE 404 code 12022. | inside same run | cleanup diff |

Committed test shown red at synthesis: `check test-cache-proof-live: 1` — `Cannot find module './cache-proof-report'` (0 pass, 1 fail, 1 error). Log: `implementation/check-test-cache-proof-live-1792395996919-3488897.log`. The five live criteria share the single grant pass; each criterion's proof is a section of that run's report, and a failed run's single permitted rerun re-proves all of them. Proof runners exist at `AKROGON_BASE`: `bun test` and direct `bun --env-file` script invocation — no new machinery.

## Docs affected

- `test/live/README.md` (new) — the directory's not-in-verify line plus one row per live script.
- `package.json` — `test:migrate-deploy-workers:typecheck` gains the two new `test/live/` files.
- No agent or human doc describes the live scripts elsewhere; `dev-build-emdash/SKILL.md` stays untouched.

## Risks / notes

- R1: Scheduled-publish row depends on the every-minute cron in the deployed wrangler config; a missed fire inside the ~3 min bound records a named stale page, which is itself a measured result, not a script failure.
- R2: Edge cache is per-location; the run's measurements hold for the operator's colo only — the report labels this limit.
- R3: Redirect rows are expected fails (G1); the unaffected check can still legitimately purge via shared menu/settings deps on rows where it is a CMS page — controlled by using `/cache-control` for menu/settings rows and a CMS page only for entry edits.
- R4: `age`/HIT observations are probabilistic at the edge; cold claims require the first recorded read per route.
- Brief-vs-design: no conflict. Brief lists "a redirect" as seeded content; the fixture seed ships `/old-offer` but the launch path drops `seed.json` redirects for TARGET_NOT_EMPTY, so the redirect the matrix uses is created in-run before the redirect rows (D5) — recorded here for review.
- No credential blockers: `akrogon status` shows no `Missing:` lines; `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`, `TAMDOMA_EMDASH_ADMIN_EMAIL` are consumed via `--env-file` inside the run only.

## Implementation notes

2026-10-19 (check.fix): review findings F1-F4 and review-A Fixes 1-2 require these capture corrections to D5/D6/D7 — they do not change any brief or design decision:

- Unaffected checks re-warm the check path immediately before each edit and re-read it after the write inside its lifetime; create/publish rows stop sharing one pre-publish read and stop hardcoding `unaffected_age_rising`. Redirect and scheduled rows also sample the check once mid-poll (~120 s) so a multi-minute affected poll cannot span an expiry blind. Executable check: each P1 row's `reads` contains the check's `before` and `after` reads; `unaffected_hit` and `unaffected_age_rising` are never literal constants.
- P2 refill rows (D6): `after: purge` takes a second read after the marker-first read so the sequence ends on a HIT (the refill); `after: expiry` keeps polling (≤60 s, one read / 3 s) until HIT or bound and records every status seen. Executable check: each p2 row has ≥2 statuses ending in `hit`.
- P4 (D7): the blog probe path is warmed after publish so its expired read lands before the DELETE; `report.measurements` must carry every measured path's cold/warm/expired triple with real statuses — `proveCriteria` gains `expected_families`, failing on a missing/incomplete family or a `reconstructed` measurement. Executable check: c3 lists `incomplete_families` and `missing_families`/`reconstructed` when the evaluator is fed fewer families than expected.
- Slug-change unaffected check is `/cache-control` (a CMS page shares the menu dependency, so no CMS page is independent of a slug change — B F1); the menu and slug_change rows warm and poll every warmed CMS path (`p.cmsPaths`) in parallel rather than a fixed two-page subset.
