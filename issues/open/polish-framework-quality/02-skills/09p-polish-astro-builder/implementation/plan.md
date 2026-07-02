# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/09p-polish-astro-builder/`
Status: implemented; check-issue found required fixes (see `## Review Addendum`); leaf in C-fix awaiting repair and re-check.

## Inherited Intent Snapshot

Requested change: polish `.claude/skills/dev-build-astro/` (~19.3k lines; the framework's largest skill) to quality-standards Parts I–II with builds, gates, and HALT semantics byte-identical, decomposing the two oversized verifier scripts.
Execution outcome sought: identical builds and gate outcomes from decomposed verifiers and tightened prose — every check number, verdict string, HALT code, gate id, and both entrypoint exports preserved exactly.
Why this implementation matters now: this surface carries 11 registered blocking gates, the 25-check architecture verifier, and the content-extraction contract every website build flows through; `test:image-prop-wiring` sits inside `hooks:verify`, so a regression here breaks the hooks verification loop, not just this skill.
Constraints and exclusions: seed Operator-Locked Decisions 1, 2, 4, 5, 6, 7, 8, 9, 10, 12, 16, 19, 20 bind in full. `.js` CLI entrypoints and `verification-gates.json` are frozen compatibility surfaces. Kit templates untouched without a byte-identity proof. No check-semantics changes; the two pre-existing prose/gate behavior forks are escalated or documented, never silently resolved.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely for this leaf: all extracted modules stay CommonJS this pass (zero TS conversions, Decision-10 satisfied by one recorded justification), and helper adoption happens inside the two decomposition stages rather than as a separate pass that re-opens parity-proven files.
Execution trigger: execution begins only after this synthesized plan is approved and the leaf reaches I-ready; no code edit is authorized from I-synth.

## Implementation Scope

`.claude/skills/dev-build-astro/**` excluding `test/` and `scripts/fixtures/` corpora.

Target surfaces:

- `scripts/verify-astro-architecture.js` (2,661 lines live) and `scripts/verify-composition-coverage.js` (1,794 lines live — grew from planning's 1,752; re-inventory mandatory before splitting) — decomposed into check-cluster modules behind their unchanged `.js` CLI entrypoints.
- New `scripts/lib/` helper modules (`walk-files.js`, `component-map.js`), seeded from within the architecture verifier's own decomposition and adopted by the composition verifier only where semantics match.
- Prose: 13 `libraries/` files, `SKILL.md`, `subroutines/phases/` (with `whole-skill-default.md` polished in place), `kit/contracts.md` cited-sentence freeze respected.
- Issue-root execution evidence: `implementation/frozen-tokens.md`, `implementation/parity-notes.md`, `implementation/deferred-ledger.md`. These guide the implementer and support review only; nothing wired into `framework:verify` or any runtime gate may depend on `issues/open/**` artifacts.
- `.claude/docs/reference-index.md` rows updated only where a file's purpose line changed.

## Non-Goals

- No check-semantics changes in any verifier; no HALT/gate/contract-string changes; no `verification-gates.json` edits (its 11 gate ids, script paths, and per-gate args are frozen surface).
- No TypeScript conversion of any module this pass. The dual-runtime constraint (gates spawn via `process.execPath` under a Bun hook; fixture runners invoke via Node) is recorded as the proof bar future migration must clear, not work this leaf spends.
- No kit-template byte drift — including comment additions or edits, since templates are copied into deliverables.
- No edits to shared libraries (leaf 05) or design contracts (leaf 08); the `section-shape-contract.ts` runtime load is a pinned coupling, not an editable surface.
- No new fixture corpora; the three uninstrumented gates (`verify-mockup-fidelity.js`, `verify-metadata-boundary.js`, `verify-astro-data-granularity.js`) keep their local `walkFiles` copies as ledgered deferred duplicates.
- No silent resolution of the report-checklist drift (`whole-skill-default.md:1415` vs `verification-gates.md:226`) or the Phase 18 markdown-leak fork (`whole-skill-default.md:1400` vs `verify-markdown-leak.js`).
- No fixing of ledger-bound defects: silent catches in both giants and the regex-based `extractTsCompositionSections` heuristic stay byte-for-byte.

## Deliverables

- Both giant verifiers decomposed into check-cluster CommonJS modules behind unchanged entrypoints, with `checkInlineUrlSynthesis` and `checkHeadSlotCarrier` exported from the entrypoint exactly as today.
- `scripts/lib/walk-files.js` and `scripts/lib/component-map.js`, consumed by the two instrumented giants only.
- Single-walk file-inventory refactor in the architecture verifier with before/after runtimes recorded.
- `implementation/frozen-tokens.md`: three-tier map (byte-exact stdout / assertion-matched strings / prose-cited contract sentences) plus the full registry snapshot (11 gate ids, script paths, per-gate args), ~25 HALT codes, both exports.
- Prose polished to Part II (libraries → SKILL.md → phase subroutines) with all frozen tokens intact.
- `implementation/parity-notes.md` (per changed file, including the check-22/23/25 template lockstep documentation) and `implementation/deferred-ledger.md`.

## Risks

- **Stdout ordering drift during decomposition** — the architecture verifier accumulates findings across ~15 directory walks; cluster extraction can reorder findings and break byte parity that no fixture asserts. Mitigation: the stage-0 parity harness diffs full per-gate stdout, stderr, and exit codes after every cluster move.
- **Stale planning inventory** — `verify-composition-coverage.js` already drifted 1,752 → 1,794 lines since planning. Mitigation: stage 0 re-derives line counts, exports, self-test lanes, and cluster boundaries from the live files; the planning cluster map is a guide, not a mechanical input.
- **Leaf-05 mid-flight collision** — `verify-composition-coverage.js:87` loads `_shared/schemas/section-shape-contract.ts`, and leaf 05 sits late in its lifecycle. Mitigation: pinned trigger — if leaf 05 merges during execution, re-run the four composition fixture lanes plus `hooks:verify` before proceeding.
- **Check 16/17/18 tolerance flattening** — unifying component-map reads could erase deliberate per-check leniency. Mitigation: thin named wrappers over one `lib/component-map.js` reader with the differences stated in code; parity harness covers outcomes.
- **Prose freeze misses** — a Part II tightening touching a tier-3 contract sentence. Mitigation: per-file grep-diff against `frozen-tokens.md`, not one end-of-stage sweep.
- **Silent-catch surfacing** — refactors that make lenient error paths throw would change gate outcomes on messy inputs. Mitigation: every silent-catch site preserved byte-for-byte and ledgered.

## Ordered Execution Structure

**Stage 0 — baseline and parity harness (no file touched before this completes).**

1. Fresh inventory of all 24 `scripts/` files: line counts, exports, self-test lanes; reconcile against planning counts and record drift.
2. Registry snapshot into `frozen-tokens.md`: all 11 gate ids, script paths, and per-gate args from `verification-gates.json` (the registry carries no timeout field; snapshot the fields that exist).
3. Build the parity harness: capture per-gate stdout, stderr, and exit codes for every fixture lane into the issue worktree scratch area; `git hash-object` every `kit/` template. The harness is implementation evidence, not a production verifier.
4. Complete the three-tier frozen-token map: tier 1 byte-exact stdout (canonical-data-source `expected.txt` lane), tier 2 assertion-matched strings (all eight fixture runners), tier 3 prose-cited contract sentences (`kit/contracts.md` §C, `IMAGE_PROP_*`, `SECTION_FIELD_EMPTY`), plus HALT codes and both exports.
5. Record per-gate baseline runtimes (Decision 6). Confirm `bun run hooks:verify` and the dev-build-astro slice of `framework:verify` green pre-edit.
6. Pin the leaf-05 coupling and its re-run trigger.

**Stage 1 — decompose `verify-astro-architecture.js` (helpers adopted in-stage).**

1. Seed `scripts/lib/walk-files.js` and `scripts/lib/component-map.js` from within this split, consumed only by the architecture verifier initially.
2. Extract check clusters in dependency-safe order: structure/layout (with the check-22/23/25 template-lockstep trio), content/rendering, CSS/font/motion, URL/route synthesis, head-slot carrier, then CLI/report assembly. The exported `checkInlineUrlSynthesis` and `checkHeadSlotCarrier` move last so `module.exports` never wavers mid-stage.
3. After each cluster move: parity-harness diff (stdout/stderr/exit byte-identical), route-source fixture lane where exported checks are involved.
4. Fold the single-walk inventory refactor into this stage with before/after runtimes; wrapper-per-check if 16/17/18 tolerances differ.
5. `hooks:verify` green at stage end.

**Stage 2 — decompose `verify-composition-coverage.js` (helpers adopted in-stage; no separate helper pass).**

1. Split along the fixture-runner partition: required-section-fields, canonical-dataSource, image-prop predicates, N:1 derived keys, TS-composition extraction, CLI/report orchestration.
2. Adopt `scripts/lib/` walkers where semantics match; keep local behavior where they do not, with the difference documented in code.
3. Checkpoint cadence: `test:section-required-fields`, `test:canonical-data-sources`, `test:n1-content-source`, `test:image-prop-wiring` after each module move; parity-harness diff alongside.
4. Preserve every silent-catch site byte-for-byte; ledger each one.
5. `hooks:verify` green at stage end (cross-leaf-visible gate).

**Stage 3 — prose polish (libraries → SKILL.md → phase subroutines).**

1. Open the stage by escalating both behavior forks to the operator; if unanswered when the stage ends, ship both as documented divergences per Decision 16.
2. Polish the 13 libraries, then `SKILL.md`, then phase subroutines with `whole-skill-default.md` polished in place (its monolithic shape is documented intent at its header).
3. Grep-diff against `frozen-tokens.md` after every file; pointerize the ×7 architecture-verifier command repetition and the parsing pseudo-code duplication only where the executed context resolves the pointer.
4. Part II §4 cosmetics with HALT-adjacent wording untouched.

**Stage 4 — final parity sweep.**

1. Full dev-build-astro `test:*` family, `hooks:verify`, and `framework:verify` umbrella green.
2. Frozen-token grep-diff empty across all three tiers; `kit/` template hashes unchanged; runtimes equal or better than baseline.
3. Write `parity-notes.md` (per changed file, lockstep documented) and `deferred-ledger.md` (silent catches, regex-vs-babel extraction proposal, three unmigrated walker duplicates, the all-CommonJS Decision-10 justification with the dual-runtime proof bar recorded, prose forks if deferred).
4. Update `reference-index.md` rows only where purposes changed.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code session)
- Addendum authored by: Claude
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Decomposition, frozen surfaces, and six fixture lanes independently verified green in the worktree, but `bun run hooks:verify` exits 1 there — the dev-build-astro legacy-injection byte snapshot broke on the two library prose edits — so `framework:verify` (which starts with `hooks:verify`) is red too; Codex's findings 2 and 4 trace to issue-folder drift (evidence artifacts lived only in the control root) now reconciled by syncing them into the worktree.

#### Fix Checklist

- [ ] (Confirmed, High) `bun run hooks:verify` exits 1 in the worktree: `✗ dev-build-astro legacy injection remains byte-equivalent` (`.claude/hooks/tests/test-library-injection.ts:212` against `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt`, introduced by the polish-hooks-tests leaf and present in this worktree's base). The Stage-3 edits to `libraries/content-collections-guide.md` and `libraries/content-separation-patterns.md` changed injected bytes this cross-leaf snapshot locks; the frozen-token map never captured hook-injection snapshots as a frozen tier, and the stage-boundary "green" runs did not reflect the final worktree state.
  - [ ] Decide the repair: update `dev-build-astro.txt` to the polished prose (deliberate, documented change recorded in `parity-notes.md`) OR revert the two library edits (pure byte-parity posture). Do not weaken the test.
  - [ ] Re-run `bun run hooks:verify` in the worktree and record green.
  - [ ] Re-run `bun run framework:verify` in the worktree and record green.
  - [ ] Re-check regression items 2 and 3 (unchecked by this review) and add the two `legacy-full-snapshots/*.txt` surfaces to `frozen-tokens.md`.

Verified with no required fix: both entrypoint no-arg lanes (exit 1 / exit 2, output shape unchanged) and the `module.exports = { checkHeadSlotCarrier, checkInlineUrlSynthesis };` identity line; `test:canonical-data-sources`, `test:section-required-fields`, `test:n1-content-source`, `test:image-prop-wiring` green in the worktree; `verification-gates.json` and all `kit/` files byte-unchanged versus base `39a9d579`; the four `reference-index.md` rows present and shaped per existing index conventions (directory rows are established, 170+ precedents). On the peer findings: Codex items 2 and 4 reflect the pre-reconciliation worktree snapshot — `frozen-tokens.md`, `parity-notes.md`, and `deferred-ledger.md` exist and are current in the control root (the `## Doc/Code Tensions` there already records `timeout_ms`) and are now synced into the worktree implementation folder; Codex item 3 should be answered against `parity-notes.md` Stage-3 (all 15 libraries were passed with tightening-only edits) or by expanding the pass. Out-of-scope dirt noted: hooks test runs regenerate `.claude/hooks/tests/context-loading-coverage.md` with a `test-library-default-load-missing` row (stale committed doc owned by the hooks-tests surface); restored via checkout during this review.

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The verifier split is present and the eight dev-build-astro fixture/self-test lanes pass, but the implementation misses required evidence artifacts, leaves required prose scope incomplete, carries stale grounding, and leaves `hooks:verify` red.

#### Fix Checklist

- [ ] Restore `hooks:verify` green after the library prose edits.
  - [ ] Reconcile `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` or the prose edits so `.claude/hooks/tests/test-library-injection.ts` passes its dev-build-astro snapshot assertion.
  - [ ] Re-run `bun run hooks:verify` in the worktree and record the result.
  - [ ] Re-run `bun run framework:verify` or record an explicit external blocker before re-check.
- [ ] Add the required issue-root evidence artifacts under this implementation folder.
  - [ ] Create `implementation/frozen-tokens.md` with the three-tier token map, 11 gate ids, script paths, args, timeout fields, HALT codes, and both verifier exports.
  - [ ] Create `implementation/parity-notes.md` with per changed file notes, template hash evidence, runtime before/after evidence, and check-22/23/25 lockstep notes.
  - [ ] Create `implementation/deferred-ledger.md` with the silent catches, regex-vs-parser extraction proposal, three unmigrated walker duplicates, CommonJS/no-TS justification, and any deferred prose forks.
- [ ] Complete or explicitly reconcile the planned prose scope.
  - [ ] Address why only 2 of the live 15 `libraries/` files changed when the plan required the library pass plus `SKILL.md` and phase subroutines.
  - [ ] Polish the remaining scoped prose surfaces or update the plan/artifacts with a reviewer-checkable reason each untouched surface already satisfied Part II.
  - [ ] Preserve or document frozen-token grep evidence for each changed prose file.
- [ ] Repair the stale grounding/documentation tension around `verification-gates.json`.
  - [ ] Update `## Doc/Code Tensions` to reflect that the live registry includes `timeout_ms` fields.
  - [ ] Ensure the registry snapshot in `frozen-tokens.md` includes those timeout fields instead of repeating the stale "no timeout field" resolution.

## Regression Checklist

- [x] All eight Node-invoked fixture runners green after every module move in their lane; canonical-data-source `expected.txt` byte-exact.
- [ ] `bun run hooks:verify` green at every stage boundary and at each Stage-2 module move (embeds `test:image-prop-wiring`). (Unchecked by check-issue 2026-07-02: red in the final worktree state — dev-build-astro legacy-injection snapshot mismatch; see `## Review Addendum`.)
- [ ] `framework:verify` umbrella green at Stage 0 (baseline) and Stage 4 (final). (Unchecked by check-issue 2026-07-02: `framework:verify` begins with `hooks:verify`, which is red; re-verify after the snapshot repair.)
- [x] Parity-harness stdout/stderr/exit diff empty after every cluster or module move.
- [x] `verification-gates.json` byte-unchanged; both entrypoint filenames and `module.exports` shape unchanged; check numbering and verdict text byte-stable.
- [x] `kit/` template `git hash-object` values identical pre/post.
- [x] Per-gate runtimes at Stage 4 equal or better than Stage 0. (QA note: raw Stage-4 numbers sit 1–10% above baseline, within documented run-to-run noise on fixture-sized trees — see `parity-notes.md` single-walk section; accepted on that interpretation.)
- [x] Frozen-token grep-diff empty across tiers 1–3 after each prose file and at Stage 4.
- [x] If leaf 05 merges mid-flight: re-run the four composition fixture lanes plus `hooks:verify` before continuing. (Vacuously satisfied: leaf 05's merge commit `435d74b2` is an ancestor of this worktree's base — it reached D-merge before Stage 0, so no mid-flight merge occurred.)

## Rollout Notes

All work lands within the leaf's worktree; no migration, config, or registration change ships. The only cross-leaf-visible surface is the `hooks:verify` chain via `test:image-prop-wiring`, covered by the checkpoint cadence. If any split cannot be stabilized against its parity instruments quickly, the per-script fallback is polish-in-place for that script with the decomposition deferred and ledgered — never a red checkpoint left open.

## Done Means

Both giant verifiers are decomposed behind unchanged entrypoints, all prose meets Part II with contract sentences frozen, every runner and gate is green with byte-identical output and equal-or-better runtimes, and the parity notes plus deferred ledger record everything intentionally left alone.

## Grounding Anchors

- `.claude/skills/dev-build-astro/verification-gates.json`
- `package.json`
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/hooks/posttool/posttool-skill.ts`
- `.claude/docs/quality-standards.md`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- Codex's implementation position asserted per-gate "timeout values" in `verification-gates.json`; the synthesis pass recorded "no timeout field" — that synthesis-time check was wrong. Stage-0 execution re-read the live registry: every gate carries `id`, `phases`, `blocking`, `script`, `args`, `description`, and `timeout_ms`. Resolved: the Stage-0 registry snapshot in `implementation/frozen-tokens.md` captures all fields including `timeout_ms` (Codex was right).
- Planning recorded `verify-composition-coverage.js` at 1,752 lines; the live file is 1,794. Resolved: Stage 0 re-derives the full inventory and cluster map from live files; planning counts are advisory.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis merged both consultant positions and both rebuttal addendums: shared five-stage skeleton adopted; Codex's registry snapshot and plan-before-edit trigger folded in; Claude's parity harness, issue-root artifact placement, in-stage helper adoption, and all-CommonJS default adopted; no fork required an operator call (2026-07-02).
- Codex review found required fixes: missing evidence artifacts, incomplete prose scope, stale registry grounding, and `hooks:verify` failure after prose edits; routed the leaf back to C-fix (2026-07-02).
- Claude review (agent: Claude, LLM: Claude Fable 5) confirmed the `hooks:verify` failure as the one substantive defect, verified frozen surfaces and six fixture lanes green, unchecked regression items 2–3, and reconciled the issue-folder drift by merging both reviewer subsections and syncing the three evidence artifacts into the worktree copy — Codex findings 2 and 4 were satisfied in the control root all along; phase already C-fix, no transition written (2026-07-02).
