# Position

The seed diagnoses a real, framework-owned defect, and the live skills confirm it precisely. All five affected skills open their state-resolution step with the same sentence — "Resolve the current lifecycle phase from `state.yaml` through `issues/.scripts/lifecycle.ts`" — and then immediately branch on that phase (`~/.claude/skills/check-issue/SKILL.md`, `~/.claude/skills/implement-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`, `~/.claude/skills/explain-issue/SKILL.md`, `~/.claude/skills/consult-issue/SKILL.md`). The wording says *where* the phase comes from but not *when* it must be read, so a compliant agent in a compacted session can satisfy it from a replayed pre-compaction snapshot. That is exactly what the seed's evidence shows: `check-issue`'s gate "If the issue is still `I-draft`, `I-synth`, or `I-ready` … finish implementation work first" fired against a live `C-ready`/`C-fix` issue because the in-context phase was stale (`~/.claude/skills/check-issue/SKILL.md`). I endorse the seed's fix: each phase-gated skill must read the live `state.yaml` fresh at invocation start, before any phase-gated branch, and must treat any in-context phase value as untrusted until re-read.

The framework's own vocabulary already implies the fix. `.claude/docs/llm-context.md` defines the lifecycle phase as "the authoritative value in `issues/<slug>/state.yaml`." Authoritative means the file wins over any cached copy at decision time; acting on a replayed snapshot inverts that contract. The hardening just makes the skill prose say out loud what "authoritative" already means.

Two grounding corrections sharpen the seed before it is safe to implement, and I treat them as the open forks.

First, "through `lifecycle.ts`" is a parse/vocabulary reference, not an executable read. `lifecycle.ts`'s CLI (`runCli`) exposes only `--self-test`, `--audit-bridge`, and `advance <series> <leaf> <to-phase>` — there is no phase-read command (`issues/.scripts/lifecycle.ts`). In practice the agent reads the tiny `state.yaml` directly and interprets it through the lifecycle vocabulary. So "fresh read" concretely means re-issuing the `state.yaml` Read *in this invocation* — not reusing a prior turn's tool result. The mandate has to name that, because the skills already say "read through `lifecycle.ts`" and that wording is what the stale snapshot satisfied.

Second, the seed's acceptance criterion that the change is "re-bundled through the `init-issues` payload like other shared lifecycle changes" does not match how that payload works. `refresh-init-issues-payload.ts` refreshes only the `.scripts/` payload from the `issues/.scripts/` origin and verifies byte identity (`.claude/docs/reference-index.md`); it never bundles skill `SKILL.md` text. A skill-text-only change is edited directly in both trees and never touches that payload. This is the same tension the sibling `check-verdict-ownership` issue already recorded as its Fork B.

# Recommended Direction

**1. Add one fresh-read mandate sentence to each skill's state-resolution step, in both trees (the default, lowest-net-complexity fix).** The sentence: at invocation start, before any phase-gated branch, read the live `state.yaml`; treat any phase value already in context — from a prior turn, a compaction summary, or a replayed tool result — as untrusted until re-read; the gate follows the live file. Append it to:
- `consult-issue` `## Issue Root State` (and ensure Attach Flow step 13 transitions start from that fresh read) (`~/.claude/skills/consult-issue/SKILL.md`).
- `implement-issue` `## Issue Root State`, before the `I-draft`/`I-synth`/`P-...` halt gates (`~/.claude/skills/implement-issue/SKILL.md`).
- `check-issue` `## Issue Root State`, before the `I-draft`/`I-synth`/`I-ready` "finish implementation first" gate — the gate the seed's evidence shows misfiring (`~/.claude/skills/check-issue/SKILL.md`).
- `merge-issue` `## Canonical Input`, before the `D-merge` confirmation in step 1 NORMALIZE. Note `merge-issue` already says "confirm the authoritative lifecycle phase is `D-merge`," so the edit adds the *fresh-read/distrust* clause, not the authority claim (`~/.claude/skills/merge-issue/SKILL.md`).
- `explain-issue` `## Investigation Workflow` step 2 (`~/.claude/skills/explain-issue/SKILL.md`).

Keep the wording byte-identical across `~/.claude/skills/<skill>` and `~/.codex/skills/<skill>`, allowing only the existing identity divergence where one exists, per the both-trees parity discipline the sibling issue also follows (`issues/check-verdict-ownership/planning/plan.md`).

**2. Make the distrust explicit, not implied.** The sentence must name "prior turn / compaction summary / replayed tool result" and require the read to be re-issued *this turn*. Without that, the wording is no stronger than today's "read through `lifecycle.ts`," which a stale snapshot already satisfied. This is the load-bearing word change; everything else is placement.

**3. Record the exemptions in scope, do not edit the exempt skills.** `seed-issue` "writes a state-free `issues/<slug>.md` portable report only; it is not a lifecycle transition" and performs no phase read (`~/.claude/skills/seed-issue/SKILL.md` line 71). `init-issues` creates `state.yaml` but carries no phase-gated branch (confirmed: no gate wording in its `SKILL.md`). Note both as exempt with the reason so a future reader does not "complete" the pattern by editing them.

**4. Correct the distribution framing (resolve Fork B).** State that the skill-text change is distributed by editing both trees directly and does not flow through `refresh-init-issues-payload.ts`, which bundles only `.scripts/` files (`.claude/workflow/scripts/refresh-init-issues-payload.ts`). Drop the seed's "re-bundle through the payload" wording unless the CLI-helper mechanism is chosen (below), in which case only the `lifecycle.ts` change re-bundles.

**5. Optionally reinforce the vocabulary doc.** One line in `.claude/docs/llm-context.md` "Issue Lifecycle Vocabulary": the authoritative `state.yaml` value must be read fresh at decision time, and any in-context copy is untrusted until re-read. Cheap, and it puts the contract where the "authoritative" definition already lives.

**6. Land in lockstep with `check-verdict-ownership`.** That issue adds fresh-read-*before-write* so concurrent reviewers reconcile rather than clobber; this issue adds fresh-read-*before the gate decision*. They share the "re-read the live file, distrust the snapshot" primitive and should use consistent wording and merge together, as the sibling brief already requests (`issues/check-verdict-ownership/planning/plan.md`).

# Risks

- **Mandate too weak to bite (high).** If the new sentence reads like the existing "resolve from `state.yaml` through `lifecycle.ts`," it changes nothing — the stale snapshot satisfied that already. The fix only works if it explicitly distrusts the in-context value and requires a re-issued read this turn (`~/.claude/skills/check-issue/SKILL.md`). This is the single risk that decides whether the issue succeeds.
- **Fresh read mistaken for sufficient (medium).** A replayed `Bash`/CLI result is as stale as a replayed `Read` result. If Fork A picks the CLI helper, the wording must still say "re-invoke this turn," or the helper inherits the same staleness via a replayed subprocess result. The defense is behavioral (re-read now), not mechanical (which tool) (`issues/.scripts/lifecycle.ts`).
- **Tree drift (medium).** Five skills × two trees means ten edits that must stay byte-identical except identity lines. A per-skill tree-diff verification step is required, mirroring the sibling issue's tree-diff discipline (`~/.codex/skills/check-issue/SKILL.md`).
- **Scope creep into code (medium).** Acting on the seed's literal re-bundle wording, or over-reaching for the CLI helper when the skill-text mandate suffices, pulls a skill-prose fix into a `lifecycle.ts` change plus payload refresh plus self-test — larger blast radius for no behavioral gain over the prose mandate (`.claude/workflow/scripts/refresh-init-issues-payload.ts`).
- **explain-issue over- or under-treatment (low).** Its phase read selects the `P`/`I`/`C`/`D` explanation flavor, not a halt or transition (`~/.claude/skills/explain-issue/SKILL.md`). A stale phase yields a mildly-wrong explanation, not a wrong halt or corrupted write. Applying the full mandate is harmless and keeps consistency; omitting it entirely leaves a (low-severity) gap. Decide deliberately rather than by default.

# Simpler Alternative

The leanest alternative is a single shared `lifecycle.ts` phase-read CLI — e.g. `bun issues/.scripts/lifecycle.ts phase <slug>` (and `… <series> <leaf>`) that reads `state.yaml` in a fresh subprocess and prints the live phase — with each skill mandated to call it at decision time instead of carrying prose discipline. It is attractive because a subprocess always reads disk, the mandate becomes one auditable command rather than five prose insertions, and it makes the skills' implied "read through `lifecycle.ts`" path actually real (no such command exists today: `runCli` supports only `--self-test`, `--audit-bridge`, and `advance` — `issues/.scripts/lifecycle.ts`).

I do not recommend it as the primary path, for three host-grounded reasons. First, it is a code change with a real blast radius — new CLI branch, extended self-test, and a `refresh-init-issues-payload.ts` re-bundle so the `.scripts/` payload stays byte-identical — where the seed's constraint explicitly prefers skill-instruction hardening unless a shared reader proves lighter (`.claude/workflow/scripts/refresh-init-issues-payload.ts`). Second, it does not categorically solve the bug: a Bash tool-result can be replayed into context just like a Read result, so the CLI still relies on the "re-invoke this turn" behavioral mandate — it makes freshness auditable, not automatic. Third, it still needs the same distrust-the-snapshot wording in every skill, so it is the prose mandate *plus* a code change, not instead of it. I record it as the fallback the consultants should adopt only if the operator wants enforceable, single-command freshness over prose discipline.

# Checklist

- [ ] Draft the one shared fresh-read mandate sentence; make the distrust of in-context phase values (prior turn / compaction summary / replayed tool result) explicit and require a re-issued read this turn.
- [ ] Apply it to `consult-issue` `## Issue Root State` (and Attach Flow step 13) in both trees.
- [ ] Apply it to `implement-issue` `## Issue Root State` before the `I-*`/`P-*` halt gates in both trees.
- [ ] Apply it to `check-issue` `## Issue Root State` before the `I-draft`/`I-synth`/`I-ready` halt in both trees.
- [ ] Apply it to `merge-issue` `## Canonical Input` before the `D-merge` confirmation in both trees (add the fresh-read clause to the existing "authoritative" wording).
- [ ] Resolve and apply the `explain-issue` calibration (full mandate vs. lighter note) in both trees.
- [ ] Record `seed-issue` and `init-issues` as exempt, with the reason, without editing them.
- [ ] Resolve Fork A: skill-text mandate (recommended) vs. `lifecycle.ts` phase-read CLI; if CLI, add the command, extend the self-test, and re-bundle via `refresh-init-issues-payload.ts`.
- [ ] Resolve Fork B: state the real distribution path and correct the seed's "re-bundle through the payload" wording.
- [ ] Optionally add the fresh-read line to `.claude/docs/llm-context.md` "Issue Lifecycle Vocabulary."
- [ ] Cross-reference `check-verdict-ownership` and align wording for a lockstep landing.
- [ ] Author the walkthrough fixture: a replayed stale phase is present; the skill re-reads `state.yaml` first; the gate follows the live value and the "finish implementation first" halt does not misfire.
- [ ] Add a per-skill tree-diff verification step to confirm byte-identical wording except identity lines.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-01 — Initial independent planning position written from the imported seed report and the live `check-issue` / `implement-issue` / `merge-issue` / `explain-issue` / `consult-issue` state-resolution steps, `issues/.scripts/lifecycle.ts`, `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md`, and the sibling `check-verdict-ownership` brief. Rebuttal pending Codex's independent position.
