# Implementation Brief — stale-state-read

Imported seed: `issues/open/stale-state-read.md`
Inherited planning brief: `issues/open/stale-state-read/planning/plan.md`

Status: **Synthesized — ready for execution approval.** Both implementation consultant positions and both rebuttal addendums are merged below. No open fork remains.

## Inherited Intent Snapshot

- **Requested change**: Harden the shared `stale-state-read` contract sentence across the five lifecycle skills (both mirrors = ten carrier files) so no phase gate or transition can run on a stale/replayed `state.yaml` value, and back the mandated mechanism with a canonical read verb (Option B, operator-authorized).
- **Execution outcome sought**: Ten carrier files carry one identical hardened sentence; mirror parity holds; a read-only `phase` verb plus two exported helpers exist on `issues/.scripts/lifecycle.ts`, self-tested and typecheck-clean, and the contract names that verb as the canonical fresh-read mechanism.
- **Why this implementation matters now**: The contract is currently unenforceable — its only mandated mechanism ("re-read `state.yaml`") is satisfiable by the very replayable read-file path it distrusts, so any lifecycle skill can mis-gate after a context compaction until an exact hazard-free mechanism exists and the wording points at it.
- **Constraints and exclusions**: Working-tree control-root file is canonical; no `git show HEAD:` substitute. No state-machine, transition-rule, or `state.yaml` schema change. No rename of the issue root, the `stale-state-read` contract concept, or the mirror discipline. No narrowing to the two incident skills — all five harden in lockstep. No edits to repo-local `.claude/skills/` (those are Tamdoma framework skills, not the global carriers). The verb is strictly read-only.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The carrier edit is a single repeated string replacement; the engine addition reshapes the module's existing parse-from-disk pattern. Do not introduce per-skill divergence or a second command family.
- **Execution trigger**: Planning approved, Fork 1 resolved to Option B, both implementation positions + rebuttals synthesized. Awaiting operator approval to execute (`I-synth → I-ready`).

## Implementation Scope

- **Engine** — `issues/.scripts/lifecycle.ts`: two exported read-only helpers, one `runCli` `phase` branch, an updated inert usage message, and three self-test cases plus negatives.
- **Carriers** — the ten global skill files (5 skills × `.claude`/`.codex`):
  | Skill | `.claude` location | `.codex` location | Surrounding section |
  |-------|--------------------|-------------------|---------------------|
  | consult-issue | `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` | `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` | `## Issue Root State` |
  | check-issue | `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` | `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` | `## Issue Root State` |
  | implement-issue | `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` | `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` | `## Issue Root State` |
  | merge-issue | `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md` | `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md` | "Resolve the current lifecycle phase" paragraph |
  | explain-issue | `C:/Users/ijura/.claude/skills/explain-issue/SKILL.md` | `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md` | `## Investigation Workflow` step 2 (indented list continuation) |

## Non-Goals

- No remediation of the specific incident phase value that exposed the bug; it is evidence only.
- No change to the lifecycle state machine, transition rules, `transition`/`advance` verbs, or `state.yaml` schema.
- No rename of the issue root, the `stale-state-read` contract concept, or the mirror discipline.
- No committed-snapshot read (`git show HEAD:`) presented as an acceptable fresh-read mechanism.
- No narrowing to only the two incident skills; all five carriers harden in lockstep.
- No edits to repo-local `.claude/skills/`.
- No `status` alias, no selectable output fields, no output flags, no multi-mode behavior, no mutation in the read verb.

## Deliverables

1. The hardened sentence applied verbatim-identically across all ten carriers.
2. The read-only `phase` verb + `readIssuePhase`/`readSeriesLeafPhase` helpers on `lifecycle.ts`, with `bun run hooks:typecheck` clean and `bun issues/.scripts/lifecycle.ts --self-test` green.
3. Mirror-parity and completeness verification evidence.

## Findings (host-codebase grounding)

- `runCli` today branches only on `--self-test`, `--audit-bridge`, `advance`, and `transition`; its inert message enumerates exactly those — there is **no read verb of any kind** (`issues/.scripts/lifecycle.ts`). That confirmed absence-of-primitive justifies adding `phase`: it is a reshape of the module's existing parse-from-disk read, not a parallel path.
- Every writer already re-parses `state.yaml` from disk with `fs.readFileSync` immediately before acting (`writeIssuePhase`, `transitionSeriesLeaf`) — the same canonical fresh-read a read verb performs (`issues/.scripts/lifecycle.ts`).
- The `transition` branch pre-resolves the control root (`const controlRoot = resolveControlRoot(execRoot, config)`) and passes it into `writeIssuePhase(controlRoot, ...)` (`issues/.scripts/lifecycle.ts:908,916`). `advanceSeriesLeafForApproval` instead resolves the control root **internally** (`issues/.scripts/lifecycle.ts:594`) — the precedent the read helpers follow.
- `transitionSeriesLeaf` throws `Expected ${series}:${leaf} in ${stateFileRepoPath}` on a missing leaf (`issues/.scripts/lifecycle.ts:494`); the read helper reuses this exact string.
- The global skills already invoke `bun issues/.scripts/lifecycle.ts transition issue <slug> <to-phase> --message <message>` (consult-issue Attach Flow), so `phase issue <slug>` reuses the exact entrypoint, command grammar, and repo-relative path — no new convention.

## Judge Synthesis

Both consultants ran independent positions plus rebuttal addendums. Weighed through the six implementation lenses (QA/repro, Systems/regression, Security/exploitability, Scale/bottlenecks, Intent/root-cause, DRY/patch-vs-refactor) and host-codebase fit, the result is **full convergence** — Codex's rebuttal explicitly adopts every load-bearing point of Claude's position. Authorship was set aside; the merged brief takes the strongest grounded form of each agreement.

**Settled — execution order.** Land the engine `phase` verb (Part 2) and get it self-test green **before** replacing the carrier sentence (Part 1). The contract text must never name a command that does not yet exist. Both consultants agree.

**Settled — helper placement is safe-by-construction.** The two exported helpers resolve the control root **internally** so a worktree-snapshot read is *unrepresentable by the API*, not merely discouraged. Codex's first pass left room for caller-side setup; its rebuttal withdrew that and adopted the internal-resolution shape, citing the documented control-root/inert-snapshot split (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`) and the `advanceSeriesLeafForApproval` precedent. Concrete consequence: the `runCli` `phase` branch passes the **raw** `execRoot` to the helpers (deliberately unlike `transition`, which pre-resolves), and the stale-worktree self-test invokes the read *from the worktree root* via both the helper and `runCli`. That case is what pins the design.

**Settled — `stateFilePath` is repo-relative.** This was the one sub-decision left unpinned by planning and by Codex's independent position. Both rebuttals converge on **repo-relative normalized** (`normalizeRepoPath(path.relative(controlRoot, ...))`), because it matches every other path the module emits and self-evidencing is satisfied *by construction* (the helper provably reads only the resolved control root, proven by the stale-worktree self-test) rather than by the emitted string. The contract sentence still names an **absolute**-path shell read for the unavailable-command human fallback; the JSON output need not expose an absolute filesystem path to satisfy traceability.

**Settled — scaffold drift is corrected here.** The prior scaffold said "`status`/`phase` branch" and "a small exported read helper" (singular). The synthesized brief deletes that wording: the command is exactly `phase`, and the helper surface is the two-helper split. No `status` alias, no selectable output.

**Settled — carriers.** Verbatim global replace of the locked sentence across all ten files (parity by construction), preserving explain-issue's indented step-2 placement; full disqualified-source list; `git show HEAD:` ban; exact `bun … phase` mechanism with the absolute-path shell read as the only fallback.

## Decision

Execute Option B in two ordered parts, engine first.

**Locked replacement sentence (drop-in for all ten carriers):**

> "At the start of every invocation, before any phase-gated branch or transition, derive the phase from a read executed in the current invocation that bypasses read-file caching and replay — the canonical lifecycle phase command `bun issues/.scripts/lifecycle.ts phase issue <slug>` (or `phase series <series> <leaf>` for a series leaf), or, only where that command is unavailable, a freshly executed shell read of the absolute control-root (primary checkout) `state.yaml` path (`cat` on POSIX, `Get-Content` in PowerShell) — and treat any phase value arriving via the read-file tool, injected/turn-start context, a compaction summary, prior-turn memory, a worktree `state.yaml` snapshot, or an 'unchanged/wasted since your last read' result as untrusted until it is re-derived from that read; the working-tree control-root file is canonical, so a committed-snapshot read (`git show HEAD:`) does not satisfy this requirement; the gate follows that freshly read control-root value."

**Engine shape (locked):**

- `IssuePhaseRead = { target: 'issue'; slug; phase; stateFilePath }` and `SeriesLeafPhaseRead = { target: 'series'; series; leaf; phase; stateFilePath }` — `stateFilePath` repo-relative normalized.
- `readIssuePhase(execRoot, slug)`: `readConfig(execRoot)` → `resolveControlRoot(execRoot, config)` → `readConfig(controlRoot)` → join `issueDir` → `fs.readFileSync` → `parseIssueState`. Returns the fixed object.
- `readSeriesLeafPhase(execRoot, series, leaf)`: same shape via `seriesDir` + `parseSeriesState`; throws the reused `Expected ${series}:${leaf} in ${stateFileRepoPath}` on a missing leaf.
- `runCli` `phase` branch: `phase issue <slug>` / `phase series <series> <leaf>`, `transition`-style Usage errors, passes raw `execRoot` to the helpers, emits one `JSON.stringify(result)` via the existing `log` callback. No mutation, no `writeYaml`/`commitCheckpoint`, no `git show HEAD:`, no worktree-snapshot read.
- Inert usage message updated to list `phase`.

## Risks

- **Carrier byte-identity drift** — a single find-string silently skips any carrier whose wording drifted. Mitigation: re-grep the exact current sentence in all ten before editing; apply the identical replacement so all ten converge regardless.
- **explain-issue indented placement** — the replace string carries no leading whitespace and no leading newline, preserving the step-2 list continuation.
- **`resolveControlRoot` strictness** — it throws unless exactly one non-managed worktree exists (`Expected exactly one lifecycle control root`). The read verb inherits this from `transition`; it is the same failure mode the write path already accepts, and the contract's absolute-path shell-read fallback covers environments where the command cannot run.
- **Write behavior leaking into a read command** — guard explicitly: no `writeIssuePhase`/`transitionSeriesLeaf`/`writeYaml`/`commitCheckpoint`.
- **Sequencing** — editing carriers before the verb is live would name a non-existent command; Part 2 must land and self-test green before Part 1.
- **Global-file rollout** — the ten carriers live outside the repo working tree; edits take effect immediately for future invocations and are not gated by a repo commit. Completion is recorded in this issue's lifecycle state, not in the global files.

## Ordered Execution Structure

### Workstream E — Engine verb (`issues/.scripts/lifecycle.ts`) — FIRST
1. Add `IssuePhaseRead` / `SeriesLeafPhaseRead` interfaces.
2. Add `readIssuePhase(execRoot, slug)` resolving the control root internally via `resolveControlRoot`, reading the control-root `state.yaml` with `fs.readFileSync`, parsing with `parseIssueState`; return repo-relative normalized `stateFilePath`.
3. Add `readSeriesLeafPhase(execRoot, series, leaf)` parsing with `parseSeriesState`, throwing the existing `Expected ${series}:${leaf} in ${stateFileRepoPath}` on an unknown leaf.
4. Add the `phase issue <slug>` / `phase series <series> <leaf>` `runCli` branch with `transition`-style Usage errors, passing raw `execRoot`, emitting one `JSON.stringify` object via `log`.
5. Update the inert usage message to list `phase`.

### Workstream E-test — Self-test
- [x] Standalone issue read: fresh `createIssueState`, assert the full `{ target:'issue', slug, phase:'P-draft', stateFilePath:'issues/open/<slug>/state.yaml' }` object shape.
- [x] Series leaf read: assert `target:'series'`, `phase:'P-draft'` for the seeded `folder` leaf.
- [x] Control-root-vs-stale-worktree (the crux): reuse the `transitionFixture` pattern (`git worktree add`), transition the control-root issue so it differs from the worktree snapshot, then **from the worktree root** assert that **both** `readIssuePhase(worktreeRoot, slug)` **and** `runCli(['phase','issue',slug], worktreeRoot, capture)` return the control-root phase, not the stale worktree value.
- [x] Negatives: `runCli(['phase','issue'], root)` throws the Usage error; `readSeriesLeafPhase(root, 'series', 'missing')` throws `Expected series:missing in ...`.
- [x] `bun run hooks:typecheck` clean; `bun issues/.scripts/lifecycle.ts --self-test` green.

### Workstream W — Carrier sentence (ten global files) — AFTER Workstream E is green
- [x] Re-grep the exact current sentence in all ten carriers; record any drift.
- [x] Apply the locked replacement verbatim per file (no leading newline; indentation preserved for explain-issue).
- [x] Confirm standalone-paragraph rendering (consult-issue, check-issue, implement-issue, merge-issue) and indented step-2 continuation (explain-issue).

### Workstream V — Verification
- [x] Per-skill `.claude` vs `.codex` diff → only role-swap differences; the contract sentence itself byte-identical across both mirrors.
- [x] Completeness re-grep: the new distinctive phrase appears in exactly the ten carriers and nowhere new; the old fragile wording (`re-read the control-root ... as untrusted until that fresh read completes`) is gone everywhere.
- [x] Live sanity-run: `bun issues/.scripts/lifecycle.ts phase issue stale-state-read` returns JSON reporting the control-root phase and the repo-relative `stateFilePath`.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-14
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: not yet merge-ready
- Summary: Contract implementation is clean for the engine read path and locked carrier sentence. Whole-file mirror parity was verified after the QA pass: merge-issue and explain-issue are identical; consult-issue, check-issue, and implement-issue differ only by expected Claude/Codex role and tool-name wording.

#### Fix Checklist
- [x] Verification gap: prove full `.claude` vs `.codex` per-skill file diffs are only intended role-swap differences, or narrow this checklist item to the locked sentence parity already verified.

## Regression Checklist

- [x] `.claude` vs `.codex` per-skill diff shows only intended role-swap differences (contract sentence identical).
- [x] New phrase appears in exactly the ten carriers, nowhere new; old fragile wording gone everywhere.
- [x] Each skill's surrounding structure preserved (`## Issue Root State` heading for four skills; explain-issue list step 2 intact).
- [x] `stale-state-read` contract concept and mirror discipline preserved.
- [x] `lifecycle.ts --self-test` passes; `hooks:typecheck` clean; `transition`/`advance` behavior unchanged.
- [x] State machine and `state.yaml` schema unchanged.

## Rollout Notes

The carrier edits land in global skill roots outside the repo, so they take effect for every future lifecycle-skill invocation immediately and are not gated by a repo commit. The engine change lands in-repo and is committed via the normal checkpoint when this issue advances. There is no staged ramp; the change is atomic per file. Record completion in this issue's lifecycle state, not in the global files.

## Done Means

All ten carriers carry the identical hardened sentence; the read-only `phase` verb is live, self-tested, and typecheck-clean; parity and completeness verification pass; and a live `phase` call reports the control-root phase — so a stale phase value provably cannot reach a gate and a reader can verify that from the contract text alone.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/explain-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`

## Doc/Code Tensions

- Live carriers are global (outside the repo); the configured grounding index (`indexed_scopes` repo-relative) cannot cover them. Grounding for the carriers rests on the directly linked global SKILL.md files plus `lifecycle.ts`/`config.yaml`/the configured docs. (diverged)
- The `stale-state-read` contract name is conceptual, not a literal string in any skill. "Preserve the contract name" means keep the concept and mirror discipline. (confirmed)
- The blessed read mechanism ("re-read `state.yaml`") is itself a disqualified source — the read-file tool can serve the exact replayed value the contract distrusts. Confirmed live again this phase (a turn-start cache-bypassing read reported a stale phase that the engine's in-process `fs.readFileSync` corrected). (confirmed)
- No engine read verb exists today; `runCli` exposes only `--self-test`, `--audit-bridge`, `advance`, `transition`. (confirmed)
- Control-root authority / inert-worktree-snapshot is documented in `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`. (confirmed)

## Addendum Log

- 2026-06-14 — Seeded scaffold created during import. Awaiting planning approval and Fork 1 resolution before implementation consultant passes.
- 2026-06-14 — Implementation synthesis. Both independent positions + both rebuttal addendums merged into this execution brief. Full convergence: engine-first sequencing; safe-by-construction internal control-root resolution (raw `execRoot` into helpers; from-worktree self-test as the lock); repo-relative `stateFilePath` (sub-decision resolved by mutual rebuttal agreement); `status`/single-helper scaffold wording removed; carrier verbatim-replace + verification preserved. No operator fork remains. State advances `I-draft → I-synth` pending approval to execute.
- 2026-06-14 - Codex / GPT-5 Codex (current session) review: verified the engine read helpers and CLI are read-only, resolve the control root internally, emit repo-relative `stateFilePath`, and pass self-test/typecheck/live sanity. Verified ten carrier sentence occurrences, one unique locked sentence, no old wording, and explain-issue indent 3 in both mirrors.
- 2026-06-14 - Codex follow-up verification: resolved the remaining full mirror-diff gap. `merge-issue` and `explain-issue` mirrors are identical; `consult-issue`, `check-issue`, and `implement-issue` mirrors differ only by expected Claude/Codex role and tool-name wording.
