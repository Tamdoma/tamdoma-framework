# Plan: dilutor-fit

Debate off (`debate: no`): synthesized directly from brief.md and design.md.

## Decisions

- **D1 — Artifact.** `00-network/dilutor-eligibility.json`, schema `arch-discover-providers/schemas/dilutor-eligibility.schema.json`, `_schema_version "1.0.0"`. Fields: `schema_version`, `network_id`, `generated_at`, `binding: { config_sha256, pages_sha256, citations_sha256 }`, `pages: [{ site_id, slug, eligible: [url, ...] }]`, optional `recording: { revision, captured_at, command }` (carries the criterion-8 provenance). `pages_sha256 = sha256(stableJsonForHash(sites))` where `sites` is `[{site_id, pages: [{slug, display_title, page_kind}]}]` taken from `previewSiteDraws` drawn sitemaps in config order; `config_sha256` is the canonical-hash `runPlan` already computes; `citations_sha256` is sha256 of the raw `citations.json` bytes.
- **D2 — Producer.** New `arch-discover-providers/scripts/dilutor-fit.ts` with three modes:
  - `--preview --network-config <path> --output-dir <00-network> --out <path>`: runs `previewSiteDraws` (ledger read when `<output-dir>/../../.spec`-relative ledger exists is replaced by explicit derivation: control root is the parent dir of `--network-config`; ledger loaded when present else `null`), validates `certified` with no `run_failures`/failed sites, writes a `fit-input.json` `{ pages: [{site_id, slug, display_title, page_kind, subject, count}], citations: [{url, title}], binding: {...} }`.
  - `--freeze --network-config <path> --output-dir <00-network> --judgments <path>`: reads `fit-judgments.json` `{ pages: [{site_id, slug, eligible: [url]}] }`, recomputes the binding, requires exact page coverage and every eligible URL in `citations.json`, validates against the schema, writes `dilutor-eligibility.json`.
  - `--check --network-config <path> --output-dir <00-network>`: prints `OK <n> pages` / `MISSING dilutor-eligibility.json` / `STALE <config|pages|citations>` / `INVALID <detail>`; exit 0 only on `OK`. This is the resume signal the fit subroutine and the skill use; build-pools.ts `--check` stays pool-parity's surface and is untouched.
  - Binding helpers (`fitBinding`, `fitInput`, `loadEligibility` internals) live in `arch-plan-satellite-network/scripts/dilutor-contract.ts` so the producer script and network-plan share one source of truth.
- **D3 — Fit rule (one definition in the judgment's instructions).** `subroutines/finalize/dilutor-fit.md` states: *"A citation is eligible for a page when a reader of that page's subject would find the citation's stated topic relevant evidence. Judge each citation only on its title and URL against the page's `subject`/`display_title`; mark exactly the eligible subset, at least `count` URLs per page when the pool allows."* The subroutine runs `--preview`, the session writes `fit-judgments.json`, then `--freeze`, then `--check` must print `OK`.
- **D4 — Route.** `finalize/dilutor-fit` appended to both `default` and `finalize` route arrays in `arch-discover-providers/SKILL.md` (the replay's `researchFinalizeObjective` and `readSkillRoute` pick it up with no driver edit). `build-pools-file.md` gains: after preflight exit 0, run `dilutor-fit.ts --check`; `OK` completes with no writes, `MISSING`/`STALE` resumes at `finalize/dilutor-fit` (never passes as fitted, never halts). SKILL.md subroutine table, output list and validation checklist gain the artifact.
- **D5 — Loader boundary in network-plan.** In `runPlan`, eligibility is loaded only when the ledger shows no update cycles (same `cycles.length > 0` rule `previewSiteDraws` uses). Update runs skip the artifact entirely. Fresh runs: `PLAN_FIT_MISSING` (absent file), `PLAN_FIT_INVALID` (schema), `PLAN_FIT_STALE` naming the binding axis in `detail` — config checked first, then citations, then pages. `pages_sha256` is verified inside `planSites` after the shared preview is computed (the loader gets `draws`); a page missing from the artifact or whose slug set disagrees surfaces through `pages` staleness, and a short `eligible` list surfaces as `INSUFFICIENT_AUTHORITIES` (D6). The artifact's byte hash joins `inputHash` when loaded.
- **D6 — Fresh allocation.** New `allocateEligibleDilutors(pages, siteId, citations, range, seed, now, eligibleBySlug)`: per page, `pool = hashOrder(eligible, '', seed)` then `slice(0, count)` — reuse across pages, uniqueness per page. Shortage refuses `INSUFFICIENT_AUTHORITIES` with `{ site_id, page: slug, subject: subject ?? display_title, need, candidates: eligible.length }` (message names page, subject, need, candidates). `allocateDilutors` is unchanged and keeps serving appended pages; `AllocateSiteLinksArgs` gains optional `dilutors` so network-plan injects pre-built dilutors while `allocateSiteLinks` keeps its internal draw as the default for existing callers.
- **D7 — Update path preserves, never redraws.** On an update run, drawn-page dilutor entries are copied verbatim from the site's live `04-content/dilutors.json` (legacy and fitted networks alike); a drawn slug absent there falls through to the appended rule. `usedUrls` for the appended exclusion is computed from the preserved set. `applyDilutorSwaps` and `checkDrift` stay untouched: recorded swaps apply over preserved entries and the snapshot comparison stays like-for-like. `linkPlan` keeps rebuilding (drift check already compares per-page entries); only `dilutors` is preserved. This is what keeps a fitted network's first update free of `PLAN_DRIFT` and leaves legacy updates byte-identical.
- **D8 — topic_cluster template.** `page-kind-topic_cluster.md` line 4 becomes `dilutor_link_count: the length of the brief's \`dilutors[]\``. Sibling files `page-kind-geo_cluster.md` (2-4) and `page-kind-question_detail.md` (2-5) carry the same hard-coded pattern but the brief and design name only topic_cluster; left unchanged (noted for review).
- **D9 — Fixture + sandbox wiring.** The criterion-8 live replay (default plumbing fixture `test/fixture-network`) records `dilutor-eligibility.json` into `test/fixture-network/00-network/` with `revision`, `captured_at`, `command`. `run-fixture-network.ts` gains `execDilutorFit` (uses the recorded artifact when staged, else `--preview` + all-eligible `--freeze`) called inside `execNetworkPlan` so every external caller (`fixture-ctx.ts`, `site-nav-e2e-run.ts`, `chrome-copy-e2e-run.ts`, `prepare-briefs-live-plan.test.ts`, `editorial-identity-e2e.fixtures.ts`, `contact-page-e2e.fixtures.ts`, `one-client-link-e2e-runner.ts`) keeps working, plus a `network-dilutor-fit` step in the step table and a `dilutor-fit-assert` step that checks binding currency and per-page eligible membership. Test sandboxes that drive `runPlan` directly (`network-plan.test.ts`, `appended-page-records-e2e.test.ts`, `site-draws-preview.test.ts`, `page-records-e2e.test.ts`, `dev-render`/`arch-define-entity` fixture builders) seed via the shared `fit-input`/`freeze` functions; `site-draws-preview.test.ts` commits a synthesized artifact next to the snapshot and re-records `plumbing-plan-baseline.json`. `run-satellite-live-replay.ts` `--print-plan` synthesizes all-eligible in `buildResearchOutputs`.
- **D10 — Update replay untouched.** `run-satellite-update-replay.ts` `stageFirstBuild` already uses `researchFinalizeObjective`, so the research session produces the artifact before the first `network-plan`; update cycles skip the loader (D5) and preserve dilutors (D7), so no driver edit and no update capture.

## Read-first

- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws`, `dilutor_counts`, `readPlanCitations`.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planSites` pass structure, `allocateSiteLinks` call, appended-page exclusion, `checkDrift`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `allocateDilutors`, `hashOrder`, `INSUFFICIENT_AUTHORITIES`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` + `.claude/skills/_shared/libraries/artifact-contract.ts` — loader pattern.
- `.claude/skills/arch-discover-providers/SKILL.md` + `subroutines/finalize/build-pools-file.md` — routes, preflight semantics.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — step table, `execNetworkPlan`, stageInputs.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `readSkillRoute`, `researchFinalizeObjective`, `seedFixtureNetwork` (eligibility file is intentionally not seeded).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `buildResearchOutputs`/`printPlan`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` — plumbing fixture (control + 00-network; 260 citations).
- `learnings/LESSONS.md` — no lesson directly on point; the seed-fed-blacklist lesson (2026-09-28) reinforces freezing the draw inputs under one hash, which D1 does.

## Interfaces

- `dilutor-contract.ts`: `FitPage`, `EligibilityFile`, `fitBinding(configRaw, preview, citationsBytes)`, `loadDilutorEligibility(path)`, `eligibleBySlug(file, siteId)`, `assertFitCurrent(file, { configHash, citationsBytes, preview })`.
- `dilutor-fit.ts` CLI: `--preview|--freeze|--check` with `--network-config`, `--output-dir`, `--out|--judgments`, `--now`.
- `link-allocator.ts`: `allocateEligibleDilutors(...)`; `AllocateSiteLinksArgs.dilutors?`.
- `network-plan.ts`: fresh-mode eligibility load + `assertFitCurrent`; preserved-page dilutor merge on update.

## Units and waves

### Wave 1

- **U1 — Fit contract, producer script, subroutine, routes.** `arch-plan-satellite-network/scripts/dilutor-contract.ts`, `arch-discover-providers/schemas/dilutor-eligibility.schema.json`, `arch-discover-providers/scripts/dilutor-fit.ts`, `arch-discover-providers/subroutines/finalize/dilutor-fit.md`, `arch-discover-providers/SKILL.md`, `arch-discover-providers/subroutines/finalize/build-pools-file.md`, `arch-discover-providers/test/fit-helpers.ts` (test helper: `previewFitInput(configPath, outputDir)` plus `writeEligibility(configPath, outputDir, judgments, now)` driving the real freeze path).
- **U2 — Allocator.** `arch-plan-satellite-network/scripts/link-allocator.ts`, `arch-plan-satellite-network/test/link-allocator.test.ts`, `test-audit-satellite-network/test/dilutor-liveness.test.ts` (call-site only if the args shape changes).

### Wave 2

- **U3 — network-plan consumer + criteria tests.** `scripts/network-plan.ts`, `scripts/link-plan-contract.ts` (fit loader registration if kept there), `test/dilutor-fit.test.ts` (new: C1 reuse/membership, C2 shortage naming, C3 missing/stale axes, C5a fitted-update preservation, C5b legacy-update, C6 resume-check), `test/network-plan.test.ts` (`setupNetwork` seeds eligibility), `test/appended-page-records-e2e.test.ts` and `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` (sandbox seeding).
- **U4 — Fixture runner, replay print-plan, content template.** `workspaces/seo/satellite-network/test/run-fixture-network.ts` (execDilutorFit + steps), `workflow/scripts/run-satellite-live-replay.ts` (`buildResearchOutputs` synth), `write-satellite-content/subroutines/targeted/page-kind-topic_cluster.md`, `write-satellite-content/test/page-kind-brief-fields.test.ts` (C7 test case). Shared test resource: none (fixture files are read-only here).
- **U5 — Downstream sandboxes.** `dev-render-satellite/test/contact-page-e2e.fixtures.ts`, `arch-define-entity/test/editorial-identity-e2e.fixtures.ts` (one seeding line each in `buildNetworkInputs`; `execNetworkPlan`-based callers are already covered by U4).

### Wave 3

- **U6 — Fixture artifact + baseline re-record.** Commit synthesized `dilutor-eligibility.json` for the pilot-trials snapshot fixture used by `site-draws-preview.test.ts`, re-record `test/fixtures/plumbing-plan-baseline.json`, and verify `test:satellite-network-plan`, `test:satellite-fixture-network`, `test:satellite-content`, `test:provider-discovery`, `test:satellite-network`, `test:network-link-plan` green. Depends on U3+U4.

The criterion-8 live replay is the implement phase's own long-running evidence step (restart boundary: `runReplayPrefix` — research session → network-plan → content-prep → writing → verify); its artifact + `recording` block lands with U6-class fixture work but is produced by the live run, not synthesized.

## Acceptance criteria → proof

| # | Criterion | Proof (observation, before/after, failure caught) | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Every page's dilutors ⊆ eligible, configured count, no per-page repeats, URL reuse allowed | `dilutors.json` pages vs artifact eligible sets on a seeded network plus a synthetic all-eligible overlap case proving reuse | `bun test .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` | minutes | `link-allocator.ts`, `network-plan.ts`, `dilutor-contract.ts`, test file |
| 2 | Shortage fails naming page, subject, need, candidates; nothing taken cross-page | Halt text of `INSUFFICIENT_AUTHORITIES` on a seeded artifact restricted below the drawn count; error `details` carries all four fields | same test file | seconds | `link-allocator.ts` |
| 3 | Missing artifact or differing config/pages/citations hash fails naming which | `runPlan` error codes `PLAN_FIT_MISSING`/`PLAN_FIT_STALE` on four seeded variants (absent, config-tampered artifact field, citations.json rewrite, pool-mutated pages) | same test file | seconds | `dilutor-contract.ts`, `network-plan.ts` |
| 4 | Judgment marks known suitable eligible and known off-topic not eligible, at configured count; review limits stated | The recorded `dilutor-eligibility.json` for a topic_cluster page: a plumbing-authority citation present, an unrelated citation absent; reviewed manually in the completion brief (limit: one model judgment on one fixture, single point of evidence) | `dilutor-fit-assert` step output of `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` + review note | minutes | recorded artifact replaced |
| 5 | Fitted plan snapshotted+updated keeps every page's dilutors except swaps; legacy update keeps append+swap results | Two cases in the criteria test: `publishSnapshot` + open cycle + `runPlan` on a fitted seed (dilutors byte-preserved minus swap) and on an artifact-free legacy seed (appended page gains dilutors, swap lands) | same test file | minutes | `network-plan.ts` |
| 6 | Pools frozen with eligibility absent resume at fit and complete, never pass as fitted | `dilutor-fit.ts --check` prints `MISSING`/`STALE` then `OK` after `--freeze`; `runPlan` on pools-only state halts `PLAN_FIT_MISSING`; the subroutine's resume line documented | `bun test .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` + criteria test | seconds | `dilutor-fit.ts`, `build-pools-file.md` |
| 7 | topic_cluster states `dilutors[]` length, not 2-4 | Test asserts the file carries `the length of the brief's` and no `2-4` | `bun test .claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` | seconds | `page-kind-topic_cluster.md` |
| 8 | Full replay: real finalize judgment writes the artifact; plan, content-prep, writing, verify consume it; artifact recorded with revision, date, command | Replay evidence: research session log shows `--preview`, judgment write, `--freeze`, `OK`; later phases consume `dilutors.json` built from it; `recording` block in the committed artifact | `bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir <dir>` | hours | research finalize route, `dilutor-fit.ts`, fixture seeding |

`checks` coverage: `akrogon run-check --name 'cheap' -- ...` runs `framework:verify:cheap`; the named `bun test` suites run under `test:satellite-network-plan`, `test:provider-discovery`, `test:satellite-content`, `test:satellite-network`, `test:satellite-fixture-network` in the verify stages. No `merge_checks` additions.

## Plan-phase red evidence

- `check dilutor-fit-plan-tests: 1 implementation/check-dilutor-fit-plan-tests-1792343075309-14019.log` — criteria 1/2/3/5/6 loader tests and criterion-6 producer test red: `Cannot find module '../../arch-discover-providers/test/fit-helpers'` and `Cannot find module '../scripts/dilutor-fit'` (missing product machinery is the leaf's whole surface).
- `check dilutor-fit-c7-test: 1 implementation/check-dilutor-fit-c7-test-1792343099322-19803.log` — criterion 7 red: `Expected to contain "the length of the brief's" / Received: "dilutor_link_count: 2-4"`.
- Criteria 4 and 8 need no new test machinery: the recorded fixture artifact plus the `dilutor-fit-assert` step (U4) and the live replay run are their proof.

## Human-only blockers

None. `akrogon status` shows no `Missing:` env lines; `env_names` is empty and the leaf needs no secrets.

## Open items from design

- Artifact field names: D1.
- Where the research skill declares the fit step: D4 (`finalize/dilutor-fit` in both routes, step appended to `build-pools-file.md`'s exit-0 path).
- Doc checklist: `arch-discover-providers/SKILL.md`, `build-pools-file.md`, `finalize/dilutor-fit.md`, `page-kind-topic_cluster.md` are the affected agent docs. `arch-plan-satellite-network/SKILL.md` gains one line naming eligibility as a fresh-plan input if its allocation paragraph requires it (verified at implement). No human doc is affected.
- Noted for review: `geo_cluster`/`question_detail` keep hard-coded `dilutor_link_count` ranges — same defect class as criterion 7 but unnamed by the brief.
