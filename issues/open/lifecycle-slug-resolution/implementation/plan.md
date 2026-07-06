# Implementation Brief

Status: Synthesized — awaiting operator approval to advance to `I-ready`.

## Inherited Intent Snapshot

Requested change: Add a topology-agnostic `resolve <slug>` verb to the lifecycle CLI that resolves a bare slug (plain or marker form) to phase plus topology, with lifecycle-authored single-sentence plain-`Error` messages for not-found and ambiguous slugs — planning resolved the seed's "typed errors" wording into plain `Error` throws with no new error class and no CLI catch/print lane.

Execution outcome sought: One command answers "what phase is this slug in" for standalone issues and series leaves alike, emitting the existing `IssuePhaseRead | SeriesLeafPhaseRead` JSON verbatim, and no lifecycle lookup path can crash with a raw ENOENT stack trace.

Why this implementation matters now: Every lifecycle skill's fresh-read mandate currently forces a topology guess that crashes on series leaves; the recovery is paid in LLM turns on every slug-only invocation.

Constraints and exclusions: Author in the payload origin (`~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`) and sync via `bun run issues:pull-init-payload`; no phase-semantics, schema, transition-rule, or authority changes; no error classes, no catch/print lane; skill-text edits limited to the fresh-read mandate in the ten enumerated files.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: delegate to the existing readers rather than refactoring their signatures — the one extra `resolveControlRoot` subprocess per resolve is accepted as human-frequency CLI cost.

Execution trigger: Operator approves this synthesized brief and the issue advances to `I-ready`.

## Implementation Scope

- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` (payload origin), synced to `issues/.scripts/lifecycle.ts`: normalization step, `resolveSlug`, reader guards, `resolve` CLI dispatch, inert-help-line update, resolver self-test section.
- Ten global skill texts (five skills × two mirrors) per Workstream D.

## Non-Goals

- No change to `transition`, `advance`, or any write path.
- No change to `state.yaml` schema, series materialization, or worktree authority rules.
- No error classes and no CLI catch/print presentation lane; a uniform stack-free `runCli` presentation stays a possible separate issue.
- No reader-signature refactor to share a pre-resolved control root.
- No `assertSeriesMatchesPhysical` call during resolution — reads must not fail on unrelated physical-artifact drift, matching `readSeriesLeafPhase` today.
- No guard creep: readers guard state-file existence only; malformed YAML and the existing missing-leaf `Expected …` behavior stay untouched.

## Deliverables

- `resolve <slug>` CLI verb emitting existing phase-read shapes verbatim.
- `resolveSlug` candidate-discovery function plus a normalize-once marker-input step.
- Existence guards in `readIssuePhase` and `readSeriesLeafPhase`.
- Extended inert-module help line naming `resolve`.
- Resolver self-test section in a fresh fixture repo (cases in Workstream C).
- Ten skill-text edits naming `resolve <slug>` as the canonical slug-only fresh phase read.

## Inputs Reviewed

- `planning/plan.md` (approved planning synthesis — the design contract).
- `implementation/claude.md` and `implementation/codex.md`: both independent positions plus both rebuttal addendums.
- `issues/.scripts/lifecycle.ts` (live surface, re-read at :300-1043 during this phase; byte-identical to payload origin).
- `package.json:15` (`issues:pull-init-payload`), `~/.claude/skills/init-issues/SKILL.md:139` (origin-side `sync-payload.ts --into`).

## Judge Synthesis

Both consultants converged on the entire execution core with zero design forks: payload-origin-first authoring, `resolveSlug` beside the readers, normalize-once marker handling carrying both `inputSlug` and `lookupSlug`, candidate collection via standalone existence probe plus `discoverSeriesStates` leaf-key scan, delegation to the explicit readers for shape identity, plain-`Error` house style, guards in both readers, strict-arity dispatch, fixture-only self-tests, and skill texts edited only after the command works. Both rejected the same inline probe-then-fallback alternative because it cannot detect ambiguity.

The debate produced refinements, all mutually accepted:

1. **Fixture placement (Claude, accepted by Codex).** Resolver self-tests run in a fresh `createFixtureRepo()` — the first fixture is mutated by ~120 lines of earlier assertions (`issues/.scripts/lifecycle.ts:836-954`). The fresh fixture already ships the standalone-plus-leaf ambiguity for `sample` (`:703-704`); the standalone-hit case therefore needs a slug created via `createIssueState` that exists only standalone, and the leaf-in-two-series case needs a second series state written **top-level** (only top-level `state.yaml` files enter `discoverSeriesStates`, `:441-446`) with the test asserting exactly two enumerated candidates.
2. **Inert help line (Claude, accepted by Codex).** The fallback message at `issues/.scripts/lifecycle.ts:1030` enumerates CLI verbs and must gain `resolve`.
3. **No physical audit (Claude, accepted by Codex).** `resolveSlug` must not call `assertSeriesMatchesPhysical`.
4. **Guard scope (Codex, accepted by Claude).** Guards cover state-file existence only; parser behavior and the `current === undefined` missing-leaf error stay as-is.
5. **Inherited wording (Codex, accepted).** This brief rewrites the scaffold's "typed errors" phrase to the resolved plain-`Error` decision so implement-issue cannot re-open the settled fork.
6. **Skill-text verification (merged).** Codex's per-file read for the `resolve <slug>` wording, then Claude's mechanical mirror-pair diff as the final gate.

No fork requires operator choice.

## Ordered Execution Structure

### Workstream A — Module additions (payload origin)

1. Normalization step beside `markerSlugToLeaf` (`issues/.scripts/lifecycle.ts:314`): when input matches `/^\d{2}[ps]-.+$/` (the guard pattern `artifactMarkerSlug` uses at `:322`), derive `lookupSlug` via `markerSlugToLeaf` and keep `inputSlug`; otherwise `lookupSlug = inputSlug`. `markerSlugToLeaf` throws on non-marker input, so the regex must gate the call. Only `lookupSlug` is ever searched.
2. `resolveSlug(execRoot, slug)` beside the readers, returning `IssuePhaseRead | SeriesLeafPhaseRead`:
   - Resolve `controlRoot`/`controlConfig` exactly as `readIssuePhase` does (`:507-508`).
   - Standalone candidate when `state.yaml` exists under the control-root issue dir for `lookupSlug`.
   - One series candidate per `discoverSeriesStates(controlRoot, controlConfig)` result whose `leaves` map contains `lookupSlug` (`:438-448`). Parse errors propagate unchanged.
   - Exactly one candidate → delegate to `readIssuePhase(execRoot, lookupSlug)` or `readSeriesLeafPhase(execRoot, series, lookupSlug)` and return its result verbatim.
   - Zero → plain `Error`, one sentence, naming `lookupSlug`, `inputSlug` when different, and both searched surfaces, in the module's `Expected …` sentence style.
   - Two or more → plain `Error`, one sentence plus every candidate rendered as its explicit retry command (`phase issue <slug>` / `phase series <series> <leaf>`).
3. Existence guards: `fs.existsSync(stateFilePath)` before the read in `readIssuePhase` (`:511`) and `readSeriesLeafPhase` (`:520`), each throwing a one-sentence plain `Error` naming the missing state path. No other reader changes; output shapes untouched.
4. CLI dispatch: `resolve` branch in `runCli` mirroring the `phase issue` pattern (`:971-977`) — strict arity, `Usage: lifecycle.ts resolve <slug>` on missing/extra args, `log(JSON.stringify(resolveSlug(execRoot, slug)))`. Extend the inert-module help line at `:1030` to name `resolve`.

### Workstream B — Sync and verify

1. `bun <payload-origin>/lifecycle.ts --self-test` green in the origin.
2. `bun run issues:pull-init-payload` (`package.json:15`).
3. Hash both copies; confirm identity.
4. `bun issues/.scripts/lifecycle.ts --self-test` green in-repo.
5. `bun run hooks:typecheck` green.

### Workstream C — Self-tests (fresh fixture repo appended to `runSelfTest`)

- [ ] (a) `resolveSlug(root, 'folder')` JSON-identical to `readSeriesLeafPhase(root, 'series', 'folder')` (mirrors the shape assertion at `:859`).
- [ ] (b) `resolveSlug(root, '02p-folder')` returns the same output as (a).
- [ ] (c) Standalone hit via a slug created with `createIssueState` that exists only standalone (mirrors `:836-840`).
- [ ] (d) `resolveSlug(root, 'sample')` throws the ambiguity error enumerating both candidates (built-in fixture overlap, `:703-704`).
- [ ] (e) Second series state written top-level via `writeFixtureFile` carrying leaf `folder`; `resolveSlug(root, 'folder')` throws the ambiguity error enumerating exactly two series candidates.
- [ ] (f) Not-found throws the single-sentence error (no ENOENT); marker-form not-found names both `inputSlug` and `lookupSlug`.
- [ ] (g) `runCli(['resolve'])` and `runCli(['resolve','a','b'])` throw the `Usage:` error via `assertThrows` (mirrors `:929`).
- [ ] (h) Guarded readers: `readIssuePhase` / `readSeriesLeafPhase` on a missing state file throw the one-sentence error, not ENOENT.
- [ ] (i) CLI output capture for `resolve` via the log-callback pattern (`:923-925`).
- [ ] (j) Existing `phase issue` / `phase series` shape assertions (`:840`, `:859`, `:922-925`) stay untouched and green.

### Workstream D — Skill texts (after Workstreams A-C are green)

- [ ] Update the fresh-read mandate to name `resolve <slug>` as the canonical slug-only fresh phase read (explicit `phase issue` / `phase series` retained for qualified targets) in:
  - `~/.claude/skills/merge-issue/SKILL.md`
  - `~/.claude/skills/check-issue/SKILL.md`
  - `~/.claude/skills/implement-issue/SKILL.md`
  - `~/.claude/skills/consult-issue/SKILL.md`
  - `~/.claude/skills/explain-issue/SKILL.md`
  - `~/.codex/skills/merge-issue/SKILL.md`
  - `~/.codex/skills/check-issue/SKILL.md`
  - `~/.codex/skills/implement-issue/SKILL.md`
  - `~/.codex/skills/consult-issue/SKILL.md`
  - `~/.codex/skills/explain-issue/SKILL.md`
- [ ] Per-file read confirming each edited file names `resolve <slug>` for slug-only reads.
- [ ] Final gate: diff all five Claude↔Codex mirror pairs; only pre-existing role swaps may differ.

## Risks

- **Fixture drift.** The resolver section must not touch the first mutated fixture repo; case (j) pins the existing assertions as the regression tripwire.
- **Silent leaf-in-two-series fixture failure.** A second series state written anywhere but top-level never enters discovery and the test passes vacuously; case (e)'s exactly-two-candidates assertion is the guard.
- **Missed help line.** Workstream A step 4 names `:1030` explicitly.
- **Global files have no git safety net.** The payload origin and all ten skill files live under `~/.claude` / `~/.codex`; the repo-side synced copy is the committed, reviewed artifact, and origin edits stay minimal and mechanical.
- **Mirror wording drift.** Ten hand-edited files; the mirror-pair diff runs once after all edits, not per-file from memory.

## Review Addendum

Pending.

## Regression Checklist

- [ ] Existing `phase issue` / `phase series` output shapes byte-stable (self-test cases at `:840`, `:859`, `:922-925` green).
- [ ] `transition` / `advance` behavior untouched.
- [ ] `--self-test`, `--audit-bridge`, and inert-module invocations still work; help line now includes `resolve`.
- [ ] Payload origin and repo copy hash-identical after sync.
- [ ] `bun run hooks:typecheck` green.
- [ ] Mirror pairs differ only by role swaps.

## Rollout Notes

Module change ships atomically through the payload sync; skill texts land only after the command is verified green, so no skill ever instructs a command that does not exist. No data migration; `resolve` is additive and read-only.

## Done Means

An operator or skill holding only a bare slug (plain or marker form) gets phase plus topology from `bun issues/.scripts/lifecycle.ts resolve <slug>`, no lifecycle lookup path can emit an ENOENT stack trace, and all ten skill texts teach the resolver as the canonical slug-only read.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts`
- `package.json`
- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
- `~/.claude/skills/init-issues/SKILL.md`

## Doc/Code Tensions

- The implementation scaffold inherited the seed's "typed errors" wording; planning resolved this to plain `Error` throws with lifecycle-authored single-sentence messages, no error class, no catch lane (existing `Usage:` errors already print Bun stack frames, verified live during planning). This brief's wording is the resolved contract; implement-issue must not re-open the fork.
- `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` remain single-consultant-verified (Codex only) for the fixture-only verification lane and marker-vocabulary claims; inherited to check phase per planning's residual risks.

## Addendum Log

- 2026-07-06: Scaffold created during consult-issue import.
- 2026-07-06: Implementation synthesis — both positions and both rebuttals merged with zero design forks; six mutually accepted refinements integrated; brief rewritten as the execution contract.
