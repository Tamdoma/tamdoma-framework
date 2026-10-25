# Plan: fixture-flakes

Slot A synthesis, `debate: no` — built directly from brief.md and design.md.

## Decisions

- **D1 — phase-capture minimal consumer.** `phase-capture.test.ts` `makeConsumer` becomes: `mkdtemp`, `git init -q`, symlink `consumer/.claude` → the real checkout's `.claude`, strip the same env vars. No `git archive`, no `tar`, no `bun install`, no `node_modules` in the consumer. Rationale: `captureStage` needs three things from the consumer — `.claude` content readable (blueprints, SKILL.md pins, resolver/validator/lease scripts via `spawnBun` with `cwd=consumer.root`), private `.spec`/`.temp` writes, and a walk-up root marker. `detectRepoRoot` finds `.claude/workflow/orchestrator.md` through the symlink from the consumer cwd with `CLAUDE_PROJECT_DIR` stripped, and bun resolves `js-yaml` from the script's real path inside the real checkout. All three cases (resolved launch, MISSING stop, AMBIGUOUS gate) keep every existing assertion.
- **D2 — validate-phase-sequence minimal `.claude`.** The `beforeAll` `cpSync` of six whole subtrees (≈115 MB, `.claude/skills` alone is 99 MB) becomes a private skeleton: real copies of only `.claude/workspaces/{global,seo,website}` (tests mutate these per case), `.claude/extensions`, `.claude/schemas`, and `.claude/workflow/{.spec-template,templates}`; `.claude/skills/` is a real directory whose members are symlinks to the named skills (test-verify, dev-build-astro, dev-assemble-batch, write-satellite-content, write-satellite-batch, plus any the run shows required) — except `write-content`, which is a real fresh dir per `resetRepo` because the scoping suite writes its SKILL.md. `activateSeoState` still `cpSync`s `workspaces/seo` per test (3.6 MB, needed since `resetRepo` deletes `.claude`).
- **D3 — capture-failure-mode cleanup witnesses go in-process.** Split `prepareRun` into `prepareRoots` (scratch/home/bin/roots + env, no spawn) and the spawn step. The two scratch-lifetime witnesses (`failing second prepareRun`, `failed new-entries check`) keep their register/drain proofs with zero driver launches, then exercise the driver's real cleanup path — `cleanup()`/`finishEvidenceRun()` from `capture-shared.ts` — on the private roots with `process.env.HOME` pointed at the private home for the call duration (seeded `.claude.json` with one trust key under the root, one elsewhere). The checkout no-drift assertion leaves the witnesses entirely (they no longer touch the checkout); the one kept real spawned pair (`capture-verify.ts --case record`, caller+default) keeps `gitStatus` snapshot + `expectNoNewEntries` on the real checkout — that is the design's "one real capture-evidence case keeps the real-checkout no-drift check". `spawnChild` gains a counter so the witnesses can assert zero launches.
- **D4 — shallow replay on a mini source repo.** The `git clone --depth 1` of the 36k-file checkout becomes: `git init` a mini source repo containing only the checker closure — `.claude/workflow/scripts/check-shape-inline-trace.ts`, `shared-utils.ts`, `lib/session-trace.ts`, `.claude/hooks/infrastructure/frontmatter-utils.ts` plus `.claude/hooks/types.ts` (closure enumerated at implementation) — and `.claude/skills/design-create-components/` materialized at the recorded `source_skill_tree` via `git archive <tree-sha>` so the subtree SHA matches the receipt. Commit, `git clone --depth 1 --no-local` it (cheap, real shallow repo), assert `cat-file -e <source_revision>` fails, symlink `node_modules`, run the checker from the clone. The committed fixture receipt is unchanged.
- **D5 — stale-axis template + per-arm private state.** The criterion-3 test builds the valid-evidence pipeline once (`stage()` + `buildInputs()` + `runInit()` + `writeEligibility()` → `cpSync` template of `controlRoot`+`artifactRoot`); each of the four arms restores the template then applies its own mutation. The missing-evidence arm uses a second template snapped before `writeEligibility`. All refusal diagnostics (missing, config, citations, pages, live-citations-drift) stay. Structural guard: `stage()` counted, each criterion-3 arm asserting one stage per test (5 today → 1). Measured time recorded in report.md per cut-rules 5a.
- **D6 — unnamed flips classified per log.** `akrogon flaky` today has two no-name entries: `(unnamed)` at 2026-10-24T17:10 and `(no test name)` at 2026-10-21T23:14. For each, walk `issues/verify-runs.jsonl` for the red run and the next green run on the same tree, open the red log, record run / log path (or `log gone`) / script / cause / test name only where a `(fail)` line exists; disposition each: fixed here (named owned flake), infrastructure/no-test (evidence), or reported (owner named).
- **D7 — before/after walls.** Before: `hooks:selftest` 165.03 s from the kept clean verify log `check-verify-1792859803083-2861540.log` (387 s total, 2026-10-24, recorded revision/load there). After: this leaf's post-change `bun run hooks:selftest` wall plus the merge-verify wall the door reads — both recorded in `implementation/report.md` with revision and load.

Note for review (design wins): the brief names `phase-capture.test.ts` resolver+handoff "on minimal private fixtures"; the design's owned set and fixture interpretation hold — no production code changes, no new seams, all exports used (`cleanup`, `finishEvidenceRun`, `captureStage`) already exist.

## Read-first list

- `.claude/workflow/scripts/lib/phase-capture.ts` — captureStage, spawnBun targets, consumer contract.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — ReplayConsumer shape, env contract.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `cleanup()`, `finishEvidenceRun()`, `removeTrustEntries` (uses `os.homedir()` + `jq`).
- `.claude/workflow/scripts/check-shape-inline-trace.ts` + `lib/session-trace.ts` — what the replay checker actually reads (`defaultRoot()`, `skillSourceTree('HEAD')`, `skillPinFromFile`).
- `.claude/hooks/tests/harness/temp-project-root.ts` + `spec-sandbox-preload.ts` — env binding rules (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` walk-up marker + env-vs-cwd guard.
- `issues/verify-runs.jsonl` (registered checkout) — red/green pairs for D6.
- `issues/open/satellite-binding-seed/audit-ledger-seed/implementation/check-verify-1792859803083-2861540.log` — before walls.
- Learnings applied: leaf artifacts under `leaf=`/registered `implementation/`, never the worktree issues tree; `bun test` needs `./` prefix; `bun test` never runs exit handlers (afterAll cleanup); os.homedir follows env HOME for the private-trust-store witness.

## Interfaces

All existing: `captureStage`, `ReplayConsumer`, `StageSpec`, `cleanup`, `finishEvidenceRun`, `checkShapeInlineTrace` CLI, `runInit`/`runPlan`/`writeEligibility`/`buildPoolsMain`. No new production seam.

## Waves

Wave 1 (3 units, disjoint paths):

- U1 `phase-capture.test.ts` (D1) — owns `.claude/hooks/tests/phase-capture.test.ts`.
- U2 `validate-phase-sequence.test.ts` (D2) — owns that file.
- U3 `capture-failure-mode.test.ts` (D3) — owns that file; `capture-failure-layouts.test.ts` only if a shared setup helper moves.

Wave 2 (2 units):

- U4 `check-shape-inline-trace.test.ts` (D4).
- U5 `dilutor-fit.test.ts` stale-axis case (D5).

Wave 3 (1 unit, needs U1–U5 landed):

- U6 `implementation/report.md` — D6 classification table, D7 walls, per-fix plant evidence (commands + red output), intact-pass citations.

Each U1–U5 unit also produces its deliberate-break evidence (planted, never committed) for criterion 5, noted inline for U6 to collate.

## Plan-time tests added (shown red below)

- T1 `phase-capture.test.ts` → "the consumer fixture carries no whole-checkout archive or install": asserts consumer root has ≤8 entries and no real `node_modules` (absent or symlink only). Red now: whole checkout + real `node_modules`.
- T2 `validate-phase-sequence.test.ts` → "the shared .claude fixture materializes a minimal private tree": asserts real copied bytes under `tempRoot/.claude` < 25 MiB (symlinks skipped). Red now: ≈115 MB.
- T3 `capture-failure-mode.test.ts` → `spawnCalls` counter in `spawnChild`; each witness asserts delta 0 over its body. Red now: each spawns two driver runs.
- T4 `check-shape-inline-trace.test.ts` shallow test → asserts `git ls-tree -r --name-only HEAD` in the replay checkout < 200 files. Red now: 36 619.
- T5 `dilutor-fit.test.ts` criterion-3 → asserts `stage()` runs once per test (one template, per-arm restores). Red now: 5 stage calls (`check-stale-axis-single-template`).

Red run evidence (`akrogon run-check` logs under `implementation/`):

- T1 `check-fixture-shape-*.log` — consumer root holds 30 entries incl. whole `.claude` and real `node_modules`; Expected ≤ 8.
- T2 `check-fixture-claude-bytes-*.log` — fixture copies 105.7 MiB; Expected < 25 MiB.
- T3 `check-cleanup-no-driver-*.log` — each witness launches capture drivers (1 and 2 spawns); Expected 0.
- T4 `check-replay-shallow-files-*.log` — depth-1 checkout carries 36 619 files; Expected < 200.
- T5 `check-stale-axis-single-template-*.log` — criterion-3 stages 5 times; Expected 1.

## Criterion → proof

| # | Boundary / before→after | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Test processes: 36k-file archive+install and ~115 MB copies → symlinked private fixtures; before walls from kept log, after on this host | `bun test ./.claude/hooks/tests/phase-capture.test.ts ./.claude/hooks/tests/validate-phase-sequence.test.ts ./.claude/hooks/tests/capture-failure-mode.test.ts` green; T1–T3 red→green shown; `bun run hooks:selftest` walls in report.md | minutes | A consumer/fixture edit that reintroduces archive, install or whole-tree copy turns T1/T2/T3 red; a broken cleanup path reds its witness |
| 2 | Minimal shallow git repo lacking `source_revision`, clone file count <200 vs 36k | `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts -t 'fresh shallow'`; deliberate break: mutate the clone's SKILL.md → `revision-mismatch` | seconds | Replaying from the framework checkout again reds T4; a replay-path break reds the run |
| 3 | One evidence template + per-arm restores vs five full pipelines | `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts -t 'stale'`; deliberate break: corrupt a binding hash inside the seeded eligibility → red naming the axis; measured ms recorded in report.md | seconds | Reverting to per-arm staging reds T5's one-template assert |
| 4 | report.md table: every unnamed flip from same-tree red→green pairs, log-derived cause, disposition each | Report review: each entry carries run/log(script/cause/name-or-none)/disposition | — | New unnamed flip in `akrogon flaky` is intake for the standing reader, not this leaf |
| 5 | Each fixed flake: intact green + planted-defect red recorded (command, plant, output) in report.md | The planted runs cited per fix (never committed) | seconds | Any mechanism regressing turns its proof test red |

Deliberate-break menu (plant, revert, record): D1 plant `bun install` back into makeConsumer → T1 red; D2 plant full `cpSync` of `.claude/skills` → T2 red; D3 plant a driver spawn back into a witness → T3 red (and a `cleanup()` skip → witness red on leftover root); D4 mutate cloned SKILL.md → `revision-mismatch`; D5 corrupt `binding.config_sha256` post-snapshot → red naming `config`.

## Docs

No agent or human doc is affected; all changes are inside owned test files and their file-header comments, which get updated to describe the new fixtures.

## Credentials

None — `akrogon status fixture-flakes` reports no `Missing:` env; design states no auth/secrets/outside calls.

## Implementation notes

2026-10-24 (implement A):

- Base moved to `448d255fe` on refresh; sibling leaf cover-image-sizes raised the shallow-replay test timeout to 120 000 ms. U4's mini-repo makes the clone ~2 s, so U4 restores the 30 000 ms timeout inside that test only (cut-rules 5a permits the tighter bound after the shrink; the sibling's raise covered the clone cost this leaf removes).
- `cleanup()` in capture-shared.ts shells `jq` on PATH for its absence check; U3's in-process witnesses keep `jq` reachable (private HOME only, PATH unchanged).
- U6 (report assembly, D6 classification, walls) is A-side work: `implementation/report.md` is A's own artifact and its inputs are worker returns plus A's verify run; no sub-brief.
- Detached worker worktrees start without `node_modules`; every worker runs the flock'ed setup (`bun install --frozen-lockfile --backend=copyfile`) before its targeted tests.
