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
   - is traceable from the contract text alone.
2. (Decision-gated) An optional `status`/`phase` read verb on `lifecycle.ts` `runCli` plus a tiny exported helper, so the contract can name one canonical, platform-agnostic, parser-validated fresh-read command.
3. Mirror-parity verification proving zero drift between the `.claude` and `.codex` copy of every affected skill.

## Inputs Reviewed

- `issues/open/stale-state-read.md` — imported seed (pre-planning source material).
- `issues/.scripts/lifecycle.ts` — confirmed `runCli` exposes only `--self-test`, `--audit-bridge`, `advance`, `transition`; **no read verb**. Confirmed `createIssueState` / `writeIssuePhase` / `transitionSeriesLeaf` all re-parse `state.yaml` from disk via `fs.readFileSync`.
- `issues/config.yaml` — grounding config; `indexed_scopes` are repo-relative (`.claude/...`), so the configured index does not cover the global lifecycle skills.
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
- **Live corroboration of the failure class, observed this very turn.** The first read-file call against the seed returned `Wasted call — file unchanged since your last Read. Refer to that earlier tool_result instead.` — a concrete instance of the read-file tool serving a non-fresh/replayed result instead of the file's content. This is precisely the "unchanged/wasted" class the hardened contract must disqualify.
- **The single canonical fresh-read in the engine is `fs.readFileSync`.** Every lifecycle write/transition function re-parses `state.yaml` from disk immediately before acting. A shell read (`cat`/`Get-Content`) or a fresh `bun lifecycle.ts` invocation reaches the same uncached disk bytes; the agent read-file tool is the only path that can interpose a cache/replay layer.
- **Platform reality.** The host is Windows/PowerShell, but the skills run under both Claude Code and Codex CLI on mixed platforms. A contract that names a raw shell read must therefore name both `cat` (POSIX) and `Get-Content` (PowerShell), or point at a single platform-agnostic command (a `bun` CLI verb).

## Decision Framing

### Fork 1 — What cache-bypass mechanism does the hardened contract mandate?
- **Option A (contract-only, shell read):** The contract names a freshly executed shell read of the absolute control-root `state.yaml` path (`cat` on POSIX / `Get-Content` in PowerShell), with no engine change. Smallest diff; honors "documentation change only." Cost: the contract must carry platform-divergent command names and trust each agent to run them correctly.
- **Option B (contract + CLI read verb):** Add a `status`/`phase` read verb to `lifecycle.ts` `runCli` and have the contract mandate that one command as the canonical fresh-read, with the shell read as an explicit fallback. Strongest enforceability (one platform-agnostic, parser-validated command, traceable from contract text alone). Cost: a small engine-code addition the seed marks optional and the operator's standing rules push to minimize.
- Option space is fixed by the seed (it pre-authorizes B as "optional"). This is the one fork planning must resolve.

### Fork 2 — Edit application strategy (execution detail, not a true fork)
- Verbatim global replace of the shared sentence across all ten files vs. per-file bespoke edits. Verbatim replace is preferred (guarantees parity, handles explain-issue's indented placement because only the sentence text is matched). Recorded here so implementation does not re-litigate it.

## Detailed Checklist

### Workstream A — Author the hardened contract sentence (planning output)
- [ ] Draft the replacement sentence covering: (1) current-invocation, cache-bypassing read; (2) the full disqualified-source list (read-file tool, injected/turn-start context, compaction summaries, prior-turn memory, worktree snapshots, "unchanged/wasted" results); (3) the `git show HEAD:` prohibition; (4) the working-tree-is-canonical statement; (5) self-evident traceability.
- [ ] Confirm the draft reads correctly both as a standalone paragraph (4 skills) and as an indented numbered-list continuation (explain-issue step 2).
- [ ] Keep the sentence a single drop-in replacement string so all ten edits are identical.

### Workstream B — Resolve Fork 1 (mechanism)
- [ ] Decide contract-only (A) vs contract + read verb (B) via the consultant round + synthesis; escalate to operator if evidence does not clearly favor one.
- [ ] If B: specify the verb name, output shape (raw phase token vs. parsed line), arg shape (`issue <slug>` / `series <series> <leaf>`), and that it re-parses from disk via the existing parser.

### Workstream C — Define the implementation edit plan (handed to implementation phase)
- [ ] Enumerate all ten exact edit sites (table above) with the find-string and replace-string.
- [ ] Specify the mirror-parity verification command (diff `.claude` vs `.codex` per skill, expecting only role-swap differences).
- [ ] Specify the completeness re-grep (the distinctive phrase must appear in exactly the intended carriers and nowhere new).
- [ ] If B is chosen: add the `lifecycle.ts` verb step plus `bun run` typecheck/self-test verification.

### Workstream D — Acceptance verification design
- [ ] For each acceptance criterion below, name the concrete check that proves it.
- [ ] Preserve: the contract name, the mirror discipline, the state machine, and the four skills' `## Issue Root State` heading / explain-issue's list structure.

## Acceptance Criteria

- Every affected lifecycle skill's phase-read contract requires the gate/transition phase to be derived from a guaranteed-fresh, cache-bypassing read performed in the current invocation.
- Each affected skill explicitly disqualifies read-file-tool results, injected/turn-start context, compaction summaries, prior-turn memory, worktree snapshots, and "unchanged/wasted" results from satisfying that requirement.
- The amendment is present and identical (role-swap aside) in both the `.claude` and `.codex` copy of each affected skill, with no mirror drift.
- The canonical control-root working-tree file remains the authority; no committed-snapshot read is presented as an acceptable fresh-read mechanism.
- A reviewer can trace, from the contract text alone, why a stale phase value can no longer reach a gate.

## Done Means

All five lifecycle skills, in both mirrors, carry one identical hardened contract sentence that names a cache-bypassing fresh-read mechanism and disqualifies every replayable source — so a stale phase value provably cannot reach a gate, and a reader can verify that from the contract text without external context.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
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
- **Configured grounding index does not cover the issue's surfaces.** `issues/config.yaml` `grounding.index` / `indexed_scopes` are repo-relative; they cannot index the global lifecycle skills. Grounding for this issue rests on the directly linked live surfaces (the global SKILL.md files, `lifecycle.ts`, `config.yaml`). (diverged)
- **The "`stale-state-read` contract name" is conceptual, not a literal string.** The token `stale-state-read` does not appear in any skill text; it is the seed/issue name for the shared sentence embedded in `## Issue Root State` (4 skills) and `## Investigation Workflow` step 2 (explain-issue). "Preserve the contract name" means keep the concept and mirror discipline, not edit a literal label. (confirmed)
- **The blessed read mechanism is itself a disqualified source.** The contract mandates "re-read … `state.yaml`" but the read-file tool can serve the exact replayed/cached value the contract declares untrusted — confirmed live this turn by a `Wasted call — file unchanged` result. (confirmed)
- **No engine read verb exists.** `lifecycle.ts` `runCli` exposes only `--self-test`, `--audit-bridge`, `advance`, `transition`; there is no read/`status` command, so the contract's "re-read" has no canonical engine entry point today. (confirmed)

## Addendum Log

- 2026-06-14 — Imported from seed `issues/open/stale-state-read.md`; planning brief synthesized into canonical structure; grounding re-resolved against live global skill files and `lifecycle.ts`; Claude independent planning position written. State at `P-draft` pending Codex position and both rebuttals.
