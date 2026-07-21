# Seeded Issue

## User Intent Snapshot

The operator wants the framework's subagent-spawn surface reconciled with the current Claude Code harness: Anthropic renamed the spawning tool `Task` → `Agent`, and the operator asked whether the `Task` keyword can be removed entirely from the framework while keeping the enforcement mechanism byte-for-byte equivalent in behavior. The operator also asked for verification of the harness's native `context: fork` skill mechanism (skill-as-subagent-context plus injected prompt) against the framework's hand-rolled canonical spawn lane, to find any stale mechanism still lingering.

## Observed Symptom

The framework carries a dual-name spawn surface with `Task` as the internal canonical name even though the harness has completed the rename:

- Hook registration binds both a `"Task"` matcher and an `"Agent"` matcher to the same PreToolUse and PostToolUse adapter scripts — duplicate registration whose `Task` half no longer receives events from current harness versions (current Claude Code emits `tool_name: "Agent"`; `Task` persists upstream only as a backward-compatibility alias).
- The normalize layer canonicalizes `Agent` → internal `'Task'`, so the deprecated external name doubles as the framework's internal enum, and all downstream rules, tests, logs, and HALT vocabulary (`SPAWN_LANE_UNAVAILABLE` guidance, "canonical Task enforcement lane") speak the legacy name.
- Orchestrator prose across the runbook set explains the rename inline at every mention ("`Agent` in current Claude Code, `Task` in legacy/framework-internal prose"), a recurring parenthetical tax that exists only because the internal name never moved.

Separately, external verification of the native mechanisms surfaced two harness-side findings the framework's contracts silently depend on: (a) the Skill tool currently ignores `context: fork` / `agent:` frontmatter (tracked upstream as anthropics/claude-code#17283), meaning every framework skill's declared `context: fork` runtime is honored only because the framework routes spawns through the Agent lane itself — the frontmatter is decorative on the native path; and (b) an upstream report (anthropics/claude-code#39814, primary; #44412 is a closed duplicate of it) claims PreToolUse `hookSpecificOutput.updatedInput` is silently ignored for the Agent tool — **now CONFIRMED LIVE on this install by a controlled probe**: a gate-exempt utility-skill spawn was dispatched through the canonical lane with a handoff force-loading a known library; the hook fired (`[NOTICE][library-injected] Injected 1 libraries`) and, on a clean stdin replay of the identical event, `pretool-task.ts` exited 0 emitting a well-formed decision JSON with `hookSpecificOutput.permissionDecision` and `updatedInput.prompt` containing the full `<!-- BEGIN INJECTED LIBRARIES -->…<!-- END INJECTED LIBRARIES -->` block — yet the actually-spawned worker reported none of the marker strings or library content present anywhere in its received prompt. The framework's library-injection mechanism (its stated reason for mandating the canonical lane) is failing open with no error: every worker spawned on this harness version runs without its injected libraries and principles.

## Expected Behavior

One spawn-lane name, defined in one place. The framework should register hook matchers only for tool names the harness actually emits, name its internal canonical invocation after the current contract (or an explicitly harness-neutral internal term), and state the rename history once in one reference location instead of at every mention. Mechanisms whose effectiveness depends on harness behavior (updatedInput prompt injection, context-fork semantics) should be verified against the live harness version and fail loudly — not silently — when the harness stops honoring them.

## Violated Intent

The framework's runtime model promises a single canonical, enforceable spawn lane where PreToolUse can validate handoffs, enforce spawn authority, and inject libraries deterministically. Carrying the dead external name as the internal canon obscures which surfaces are load-bearing versus vestigial, and the injection mechanism's correctness is currently assumed rather than proven — the exact failure mode (silently un-injected worker prompts) the canonical lane exists to prevent.

## Why This Is Systemic

The legacy name is not one stray string; it is the framework's internal type vocabulary. It appears in the settings-level matcher registration (duplicated per hook event), the normalizer's canonical output, every enforcement rule that switches on the canonical name, the adapter filenames (`pretool-task.ts`, `posttool-task.ts`), the regression test that locks `Agent`→`Task` canonicalization, the reference index, and roughly a dozen orchestrator runbooks plus skill-shape contract prose. Any future maintainer must learn the private rename convention before touching the spawn path, and every new runbook mention re-pays the parenthetical tax. The silent-dependency problem is likewise systemic: three separate framework guarantees (library injection via updatedInput, `context: fork` worker runtime, skill-lane blocking order) each rest on undocumented harness behavior that has already shifted once.

## Broken Systemic Contract

The spawn-lane naming contract: "the canonical spawn lane is the framework `Task` enforcement lane; `Agent` is normalized onto it." The harness inverted that reality — `Agent` is the canonical emitted name and `Task` is the compatibility alias — and the framework contract was patched with prose parentheticals instead of being re-grounded. Secondary: the injection contract "PreToolUse enriches the spawn prompt via `updatedInput`" is asserted but not runtime-verified against the current harness.

## Scope Of The Problem

- Hook matcher registration for PreToolUse/PostToolUse spawn adapters (duplicate `Task`/`Agent` blocks).
- The enforcement normalize layer, its canonicalization regression test, and every rule/log/HALT message using the internal `'Task'` name.
- Spawn adapter filenames and their reference-index rows.
- Orchestrator runbooks, `orchestrator.md`, and the skill-shape contract prose repeating the rename parenthetical.
- The library-injection rule's unverified dependence on `updatedInput` reaching Agent spawns; the decorative `context: fork` frontmatter on the native Skill path.

## Recommended Direction

Behavior-preserving rename and verification pass, in that order:

1. **Verify before touching anything**: the probe has now been RUN and RECORDED (2026-07-21): (a) the hook receives and processes the spawn event (adapter fired, rules ran, spawn admitted); (b) `updatedInput.prompt` mutations do NOT reach the spawned worker — the hook's emitted decision JSON carries the full injected block, the worker receives the unmutated prompt. Injection is dead on this harness version (2.1.212); upstream #39814 (duplicate #44412) confirmed live. Upstream verification (2026-07-21, issue pages fetched): #39814 "PreToolUse hook `updatedInput` silently ignored for Agent tool" OPEN since 2026-03-27; the Task→Agent rename shipped in v2.1.63 (2026-02-28, #29677 "Task→Agent tool rename in v2.1.63 breaks hook payloads"); no evidence exists that updatedInput worked on Task/Agent spawns before the rename — timing correlates but causation is unproven, and no last-known-good version could be established from the threads or CHANGELOG. This is the P0: the injection mechanism needs an alternative carrier that does not depend on `updatedInput` for the Agent tool. **Chosen carrier design (operator-ratified 2026-07-21): a deterministic handoff-sibling sidecar file.** The `library-injection` rule, which already assembles the full injection block, additionally writes it to disk at the handoff's own path with the `.json` suffix replaced by `.libraries.md`:

   - active workspace: `.spec/workspaces/<ws>/orchestrator/handoffs/<handoff-id>.libraries.md`
   - no active workspace: `.spec/orchestrator/handoffs/<handoff-id>.libraries.md`

   Design rationale, binding on implementation:
   - **Convention-derived path, never handoff mutation**: handoffs are digest-tracked by the resume-state contract (sha256 over file bytes), so the hook must not append any pointer field into the handoff JSON at spawn time; the sidecar path is derived from the handoff id by suffix convention only.
   - **Same lifecycle/ownership/access as handoffs**: workers already read the handoffs directory (Step 0 reads `$ARGUMENTS` from it — no new read surface); sidecars are cleaned with their handoffs; `validate-orchestrator-work.ts` already classifies `orchestrator/` paths orchestrator-owned. This follows the established precedent of hook-runtime artifacts living under `orchestrator/` (`.hook-state.json`).
   - **Step 0 contract amendment (one line, all registered skills / shape contract)**: if the sidecar exists next to the handoff, read it in full before dispatching; its content is the injected libraries and principles.
   - **Keep emitting `updatedInput` in parallel**: harmless while dropped, and prompt injection self-restores if upstream fixes #39814; idempotence marker check covers the double-delivery case.
   - **Fail-closed**: sidecar write failure → `pushBlock`, spawn refused (same posture as `library-injection-missing`).
   - **Two surfaces must learn the filename**: the `.spec` path-lane guard's recognized `orchestrator/` filename set (which currently rejects non-canonical names in that directory) must admit `handoffs/*.libraries.md`; and handoff tooling that globs `handoffs/*.json` (resolver, duplicate-id admission) must be pinned by test as unaffected by `.md` siblings.
   - **Rejected alternative**: a dedicated `orchestrator/injections/` directory — new path-security lane, new cleanup lifecycle, and cross-directory id-matching for zero functional gain over the sibling file.

   Re-probe on every harness upgrade until upstream fixes updatedInput; when it works again, prompt injection may be restored as the primary carrier and the sidecar demoted to fallback.
2. **Re-ground the internal canon**: flip the normalizer to canonicalize `Task` → `'Agent'` (or a harness-neutral internal name such as `'Spawn'`), update the enforcement rules, tests, and HALT vocabulary mechanically, and rename the adapter files to match. Keep accepting incoming `Task` events as an alias for older harness versions — removal of the *listener* is a separate, later decision gated on the probe from step 1; removal of the *internal vocabulary* is safe now.
3. **Collapse the prose**: state the rename history once (reference index or `invoke-contract.md`) and strip the per-mention parentheticals from runbooks.
4. **Record the native-mechanism findings**: document that `context: fork` frontmatter is not honored by the native Skill tool (upstream #17283) and that the framework's Agent-lane routing is therefore load-bearing, not redundant — so nobody "simplifies" the canonical lane away on the assumption the harness forks skills natively.

The enforcement mechanism itself — normalize → ordered rules → spawn gate → injection → declared-output window — stays functionally identical throughout.

## Acceptance Criteria

- A recorded, version-stamped probe result showing which tool names the pinned harness emits for subagent spawns and whether updatedInput prompt injection lands in the worker context; injection failure is surfaced as its own blocking finding, not absorbed silently. (First probe recorded 2026-07-21 on 2.1.212: injection dead.)
- The sidecar carrier works end-to-end: a framework-skill spawn produces `<handoff-id>.libraries.md` beside its handoff, the worker provably consumes it (re-run the sentinel probe through the sidecar path), sidecar write failure blocks the spawn, and handoff digest verification is byte-for-byte unaffected by sidecar presence.
- Exactly one internal canonical spawn-lane name, used consistently by normalizer, rules, adapters, tests, logs, and HALT messages; the `Agent`→internal canonicalization regression test updated to lock the new direction.
- Hook registration carries no matcher for a tool name the pinned harness never emits, unless deliberately retained as a documented compatibility alias with a stated removal condition.
- Runbook prose mentions the Task legacy name in at most one reference location; `bun run hooks:typecheck` and `hooks:verify` pass; spawn-gate, checkpoint, parallel, and injection behavior verified unchanged.
- The `context: fork` / Skill-tool limitation and the framework's resulting reliance on the Agent lane are documented in the framework reference set.

## Constraints And Exclusions

- The enforcement mechanism must remain behaviorally identical; this is a naming/registration/verification pass, not a redesign of spawn authority, checkpoint gates, or library injection semantics (unless the step-1 probe proves injection dead, which becomes its own scoped repair).
- Do not adopt the native Skill-tool `context: fork` path as a replacement lane while upstream #17283 stands; the canonical Agent lane stays.
- Upstream Claude Code bugs are cited as environment facts, not scope: this issue does not wait on or attempt to fix them.
- The separate resume-dispatch park-semantics defect and the slash-command handoff-lane defect are tracked in their own issues.

## Sanitized Evidence Summary

A live session confirmed the harness exposes the spawn tool as `Agent` while the framework's settings register duplicate `Task`+`Agent` matchers for the same adapters and its normalize layer canonicalizes `Agent` onto an internal `'Task'` name that permeates rules, tests, filenames, and a dozen runbooks. Anthropic's current documentation confirms the rename is official and complete with `Task` as a backward-compatibility alias, that the native Skill tool presently ignores `context: fork`/`agent:` frontmatter (upstream issue #17283), and that the open upstream report #39814 (duplicate: #44412, closed) — PreToolUse updatedInput ignored for the Agent tool — was confirmed live on this install (Claude Code 2.1.212). Upstream history: `context: fork` has never been honored on the native Skill path since its ~v2.1.0 introduction (#16803 v2.1.1, #17283 feature request, #34328 closed not-planned, #49559 v2.1.112 still broken); the Task→Agent rename shipped undocumented in v2.1.63 (#29677).

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/settings.json
- .claude/hooks/infrastructure/enforcement/normalize.ts
- .claude/hooks/pretool/pretool-task.ts
- .claude/workflow/orchestrator.md
- .claude/workflow/orchestrator/invoke-contract.md
- .claude/workflow/orchestrator/compact-boundary-resume.md

## Doc/Code Tensions

- `orchestrator.md` / `invoke-contract.md` declare the framework `Task` enforcement lane canonical with `Agent` normalized onto it; the harness contract is the inverse (`Agent` canonical, `Task` compatibility alias per current Claude Code docs) — confirmed against `normalize.ts:112-116` which encodes the legacy direction (diverged).
- `invoke-contract.md` asserts PreToolUse injects libraries via `hookSpecificOutput.updatedInput.prompt` into the spawned worker; CONFIRMED DIVERGED by live probe 2026-07-21 — the hook emits the mutation (clean replay: exit 0, decision JSON carries the full injected block), the worker provably receives the unmutated prompt (probe worker reported zero marker strings). Matches upstream anthropics/claude-code#39814 (duplicate #44412). Every runbook claim that workers "receive required libraries and principles deterministically" is currently false on this harness version (diverged, live-confirmed).
- Skill frontmatter across the registered catalog declares `context: fork` as the worker runtime; the native Skill tool currently ignores that key (upstream #17283), so the declared runtime is honored only via the framework's own Agent-lane spawning — doc claim broader than harness behavior (diverged).
