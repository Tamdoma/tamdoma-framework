# Implementation report — finished-site-review

## Commits

Base: `286235e6e7d27ff78da601d7eb83c551466aa106`
Head: `5f2a98095` on branch `finished-site-review` (leaf worktree `issues/worktrees/finished-site-review`)

- `b7ba8a0d6` U1: finished-site capture pipeline + fixtures (worker `finished-site-review-u1`, commit `31789e5b`)
- `7ba00b9f9` U3: rendered_review finding routing (worker `finished-site-review-u3`, commit `090ef6f4`)
- `1e84ac25d` U2: finished-site-review subroutine + blueprint wiring (worker `finished-site-review-u2`, commit `36197f1`; first spawn `sa-2` died with zero tokens, `already_delivered` — respawn `sa-4` delivered)
- `85fbc0401` A reconcile: schema-test allowlists after U2+U3 merge (KNOWN_REQUIRED_OPTIONAL_CONFLICTS +1, KNOWN_RUNNER_KEY_DEFECTS −4)
- `68c78b056` U4: finished-site-review recording + replay test (worker `finished-site-review-u4`, commit `7278b91`)
- `3a5444568` checksums regen after hook-tree adds
- `c2c847294` A reconcile: `targeted/rendered-review` catalog rows in 3 parent SKILL.md; mandate test counts 88→90 / 72→74
- `5f2a98095` checksums regen after mandate-test edit

## Changed files and reasons

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — capture library: verbatim `assertDistRoot` port (`DIST_ROOT_*` codes), `readBuildOriginRoutes`, `captureFinishedSite`, `SITE_REVIEW_WIDTHS` [360,1440], stub mode, atomic manifest write.
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — CLI (`--handoff`/`--out`), `inputs.dist_root` only, `--dist-dir` refused, `BROWSER_UNAVAILABLE` passthrough.
- `.claude/skills/test-verify/test/site-capture.test.ts` — 12 stub-mode tests.
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/{acceptable,unacceptable}/` — committed dist trees + project roots, shared `build_id`; unacceptable seeds wrong surface color, missing contact action, flattened price list.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — the review: 5 judgment kinds, producer table, `kind: rendered_review`, halts only on `DIST_ROOT_*`/`BROWSER_UNAVAILABLE`, `site-review.json` with `unproven`.
- `.claude/skills/test-verify/SKILL.md` — `verify/finished-site-review` appended to `render`/`render-minimal`; catalog/context_loading/optional-inputs rows.
- 4 blueprints (`local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`) — `inputs:` blocks on `development-render-verify` (+`page_mockups_path` on the three websites only) and one PCC row each (`PCC-LBW-937`, `PCC-ECOM-042`, `PCC-NBW-042`, `PCC-LAND-032`).
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `ROUTE_KINDS['development-render-verify']` gains `rendered_review`.
- `.claude/skills/_shared/scripts/batch-lane.ts` — repair units coalesce same `{producer, unit_id, kind}` findings (a page can carry several judgments); U4's sanctioned defect fix.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`, `validate-handoff-schema.test.ts`, `parallel-execution-mandate.test.ts` — kind/route/passthrough rows, leaf entry row, allowlist reconcile, catalog count update (all with `Test-Change:` trailers).
- `targeted/rendered-review.md` new in `dev-build-astro`, `design-create-compositions`, `write-content`; `rendered_review` registered under `batch.repairs` + catalog row in the three batch/parent SKILL.md files.
- `.claude/workflow/orchestrator/parallel.md` — per-producer filtered-envelope dispatch recipe; `operator`/non-batch producers are a disposition list, never staged.
- `.claude/workflow/skill-dependencies.yaml` — `page_mockups_path` entry (design-create-mockup → page-mockups pattern).
- `.claude/hooks/tests/finished-site-review.test.ts` — 12 tests: recording shape/tier, seeded findings, emit→per-producer repair replay, `DIST_ROOT_*` negatives, stub census.
- `.claude/hooks/tests/fixtures/finished-site-review/` — recording driver `scripts/capture.ts`, `recordings/review-unacceptable/` (handoff, session.json, transcript, captures, emitted outputs, meta.json), `README.md`.
- `.claude/hooks/checksums.json` — regenerated twice (last hook-tree write each time).

## Commands run and results

- `bun run hooks:parity` (AKROGON_BASE set) — 23 pass / 0 fail. [wall time ~1 s, repeated]
- `bun run contracts:verify` — `contracts: ok` (pre-existing backlink-portfolio warnings). [~30 s]
- `bun test ./.claude/skills/test-verify/test/site-capture.test.ts` — 12 pass / 0 fail.
- `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` — 16 pass / 0 fail.
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 307 pass / 0 fail.
- `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts` — 16 pass / 0 fail.
- `bun test ./.claude/hooks/tests/finished-site-review.test.ts` — 12 pass / 0 fail.
- `bun run hooks:selftest` — 2281 pass / 0 fail across 154 files. [~103 s]
- Live recording: `bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` — one real `claude -p` session, verdict FAIL with all three seeded defects (colors ×2 routes, missing-action, shape-fit), producers `dev-assemble-batch`; replay emit→batch-lane stages `rendered_review` units. Recording committed under `recordings/review-unacceptable/`.

## Done-criteria proof

- DC1 (review covers exactly `.build-origin.json` routes): `readBuildOriginRoutes` + recorded `site-review.json` covers all 4 published routes; tests assert census over both fixtures.
- DC2 (missing/empty/wrong `dist_root` = named error, no fallback): `assertSiteDistRoot` codes `DIST_ROOT_MISSING/NOT_FOUND/NOT_DIRECTORY/EMPTY/FOREIGN_BUILD/LEGACY_FLAG` asserted in both `site-capture.test.ts` and `finished-site-review.test.ts`.
- DC3 (findings name page, judgment, owning producer): recorded `findings.json` carries route + judgment kind + producer per entry; replay test asserts all three seeded defects.
- DC4 (findings never HALT): subroutine doc halts only on `DIST_ROOT_*`/`BROWSER_UNAVAILABLE`; recorded run emitted findings, not a halt.
- DC5 (report states unproven areas): `site-review.json` requires `unproven`; test asserts the field.
- DC6 (one real recorded run replayed in tests): `recordings/review-unacceptable/` + `finished-site-review.test.ts` replay emit→repair; meta.json pins source/revision/date/command.

## Known limitations

- Real (non-stub) captures run two page loads per route-width (`capturePage` takes no extra evals); evidence evals run in a second tab at the same viewport.
- `design_system_path` in blueprints points at the `systems/[project]/` directory; the subroutine resolves `tokens.yaml`/`design-system.md` inside it (skill-dependencies pattern ends in `tokens.yaml`).
- The recorded run produced only `dev-assemble-batch` producer findings; `design-compose-batch`/`write-batch`/`operator` routing paths are proven by the machinery replay, not by a live mixed-producer run.
- U4's route choice for the recording: `route: 'render-minimal'` with `blueprint: null` on a direct-mode handoff (context-build refuses blueprint there).
- `advertising-landing-page` gets no `page_mockups_path` (single-page blueprint, per plan D8).

## Unverified criteria

None. Every done-criterion has green proof above.

## check.fix (2026-10-08, fix round 1)

Repairs B's check.repair `Handed to A` list (review-B.md). Reviewed head `5f2a98095`; B repaired capture/server file-format resolution, operator-disposition plumbing, missing-action contract, and finalize-owned routing during `check.repair` (`a26d513be`..`fa10a62fc`); A's repairs land on top.

- `792ee1fd6` U5 (`747c52f8e`): per-producer unit binding in `verify/finished-site-review` (compose → `custom/<slug>.json` + compose `reads.repair` fields + `producer_output_dir`; write → writer manifest `route`/`unit_id` match + `producer_output_dir`; assembly unchanged); `writer_content_path` optional input on subroutine + SKILL.md + all four blueprint `inputs:` blocks; `parallel.md` per-producer `output_dir` rule; fixture dists reshaped to shipped `format: 'file'` emit (`services/drain-clearing.html`, `thank-you.html` flat); recording driver parameterized on `SITE_REVIEW_CASE` with compose + writer manifests fabricated, status-page rows removed from the assembly manifest, `_component-library.html` added, composition-omission + writer-flatten + 404 status seeds staged. Brief correction: the brief's literal `services-drain-clearing.html` filename was wrong — Astro `format:'file'` emits `services/drain-clearing.html` (nested flat file); verified empirically on astro 7.3.7 and used the real shape.
- `38dcb107b` U6 (`db56287c0`): two real `claude` sessions re-recorded verbatim — `recordings/review-unacceptable/` (7 findings spanning `dev-assemble-batch` ×4, `design-compose-batch` ×1 composition-omission, `write-batch` ×1 writer-flatten, `operator` ×1 on manifest-less `/404.html`; `repairs.json` carries `operator_dispositions`) and `recordings/review-acceptable/` (empty findings, `pass`, filled `unproven`). Replay extended to 21 tests: per-producer emit→`batch-lane repair` with producer-correct `unit_id`/`path`/`spec_path`/`output_path` shapes, operator entries never staged. Driver fixes: rsync `--delete`, case-suffixed lane dir, stale lease cleanup.
- `233bc5161` A: escaped `\\s+` in `EXPR_ACTION_INVENTORY` (template literal ate the backslash, corrupting action labels — the recorded run's `unproven` noted it).
- `5a336c2d9` checksums regen.

Final verification at `5a336c2d9`: `bun run hooks:selftest` 2290 pass / 0 fail (~101 s); `hooks:parity` 23/0; `contracts:verify` ok; targeted suites (`finished-site-review` 21, `site-capture` 12, `file-format-capture`, `operator-dispositions`, `gate-repairs-adapter`, `validate-handoff-schema`, `parallel-execution-mandate`) all green. Worker worktrees removed; `git status` clean; no `issues/` files on the branch.

Repair round count: 1 of 3.

## check.fix (2026-10-08, fix round 2 — template-family live proof)

Repairs B's final `Handed to A` item (template-branch live proof under the corrected `unit_type: template` binding, `573bfde28`).

- `787c6a855` U7 (`551ca7b2b`): fifth route `/services/water-main-repair` added to both fixture dists as `format: 'file'` emit (`services/water-main-repair.html`), `.build-origin.json` `routes[]` + recomputed `build_id`/`published` kept consistent; driver stages a `unit_type: template` compose unit (`unit_id: service`, `path: templates/service.json`) covering both service routes with full `reads.repair` fields plus a fabricated `templates/service.json` that omits the needed action only in the unacceptable case. Two real `claude` sessions re-recorded verbatim: unacceptable verdict fail with 9 findings — including the template finding bound to `unit_id: service` / `templates/service.json` / compose `producer_output_dir` — plus prior seeds intact (dev-assemble ×, custom compose, write-batch, operator on `/404.html`); acceptable pass with empty findings and filled `unproven` over 5 routes × 2 widths of real distinct PNGs. Replay extended to 22 tests asserting the template entry's shape and its compose handoff resolving under the compose output root.

Final verification at `787c6a855`: `bun run hooks:selftest` 2291 pass / 0 fail (~100 s); `hooks:parity` 23/0; `contracts:verify` ok; targeted suites all green. Worker worktrees removed; worktree clean; no `issues/` files on the branch.

Repair round count: 2 of 3.

## check.fix (2026-10-08, merge repair — log-facts gate log)

Merge attempt `62386bcb` rebased onto `4a9e87cbf` (resolved head `62095a351`) and blocked on `hooks:selftest`: the replay test `per-producer batch-lane repair stages producer-correct units` failed because the staged gate log (copied verbatim from the committed recording, which predates the log-facts contract) carries `verdict` but no `result`/`coverage` facts, so `batch-lane repair` exits `log-facts-unresolved`. Before: 2507 pass / 1 fail. After: 2508 pass / 0 fail.

- Before: `62095a35126748c21117e9a73579653365b15c66`
- After: `a80d10a2873650d8232372917b368829f46a1e1f` — `stageGateHandoff` in `.claude/hooks/tests/finished-site-review.test.ts` injects `result: DONE` + `coverage: complete` into the staged gate-log copy. The recorded run executed its route fully (findings are a DONE execution outcome, not a FAILED run; a FAILED outcome would halt repair per `batch-lane.ts` and `skill-completion.ts`). The committed recording stays verbatim; no assertion changed; all recorded findings and per-producer dispatch assertions retained. Source: live `batch-lane.ts` gate check + `log-facts.ts` contract on current main.

Final verification at `a80d10a28`: `bun run hooks:selftest` 2508 pass / 2 todo / 0 fail (~104 s); `hooks:parity` 23/0; `contracts:verify` ok (pre-existing backlink-portfolio warnings); `finished-site-review.test.ts` 22/22. Worktree clean; no `issues/` files on the branch. Repaired directly by A (single-file harness fix, no worker).

Repair round count: 2 of 3 (merge repair, no increment).

## check.fix (2026-10-08, merge repair 2 — gate receipt binding)

Merge attempt `ffcf2a44` rebased onto `c5cf3bf47` (resolved head `f4fb3e446`, plus checksum commit `142bab0ae`) and blocked on `hooks:selftest`: the same replay test failed past the repaired log-facts check with `GATE_RECEIPT_UNBOUND:<tmp>/run:<tmp>/gate/fsr-test-verify`. Current main's gate-run-receipts contract (`bae9f9d80`) requires the repairs receipt to live in a `gateReceiptDirs(handoff)` directory; the staged handoff declared only `log_path`, binding only `<tmp>/gate/<id>/`. Before: 2567 pass / 1 fail. After: 2568 pass / 0 fail.

- Before: `142bab0ae66318963e2a0e62d4a83916a77ad10e`
- After: `c3a87fc1f6549c78c532a783de1235352296209e` — `stageGateHandoff` in `.claude/hooks/tests/finished-site-review.test.ts` declares `run_dir: 'run'` on the staged gate handoff, binding the replay's `run/*.json` emit/repair receipts to the gate run; `checksums.json` regen for the edited test file. The committed recording stays verbatim; no assertion changed; all recorded findings and per-producer dispatch assertions retained. Source: live `gate-repairs.ts gateReceiptDirs` / `batch-lane.ts` receipt check on current main.

Final verification at `c3a87fc1f`: `bun run hooks:selftest` 2568 pass / 6 todo / 0 fail (~109 s); `hooks:parity` 23/0; `contracts:verify` ok (pre-existing backlink-portfolio warnings); `finished-site-review.test.ts` 22/22. Worktree clean; no `issues/` files on the branch. Repaired directly by A (single-harness fix, no worker).

Repair round count: 2 of 3 (merge repair, no increment).

## check.fix (2026-10-08, merge repair 3 — duplicate failure code)

Merge attempt `38f55600` rebased onto `ea4671142` (tested head `827962c2f`) and blocked on `contracts:verify`: `duplicate-failure-code PCC-LBW-937` in `local-business-website.md`. Main's new `local-business-foundation-data-component-handoff` row owns PCC-LBW-937 on the target; this leaf's `local-business-finished-site-review` row chose the same code earlier. Before: contracts exit 1. After: contracts ok.

- Before: `827962c2f51bbd3401a577585a65ea3720f04e29`
- After: `a5fe88a8e13d39bcbcb53294c4937c7602f06be1` — leaf row renamed to PCC-LBW-938 (nearest free number; verified no other live reference to PCC-LBW-937 outside the two rows — no test or code cites it). Both contract entries retained. Other leaf codes (PCC-ECOM-042, PCC-NBW-042, PCC-LAND-032) verified duplicate-free in their blueprints. Earlier report sections naming PCC-LBW-937 are historical; the live contract now carries PCC-LBW-938.

Final verification at `a5fe88a8e`: `bun run contracts:verify` ok (pre-existing backlink-portfolio warnings); `hooks:parity` 23/0; `bun run hooks:selftest` 2721 pass / 13 todo / 0 fail (~119 s). Worktree clean; no `issues/` files in the branch diff. Repaired directly by A (one-line contract fix, no worker).

Repair round count: 2 of 3 (merge repair, no increment).

## check.fix (2026-10-09, merge repair 4 — F6/F7 from leaf-only attempt)

Merge attempt `c4f0c03d` (tested head `aa2be9f40`, base `5b7da1ff5`) passed all configured checks including selftest 2815/0, but `framework:verify` (merge_checks) failed on two leaf-owned items:

- F6: `operator-dispositions.test.ts` (both cases) failed with `GATE_RECEIPT_UNBOUND:<tmp>/run:<tmp>/run/fsr-test-verify`. Same receipt-binding class as merge repair 2, in the sibling skill test: receipts live in `run/` while the staged handoff declared only `log_path`. The synthetic staged log (`# Review / Coverage: complete`, no frontmatter) also predates log-facts and would fail the batch-lane gate parse next.
- F7: `hooks:verify-libraries` (scan-context-loading) reported `library-target-uncovered` for `targeted/rendered-review` in `dev-build-astro/SKILL.md` and `write-content/SKILL.md`. Skills with non-empty `libraries.required` plus conditional mode need a `context_loading.targets.subroutines` entry per callable subroutine; the leaf added the subroutine files without the entries. (`design-create-compositions` has empty required libraries so it classifies `no_libraries` and needs none.)

- Before: `aa2be9f40448d1e4f93bf0a20bcf055980a4c8ed`
- After: `e7b18f1229f334ca2fee4eb7486952453af91c36` — (F6) staged `gate.log.md` gains `skill/result: DONE/coverage: complete` frontmatter and staged `gate.json` declares `run_dir: 'run'`; no assertion changed, recording untouched. (F7) `targeted/rendered-review` entries added: dev-build-astro mirrors `targeted/apply-change` (content-separation, islands, mockup-to-components, tailwind — the bounded page-markup repair set; no data/SEO/schema scope added), write-content mirrors its sibling targeted repairs (seo-conversion-blueprint, humanizer contract, reconciliation); `context-loading-coverage.md` regenerated, which also records the previously unrecorded `verify/finished-site-review` test-verify target. Repair scope unchanged in both targets.

Final verification at `e7b18f122`: `scan-context-loading.ts` PASS (95 skills); `contracts:verify` ok; `hooks:parity` 23/0; skill+replay suites (`operator-dispositions`, `site-capture`, `file-format-capture`, `finished-site-review`) 38/38; `hooks:selftest` 2815 pass / 11 todo / 0 fail (~158 s). Full `framework:verify` not rerun (merge-owned whole run; both named failures verified green at their own boundary). Worktree clean; no `issues/` files in the branch diff. Repaired directly by A (two disjoint harness/contract fixes, no worker).

Repair round count: 2 of 3 (merge repair, no increment).

Postscript: phase gate required a `Test-Change:` citation for the generated coverage file; added trailer-only empty commit `51543beb4` (no code change). Head at handoff: `51543beb4`.

## check.fix (2026-10-09, merge finding F9 — RED ON BASE, stop)

Merge attempt `c569791f` (tested head `12f4800ea`, base `2ccc39534`) failed `hooks:selftest` with 4 red cases in `composition-spine.test.ts` stages 11/12, all `ENOENT` in `spineBuild` copying recorded stage-10 page-data into the stage-11 scaffold. Judgment gate: `git diff <base>...HEAD` shows zero composition-spine files in this leaf's diff, so the failure has no cause in the leaf. Took the Shared context base-run rule (same command, same scope, detached base checkout, same install method).

- Base SHA: `2ccc3953415f2d40d2039365692a8c8dd999ebc0`
- Leaf log: `/tmp/akrogon-1000/finished-site-review-f58469cb253d/merge-c569791f-ih44wzam/selftest.log` (exit 1; 2967 pass / 6 todo / 4 fail)
- Base log: `/tmp/akrogon-1000/finished-site-review-f58469cb253d/base-selftest.log` (exit 1; 2945 pass / 6 todo / 4 fail)
- Failing names (identical in both runs):
  - `stage 11: fixture site build > real astro build emits both service pages`
  - `stage 11: fixture site build > dist publishes through the dist-root-binding record contract`
  - `stage 12: rendered typed-payload coverage > typed payloads verify from built HTML through inputs.dist_root`
  - `stage 12: rendered typed-payload coverage > a scalar the page drops turns the spine red`
- Failing tails (identical cause): `ENOENT ... copyfile '.../fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json' -> '<tmp>/spine-stage11-*/src/data/_approved/services/plumbing.json'`
- Why base explains leaf: the test file and the `stage11-site` scaffold are byte-identical between base and leaf head (verified via `git show <base>:<path>` and `git ls-tree`); the scaffold ships no `src/data/` or `src/pages/` directories, so `copyFileSync` into `<tmp>/src/data/_approved/...` fails deterministically on both. The defect (missing scaffold directories, owned by the agent-content-extraction spine stages) exists on main independent of this leaf. No repair attempted in leaf-owned surfaces; base worktree removed before this outcome.

Outcome: stop via `akrogon phase finished-site-review failed --reason "bun run hooks:selftest red on base 2ccc3953415f2d40d2039365692a8c8dd999ebc0" --slot A`. No path to check.review or merge from this pass. No code changed or committed in this pass; worktree clean at `12f4800ea`.

## check.fix (2026-10-09, F9 repair after main fix — cherry-pick)

Prior pass stopped `failed` with F9 proven red on base `2ccc39534`. The operator returned the leaf to `check.fix`; meanwhile main landed `264cc2f5b fix(test): create stage-11 scaffold data and page dirs before copying fixtures` (root cause: empty `src/data/_approved/services` and `src/pages/services` scaffold dirs are untracked by git, so clean checkouts hit ENOENT). Repair takes main's fix verbatim so the lane is green ahead of the next merge rebase (which will drop the patch-identical commit against new main).

- Before: `12f4800eac061988f9089790d1d06290a9c5674e`
- After: `a87f5f4e1` — plain cherry-pick of `264cc2f5b` (2-line mkdir in `composition-spine.test.ts` `spineBuild`; original message and its `Test-Change:` trailer preserved, no co-author added). No assertion added, removed, or weakened — the 4 previously erroring stages now execute their build/render assertions. Outside the plan's owned paths, taken as the merge finding's required repair with main's commit as the real source.

Final verification at `a87f5f4e1`: `composition-spine.test.ts` 66/66; `bun run hooks:selftest` 2971 pass / 6 todo / 0 fail (~163 s); `hooks:parity` 23/0; `contracts:verify` ok (pre-existing backlink-portfolio warnings). Worktree clean; no `issues/` files in the branch diff. Repaired directly by A (upstream-verbatim 2-line fix, no worker).

Repair round count: 2 of 3 (merge repair, no increment).
