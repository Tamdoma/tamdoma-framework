# Plan: test-cleanup-site-build

Debate off (`debate: "no"`); synthesized directly from brief + design. All design decisions in `design.md` stand verbatim; nothing below reopens them.

## Owned surface (counted from `git ls-files`)

- `dev-build-astro`: ~30 `verify-*` scripts with self-test modes and `scripts/fixtures/**`; `test/emdash-kit/**` (13 `.test.ts` + playwright `e2e.spec.ts` + `site/` fixture app), `test/{mpa-navigation,lead-trigger,version-migration}/`, `test/offer-{forms,privacy,reservation,scoping}/run-fixtures.ts`, `kit/pattern-page-url.test.ts`.
- `design-bootstrap-image-slots/test/`: 9 `.test.js`, **no package.json script** (unregistered).
- `dev-cf-pages-deploy/test/`: 10 bun tests + `_helpers/` + `offline-cloudflare/`; only `deploy-core.test.ts` is registered.
- `dev-cf-workers-deploy/test/`: 3 `.test.ts` + `fixtures/unchanged-output/` (28 cases) + `review-*` helper scripts; `test:cf-workers-deploy` runs the dir.
- `dev-cf-workers-setup/test/setup-core.test.ts`: **unregistered**.
- `dev-cf-domain-purchase/test/`: `purchase-approval.test.ts`, `run-fixtures.ts`, fixtures; **unregistered**.
- `dev-index-urls/scripts/test/index-urls-runner.test.ts` (registered).
- `dev-lens-connector/scripts/verify-connector-fixtures.ts` (registered).
- `dev-build-redirects`, `dev-assemble-batch`, `dev-extract-batch`, `dev-create-pitch`: no test files; owned via verify steps (`test:redirect-continuity` typecheck+fixtures for redirects; `test:motion-coverage` second half for pitch).
- `package.json`: owned script entries and their `framework:verify:core` / `hooks:verify:core` segments (design: "their package.json script entries and chain segments").

Owned `framework:verify:core` steps (by path rule): `test:motion-coverage`, `test:mockup-prefix`, `test:script-execution-gate`, `test:index-urls-runner`, `test:redirect-continuity`, `test:section-required-fields`, `test:section-content-purity`, `test:canonical-data-sources`, `test:n1-content-source`, `test:analytics-id-gate`, `test:schema-conformance`, `test:sitemap-finalizer`, `test:site-url`, `test:sitemap-shape`, `test:nav-closure`, `test:nonindexable-archetypes`, `test:extract-template-family`, `test:page-map`, `test:lens-connector`, `test:cf-workers-deploy`. `hooks:verify:core` owns `test:image-prop-wiring`; the segment naming it is ours to repair but stays registered there (moving it is `verify-aliases` scope — note for review). `test:mpa-navigation`, `test:lead-trigger`, `test:version-migration`, `test:emdash-kit`, `test:e2e:emdash-kit` exist as scripts but are NOT in `verify:core`; they still fall under "every tracked test file" and criterion 1.

## Decisions

- D1 Verdict granularity: one verdict row per assertion/scenario in each owned test file and per owned `verify:core` step, judged by the locked question (would a real guarantee breaking be caught). `keep|merge|replace|advisory|delete|open` per the brief. Missing evidence ⇒ `open`, runs unchanged. Slow/red/snapshot are never reasons. Exact-output rows block only for a named contract or consumer; otherwise check meaning or go advisory.
- D2 Orphan handling: unregistered test files (bootstrap-image-slots ×9, cf-workers-setup, cf-domain-purchase, cf-pages-deploy tests beyond `deploy-core`, astro `offer-*/`, `pattern-page-url.test.ts`) get judged like everything else. A `keep`/`replace` verdict on an orphan is meaningless unregistered; its registered status is decided by the same question — if it guards a real guarantee it becomes registered (script entry + `verify:core` step, owning leaf's edit), else `delete`/`open` per evidence. This resolves the brief's "every tracked test file" against the design's file/step ownership: file ownership is ours, registration is a package.json edit this leaf owns.
- D3 Seeded-break mechanism: for each removed/replaced/advisory-ized check, the surviving proof gets a fixture-mode break — a new negative fixture case under the proof's own fixture root, or a `--seed-break` scenario on the proof runner when no fixture root exists. Never mutate production code to seed. Expected answers stay hand-written (standing design). The implementation report's mapping table columns: old check → replacement proof → seeded break → catching command → fails-seeded / passes-clean evidence line.
- D4 Criterion-3 proof per runner: for each runner changed to report all failures, a test under the same group folder copies its fixture root into `os.tmpdir()` scratch, corrupts two cases, runs the runner binary/script as a child process, and asserts exit≠0 plus both case names in output. Applies to: `test:motion-coverage` (restructured `A && B` chain), any `verify-*` self-test found stop-at-first-failure, `run.js`/`run-fixtures.ts` runners found stop-at-first-failure, `test:redirect-continuity` chain.
- D5 Runner restructure in scripts: `A && B` script chains (motion-coverage, sitemap-finalizer, redirect-continuity, emdash-content-fixes n/a) become single runner invocations where the underlying scripts already aggregate failures, or `bun run --sequential` shell where both must execute — chosen per chain during implementation at the cheapest level; the meta-test (D4) proves the outcome either way.
- D6 `package.json` serial: all `package.json` edits (script rewrites, removals, new registrations, `verify:core` chain edits) land in one wave-2 unit after verdict waves, because the file is a single shared resource. `contracts:verify` alias traversal must keep working — it walks the chain, so deletions are safe only via chain edit, and it is the D-proof for chain integrity.
- D7 Out of scope stays out: no `framework:verify:fast` (verify-aliases), no selection (area-selector), no SKILL.md line-budget decision (held in design, keeps running unchanged), `issues/config.yaml` untouched, `dev-build-emdash` untouched (emdash group leaf).
- D8 CF smoke test: `dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts` self-skips without `CF_SMOKE_TEST=1`; verdict `open` (evidence path exists, gated by operator env), runs unchanged, needs no credential.
- D9 Worker sub-briefs carry the read-first list + their owned paths; each unit writes its verdict rows to `implementation/verdicts-<unit>.md` in the worktree (a scratch artifact, not the leaf folder) to avoid concurrent writes; the reporting pass merges them into the leaf report's verdict table.

## Read-first

- `.claude/skills/AREA.md` (index entry for skills surface)
- `package.json` scripts block (lines 95–114 region: verify chains + owned scripts)
- `.claude/workflow/scripts/contracts-verify.ts` (chain traversal that must keep working)
- `.claude/hooks/scripts/run-with-root-state-guard.ts` (full-run guard; context for what `verify:core` feeds)
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` (reference shape for fixture-case runners + DOC_CONTRACTS pattern)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (largest self-test runner; multi `--self-test-*` modes)
- `learnings/LESSONS.md` — esp. `bun test <path>` needs `./`, fixture shims need `chmod 0755`, worker-thread fixture server for blocking spawns, `bun test` spyOn fs, leaf artifacts go to registered checkout not worktree
- `akrogon/skills/chart-issues/assets/standing-design.md` (verdict question, fixture derivation rule)

## Needed interfaces

- Bun test runner (`bun test --isolate`, `./`-prefixed paths).
- `bunx playwright test` for `run.js` e2e legs (global playwright at `~/.local/bin`, per live check).
- Fixture-case directory convention already used by `verify-*` self-tests (`scripts/fixtures/<gate>/{pass,fail}/`) and `dev-cf-workers-deploy/test/fixtures/unchanged-output/<case>/{candidate,live}/`.
- `os.tmpdir()` scratch outside any git repo for corruption copies (lesson: git-negative fixtures).

## Waves

### Wave 1 — judgment + repair inside owned folders (3 units, disjoint)

| Unit | Owns | Shared test resource | Depends on |
|---|---|---|---|
| U1 astro-scripts | `dev-build-astro/scripts/verify-*.js|ts`, `dev-build-astro/scripts/fixtures/**`, `dev-build-astro/scripts/lib/**` (repair only as needed for kept proofs), `dev-build-astro/scripts/motion-runtime-fixtures.js`, `dev-build-astro/scripts/transform-mockup-prefix.js`, `dev-build-astro/scripts/migrate-to-baseline.js` (fixture-applicability proofs) | none (own fixture roots) | — |
| U2 astro-tests | `dev-build-astro/test/**` (emdash-kit, mpa-navigation, lead-trigger, version-migration, offer-*/run-fixtures), `dev-build-astro/kit/pattern-page-url.test.ts` | local playwright browsers (`bunx playwright`, global install — external binary, not owned paths) | — |
| U3 other-folders | `design-bootstrap-image-slots/test/**`, `dev-cf-pages-deploy/test/**`, `dev-cf-workers-deploy/test/**`, `dev-cf-workers-setup/test/**`, `dev-cf-domain-purchase/test/**`, `dev-index-urls/scripts/test/**`, `dev-lens-connector/scripts/verify-connector-fixtures.ts`, `dev-create-pitch/scripts/verify-*` + `scripts/fixtures/**`, `dev-build-redirects/scripts/**` (judgment of its role in `test:redirect-continuity`), `dev-assemble-batch/**`, `dev-extract-batch/**` | none | — |

Each wave-1 unit: verdicts per D1/D2, cheapest-level repair on kept checks, split mixed files, convert non-contractual exact-output checks to meaning or advisory (naming the user), D4 meta-test for every runner it changes, D3 seeded-break fixtures for every removal/replacement, `implementation/verdicts-<unit>.md`. No `package.json` edits in wave 1.

### Wave 2 — wiring + chain (1 unit, needs all wave-1 verdicts)

| Unit | Owns | Shared test resource | Depends on |
|---|---|---|---|
| U4 wiring | `package.json` scripts block, new `test:*` registrations for kept orphans, `framework:verify:core` and `hooks:verify:core` chain segments for owned steps, `implementation/verdicts.md` merge | `contracts:verify` traversal | U1, U2, U3 |

U4 restructures `A && B` chains per D5, registers kept orphans, removes deleted checks' entries, adds the wave-1 meta-tests to scripts, and merges verdict tables.

## Doc surface

One line each in the report: SKILL.md files of changed skills — only if a check's removal changes a documented guarantee (grep each SKILL.md for claims naming a removed check, per lesson `doc-gate-misses-second-changed-claim`); `docs/reference-index.md` and `.claude/README.md` — verify no claim names a deleted script; `package.json` scripts block is code, not doc. No agent definitions affected. If zero doc claims touch removed checks, the report states that in one line.

## Done-criteria → proof map

| # | Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Every owned script exits 0 alone | `bun run <script>` for each script in the owned list (incl. `test:mpa-navigation`, `test:lead-trigger`, `test:version-migration`, `test:emdash-kit`, `test:e2e:emdash-kit`, `test:redirect-continuity`, `test:migrate-deploy-workers:typecheck`, `test:cf-pages-deploy`, `test:cf-workers-deploy`, `test:lens-connector`, `test:index-urls-runner`, all owned `test:*`) | broken wiring, orphaned registration, env-dependent check left blocking | minutes (playwright legs dominate) | any change to a named script or its targets |
| 2 | Fail-first proof per removed/replaced/advisory check | for each mapping-table row: place seeded fixture/break, run catching command, expect fail; remove seed, run, expect pass | replacement that doesn't actually guard the behavior | seconds–minutes per row | any change to the proof or its fixture root |
| 3 | Changed runners report all failures | `bun test` on each D4 meta-test: two corrupted cases → both named, exit≠0 | a runner that still stops at first failure | seconds | any change to the runner or meta-test |
| 4 | contracts + parity | `bun run contracts:verify && bun run hooks:parity` (= `checks.test`) | chain-traversal break, hooks drift | minutes | any package.json or hooks change |

No credential named by the design; `akrogon status` shows no `Missing:` lines. No restart boundaries needed (no multi-hour phase expected; playwright e2e legs are the slowest single items at minutes).

## Notes for review

- `test:image-prop-wiring` sits inside `hooks:verify:core`; brief owns it via its named path but the design's exclusions give alias/chain composition to `verify-aliases`. Plan: repair in place, leave registration where it is. Flag for reviewer.
- `dev-build-redirects` folder is owned only through `test:redirect-continuity`'s typecheck+fixture step (cross-group chain naming `test-verify` scripts too — the shared-parts verdict on the `test-verify` files themselves belongs to `test-cleanup-shared`; this leaf judges only the step and our folders' scripts).
- `test:motion-coverage` names both `dev-build-astro` and `dev-create-pitch` paths — both are ours, so the step is wholly owned (not split).
