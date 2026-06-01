# Planning Brief

Issue root: `issues/stale-state-read/`
Imported seed: `issues/stale-state-read.md`

## User Intent Snapshot

- **Requested change:** Every issue-lifecycle skill that gates behavior on the lifecycle phase must resolve that phase from a *fresh* read of the live `state.yaml` at the start of each invocation, before any phase-gated branch, and must treat any phase value already present in context (prior turn, compaction summary, replayed tool result) as untrusted until re-read.
- **Outcome sought:** A continued or compacted session can never drive a phase-gated decision off a stale in-context snapshot. The gate decision matches the live file, not a replayed read.
- **Why this matters now:** A live `check-issue` run in a compacted session resolved the phase from a replayed pre-implementation `state.yaml` snapshot and halted with "finish implementation first" — even though the live `state.yaml` had already advanced to review. The wrong-phase halt was corrected only after the operator pushed back and a fresh read was performed. The current skill wording ("resolve the current lifecycle phase from `state.yaml` through `lifecycle.ts`") can be satisfied by a stale snapshot, so a compliant agent can still misfire.
- **Constraints and exclusions:** No new lifecycle state and no change to the eight phases or their transitions; no change to the `state.yaml` schema or to `lifecycle.ts` reader/writer behavior (unless a shared reader helper proves the lighter enforcement — a planning decision, not assumed); does not attempt to fix the harness context-replay itself, only makes the skills resilient to it; app-local / consumer-project remediation is out of scope. Fresh-read hardening overlaps `check-verdict-ownership`'s fresh-read-before-write and should land in lockstep.
- **Decision trigger:** The phase is ready for synthesis once both consultants resolve the enforcement-mechanism fork (skill-text mandate vs. `lifecycle.ts` phase-read CLI) and the init-issues re-bundle framing, and agree on the exact one-line mandate wording to apply across all five skills' state-resolution steps.

## Scope

In scope:

- The state-resolution / "Issue Root State" step of each global issue-lifecycle skill that branches on lifecycle phase, in **both** trees (`~/.claude/skills/<skill>/SKILL.md` and `~/.codex/skills/<skill>/SKILL.md`):
  - `consult-issue` — `## Issue Root State`; Attach Flow step 13 phase transitions.
  - `implement-issue` — `## Issue Root State` (the `I-draft` / `I-synth` / `P-...` halt gates).
  - `check-issue` — `## Issue Root State` (the `I-draft` / `I-synth` / `I-ready` "finish implementation first" gate — the exact gate the seed's evidence shows misfiring).
  - `merge-issue` — `## Canonical Input` state-resolution sentence plus the `D-merge` confirmation in step 1 NORMALIZE.
  - `explain-issue` — `## Investigation Workflow` step 2 (phase read drives the `P`/`I`/`C`/`D` explanation flavor; a softer non-halting branch but still phase-derived).
- Keeping the added wording identical across both trees, allowing only the existing reviewer/consultant-identity divergence where one already exists.

Out of scope (recorded as exempt, not edited):

- `seed-issue` — writes a state-free `issues/<slug>.md` report; "it is not a lifecycle transition" and performs no phase read (`~/.claude/skills/seed-issue/SKILL.md` line 71).
- `init-issues` — creates `state.yaml` but has no phase-gated branch (confirmed: no phase-gate wording present in its `SKILL.md`).

## Non-Goals

- No new lifecycle phase, no change to `allowedTransitions`, no change to the module writer signatures.
- No change to the `state.yaml` schema or to `lifecycle.ts` parser/writer behavior, unless the consultants choose the phase-read-CLI mechanism (Fork A) and that is the lighter enforcement.
- No attempt to fix the harness context-replay; the skills are made resilient to it.
- No consumer-app / project-local remediation.
- No absorption of `check-verdict-ownership`'s write-time reconcile rule; the two overlap and land in lockstep but are distinct moments (gate-read vs. verdict-write).

## Deliverables

- A one-line fresh-read mandate added to each affected skill's state-resolution step: at invocation start, before any phase-gated branch, read the live `state.yaml`; treat any in-context phase value (prior turn / compaction summary / replayed tool result) as untrusted until re-read.
- Byte-aligned application of that mandate across both trees for all five skills (identity lines excepted).
- An explicit exempt note recording `seed-issue` and `init-issues` with the reason.
- A resolved position on the enforcement mechanism (skill-text mandate vs. `lifecycle.ts` phase-read CLI) and on the corrected distribution path, recorded in the synthesized decision.
- A walkthrough scenario: given a stale in-context phase, the skill's first action is a fresh read and the gate follows the live value.

## Inputs Reviewed

- `issues/stale-state-read.md` — the imported portable seed report (pre-planning source).
- `~/.claude/skills/check-issue/SKILL.md` — `## Issue Root State` line 59 + the `I-draft`/`I-synth`/`I-ready` halt gate (line 63), the gate the seed's evidence shows misfiring.
- `~/.claude/skills/implement-issue/SKILL.md` — `## Issue Root State` line 54 + the `I-draft`/`I-synth`/`P-...` halt gates (lines 58–60).
- `~/.claude/skills/merge-issue/SKILL.md` — `## Canonical Input` line 61 + step 1 NORMALIZE "confirm the authoritative lifecycle phase is `D-merge`" (line 65).
- `~/.claude/skills/explain-issue/SKILL.md` — `## Investigation Workflow` step 2 (line 110) phase-flavor read.
- `~/.claude/skills/consult-issue/SKILL.md` — `## Issue Root State` + Attach Flow step 13 phase transitions.
- `~/.claude/skills/seed-issue/SKILL.md` (line 71) and `~/.claude/skills/init-issues/SKILL.md` — confirmed exempt.
- `issues/.scripts/lifecycle.ts` — `parseIssueState` / `parseSeriesState`, `writeIssuePhase`, `transitionSeriesLeaf`, and the CLI (`runCli`): only `--self-test`, `--audit-bridge`, and `advance` exist — there is no phase-read CLI command today.
- `.claude/docs/llm-context.md` — "Issue Lifecycle Vocabulary": the lifecycle phase is the authoritative value in `state.yaml`.
- `.claude/docs/reference-index.md` — `grounding.index`; the global issue skills are not catalogued there (line 325 splits authority: skills own prompt-native phase semantics, `lifecycle.ts` owns executable parser/writer law), and `refresh-init-issues-payload.ts` (line 238) refreshes only the `.scripts/` payload.
- `issues/check-verdict-ownership/planning/plan.md` — the sibling issue whose fresh-read-before-write rule cross-references this issue for lockstep landing.

## Findings

1. **The defect is real and framework-owned.** Every affected skill says "Resolve the current lifecycle phase from `state.yaml` through `issues/.scripts/lifecycle.ts`," then immediately branches on that phase. The wording does not require the read to be fresh-at-decision-time, so a compliant agent can satisfy it from a stale in-context snapshot. The trigger (harness replaying a pre-compaction snapshot) is outside framework control, but the defense — distrust any in-context phase value and re-read — is pure skill prose.
2. **The misfiring gate is concrete.** `check-issue` `## Issue Root State` line 63 halts "If the issue is still `I-draft`, `I-synth`, or `I-ready` … finish implementation work first." A replayed pre-implementation snapshot makes the live `C-ready`/`C-fix` issue read as `I-ready`, firing this halt incorrectly — exactly the seed's sanitized evidence.
3. **"Through `lifecycle.ts`" is a parse/vocabulary reference, not an executable read today.** `lifecycle.ts`'s CLI (`runCli`) supports only `--self-test`, `--audit-bridge`, and `advance <series> <leaf> <to-phase>` — there is no `phase`/`get` read command. In practice the agent reads the tiny `state.yaml` directly and interprets it via the lifecycle vocabulary. So "fresh read" means literally re-issuing the `state.yaml` Read in the current invocation, not reusing a prior turn's tool result. → Decision Fork A.
4. **Fresh read is necessary but not automatically sufficient.** The deeper failure is trusting *any* in-context tool result as authoritative — a replayed `Read` result and a replayed `Bash` result are both stale. The mandate must distrust the in-context value and re-issue the read *this turn*; merely "use a subprocess/CLI" does not categorically prevent staleness because a Bash tool-result can also be replayed. The wording must name the distrust explicitly, which is the precise gap.
5. **The init-issues re-bundle claim does not match the payload.** The seed's acceptance criterion says the change is "re-bundled through the `init-issues` payload like other shared lifecycle changes." `refresh-init-issues-payload.ts` refreshes only the `.scripts/` payload from the `issues/.scripts/` origin and verifies byte identity (`.claude/docs/reference-index.md` line 238); it never bundles skill `SKILL.md` text. A skill-text-only change is edited directly in both trees and never flows through that payload. (Only the Fork-A code-helper alternative, which edits `lifecycle.ts`, would re-bundle.) → Decision Fork B.
6. **This overlaps `check-verdict-ownership` but at a different moment.** `check-verdict-ownership` adds fresh-read-*before-write* so concurrent reviewers reconcile rather than clobber the verdict and phase; its brief already cross-references `stale-state-read` for lockstep landing. `stale-state-read` adds fresh-read-*before the gate decision* at invocation start. They are complementary, share the "re-read the live file, distrust the snapshot" primitive, and should land in lockstep — but neither absorbs the other.
7. **explain-issue is the softest case.** Its phase read selects the explanation flavor (`P`/`I`/`C`/`D`), not a halt or a transition. A stale phase there yields a mildly-wrong explanation, not a wrong halt or a corrupted write. It stays in scope (the seed lists it) for consistency, but the consultants should calibrate whether it takes the full mandate or a lighter "read fresh when phase shapes the explanation" note. → calibration note, folded into the decision.

## Decision Framing

The seed's recommended direction — add a fresh-read requirement that distrusts any in-context phase value, keep wording identical across both trees, optionally reinforce in `.claude/docs/llm-context.md` — is sound and well-grounded. Two forks plus one calibration note remain for the consultants to resolve before synthesis:

- **Fork A — Enforcement mechanism.** Skill-text mandate (default): add one line to each skill's state-resolution step requiring a fresh `state.yaml` read at invocation start and explicitly distrusting any in-context phase value. Lowest net complexity, matches the seed's recommended direction, touches no code, no payload. *Or* the `lifecycle.ts` phase-read CLI (e.g. `bun issues/.scripts/lifecycle.ts phase <slug>` / `… <series> <leaf>`) that reads `state.yaml` in a fresh subprocess and prints the phase, with each skill mandated to call it at decision time. More auditable and subprocess-fresh, but a code change that expands blast radius (new CLI branch + self-test) and *does* re-bundle through the init-issues payload. Honest caveat: a Bash tool-result can also be replayed, so the CLI still relies on the "re-invoke this turn" discipline — it makes the freshness a single auditable command, not an automatic guarantee. Recommendation deferred to the consultants; skill-text is the leaner default, the CLI is the fallback if the operator wants enforceable freshness.
- **Fork B — init-issues re-bundle framing.** Confirm that a skill-text-only change is distributed by editing both trees directly and does not require an init-issues payload refresh, and correct the seed's "re-bundle through the payload" wording — *unless* Fork A picks the CLI helper, in which case only the `lifecycle.ts` change re-bundles and the skill-text edits still do not.
- **Calibration note — explain-issue depth.** Keep `explain-issue` in scope but decide whether its non-gating phase-flavor read takes the full mandate or a lighter note; either way it stays consistent with the other four.

## Detailed Checklist

### A. Fresh-read mandate wording (the shared one-liner)

- [ ] Draft one mandate sentence to append to each skill's state-resolution step: at invocation start, before any phase-gated branch, read the live `state.yaml`; treat any phase value already in context (prior turn, compaction summary, replayed tool result) as untrusted until re-read; the gate follows the live file.
- [ ] Make the distrust explicit (name "prior turn / compaction summary / replayed tool result") so the wording cannot be satisfied by a stale snapshot.
- [ ] Frame the read as "re-issue the read in this invocation," not merely "read through `lifecycle.ts`" (which the skills already say).

### B. Per-skill application (both trees)

- [ ] `consult-issue` — `## Issue Root State`; ensure Attach Flow step 13 transitions also start from the fresh read.
- [ ] `implement-issue` — `## Issue Root State` (before the `I-draft`/`I-synth`/`P-...` halt gates).
- [ ] `check-issue` — `## Issue Root State` (before the `I-draft`/`I-synth`/`I-ready` "finish implementation first" gate).
- [ ] `merge-issue` — `## Canonical Input` (before the `D-merge` confirmation in step 1 NORMALIZE); note it already says "authoritative," so the edit adds the fresh-read/distrust clause rather than the authority claim.
- [ ] `explain-issue` — `## Investigation Workflow` step 2 (resolve calibration: full mandate vs. lighter note).
- [ ] Apply the identical wording to `~/.claude/skills/<skill>` and `~/.codex/skills/<skill>` for each, identity lines excepted.

### C. Mechanism + distribution

- [ ] Resolve Fork A (skill-text mandate vs. `lifecycle.ts` phase-read CLI); record the absence-of-primitive reason if the CLI is chosen (no phase-read command exists today).
- [ ] Resolve Fork B: state the real distribution path (direct tree edits for skill text; payload re-bundle only if `lifecycle.ts` changes) and correct the seed's wording.
- [ ] If the CLI helper is chosen, add the read command to `runCli`, extend the self-test, and run `refresh-init-issues-payload.ts` so the `.scripts/` payload stays byte-identical.

### D. Optional doc reinforcement

- [ ] Optionally add one line to `.claude/docs/llm-context.md` "Issue Lifecycle Vocabulary": the authoritative `state.yaml` value must be read fresh at decision time and any in-context copy is untrusted until re-read.

### E. Coordination

- [ ] Cross-reference `check-verdict-ownership`; mark the gate-read (this issue) and verdict-write (sibling) fresh-read rules to land in lockstep and share consistent "re-read / distrust snapshot" wording.

### F. Verification

- [ ] Walkthrough fixture: a stale in-context phase (e.g. replayed `I-ready` snapshot) is present; the skill's first action is a fresh `state.yaml` read; the gate follows the live `C-ready` value and does not misfire the "finish implementation first" halt.
- [ ] Diff both trees per skill to confirm byte-identical wording except identity lines.
- [ ] Confirm no behavioral change to passing-state flows (the mandate only adds a read; it does not alter transitions).

## Acceptance Criteria

- Each affected issue skill's state-resolution step explicitly requires a fresh read of the live `state.yaml` before any phase-gated decision.
- The instruction explicitly designates any in-context phase value (prior turn / compaction summary / replayed read) as untrusted until re-read.
- The wording is consistent across the Claude and Codex copies of each skill; the distribution path is stated correctly (direct tree edits for skill text; payload re-bundle only if `lifecycle.ts` is touched).
- `seed-issue` and `init-issues` are explicitly recorded as exempt, with the reason.
- A walkthrough demonstrates that, given a stale in-context phase, the skill's first action is a fresh read and the gate follows the live value.

## Done Means

All five issue-lifecycle skills encode, in both trees, a fresh-read-at-decision-time mandate that distrusts any in-context phase value; the enforcement mechanism (skill-text default vs. `lifecycle.ts` CLI fallback) and the distribution path are stated correctly; `seed-issue` and `init-issues` are recorded as exempt with reasons; the change coordinates with `check-verdict-ownership` to land in lockstep; and the walkthrough shows a stale snapshot no longer driving a misfiring gate.

## Framework Anchors

### Skills

- `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md` — `## Issue Root State` (line 59) and the `I-draft`/`I-synth`/`I-ready` halt gate (line 63), the surface whose stale-snapshot read misfired in the seed's evidence.
- `~/.claude/skills/implement-issue/SKILL.md` and `~/.codex/skills/implement-issue/SKILL.md` — `## Issue Root State` (line 54) and the `I-draft`/`I-synth`/`P-...` halt gates (lines 58–60).
- `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` — `## Canonical Input` (line 61) and the `D-merge` confirmation in step 1 NORMALIZE (line 65); already says "authoritative" but not "fresh."
- `~/.claude/skills/explain-issue/SKILL.md` and `~/.codex/skills/explain-issue/SKILL.md` — `## Investigation Workflow` step 2 (line 110) phase-flavor read.
- `~/.claude/skills/consult-issue/SKILL.md` and `~/.codex/skills/consult-issue/SKILL.md` — `## Issue Root State` and Attach Flow step 13 phase transitions.
- `~/.claude/skills/seed-issue/SKILL.md` (line 71) and `~/.claude/skills/init-issues/SKILL.md` — recorded exempt: state-free report / no phase-gated branch.

### Documentation

- `.claude/docs/llm-context.md` — "Issue Lifecycle Vocabulary": the lifecycle phase is the authoritative value in `state.yaml`; grounds the "authoritative ⇒ read fresh at decision time" argument and the optional reinforcement line.
- `.claude/docs/reference-index.md` — framework reference index consulted as `grounding.index`; line 325 splits issue-lifecycle authority (skills own prompt-native phase semantics; `lifecycle.ts` owns executable parser/writer law), and line 238 documents `refresh-init-issues-payload.ts` as a `.scripts/`-only bundler.

### Workflow

- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — the init-issues payload bundler; refreshes only `.scripts/` files and verifies byte identity, grounding Decision Fork B.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — `parseIssueState` / `parseSeriesState`, `writeIssuePhase`, `transitionSeriesLeaf`, and `runCli`; the CLI exposes only `--self-test`, `--audit-bridge`, and `advance` — no phase-read command today, which grounds Fork A's absence-of-primitive reason.
- `issues/<slug>/state.yaml` and `issues/<series>/state.yaml` — the authoritative phase file the fresh read must consult at decision time.
- `issues/stale-state-read.md` — the imported seed report this brief translates.
- `issues/check-verdict-ownership/planning/plan.md` — the sibling issue whose fresh-read-before-write rule lands in lockstep with this one.

## Doc/Code Tensions

- The imported seed says the change is "re-bundled through the `init-issues` payload like other shared lifecycle changes," but `refresh-init-issues-payload.ts` bundles only `.scripts/` files, never skill `SKILL.md` text (`.claude/docs/reference-index.md` line 238). A skill-text-only change is edited directly in both trees; only the Fork-A code-helper alternative would re-bundle. Recorded as Decision Fork B.
- The skills' state-resolution wording says "resolve the current lifecycle phase from `state.yaml` through `issues/.scripts/lifecycle.ts`," implying an executable read path, but `lifecycle.ts`'s CLI exposes no phase-read command (`runCli` supports only `--self-test`, `--audit-bridge`, `advance`). In practice the agent reads `state.yaml` directly and parses it via the lifecycle vocabulary, so "fresh read" means re-issuing that file read this turn. Recorded as Decision Fork A (the CLI helper alternative would make the implied read path real).

## Addendum Log

- 2026-06-01 — Issue created by importing the portable seed report `issues/stale-state-read.md` through `consult-issue` (single-issue path; the seed's `## Recommended Direction` carries no `### Issue Series Breakdown` and recommends standalone). No active worktree exists for this slug, so artifacts are written in the main checkout. Initial planning brief seeded; `planning/claude.md` independent position written. State held at `P-draft`.
