# Position

This is execution of an already-decided plan, so the independent implementation position is about *how* to land the locked sentence cleanly, not *whether* to. The approved planning decision is settled: a skill-text fresh-read mandate, one locked canonical sentence applied byte-identically to the state-resolution step of five phase-gated skills in both global trees, no `lifecycle.ts` CLI, direct two-tree distribution, `seed-issue`/`init-issues` exempt, optional non-gating doc reinforcement, lockstep with `check-verdict-ownership` (`issues/stale-state-read/planning/plan.md`). I take that as fixed and do not reopen it.

The execution reality that most shapes this position is *where the edit targets actually live*. The five skills exist only in the two home trees `~/.claude/skills/<skill>/SKILL.md` and `~/.codex/skills/<skill>/SKILL.md`; this repo carries no in-tree copy of any of them, and the lifecycle phase the mandate protects is defined as the authoritative `state.yaml` value, not a path or cached snapshot (`.claude/docs/llm-context.md`). I verified the two trees are currently byte-identical at every target anchor, so this is a clean mirror-edit across ten files, not a drift reconciliation (`~/.claude/skills/check-issue/SKILL.md`, `~/.codex/skills/check-issue/SKILL.md`).

The one concrete blocker before execution: `implementation/plan.md` is still the import scaffold — every section past the inherited intent reads "Pending planning synthesis" (`issues/stale-state-read/implementation/plan.md`). It must be rewritten from the approved planning decision by the implementation synthesis pass before anyone runs `implement-issue`, or execution would drive off a stale brief — the exact failure shape this issue exists to kill.

# Recommended Direction

Land the change as ten byte-aligned skill edits plus one optional in-repo doc line, in this order.

**1. Compose the added line once, paste it identically.** The locked sentence from `## Decision` is appended as a new sentence to each skill's existing state-resolution paragraph; the pre-existing differing tails (e.g. `merge-issue`'s branch/worktree clause, `explain-issue`'s "Identify the current issue stage" lead) are the permitted identity exceptions and are left untouched. Author the exact added string once and reuse it verbatim so the two trees cannot drift.

**2. Per-skill anchors (verified against the live files this turn):**

- `check-issue` — append at `## Issue Root State` (`~/.claude/skills/check-issue/SKILL.md` line 59), so the fresh read precedes the `I-draft`/`I-synth`/`I-ready` "finish implementation work first" halt at line 63 — the exact gate the seed shows misfiring.
- `implement-issue` — append at `## Issue Root State` (line 54), before the `I-draft`/`I-synth`/`P-...` halt gates at lines 58–60 (`~/.claude/skills/implement-issue/SKILL.md`).
- `consult-issue` — append at `## Issue Root State`. The locked sentence's "before any phase-gated branch" clause already binds the Attach Flow step 13 transition-write, so a single placement covers it; do not add a second copy at step 13 (`~/.claude/skills/consult-issue/SKILL.md`).
- `explain-issue` — append the full mandate at `## Investigation Workflow` step 2 (`~/.claude/skills/explain-issue/SKILL.md` line 110). The added sentence is byte-identical to the other four even though step 2's existing lead sentence differs; append, do not rewrite the lead.
- `merge-issue` — append at `## Canonical Input` (`~/.claude/skills/merge-issue/SKILL.md` line 61). See the placement note below.

**3. merge-issue placement (the one real execution micro-fork).** The approved decision names section `## Canonical Input` but describes grafting onto "the existing 'confirm the authoritative lifecycle phase is `D-merge`' sentence," which actually lives in `## Merge Workflow` step 1 NORMALIZE (line 65), not in `## Canonical Input` (line 61). I recommend a single placement at `## Canonical Input` line 61 — the merge-skill analog of the other four skills' `## Issue Root State` sentence — because that sentence governs the whole invocation including the line-65 `D-merge` confirmation, it keeps merge byte-aligned with the other four, and it avoids restating the authority claim the decision says not to restate. I do **not** recommend also editing line 65; a second insertion would duplicate the rule and is the over-edit risk Codex's own brief flags. If synthesis prefers literal adherence to "graft onto the D-merge sentence," that is the line-65 alternative — but it should be one site, not both.

**4. Mirror to the Codex tree.** Apply the identical added line to the five `~/.codex/skills/<skill>/SKILL.md` files at the same anchors. They match the `.claude` tree byte-for-byte today, so the post-edit cross-tree diff for each skill must show the identical added line and nothing else.

**5. Optional in-repo reinforcement.** If kept, add one non-gating line to `.claude/docs/llm-context.md` "Issue Lifecycle Vocabulary" (line 112 region) stating the authoritative `state.yaml` value is read fresh at decision time and any in-context copy is untrusted until re-read — reinforcement of the contract's definitional home, never a substitute for the skill edits (`.claude/docs/llm-context.md`). This is the **only** edit that lands inside this repo.

**6. Verify, then land in lockstep** with `check-verdict-ownership` (`issues/check-verdict-ownership/planning/plan.md`).

# Risks

- **Verification blind spot (highest).** The ten skill files are outside this repo's working tree, so a repo `git --no-pager diff` will show *only* the optional `llm-context.md` line and the issue artifacts — never the skill edits. Verifying the skill edits with repo git diff would falsely read as "nothing changed." The skill edits must be verified with `rg` for a stable substring of the locked sentence across the ten home-tree `SKILL.md` files (expect ten hits), plus a per-skill cross-tree comparison.
- **Cross-tree drift.** The trees are identical today; the failure mode is introducing a subtly non-identical added line (a stray space, a smart-quote, a reflowed clause) so Claude and Codex users learn different rules. Mitigate by pasting one authored string verbatim and diffing each skill's two copies after the edit.
- **merge-issue over-edit.** Placing the clause at both line 61 and line 65, or restating "authoritative," widens the merge workflow beyond the mandate. Keep it to the single `## Canonical Input` site and add only the fresh-read/distrust clause.
- **explain-issue lead-sentence churn.** Step 2's existing wording ("Identify the current issue stage…") differs from the other skills' "Resolve the current lifecycle phase…". Appending the byte-identical locked sentence is correct; rewriting the lead to match the others would be scope creep and avoidable cross-skill churn.
- **Executing on the stale brief.** `implementation/plan.md` is still the "Pending planning synthesis" scaffold; running `implement-issue` before the synthesis rewrite would execute off a stale phase brief — the precise hazard this issue addresses. Gate execution on the rewrite.
- **Idempotence.** A re-run of the edit must not double-insert the sentence; the `rg` hit-count check (exactly ten) is the guard.

# Simpler Alternative

Drop the optional `.claude/docs/llm-context.md` reinforcement line and ship only the ten skill edits. The phase-gated behavior is decided entirely in the invoked skill text, so the ten edits satisfy every acceptance criterion on their own; the doc line is cheap reinforcement, not load-bearing (`.claude/docs/llm-context.md`). I lean toward keeping the doc line because it costs one sentence at the contract's definitional home and is the only piece that lands in this repo, but omitting it is a fully valid, leaner execution. This is the only simplification available — the heavier `lifecycle.ts` CLI path is already rejected by the approved decision and is not reopened here.

# Checklist

Pre-execution:

- [ ] Implementation synthesis rewrites `implementation/plan.md` from the approved `planning/plan.md`, replacing every "Pending planning synthesis" section with the concrete execution brief.
- [ ] At `implement-issue` invocation start, re-read live `issues/stale-state-read/state.yaml` and confirm `I-ready` before any edit (practice the very mandate being shipped).

Edit (ten files, both trees):

- [ ] Author the exact added line once from the locked canonical sentence in `## Decision`.
- [ ] `check-issue` `## Issue Root State` (line 59) — `~/.claude/` and `~/.codex/`.
- [ ] `implement-issue` `## Issue Root State` (line 54) — both trees.
- [ ] `consult-issue` `## Issue Root State` (single placement; "before any phase-gated branch" covers Attach Flow step 13) — both trees.
- [ ] `explain-issue` `## Investigation Workflow` step 2 (line 110; append, do not rewrite the lead) — both trees.
- [ ] `merge-issue` `## Canonical Input` (line 61; single site, no line-65 duplicate, no restated authority claim) — both trees.
- [ ] Leave `seed-issue` and `init-issues` untouched in both trees (exempt: state-free report / no phase-gated branch).
- [ ] Do not edit `issues/.scripts/lifecycle.ts`; do not run `.claude/workflow/scripts/refresh-init-issues-payload.ts` (no `.scripts/` file changes).

Optional in-repo:

- [ ] Add one non-gating reinforcement line to `.claude/docs/llm-context.md` "Issue Lifecycle Vocabulary".

Verify:

- [ ] `rg` a stable substring of the locked sentence across the ten home-tree `SKILL.md` files → exactly ten hits.
- [ ] For each skill, diff its `~/.claude/` and `~/.codex/` copies → only the identical added line differs from the pre-edit state.
- [ ] Repo `git --no-pager diff` shows only the optional `llm-context.md` line plus issue artifacts (skill edits are outside the repo by design).
- [ ] Walkthrough fixture: replayed `I-ready` snapshot in context, live `C-ready` on disk → the skill's first action is a fresh `state.yaml` read and the `check-issue` "finish implementation first" halt does not fire.
- [ ] Confirm passing-state flows are behaviorally unchanged (the mandate adds a read; it does not alter any transition).

Coordinate:

- [ ] Land in lockstep with `check-verdict-ownership`, sharing the "re-read the live file, distrust the snapshot" wording.

## Rebuttal Addendum

This responds to Codex's independent implementation position only, not to any Codex rebuttal.

**Net: the two positions converge on the execution shape.** Read independently against the approved `planning/plan.md` decision and the same live target surfaces, Codex and I land on the same patch: one locked fresh-read sentence on the five skills' state-resolution step in both trees, no `lifecycle.ts` phase-read CLI, no `refresh-init-issues-payload.ts` re-bundle, `seed-issue`/`init-issues` untouched, and the optional `.claude/docs/llm-context.md` line as reinforcement only, after the skill edits. That is two reads of the same decision reaching the same execution, not authorship agreement. Three points where I hold or sharpen against Codex's independent position follow, severity-ordered.

1. **Verification gap (highest) — repo `git --no-pager diff` cannot see the behavior-bearing edits.** Codex's independent checklist verifies with "`git --no-pager diff` that only the scoped skill files and optional docs line changed." That step is unsound for the skill files: the five targets exist only in `~/.claude/skills/<skill>/SKILL.md` and `~/.codex/skills/<skill>/SKILL.md`, outside this repo's working tree — I re-confirmed this turn that the repo carries no in-tree copy of any of the five (`check-issue`, `implement-issue`, `merge-issue`, `explain-issue`, `consult-issue`). A repo `git diff` therefore shows none of the ten skill edits and would falsely read "scoped skill files unchanged," passing a no-op run as success. Repo `git diff` is valid only for the optional `llm-context.md` line. The ten skill edits must instead be verified by `rg` of a stable substring of the locked sentence across the ten home-tree `SKILL.md` files (expect exactly ten hits) plus a per-skill `~/.claude/` vs `~/.codex/` comparison. This is the single correction that decides whether the implementation can be verified at all.

2. **merge-issue placement — resolve Codex's "`## Canonical Input` / NORMALIZE" to a single site.** Codex's independent recommendation grafts the mandate "into `## Canonical Input` / NORMALIZE," naming both surfaces. That phrasing is ambiguous on whether the edit lands at one site or two, and the two-site reading collides with Codex's own independent Risk that `merge-issue` "is the easiest place to over-edit." I hold my independent single-site resolution: one placement at `## Canonical Input` (line 61), which governs the whole invocation including the `D-merge` confirmation in step 1 NORMALIZE (line 65), keeps `merge-issue` byte-aligned with the other four skills' `## Issue Root State` sentence, and adds only the fresh-read/distrust clause without restating the authority claim. Not both sites — a second insertion at line 65 is the exact over-edit Codex's own risk names (`~/.claude/skills/merge-issue/SKILL.md`).

3. **Stale `implementation/plan.md` — agree it must be rewritten, but record it as a hard pre-execution gate.** Codex frames the scaffolded plan as "a plan-artifact freshness problem, not a blocker for this independent position." Correct that it does not block writing the position — but the brief is the executor's contract, and running `implement-issue` against a "Pending planning synthesis" body is the precise failure mode this issue exists to kill. Codex's own synthesis checklist does gate it (rewrite first, remove the scaffold); I only sharpen the framing: the rewrite is a blocking precondition on execution, kept explicit so no one drives `implement-issue` off the stale brief.

Converged with no daylight: doc-line ordering (Codex's independent Risk that editing `llm-context.md` before the skills is a "doc-only comfort patch" matches my sequencing — optional, after the skill edits, never a substitute); the rejected CLI and rejected payload re-bundle; and the `seed-issue`/`init-issues` exemptions. After these moves, no execution fork remains beyond the single `merge-issue` placement call, which synthesis should lock to the one `## Canonical Input` site.

## Addendum Log

- 2026-06-01 — Placeholder consultant file created during issue import from `issues/stale-state-read.md`. Independent position and rebuttal pending implementation phase.
- 2026-06-01 — Claude independent implementation position written from the approved `planning/plan.md` decision and a live scan of the ten target `SKILL.md` files across both home trees. Verified the two trees are byte-identical at every anchor, that the repo carries no in-tree copy of these skills, and re-read `.claude/docs/llm-context.md` to ground the authoritative-phase contract. Did not read Codex's rebuttal; the owned rebuttal addendum remains pending.
- 2026-06-01 — Claude implementation rebuttal written against Codex's independent implementation position only (read `implementation/plan.md`, sibling `planning/plan.md`, `implementation/claude.md`, and Codex's independent position in `implementation/codex.md`; did not read or answer Codex's rebuttal addendum). Re-confirmed this turn that the repo holds no in-tree copy of the five target skills. Held the single-site `merge-issue` placement and corrected Codex's independent `git --no-pager diff` verification step (blind to the out-of-repo skill edits) to `rg`-across-ten-files plus per-skill cross-tree diff; converged on everything else. Both implementation consultant files now carry substantive independent positions plus rebuttal addendums.
