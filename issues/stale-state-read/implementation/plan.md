# Implementation Brief

Issue root: `issues/stale-state-read/`
Imported seed: `issues/stale-state-read.md`
Inherited from: `planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Add a fresh-read mandate to each phase-gated issue-lifecycle skill's state-resolution step so the lifecycle phase is resolved from a live `state.yaml` read at invocation start, before any phase-gated branch, and any in-context phase value is treated as untrusted until re-read.
- **Execution outcome sought:** A stale, replayed `state.yaml` snapshot can no longer drive a phase-gated halt or transition; the gate follows the live file.
- **Why this implementation matters now:** A compacted `check-issue` run halted with "finish implementation first" off a replayed pre-implementation snapshot; the contract permits this because the wording requires only that the phase come from `state.yaml`, not that the read be fresh-at-decision-time.
- **Constraints and exclusions:** No new lifecycle state; no change to the eight phases or transitions; no `state.yaml` schema or `lifecycle.ts` reader/writer change; does not fix the harness replay; no consumer-app remediation. Land in lockstep with `check-verdict-ownership`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning is synthesized and approved. The enforcement-mechanism fork (skill-text vs. `lifecycle.ts` CLI) is resolved to skill-text; the distribution-path correction (direct two-tree edits, no payload re-bundle) is locked. This brief is execution-ready once the issue is moved to `I-ready` on operator approval.

## Implementation Scope

Apply one locked canonical sentence, byte-identical, to the state-resolution step of five phase-gated issue-lifecycle skills, in **both** global skill trees (`~/.claude/skills/<skill>/SKILL.md` and `~/.codex/skills/<skill>/SKILL.md`) — ten edits total. Optionally add one non-gating reinforcement line to `.claude/docs/llm-context.md`, the only edit that lands inside this repo.

Locked canonical sentence (from approved `planning/plan.md` `## Decision`):

```markdown
At the start of every invocation, before any phase-gated branch, re-read the live `state.yaml` in this invocation and treat any phase value already present in context — including prior-turn memory, compaction summaries, or replayed tool results — as untrusted until that fresh read completes; the gate follows the live file.
```

Compose this string once and paste it verbatim at every site so the two trees cannot drift. In every skill the sentence is **appended** after the existing shared lead sentence ("Resolve the current lifecycle phase from `state.yaml` through `issues/.scripts/lifecycle.ts`…"); the differing tails after that lead (e.g. `merge-issue`'s managed-branch clause, `explain-issue`'s investigation-step lead) are permitted identity exceptions and are left untouched.

Target sites (anchors are section headings, the stable locator; the consultants' verified line numbers are noted as a hint and must be re-confirmed against the live file at edit time):

- `consult-issue` — `## Issue Root State`. Single placement; the locked sentence's "before any phase-gated branch" clause already binds the Attach Flow step 13 transition-write, so do **not** add a second copy at step 13.
- `implement-issue` — `## Issue Root State` (consultants verified line 54), before the `I-draft`/`I-synth`/`P-...` halt gates (lines 58–60).
- `check-issue` — `## Issue Root State` (line 59), before the `I-draft`/`I-synth`/`I-ready` "finish implementation work first" halt (line 63) — the exact gate the seed shows misfiring.
- `merge-issue` — `## Canonical Input` (line 61, re-verified this synthesis). **Single site.** Append after the shared lead sentence at line 61, which governs the whole invocation including the `D-merge` confirmation in `## Merge Workflow` step 1 NORMALIZE (line 65). Do **not** also edit line 65, and do **not** restate the "authoritative" claim that line already carries.
- `explain-issue` — `## Investigation Workflow` step 2 (line 110). Append the byte-identical locked sentence; do **not** rewrite step 2's existing lead ("Identify the current issue stage…").

## Non-Goals

- No new lifecycle phase, no change to `allowedTransitions`, no change to module writer signatures.
- No change to the `state.yaml` schema or to `lifecycle.ts` parser/writer/CLI behavior. The `lifecycle.ts` phase-read CLI is rejected for this issue and is to be added only on an explicit operator request for an audited command surface; it is not a co-equal documented option.
- No `refresh-init-issues-payload.ts` re-bundle — that script bundles only `.scripts/` payload and never carries `SKILL.md` text; no `.scripts/` file changes here.
- No edit to `seed-issue` (state-free report, no phase read) or `init-issues` (creates `state.yaml` but has no phase-gated branch). Recorded exempt.
- No attempt to fix the harness context-replay; the skills are made resilient to it.
- No consumer-app / project-local remediation.
- `merge-issue` workflow is not widened: add only the fresh-read/distrust clause at the one `## Canonical Input` site.
- `explain-issue` step 2 lead is not rewritten to match the other skills' "Resolve the current lifecycle phase…" wording — that would be avoidable cross-skill churn.

## Deliverables

- The locked canonical sentence appended, byte-identical, at the five named anchors in `~/.claude/skills/` (five edits).
- The same sentence mirrored at the same anchors in `~/.codex/skills/` (five edits), so each skill's two tree copies differ only by that one identical added line.
- An explicit exempt note for `seed-issue` and `init-issues` with reasons (this brief's `## Non-Goals` plus the regression checklist serve as that record).
- Optionally, one non-gating reinforcement line in `.claude/docs/llm-context.md` "Issue Lifecycle Vocabulary" — the only in-repo change.
- A verified walkthrough: a stale in-context phase no longer drives the `check-issue` "finish implementation first" halt.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This is a prose-append change: one authored string reused at ten sites plus one optional doc line — no new mechanism, no code, no new file.

## Risks

- **Verification blind spot (highest).** The ten skill files are outside this repo's working tree, so a repo `git --no-pager diff` shows only the optional `llm-context.md` line and the issue artifacts — never the skill edits. Verifying the skill edits with repo git diff would falsely read "nothing changed" and pass a no-op run as success. The skill edits must be verified by `rg` for a stable substring of the locked sentence across the ten home-tree `SKILL.md` files (expect exactly ten hits) plus a per-skill `~/.claude/` vs `~/.codex/` comparison. Repo git diff is valid **only** for the optional `llm-context.md` line.
- **Cross-tree drift.** The trees are byte-identical at every target anchor today; the failure mode is introducing a subtly non-identical added line (a stray space, a smart-quote, a reflowed clause) so Claude and Codex users learn different rules. Mitigate by pasting one authored string verbatim and diffing each skill's two copies after the edit.
- **`merge-issue` over-edit.** Placing the clause at both line 61 and line 65, or restating "authoritative," widens the merge workflow beyond the mandate. Keep it to the single `## Canonical Input` site and add only the fresh-read/distrust clause.
- **`explain-issue` lead-sentence churn.** Step 2's existing lead differs from the other skills' "Resolve the current lifecycle phase…". Appending the byte-identical locked sentence is correct; rewriting the lead to match is scope creep.
- **Idempotence.** A re-run must not double-insert the sentence; the `rg` hit-count check (exactly ten) is the guard.
- **Stale-brief execution (now closed by this synthesis).** The prior scaffold ("Pending planning synthesis") would have driven `implement-issue` off a stale phase brief — the precise hazard this issue exists to kill. This rewrite replaces every scaffold section with the concrete execution plan, removing that gate.

## Ordered Execution Structure

Run `implement-issue` only after the issue is at `I-ready`. At `implement-issue` invocation start, re-read the live `issues/stale-state-read/state.yaml` and confirm `I-ready` before any edit — practice the very mandate being shipped.

1. **Compose the line once.** Author the exact added string from the locked canonical sentence in `## Implementation Scope`. Hold it as the single source for all ten pastes.
2. **Re-confirm anchors.** For each of the five skills, open `~/.claude/skills/<skill>/SKILL.md`, locate the named section heading, and identify the existing shared lead sentence to append after. Treat the section heading + lead sentence as the anchor; the cited line numbers are hints only.
3. **Edit the `.claude` tree (five files).**
   - `consult-issue` `## Issue Root State` — append; single placement (no step-13 duplicate).
   - `implement-issue` `## Issue Root State` — append, before the `I-*`/`P-*` halt gates.
   - `check-issue` `## Issue Root State` — append, before the `I-draft`/`I-synth`/`I-ready` halt gate.
   - `merge-issue` `## Canonical Input` — append after the line-61 lead; single site, no line-65 edit, no restated authority claim.
   - `explain-issue` `## Investigation Workflow` step 2 — append the byte-identical sentence; do not rewrite the lead.
4. **Mirror to the `.codex` tree (five files).** Apply the identical added line at the same anchors in `~/.codex/skills/<skill>/SKILL.md`. Each skill's two copies must differ only by the identical added line.
5. **Optional in-repo reinforcement.** If kept, add one non-gating line to `.claude/docs/llm-context.md` "Issue Lifecycle Vocabulary" stating the authoritative `state.yaml` value is read fresh at decision time and any in-context copy is untrusted until re-read — reinforcement only, after the skill edits. This is the only in-repo edit.
6. **Verify** per `## Regression Checklist`.
7. **Land in lockstep** with `check-verdict-ownership`, sharing the "re-read the live file, distrust the snapshot" wording.

## Review Addendum

QA reviewer pass for `implement-issue` completed on 2026-06-02. No implementation findings; the verified checklist below is current for the ten out-of-repo skill edits.

### Review - Claude

- Last review date: 2026-06-02
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review of the ten out-of-repo skill edits found no required fixes. The full locked sentence is byte-identical across both trees and matches the approved canonical text; merge-issue is single-site with NORMALIZE intact, explain-issue's step-2 lead is unchanged, and seed-issue/init-issues are exempt.

#### Fix Checklist

- [x] No required fixes from Claude review.

### Review - Codex

- Last review date: 2026-06-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Contract review found no required fixes. The ten out-of-repo skill edits match the implementation plan and the issue remains `C-ready`.

#### Fix Checklist

- [x] No required fixes from Codex review.

## Regression Checklist

Edit completeness:

- [x] Exactly ten skill-file edits: five anchors × two trees.
- [x] `rg` a stable substring of the locked sentence across the ten home-tree `SKILL.md` files → exactly ten hits (also the idempotence / no-double-insert guard).
- [x] For each skill, diff its `~/.claude/` and `~/.codex/` copies → only the identical added line differs from the pre-edit state.
- [x] `merge-issue` edited at `## Canonical Input` only; line 65 NORMALIZE sentence unchanged; "authoritative" claim not restated.
- [x] `consult-issue` has a single placement; no second copy at Attach Flow step 13.
- [x] `explain-issue` step 2 lead sentence unchanged; only the locked sentence appended.

Exemptions and non-changes:

- [x] `seed-issue` and `init-issues` untouched in both trees.
- [x] `issues/.scripts/lifecycle.ts` unchanged; `.claude/workflow/scripts/refresh-init-issues-payload.ts` not run.
- [x] Repo `git --no-pager diff` shows only the optional `llm-context.md` line plus issue artifacts — and is **not** treated as evidence the skill edits landed (they are out of repo by design).

Behavioral:

- [x] Walkthrough fixture: a replayed `I-ready` snapshot in context with a live `C-ready` on disk → the skill's first action is a fresh `state.yaml` read and the `check-issue` "finish implementation first" halt does not fire.
- [x] Passing-state flows are behaviorally unchanged — the mandate adds a read, it does not alter any transition.

## Rollout Notes

The behavior-bearing change lands entirely outside this repository, in the two home skill trees. The repo working tree sees at most the optional `llm-context.md` line, so repo-level review/CI cannot attest the skill edits — the `rg`-ten-hits + per-skill cross-tree diff is the acceptance gate. Land together with `check-verdict-ownership` so the shared "re-read the live file, distrust the snapshot" wording ships consistently across the gate-read (this issue) and verdict-write (sibling) moments.

## Done Means

All five issue-lifecycle skills encode, byte-identically in both trees, a fresh-read-at-decision-time mandate that distrusts any in-context phase value; `seed-issue` and `init-issues` are recorded exempt; `lifecycle.ts` and the payload bundler are untouched; the `rg`-ten-hits and per-skill cross-tree diffs pass; the stale-snapshot walkthrough shows the `check-issue` halt no longer misfiring; and the change lands in lockstep with `check-verdict-ownership`.

## Framework Anchors

### Skills

- `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md` — `## Issue Root State` (line 59) and the `I-draft`/`I-synth`/`I-ready` halt gate (line 63), the surface whose stale-snapshot read misfired in the seed's evidence.
- `~/.claude/skills/implement-issue/SKILL.md` and `~/.codex/skills/implement-issue/SKILL.md` — `## Issue Root State` (line 54) and the `I-draft`/`I-synth`/`P-...` halt gates (lines 58–60).
- `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` — `## Canonical Input` (line 61, re-verified this synthesis) and the `D-merge` confirmation in `## Merge Workflow` step 1 NORMALIZE (line 65); already says "authoritative" but not "fresh."
- `~/.claude/skills/explain-issue/SKILL.md` and `~/.codex/skills/explain-issue/SKILL.md` — `## Investigation Workflow` step 2 (line 110) phase-flavor read.
- `~/.claude/skills/consult-issue/SKILL.md` and `~/.codex/skills/consult-issue/SKILL.md` — `## Issue Root State` and Attach Flow step 13 phase transitions.
- `~/.claude/skills/seed-issue/SKILL.md` (line 71) and `~/.claude/skills/init-issues/SKILL.md` — recorded exempt: state-free report / no phase-gated branch.

### Documentation

- `.claude/docs/llm-context.md` — "Issue Lifecycle Vocabulary": the lifecycle phase is the authoritative value in `state.yaml`; grounds the "authoritative ⇒ read fresh at decision time" argument and the optional reinforcement line.

### Workflow

- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — the init-issues payload bundler; refreshes only `.scripts/` files and verifies byte identity, grounding the no-re-bundle decision.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — `parseIssueState` / `writeIssuePhase` / `transitionSeriesLeaf` / `runCli`; the CLI exposes only `--self-test`, `--audit-bridge`, and `advance` — no phase-read command, which grounds the rejected-CLI absence-of-primitive reason.
- `issues/<slug>/state.yaml` and `issues/<series>/state.yaml` — the authoritative phase file the fresh read must consult at decision time.
- `issues/check-verdict-ownership/planning/plan.md` — the sibling issue whose fresh-read-before-write rule lands in lockstep with this one.

## Doc/Code Tensions

- The approved `planning/plan.md` `## Decision` names `merge-issue` section `## Canonical Input` but describes grafting onto "the existing 'confirm the authoritative lifecycle phase is `D-merge`' sentence," which actually lives in `## Merge Workflow` step 1 NORMALIZE (line 65), not in `## Canonical Input` (line 61). Re-verified the live file this synthesis: the line-61 `## Canonical Input` sentence is the merge-skill analog of the other four skills' state-resolution lead and precedes the line-65 confirmation. Resolved to a single append at line 61 — faithful to the named section, consistent with "do not restate the authority claim," and byte-aligned with the other four skills. No line-65 edit.
- The skills' state-resolution wording says "resolve the current lifecycle phase from `state.yaml` through `issues/.scripts/lifecycle.ts`," implying an executable read path, but `lifecycle.ts`'s CLI exposes no phase-read command. In practice the agent reads `state.yaml` directly and parses it via the lifecycle vocabulary, so the mandate's "re-read the live `state.yaml` in this invocation" means re-issuing that file read this turn, not invoking a CLI. Carried forward from planning; no new action.

## Addendum Log

- 2026-06-01 — Implementation brief scaffolded during issue import from `issues/stale-state-read.md`. To be populated after planning synthesis and approval.
- 2026-06-02 — Implementation synthesis written from both independent positions and both rebuttal addendums. Re-read `state.yaml` fresh this turn (`I-synth`) and re-verified `merge-issue` `## Canonical Input` (line 61) vs. the NORMALIZE `D-merge` sentence (line 65) against the live file. Replaced every "Pending planning synthesis" scaffold section with the concrete ten-edit execution brief. Both consultants converged on the execution shape; the only micro-fork (`merge-issue` placement) is resolved to the single `## Canonical Input` site, and the out-of-repo verification correction (`rg`-ten-hits + per-skill cross-tree diff, not repo git diff) is locked. No evidence-open fork remains; the brief is execution-ready on operator approval to advance to `I-ready`.
- 2026-06-02 — Operator approved the implementation plan. Re-read `state.yaml` fresh this turn (`I-synth`) before the gate, then advanced `I-synth → I-ready` via `writeIssuePhase` (slug/created preserved, no write drift). Execution is now the active phase; run `implement-issue` to apply the ten skill edits.
- 2026-06-02 - Review - Codex / GPT-5 Codex: Re-read live `state.yaml` (`C-ready`) and `plan.md` before writing this subsection. Contract review found no required fixes; merge readiness is `merge-ready, awaiting operator approval`, with no phase transition applied.
- 2026-06-02 - Review - Claude / Claude Opus 4.8 (claude-opus-4-8): Re-read live `state.yaml` (`C-ready`, not the pre-compaction `I-ready` held in context — the fresh read won, exactly the mandate this issue ships) and `plan.md` before writing. Verified ten byte-identical edits via a full-sentence scan (10 hits, both trees, matching canonical line 23), merge-issue single-site at `## Canonical Input` with the NORMALIZE sentence intact, explain-issue step-2 lead unchanged, consult-issue single placement with no Attach Flow duplicate, and seed-issue/init-issues exempt. No required fixes; composition over both present reviewer subsections is merge-ready, awaiting operator approval; no phase transition applied.
- 2026-06-02 - Review - Codex / GPT-5 Codex: Re-read live `state.yaml` (`C-ready`) and `plan.md` before this re-check log entry. Contract re-check found no required fixes; merge readiness remains `merge-ready, awaiting operator approval`, with no phase transition applied.
