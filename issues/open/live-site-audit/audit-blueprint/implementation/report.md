# Report: audit-blueprint

Serial-solo run (plan.md: every wave holds one unit). A implemented the leaf itself; no workers, no sub-briefs.

Base: `485fb20875ad76bb35002d299238322c1b251d73` (AKROGON_BASE, unchanged; refresh fetch+rebase ran clean before first unit and after the last commit).
Head: `111157ac632c172624db4c2b91923d1454dd83ed`.

## Changed files

- `8f93f80344` test commit (before product code): `test/{blueprint-checkpoint,live-site-audit-e2e,analysis-instructions}.test.ts` — criterion proofs.
- `111157ac63` product commit:
  - `.claude/workspaces/seo/blueprints/live-site-audit.md` — blueprint: preflight `checkpoint + approval_required` on `route: setup`, pull, analysis, `manual` user review; `bindings:` for the five setup inputs; `## Handoffs` binds the setup log's `run folder:` line as `inputs.run_dir` on pull/analysis.
  - `.claude/skills/test-audit-live-site/SKILL.md` — partitioned skill, `routes:` default/setup/pull/analysis, `inputs.variants` on `when: {route: …}`.
  - `subroutines/phases/whole-skill-{setup,pull,analysis}.md` — route bodies; `outputs_written` templates `[run_dir]/…` for pull/analysis and the audit root for setup.
  - `scripts/finalize-fix-list.ts` — record check (UNKNOWN_SOURCE/EMPTY_SOURCES/INVALID_GROUP/BLANK_REASON/INVALID_ITEMS naming the item; zero items valid) + `fix-list.md` render (header lines read from `inputs.json`, `plan.json`, `tasks/serp.json` and `chargesRows`; never literals).
  - `test/live-site-audit-e2e.test.ts` — carried `Test-Change:` trailer: row-id prefixes corrected to real evidence ids, `page-plan.yaml` read as YAML, bad-group given a valid source, charge assertion rounded.

## Commands run

Criterion proofs (all on head `111157ac63` unless noted; logs under `implementation/`):

| Criterion | Command | Result |
|---|---|---|
| 1 | `bun test --isolate ./.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts` | `check checkpoint-attempt1: 0` (3 pass: selectable+parse, unrun SKIP refused, armed-gate SKIP refused + APPROVE→pull) |
| 2,3,4,6 | `bun test --isolate ./.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts` | `check e2e-attempt2: 0`, rerun inside `check skill-tests-green: 0` on final head (8 pass incl. reused-only second pull at $0, 4 item-named refusals, zero items, no wording judgment, header lines, CLI halt line) |
| 5 | `bun test --isolate ./.claude/skills/test-audit-live-site/test/analysis-instructions.test.ts` | `check instructions-attempt1: 0` (6 pass) |
| 7 | `bun .claude/hooks/scripts/scan-skill-shape.ts` | `check skill-scan: 0` — compliant=100 failures=0, `test-audit-live-site` newly compliant |
| 7 | `bun run sections:scan` | `check sections-scan: 0` — violations=0 |
| all | `bun test --isolate ./.claude/skills/test-audit-live-site/test/` | `check skill-tests-green: 0` — 74 pass |
| typecheck | `bun run skills:typecheck` | `check skills-typecheck: 0` |
| suite | `akrogon verify` | green on `111157ac63`, receipt `bf3ef80a-d3ad-4403-acfe-c310d10999ab` (leaf-scope `framework:verify:cheap`) |

## Recorded reds

Missing-product (test commit before product code): `check red-blueprint-checkpoint: 1` (ENOENT on missing blueprint), `check red-live-e2e: 1` (missing `finalize-fix-list`), `check red-analysis-instructions: 1` (missing subroutines).

Deliberate breaks, each discarded after its run:
- `check red-approval: 1` — `approval_required` dropped → SKIP advanced to pull.
- `check red-artifact: 1` — `artifact_root: global/` → blueprint unreadable.
- `check red-outdir: 1` — `--out` sibling dir → manifest count failed.
- `check red-placeid: 1` — stub routed on recorded keyword → `place_id:` task unanswered.
- `check red-reuse: 1` — `answers/` deleted before second pull → 84 transport calls (re-dispatch).
- `check red-itemname: 1` — refusal without item id.
- `check red-refusals: 1` — `sources.length === 0` guard removed → invalid list accepted.
- `check red-zeroitems: 1` — `EMPTY_ITEMS` refusal added → zero-item case refused.
- `check red-headerlines: 1` — search-point line dropped → per-office `read_place` absent.
- `check red-headerlit: 1` — constant `$0.078` header → `charges/business-info` spent wrong ($0.0162 expected).
- `check red-halttext: 1` — `MISSING_BUSINESS_DATA` renamed → halt line assertion failed.

Also `check e2e-attempt1: 1` — test bug (`page-plan.yaml` read as JSON), fixed pre-product in `e2e-attempt2`.

## Grant / env

`grants: []`, `env_names: []`, no `Missing:` lines. Every command replayed committed recordings through `setDataforseoRuntimeForTests`; no paid or live stage ran.

## Known limitations / unverified

- Criterion 5's model choice (which differences matter, wording, office-volume links) is proven only at the instruction surface; the choice itself stays unproven until the first real audit run, per standing design — record at `fix-list.json`, consumers read `fix-list.md`.
- The `run_dir` handoff is a blueprint `## Handoffs` contract (setup log `run folder:` line + `inventory:` fact → `inputs.run_dir`), proven by the blueprint's checkpoint/selection tests and subroutine docs, not by a live orchestrator dispatch; `resolveGateTransition` and handoff binding are framework-owned.

## Review round 1

A: nits (N1 blank-id positional fallback, N2 setup `deliverable_dir` binding unnamed in `## Handoffs`). B: fix — B repaired F1 (setup `deliverable_dir` → audit root, `--out-root` from the binding), F2 (summary names task files), F4-product (charges rendered from `evidence.json` snapshot), F5 (per-item search points instruction), F6 (shape-tracker row) in check.repair.

A repaired B's two handed items in `2d6402f17c` (test-only):

- F3: e2e replays committed captures `test/fixtures/live-site/{sitemap.xml,page.html}` through `planAudit` via `stubLiveSite`; the emitted `run folder:` value is bound as `inputs.run_dir` and admitted by real `validateHandoffSchema` calls under `parseBlueprintPhases` for the setup, pull and analysis handoffs (runs under `.spec/workspaces/seo/deliverables/seo/live-site-audit`, inputs under `/.temp`); the GBP halt case asserts the exact stderr line, silent stdout, on an admitted setup handoff.
- F4 proof: criterion-4 header asserts each office's whole `Search point …, device …, depth: …` line and each `charges/<cmd>` line (spend, skipped, unanswered, cost state together) before the first fix item; values read from `plan.json`/`tasks/serp.json`/`evidence.json` at test time.

Post-rebase onto `origin/main` (`4a8ce7e31d`, upstream +4 commits): `check e2e-f3f4-green: 0` (10 pass), suite 77 pass, `skills:typecheck` clean, `akrogon verify` green on `2d6402f17c`.

## Review round 2 (check.fix, A)

B repaired F7 (e2e scratch isolation via `createTempProjectRoot`) and rebased to `7d7e8a919b`; the merge verify on the applied rebase rejected the leaf. Rejected receipt `35cdfc3d-f013-4132-8d0f-e658d6401b72` ran `bun run framework:verify` and exited 1 (kept log `implementation/check-verify-1795241913127-2725389.log`); its `hooks:selftest`/`hooks:verify-libraries` jobs reported four leaf-caused failures F8–F11. Rejected base `3949cb7d30999325e70839292d50432622eb02a7`, rejected head `7d7e8a919bf0aee80d7a41f727815c927c5f2709`. Repairs landed in `433ae0fa3` (+ citation commit `dcc1aede4`) and B's F12 fix in `7d09cbd7e`.

### F8 — checkpoint inventory (fix in `433ae0fa3`)

- Fix: `seo/live-site-audit` checkpoints `['live-audit-preflight', 'live-audit-review']` added to `EXPECTED_CHECKPOINTS`.
- Failing names (verify log + rejected-head run): `production blueprint checkpoint cadence matches the reviewed exact sets`, `checkpoint audit accounts for every blueprint source including non-production fixtures` — both inventories gained `seo/live-site-audit`, absent from the expected set.
- Red: base `3949cb7d30`, head `7d7e8a919b` (detached `/tmp/ab-rejected` checkout). Command `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` → exit 1, `check f8-red-rejected: 1`, `implementation/check-f8-red-rejected-1795242624681-3476906.log` (10 pass / 2 fail).
- Green: base `3949cb7d30`, head `7d09cbd7eb`. Same command → exit 0, `check f8-green-head: 0`, `implementation/check-f8-green-head-1795242631003-3477580.log` (12 pass).

### F9 — canonical pull handoff (fix in `433ae0fa3`, obligation retained by B's F12 in `7d09cbd7e`)

- Fix: pull subroutine `outputs_written` lists `[run_dir]/` first so the canonical `deliverable_dir` is the run directory itself; B's F12 keeps `[run_dir]/answers/` as a second declaration so the completion verifier still checks the answers directory.
- Failing name (verify log): `blueprint-output-declarations > every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block` — `output-parity-mismatch: outputs.deliverable_dir ...run_dir//answers does not cover ... run_dir/answers (from [run_dir]/answers/)`.
- Red: base `3949cb7d30`, head `7d7e8a919b` (detached `/tmp/ab-rejected` checkout). Command `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate -t 'every non-manual shipped phase has a complete canonical handoff encoding' ./.claude/hooks/tests/validate-handoff-schema.test.ts` → exit 1, `check f9-red-rejected: 1`, `implementation/check-f9-red-rejected-1795242622353-3475784.log` (0 pass / 1 fail, same parity error).
- Green: base `3949cb7d30`, head `7d09cbd7eb`. Same command → exit 0, `check f9-green-head: 0`, `implementation/check-f9-green-head-1795242633967-3477779.log` (1 pass). B's `check-repair-b-f12-canonical: 0` corroborates parity with both obligations.

### F10 — saved audit input vs handoff key (fix in `433ae0fa3`)

- Fix: `records.ts` destructures `{ business } = run.inputs` — the runner scanner only matches `.inputs.<key>` member access; the saved `inputs.json` is not a handoff.
- Failing name (verify log): `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` — defect `.claude/skills/test-audit-live-site/scripts/evidence/records.ts:business`.
- Red: base `3949cb7d30`, head `7d7e8a919b` (detached `/tmp/ab-rejected` checkout). Command `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate -t 'live runner scripts carry no unlisted undeclared input reads' ./.claude/hooks/tests/validate-handoff-schema.test.ts` → exit 1, `check f10-red-rejected: 1`, `implementation/check-f10-red-rejected-1795242627387-3477212.log` (0 pass / 1 fail).
- Green: base `3949cb7d30`, head `7d09cbd7eb`. Same command → exit 0, `check f10-green-head: 0`, `implementation/check-f10-green-head-1795242634773-3477954.log` (1 pass).

### F11 — generated context-loading coverage (fix in `433ae0fa3`)

- Fix: `context-loading-coverage.md` regenerated by `bun .claude/hooks/tests/scan-context-loading.ts` (adds the new skill's `no_libraries` row).
- Failing name (verify log): `hooks:verify-libraries` → `FAIL [coverage-drift] .claude/hooks/tests/context-loading-coverage.md`.
- Red: base `3949cb7d30`, head `7d7e8a919b` (detached `/tmp/ab-rejected` checkout). Command `bun run hooks:verify-libraries` → exit 1, `check f11-red-rejected: 1`, `implementation/check-f11-red-rejected-1795242627608-3477407.log`.
- Green: base `3949cb7d30`, head `7d09cbd7eb`. Same command → exit 0, `check f11-green-head: 0`, `implementation/check-f11-green-head-1795242635069-3478137.log` (PASS: 106 skills classified).

### Scope note

The rejected full-merge receipt `35cdfc3d-f013-4132-8d0f-e658d6401b72` (command `bun run framework:verify`) and the passing leaf receipt (command `akrogon verify` → `framework:verify:cheap`) are different commands and scopes. Earlier corroboration: `check f8f11-green: 0` (`implementation/check-f8f11-green-1795242205937-3240673.log`, head `dcc1aede4`) ran cadence + canonical + vocabulary + suite + verify-libraries together; `akrogon verify` green on `dcc1aede4` and on the earlier `2d6402f17c`. The nested `test:satellite-content` timeout in the rejected run is a separate observed flake (same test passed standalone at 853 ms); no leaf change touches that path.
- The pull subroutine's charges print and resume semantics are proven at the command boundary (second pull reused at $0), not by a dispatched route run.

## Worker returns

None — serial-solo.
