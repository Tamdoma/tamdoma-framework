# Planning Brief — stale-state-read

Imported seed: `issues/open/stale-state-read.md`

## User Intent Snapshot

- **Requested change**: Harden the shared "fresh-read-before-gate" contract (the `stale-state-read` contract) carried by the issue-lifecycle skill family so a phase-gated decision can never be computed from a stale or replayed `state.yaml` value.
- **Outcome sought**: Every phase-gated branch and every lifecycle transition in every affected skill derives the phase from a read mechanism that is executed in the current invocation and cannot be served a cached/replayed snapshot of the control-root `state.yaml`.
- **Why this matters now**: An agent recently halted a review on a stale `I-ready` phase when the live committed phase was `C-ready`, because it accepted a turn-start-injected read result instead of a genuinely fresh read. The contract names the hazard but does not prevent it, so any of the five skills can mis-gate after a context compaction.
- **Constraints and exclusions**: Contract/skill-documentation change only. No lifecycle-engine code change is *required* to satisfy the issue; an optional CLI read verb may be proposed in planning as an enforcement aid but is not mandated. The specific incident is evidence, not scope.
- **Decision trigger**: The fix is the wording that makes the existing fresh-read mandate enforceable. Planning decides the exact cache-bypass mechanism and whether to add a CLI read verb to back it.

## Scope

The single shared contract sentence — verbatim-identical across **ten files** — that mandates re-reading the control-root `state.yaml` before any phase-gated branch:

> "At the start of every invocation, before any phase-gated branch, re-read the control-root (primary checkout) `state.yaml` in this invocation and treat any phase value already present in context — including prior-turn memory, compaction summaries, replayed tool results, or a worktree `state.yaml` copy — as untrusted until that fresh read completes; the gate follows the control-root file."

Confirmed carrier set (each is the **global** skill root, not the repo working tree):

| Skill | `.claude` location | `.codex` location | Surrounding section |
|-------|--------------------|-------------------|---------------------|
| consult-issue | `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md:80` | `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md:80` | `## Issue Root State` |
| check-issue | `C:/Users/ijura/.claude/skills/check-issue/SKILL.md:64` | `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` | `## Issue Root State` |
| implement-issue | `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md:59` | `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` | `## Issue Root State` |
| merge-issue | `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md:66` | `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md` | "Resolve the current lifecycle phase" paragraph |
| explain-issue | `C:/Users/ijura/.claude/skills/explain-issue/SKILL.md:120` | `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md:120` | `## Investigation Workflow` step 2 (indented list continuation) |

The optional, in-scope-to-*propose* engine surface: a read verb on `issues/.scripts/lifecycle.ts` (`runCli`).

## Non-Goals

- No remediation of the specific incident issue or any per-issue phase value that exposed the bug; it is evidence only.
- No change to the lifecycle state machine, transition rules, `transition`/`advance` verbs, or `state.yaml` schema.
- No rename of the issue root, the `stale-state-read` contract concept, or the mirror discipline.
- No substitution of a committed-snapshot read (`git show HEAD:<path>`) for the working-tree read; uncommitted control-root state must be honored.
- No narrowing to only the two skills (`consult-issue`, `check-issue`) where the incident surfaced; all five carriers harden in lockstep.
- No edits to repo-local `.claude/skills/` (those are the Tamdoma framework skills and do not carry this contract).

## Deliverables

1. A hardened replacement for the shared contract sentence, applied verbatim-identically across all ten carrier files (role-swap aside), that:
   - mandates a cache-bypassing read executed in the current invocation;
   - explicitly disqualifies read-file-tool results, injected/turn-start context, compaction summaries, prior-turn memory, worktree snapshots, and "unchanged/wasted" results;
   - forbids `git show HEAD:` / committed-snapshot substitutes;
   - names an **exact** read mechanism in whichever lane the operator authorizes (no vague "out-of-process parser invocation" phrasing in either lane);
   - is traceable from the contract text alone.
2. (Authorized — Option B) A read-only `phase` verb on `lifecycle.ts` `runCli` plus two tiny exported helpers, so the contract names one canonical, platform-agnostic, parser-validated fresh-read command.
3. Mirror-parity verification proving zero drift between the `.claude` and `.codex` copy of every affected skill.

## Inputs Reviewed

- `issues/open/stale-state-read.md` — imported seed (pre-planning source material).
- `issues/.scripts/lifecycle.ts` — confirmed `runCli` exposes only `--self-test`, `--audit-bridge`, `advance`, `transition`; **no read verb**. Confirmed `createIssueState` / `writeIssuePhase` / `transitionSeriesLeaf` all re-parse `state.yaml` from disk via `fs.readFileSync`.
- `issues/config.yaml` — grounding config; `indexed_scopes` are repo-relative (`.claude/...`), so the configured index does not cover the global lifecycle skills.
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` — configured grounding docs; both confirm control-root `state.yaml` as the authoritative phase and managed-worktree copies as inert snapshots that may be stale.
- All five `.claude` skill SKILL.md files and the `.codex` mirrors — exact contract wording and placement captured.

## Inherited Agreements (operator-locked from seed)

- Treat this as a **single issue**, not a series.
- Contract/documentation change to the skill family is the required scope; engine code change is optional.
- Working-tree control-root file is canonical; committed-snapshot reads are not an acceptable fresh-read mechanism.
- Apply identically across `.claude` and `.codex` mirrors; preserve the contract name and lockstep-with-mirror discipline.
- Harden every carrier, not just the incident-exposed pair.

## Findings

- **The contract is a single shared sentence, verbatim-identical in all ten carriers.** Because the text is byte-identical, the cleanest correct edit is one find-and-replace string applied across all ten files — this structurally guarantees mirror parity (same input, same output).
- **The blessed read path is itself replayable.** The contract's only mandated mechanism is "re-read … `state.yaml`," satisfiable by the read-file tool, which can return a deduplicated/replayed snapshot. The harness can also inject such a value at turn start. So the contract currently distrusts a class of value while blessing a mechanism that can produce exactly that class — it is unenforceable as written.
- **No engine read verb exists.** `runCli` has no `status`/`get`/`phase`/`read` branch; its own inert message lists only `--self-test`, `--audit-bridge`, `transition`, `advance`. The contract's "re-read" step therefore has no canonical engine-provided fresh-read entry point today and falls back to the cacheable read-file tool.
- **Live corroboration of the failure class, observed across this planning phase.** A read-file call returned `Wasted call — file unchanged since your last Read. Refer to that earlier tool_result instead.` — a concrete instance of the read-file tool serving a non-fresh/replayed result instead of the file's content. This is precisely the "unchanged/wasted" class the hardened contract must disqualify.
- **The single canonical fresh-read in the engine is `fs.readFileSync`.** Every lifecycle write/transition function re-parses `state.yaml` from disk immediately before acting. A shell read (`cat`/`Get-Content`) or a fresh `bun lifecycle.ts` invocation reaches the same uncached disk bytes; the agent read-file tool is the only path that can interpose a cache/replay layer.
- **Control-root authority is documented, not just conventional.** `.claude/docs/llm-context.md` defines the issue lifecycle phase as the authoritative value in the control-root `state.yaml` and an "inert issue snapshot" as any managed-worktree copy that may be stale and must not be required as an authority; `.claude/docs/framework-overview.md` states the same. The control-root-vs-stale-worktree case the self-test must cover is therefore a documented contract, not a hypothetical.
- **Platform reality.** The host is Windows/PowerShell, but the skills run under both Claude Code and Codex CLI on mixed platforms. A contract that names a raw shell read must therefore name both `cat` (POSIX) and `Get-Content` (PowerShell), or point at a single platform-agnostic command (a `bun` CLI verb).

## Judge Synthesis

Both consultants ran independent positions plus rebuttal addendums, and the operator authorized one deeper round. Weighed through the six planning lenses (QA, Systems, Security, Scale, Intent, DRY) and host-codebase fit, the result is near-total convergence with one operator-owned authorization choice left open.

**Settled — Part 1 (required, both lanes).** Harden the shared sentence in all ten carriers with one drop-in replacement string that (a) mandates a current-invocation, cache-bypassing read; (b) enumerates the full disqualified-source list (read-file-tool results, injected/turn-start context, compaction summaries, prior-turn memory, worktree snapshots, "unchanged/wasted since your last read" results); (c) forbids the `git show HEAD:` committed-snapshot substitute; (d) names an **exact** mechanism — the vague "an equally fresh out-of-process invocation of the lifecycle parser" phrasing from Claude's first draft is deleted in *both* lanes; (e) reads correctly both as a standalone paragraph (four skills) and as explain-issue's indented step-2 continuation. The verbatim-global-replace strategy (Fork 2) is the settled application method because it guarantees mirror parity by construction.

**Settled — Part 2 engine spec (applies if Fork 1 = Option B).** Both consultants converged on the same shape, and host-codebase fit confirms it is a reshape of the existing parse-from-disk pattern, not a parallel path:
- Two exported read-only helpers mirroring the existing `parseIssueState`/`parseSeriesState` split: `readIssuePhase(execRoot, slug)` → `{target, slug, phase, stateFilePath}` and `readSeriesLeafPhase(execRoot, series, leaf)` → `{target, series, leaf, phase, stateFilePath}`. Both **reuse** `resolveControlRoot` rather than recompute the control-root path (DRY lens: no second resolution path).
- Two `runCli` branches reusing the existing `transition` target grammar: `bun issues/.scripts/lifecycle.ts phase issue <slug>` and `bun issues/.scripts/lifecycle.ts phase series <series> <leaf>`.
- Emit **one fixed-shape JSON object** (target, identity, parsed `phase`, `stateFilePath`) — not a bare phase token. JSON makes the read self-evidencing (a reviewer can see which control-root file was parsed), which directly serves the "traceable from the contract text alone" acceptance criterion. Schema is fixed: no selectable fields, no output flags, no multi-mode behavior.
- No mutation, no checkpoint commits, no `git show HEAD:` read, no managed-worktree-snapshot read.
- Update the inert `runCli` usage message to list the new verb.
- Extend `--self-test` with three cases: standalone issue read, series leaf read, and a control-root-vs-deliberately-stale-worktree-snapshot case (the documented contract above). `bun run hooks:typecheck` and `bun issues/.scripts/lifecycle.ts --self-test` green.

**Fork 1 — resolved.** Both consultants recommended Option B on engineering merit and both deferred the authorization to the operator, since the seed fenced engine code as "optional, not required." The operator authorized **Option B**. The hardened contract therefore names the `bun … phase` command as canonical, with the absolute-path shell read as the unavailable-command fallback, and the engine spec above is carried into implementation. Option A's wording is retained only as the documented strict-minimal fallback shape, not the chosen lane.

## Decision Framing

### Fork 1 — Does the hardened contract get an engine read verb? (RESOLVED — Option B, operator-authorized)
- **Option A (contract-only):** Harden the shared sentence across the ten carriers and name a freshly executed shell read of the **absolute** control-root `state.yaml` path (`cat` on POSIX / `Get-Content` in PowerShell). Smallest diff; honors "documentation change only"; zero engine code. Cost: the contract carries platform-divergent command names and trusts each agent to run them correctly. **Not the chosen lane — retained only as the documented fallback shape.**
- **Option B (contract + read verb) — CHOSEN:** Everything in A, plus the settled engine spec above, with the contract naming `bun issues/.scripts/lifecycle.ts phase issue <slug>` / `phase series <series> <leaf>` as the canonical mechanism and the absolute-path shell read as the explicit unavailable-command fallback. Strongest enforceability (one platform-agnostic, parser-validated command, self-evidencing JSON). Cost: a small engine-code addition the seed marks optional.
- **Status:** Resolved. Operator authorized Option B; the read verb plus the contract pointing at it ship.

### Fork 2 — Edit application strategy (SETTLED)
- Verbatim global replace of the shared sentence across all ten files, not per-file bespoke edits. Guarantees parity; handles explain-issue's indented placement because only the sentence text is matched (not its leading whitespace). No longer open.

## Detailed Checklist

### Workstream A — Author the hardened contract sentence (planning output — drafted, mechanism clause gated by Fork 1)
- [x] Draft the replacement sentence covering: current-invocation cache-bypassing read; the full disqualified-source list; the `git show HEAD:` prohibition; the working-tree-is-canonical statement; self-evident traceability.
- [x] Delete the vague "out-of-process invocation of the lifecycle parser" phrasing; require an exact mechanism in whichever lane ships.
- [x] Lock the final mechanism clause: Fork 1 = Option B, so the contract names the `bun … phase` command as canonical with the absolute-path shell read as the unavailable-command fallback. **Final locked sentence below.**
- [ ] Confirm the locked sentence reads correctly both as a standalone paragraph (4 skills) and as explain-issue's indented step-2 continuation. (verify at implementation time against the live carriers)
- [ ] Keep the sentence a single drop-in replacement string so all ten edits are identical.

**Locked replacement sentence (drop-in for all ten carriers, Option B):**

> "At the start of every invocation, before any phase-gated branch or transition, derive the phase from a read executed in the current invocation that bypasses read-file caching and replay — the canonical lifecycle phase command `bun issues/.scripts/lifecycle.ts phase issue <slug>` (or `phase series <series> <leaf>` for a series leaf), or, only where that command is unavailable, a freshly executed shell read of the absolute control-root (primary checkout) `state.yaml` path (`cat` on POSIX, `Get-Content` in PowerShell) — and treat any phase value arriving via the read-file tool, injected/turn-start context, a compaction summary, prior-turn memory, a worktree `state.yaml` snapshot, or an 'unchanged/wasted since your last read' result as untrusted until it is re-derived from that read; the working-tree control-root file is canonical, so a committed-snapshot read (`git show HEAD:`) does not satisfy this requirement; the gate follows that freshly read control-root value."

### Workstream B — Resolve Fork 1 (mechanism)
- [x] Operator authorized **Option B** (contract + read verb).
- [x] Verb name (`phase`), output shape (fixed JSON), arg grammar (`issue <slug>` / `series <series> <leaf>`), helper reuse of `resolveControlRoot`, and self-test cases are pre-specified in `## Judge Synthesis`; carry them into the implementation brief.

### Workstream C — Define the implementation edit plan (handed to implementation phase)
- [ ] Enumerate all ten exact edit sites (Scope table) with the find-string and replace-string.
- [ ] Specify the mirror-parity verification command (diff `.claude` vs `.codex` per skill, expecting only role-swap differences).
- [ ] Specify the completeness re-grep (the new distinctive phrase appears in exactly the intended carriers and nowhere new; the old fragile wording is gone everywhere).
- [ ] If B: add the `lifecycle.ts` verb + two helpers + self-test step plus `bun run hooks:typecheck` / `--self-test` verification.

### Workstream D — Acceptance verification design
- [ ] For each acceptance criterion below, name the concrete check that proves it.
- [ ] Preserve: the contract name, the mirror discipline, the state machine, and the four skills' `## Issue Root State` heading / explain-issue's list structure.

## Acceptance Criteria

- Every affected lifecycle skill's phase-read contract requires the gate/transition phase to be derived from a guaranteed-fresh, cache-bypassing read performed in the current invocation.
- Each affected skill explicitly disqualifies read-file-tool results, injected/turn-start context, compaction summaries, prior-turn memory, worktree snapshots, and "unchanged/wasted" results from satisfying that requirement.
- The contract names an exact read mechanism (no vague parser-invocation phrasing) in whichever lane ships.
- The amendment is present and identical (role-swap aside) in both the `.claude` and `.codex` copy of each affected skill, with no mirror drift.
- The canonical control-root working-tree file remains the authority; no committed-snapshot read is presented as an acceptable fresh-read mechanism.
- A reviewer can trace, from the contract text alone, why a stale phase value can no longer reach a gate.

## Done Means

All five lifecycle skills, in both mirrors, carry one identical hardened contract sentence that names an exact cache-bypassing fresh-read mechanism and disqualifies every replayable source — so a stale phase value provably cannot reach a gate, and a reader can verify that from the contract text without external context.

## Decision

Status: **Decided — Option B (operator-authorized).** Fork 1 is resolved; every technical detail is settled (see `## Judge Synthesis` and the locked sentence in Workstream A).

- **Part 1 (required):** harden the shared sentence across all ten carriers with the locked replacement string in Workstream A — exact `bun … phase` mechanism, absolute-path shell read as the only fallback, full disqualified-source list, `git show HEAD:` ban — applied by verbatim global replace.
- **Part 2 (authorized):** add the read-only `phase` verb + `readIssuePhase`/`readSeriesLeafPhase` helpers to `lifecycle.ts`, reusing `resolveControlRoot` and the `transition` grammar, emitting one fixed-shape JSON object, with the three-case self-test green under `--self-test` and `bun run hooks:typecheck`.

Planning is fully decided. State stays at `P-synth` until the operator approves advancing to implementation planning (`P-synth → I-draft`), which is the next durable step.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/workflow/orchestrator.md`
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/explain-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`

## Doc/Code Tensions

- **Seed anchors point at repo-relative paths; the live carriers are global.** The seed lists `.claude/skills/<name>/SKILL.md`, but the repo's `.claude/skills/` holds the Tamdoma framework skills and carries none of the contract. The actual editable surfaces are the global roots `C:/Users/ijura/.claude/skills/` and `C:/Users/ijura/.codex/skills/`. The fix edits files outside the repo working tree. (diverged)
- **Configured grounding index does not cover the issue's surfaces.** `issues/config.yaml` `grounding.index` / `indexed_scopes` are repo-relative; they cannot index the global lifecycle skills. Grounding for this issue rests on the directly linked live surfaces (the global SKILL.md files, `lifecycle.ts`, `config.yaml`) and the configured docs (`llm-context.md`, `framework-overview.md`). (diverged)
- **The "`stale-state-read` contract name" is conceptual, not a literal string.** The token `stale-state-read` does not appear in any skill text; it is the seed/issue name for the shared sentence embedded in `## Issue Root State` (4 skills) and `## Investigation Workflow` step 2 (explain-issue). "Preserve the contract name" means keep the concept and mirror discipline, not edit a literal label. (confirmed)
- **The blessed read mechanism is itself a disqualified source.** The contract mandates "re-read … `state.yaml`" but the read-file tool can serve the exact replayed/cached value the contract declares untrusted — confirmed live by a `Wasted call — file unchanged` result. (confirmed)
- **No engine read verb exists.** `lifecycle.ts` `runCli` exposes only `--self-test`, `--audit-bridge`, `advance`, `transition`; there is no read/`status` command, so the contract's "re-read" has no canonical engine entry point today. (confirmed)
- **Control-root authority / inert-worktree-snapshot is documented.** `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` both define the control-root `state.yaml` as authoritative and managed-worktree copies as inert snapshots that may be stale. (confirmed)

## Addendum Log

- 2026-06-14 — Imported from seed `issues/open/stale-state-read.md`; planning brief synthesized into canonical structure; grounding re-resolved against live global skill files and `lifecycle.ts`; Claude independent planning position written. State at `P-draft` pending Codex position and both rebuttals.
- 2026-06-14 — Planning synthesis. Both independent positions + both rebuttal addendums + the operator-requested deeper round merged into one decision brief. Settled: Part 1 contract wording (exact mechanism, full disqualified-source list, verbatim global replace) and the full Option B engine spec (two helpers reusing `resolveControlRoot`, `phase` verb reusing `transition` grammar, fixed-shape JSON, three self-test cases). Fork 2 settled (verbatim global replace). Fork 1 (Option A vs B) escalated to the operator as an authorization choice; state held at `P-synth` pending the lane pick and approval to advance.
- 2026-06-14 — Operator authorized Fork 1 = Option B (contract + read verb). `## Decision` finalized; Part 1 locked-sentence mechanism set to the `bun … phase` command with absolute-path shell-read fallback (recorded in Workstream A); Part 2 engine spec carried to implementation. State held at `P-synth` pending approval to begin implementation planning.
