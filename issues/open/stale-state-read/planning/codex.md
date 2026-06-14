# Position

Codex agrees with the planning brief's root diagnosis: the existing shared sentence correctly identifies the control-root `state.yaml` as authoritative, but it does not define a read path that is immune to replayed tool results. The carrier sentence appears in the global `.claude` and `.codex` copies of the lifecycle skills, while the local framework docs define control-root state as the authority and managed worktree copies as inert snapshots. (`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `.claude/docs/llm-context.md`)

The issue should resolve Fork 1 in favor of a small lifecycle CLI read verb plus a contract update. The reason is not feature growth; it is making the existing contract executable. The local lifecycle module already owns parser law for issue state, series state, config, control-root resolution, and transition writes, but `runCli` currently exposes only `--self-test`, `--audit-bridge`, `advance`, and `transition`, so there is no canonical parser-validated read command for a skill to run before a gate. (`issues/.scripts/lifecycle.ts`)

The desired contract is stronger than "run any shell read." A raw `cat` or `Get-Content` command bypasses the agent read-file cache, but it leaves every skill to locate the right control root, choose a platform-specific command, and mentally parse YAML. That is exactly the kind of repeated prompt-native ceremony that allowed the current sentence to become unenforceable. The lifecycle module already has the needed primitives; planning should spend a tiny amount of engine code to remove that ambiguity instead of baking platform-specific shell instructions into ten global skill files. (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`)

# Recommended Direction

Choose Fork 1 Option B: add one read-only lifecycle command and make the shared contract sentence mandate that command before any phase-gated branch.

The implementation contract should specify:

- Add an exported helper for standalone issues, for example `readIssuePhase(execRoot, slug)`, that resolves the control root using the existing config path, reads `issues/open/<slug>/state.yaml` from the control-root working tree, parses it with `parseIssueState`, and returns a structured result containing `target`, `slug`, `phase`, and `stateFilePath`. (`issues/.scripts/lifecycle.ts`)
- Add the equivalent series helper, for example `readSeriesLeafPhase(execRoot, series, leaf)`, that reads the series master `state.yaml`, parses with `parseSeriesState`, validates the leaf exists, and returns `target`, `series`, `leaf`, `phase`, and `stateFilePath`. (`issues/.scripts/lifecycle.ts`)
- Add `runCli` branches with explicit forms: `bun issues/.scripts/lifecycle.ts phase issue <slug>` and `bun issues/.scripts/lifecycle.ts phase series <series> <leaf>`.
- Emit one JSON object on stdout rather than a prose line, so a human or future verifier can see the target and the phase source path without guessing.
- Do not mutate state, create commits, inspect committed snapshots, or read from managed worktree snapshots in this command.
- Replace the shared carrier sentence in all ten global skill files with one drop-in sentence that says the gate is satisfied only by a current-invocation cache-bypassing lifecycle phase command, and that read-file tool results, injected context, prior-turn memory, compaction summaries, worktree snapshots, "unchanged/wasted" read results, and `git show HEAD:` outputs do not satisfy the contract.

The replacement text should still allow a narrowly worded shell fallback only for environments where the lifecycle command is unavailable, but that fallback must require a freshly executed shell read of the absolute control-root working-tree `state.yaml` path and must preserve the same disqualified-source list. That fallback is a compatibility escape hatch, not the recommended normal path.

# Risks

- The read verb is an engine change, and the seed marks engine work as optional. The counterweight is that the change is tiny, read-only, and directly enforces the requested contract rather than expanding lifecycle behavior.
- JSON output slightly increases implementation work compared with printing only `P-draft`, but it avoids ambiguous transcripts and gives reviewers the state file path that was actually consulted.
- The global skill files live outside the repo working tree, so implementation must verify absolute paths carefully and preserve `.claude` / `.codex` mirror parity. The planning brief's carrier table is the correct edit map, but implementation should re-grep the exact sentence before writing.
- A fallback shell-read clause can become a loophole if written loosely. If kept, it must be explicit that `git show HEAD:<path>`, tool-provided read-file results, and any "unchanged/wasted" cached result are invalid.

# Simpler Alternative

The smallest possible implementation is contract-only: replace the shared sentence across the ten global carrier files and require `cat` on POSIX or `Get-Content` in PowerShell against the absolute control-root working-tree `state.yaml` path.

Codex does not recommend that as the primary plan because it leaves parser validation, target resolution, and platform branching inside prose. It is acceptable only if synthesis decides that zero engine code is more important than making the read path canonical.

# Checklist

- Confirm the ten global carrier files still contain the same current shared sentence before editing.
- Add read-only lifecycle helpers for standalone issue phase and series leaf phase reads, reusing existing config, control-root, state-path, and parser primitives.
- Add `phase issue <slug>` and `phase series <series> <leaf>` CLI branches to `runCli`.
- Ensure the new read command reads the control-root working-tree `state.yaml`, not `git show HEAD:` and not a managed worktree snapshot.
- Return JSON with the target identity, parsed phase, and normalized `stateFilePath`.
- Extend the lifecycle self-test with standalone and series phase-read cases, including a managed-worktree scenario proving the command reads the control-root phase while the worktree snapshot remains stale.
- Replace the shared sentence verbatim across all ten global skill files, with only role-swap differences elsewhere preserved.
- Verify mirror parity for each `.claude` / `.codex` skill pair.
- Re-grep for the old sentence, the new disqualified-source terms, and any accidental extra carrier locations.
- Run the lifecycle self-test and the narrow mirror/completeness checks recorded in the implementation plan.

## Rebuttal Addendum

Claude's independent position usefully sharpens the real fork: the contract-only edit can satisfy the literal acceptance criteria, while a read-only lifecycle command makes the same contract easier to execute correctly. I agree with that split. The synthesis should preserve Option A as the smallest acceptable path only if the operator insists on documentation-only scope, but it should recommend Option B as the default because the local lifecycle module already owns parser law, control-root resolution, and guarded state writes. Exposing one read-only phase command is not a parallel lifecycle path; it is the smallest way to make the existing authority executable before a gate. (`issues/.scripts/lifecycle.ts`, `.claude/docs/llm-context.md`)

I would tighten two details from Claude's recommendation before synthesis. First, the CLI output should be structured JSON rather than only the phase token. A bare `P-draft` proves little in a transcript; JSON with `target`, identity fields, `phase`, and `stateFilePath` lets a reviewer confirm which control-root file was actually parsed without adding multi-mode behavior. Second, the contract should not say "an equally fresh out-of-process invocation of the lifecycle parser" unless the implementation plan names the exact command. Otherwise we replace one vague "re-read" instruction with another vague blessed mechanism. If Option B wins, the sentence should name `bun issues/.scripts/lifecycle.ts phase issue <slug>` and `bun issues/.scripts/lifecycle.ts phase series <series> <leaf>` as the canonical path, with a freshly executed absolute-path shell read as the unavailable-command fallback. (`issues/.scripts/lifecycle.ts`)

Claude is right that scope creep is the risk to police. The guardrail is to keep the engine addition deliberately boring: two explicit read helpers, two explicit CLI shapes, no transition behavior, no checkpoint commits, no `git show HEAD:`, and no managed-worktree snapshot read. The self-test should cover exactly the standalone issue read, the series leaf read, and the control-root-vs-worktree stale-snapshot case, because those are the contracts this issue is about. (`issues/.scripts/lifecycle.ts`, `.claude/docs/framework-overview.md`)

Operator-requested second-order response: Claude's rebuttal removes most of the technical disagreement. I accept Claude's scope-boundary point: the consultants can recommend Option B, but the seed deliberately marks engine work as optional, so synthesis should not treat consultant convergence as operator authorization to cross the documentation-only line. The clean synthesis posture is therefore: Option B is the technically recommended lane and its implementation details are settled enough to execute, but Fork 1 remains an operator choice unless the user explicitly approves the engine-code addition. (`issues/open/stale-state-read/planning/plan.md`, `issues/.scripts/lifecycle.ts`)

That does not weaken the Codex recommendation. It separates two questions that were previously entangled: "What is the better engineering shape?" and "May this issue spend the optional engine diff?" The better engineering shape is still the parser-validated JSON phase command, because it reuses lifecycle authority instead of repeating platform-specific shell prose. The authorization question belongs in synthesis as the remaining user-facing fork, with Option A documented as the lowest-diff fallback if the operator chooses strict doc-only scope. (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`)

## Addendum Log

- 2026-06-14 - Codex independent planning position written from `planning/plan.md` and grounded live lifecycle/docs surfaces, without reading `planning/claude.md`.
- 2026-06-14 - Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not answered.
- 2026-06-14 - Operator-requested second-order Codex response added after reading Claude's rebuttal addendum; no lifecycle state transition performed.
