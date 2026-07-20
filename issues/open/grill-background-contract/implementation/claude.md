# Position

The planning decision is settled and I do not reopen it. Executing it against the live files surfaced two facts the planning phase never had to confront, and both change how the edit should be performed rather than what the edit says.

**Finding 1 — none of the three agent homes is under version control.** `git rev-parse` fails in `~/.claude`, `~/.codex`, and `~/.pi` alike (searched surfaces: those three directory roots; grounded absence). This matters more than it sounds. Every other issue in this lifecycle edits repo files, so `implement-issue` gets its safety net for free: a worktree, a branch, a checkpoint commit, and `git checkout` as rollback. This issue edits six files that no VCS covers. If a paste lands in the wrong section of the `.pi` copy, there is no `git diff` to reveal it and no revert to undo it. Backup-before-edit is not a nicety here; it is the only rollback that exists.

**Finding 2 — a `###` heading inserted after `**What the gate does.**` would silently re-parent four paragraphs.** `consult-issue`'s `## Planning Grill Gate` runs from line 207 to line 230 and structures its interior with bold lead-ins, not headings: `**When the gate fires.**`, `**Trigger position.**`, `**What the gate does.**`, `**Authorized `plan.md` edit lane during the grill.**`, `**Termination.**`, `**Mid-grill operator short-circuit.**`, `**Exit.**`, `**Scope of application.**` (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`). A `###` heading dropped after the `**What the gate does.**` paragraph would put the four paragraphs that follow it — the authorized edit lane, termination, short-circuit, exit, and scope-of-application rules — structurally *underneath* the Question Authoring Standard. Any future reader or tool that resolves "what does the Question Authoring Standard cover" by heading scope would read the gate's termination and exit mechanics as part of the standard. That is the exact opposite of the preservation closer's promise, and it happens without changing one character of the existing text.

`seed-issue` has no such problem: its gate already uses `###` siblings (`### Gate scope`, `### Gate behavior`, `### Auto Mode interaction`, `### Capture format`, `### Forbidden-pattern guard`), so a new `###` sits cleanly among peers (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`).

The planning brief's checklist says "immediately after the `**What the gate does.**` paragraph" for `consult-issue` and "immediately after `### Gate behavior`" for `seed-issue`. The first of those is unsafe as written. The fix is small and preserves everything planning locked.

# Recommended Direction

1. **Append the standard as the final subsection of each gate section, in both skills.** In `consult-issue`, after `**Scope of application.**` (ending line 230, immediately before `## Start Gate`). In `seed-issue`, after `### Forbidden-pattern guard` (ending line 143, immediately before `## Report Structure`). This is structurally safe in both — no existing paragraph falls under the new heading — and it is *symmetric*: the block occupies the identical relative position (last subsection of the gate) in both skills, which is easier to verify and easier to keep in lockstep than two different relative anchors. Planning locked the block's wording and its adjacency to the blanket sentence; it did not lock the block's ordinal position inside the section, and the acceptance criteria only require that both gate sections carry the identical standard.

2. **Fix the emission order inside the unit.** Planning specifies the blanket sentence "immediately after the block" and the lockstep sentence "beside the block" without ordering them relative to each other. Lock it: heading, four rules, preservation closer, blanket sentence, lockstep sentence. Emitting the lockstep sentence last keeps the reader's path natural (what the rules are → what they govern → that the two copies must match) and makes the paste unit a single contiguous run of text with no interleaving decisions at paste time.

3. **Back up all six files before the first edit.** Copy each to a timestamped sibling outside the skill directories, verify the six backups by hash, and only then edit. Delete the backups only after verification passes. Without version control this is the entire rollback story.

4. **Edit in dependency order, then copy — never hand-edit the mirror targets.** `seed-issue`: edit `~/.claude/skills/seed-issue/SKILL.md`, then `cp` it verbatim over the `.codex` and `.pi/agent` copies. `consult-issue`: edit `~/.claude/skills/consult-issue/SKILL.md` and `~/.codex/skills/consult-issue/SKILL.md` separately (they legitimately differ), then `cp` the `.codex` copy verbatim over `~/.pi/agent/skills/consult-issue/SKILL.md`. Copying rather than re-editing is what makes the byte-identity claims true by construction instead of by luck, and it removes four of the six chances for the paste drift the planning risk section flagged.

5. **Give `seed-issue`'s new mirror sentence a home in `## Output Contract`.** That section (line 66) is `seed-issue`'s structural analog of `consult-issue`'s `## Canonical File Model`, which is where the existing mirror sentence lives (line 73). Using the analogous section keeps the two skills' document shapes parallel and avoids inventing a new placement convention (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Output Contract`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Canonical File Model`).

6. **Verify by hash and by classified diff, in that order.** `md5sum` the three `seed-issue` copies (three identical sums) and the `.codex`/`.pi` `consult-issue` pair (two identical sums). Then `diff` `.claude` against `.codex` for `consult-issue` and classify every hunk into exactly the two permitted adaptation classes — Claude<->Codex role tokens and `AskUserQuestion`<->`request_user_input`. Any third hunk class is a defect. Finally extract the six standard blocks by heading and hash those six extractions.

7. **Do not use a worktree for this issue.** The `## Active Worktree Rule` reserves worktrees for repo code edits; every target file here is outside the repo, so a worktree would add ceremony and isolate nothing (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Active Worktree Rule`).

# Risks

- **No rollback without the backup step.** Severity: highest. Three unversioned homes, six files, manual pastes. Mitigation: recommendation 3, and treat backup verification as a gate, not a step.
- **Self-modification mid-flight.** This issue edits `consult-issue/SKILL.md` while a `consult-issue` invocation is what will execute the edit. A malformed edit could corrupt the skill that runs the remaining lifecycle passes (implementation rebuttal, synthesis, check). Mitigation: the backups in recommendation 3, plus running the verification pass in the same turn as the edit rather than deferring it to `check-issue`. Note that SKILL.md is read at invocation time, so the running pass is unaffected — the blast radius is the *next* invocation, which is precisely when the operator would be least able to recover.
- **Windows case-insensitive filesystem.** `claude.md` and `CLAUDE.md` resolve to the same file on this platform, and the `.pi` home is at `~/.pi/agent/skills/`, not `~/.pi/skills/`. Path typos will silently hit the wrong target or a nonexistent one rather than erroring loudly. Mitigation: verify each target path resolves before writing, and confirm the `.pi` copy's post-edit hash actually changed.
- **`check-issue` cannot see this work.** The reviewer's normal evidence is the repo diff, and there will be none — the repo diff for this issue contains only issue artifacts. Mitigation: the implementation plan must record the six absolute paths and their pre/post hashes so the check phase has something to verify against. This is a genuine gap in how the lifecycle handles out-of-repo work; naming it in the brief is the cheapest fix.
- **Approved-but-known text gap.** The merged rule 1 dropped the seed's "no presumed knowledge of prior sessions or framework internals" clause, and the operator approved without restoring it (`issues/open/grill-background-contract/planning/plan.md` — `## Addendum Log`). Implementation writes the approved text. Flagging only: the zero-cost moment to reverse this is before the first paste, because afterward it becomes a six-file re-edit.

# Simpler Alternative

Edit the `.claude` copies only and let the `.codex`/`.pi` copies drift until someone notices. Rejected: the whole point of the issue is that a content-quality gap replicated across copies is inherited by every future issue in every repo using the lifecycle, and the mirror repair is an explicit acceptance criterion. Partial application would leave the newly-written mirror sentence factually false the moment it is written, which is worse than the stale sentence it replaces.

# Checklist

**Stage 0 — backup gate (blocking)**

- [ ] Copy all six SKILL.md files to a backup location outside the three skill trees.
- [ ] Record pre-edit `md5sum` for all six; store in the implementation brief.
- [ ] Confirm each backup's hash matches its source before any edit proceeds.

**Stage 1 — author the paste unit once**

- [ ] Write the contiguous unit exactly once: `### Question Authoring Standard` heading, four rules, preservation closer, blanket sentence, lockstep sentence.
- [ ] Confirm the unit contains no tool name, no consultant role name, and no repo-relative path — these are what let it be byte-identical in all six files.
- [ ] Confirm rule 3 avoids the bare phrase "consequence surface", already used in `consult-issue`'s gate to mean the five fuzz categories.

**Stage 2 — `seed-issue`**

- [ ] Append the unit to `~/.claude/skills/seed-issue/SKILL.md` after `### Forbidden-pattern guard`, before `## Report Structure`.
- [ ] Add the three-home mirror sentence to `## Output Contract`.
- [ ] `cp` the edited file over `~/.codex/skills/seed-issue/SKILL.md` and `~/.pi/agent/skills/seed-issue/SKILL.md`.

**Stage 3 — `consult-issue`**

- [ ] Append the identical unit to `~/.claude/skills/consult-issue/SKILL.md` after `**Scope of application.**`, before `## Start Gate`.
- [ ] Rewrite the mirror sentence in `## Canonical File Model`: three homes; `.codex` and `.pi` byte-identical; `.claude` differs only by Claude<->Codex role swaps and the `AskUserQuestion`/`request_user_input` swap.
- [ ] Apply both edits to `~/.codex/skills/consult-issue/SKILL.md`, preserving that copy's role and tool-name adaptations.
- [ ] `cp` the `.codex` copy over `~/.pi/agent/skills/consult-issue/SKILL.md`.
- [ ] Confirm no gate text was deleted — the edit is append-only inside both gate sections.

**Stage 4 — verification**

- [ ] `md5sum` the three `seed-issue` copies: all three identical.
- [ ] `md5sum` the `.codex` and `.pi` `consult-issue` copies: identical.
- [ ] `diff` `.claude` vs `.codex` `consult-issue`; classify every hunk as role-token or tool-name. Zero unclassified hunks.
- [ ] Extract the six standard blocks by heading; hash all six; all identical.
- [ ] `grep -c` per file: exactly one standard heading, exactly one blanket sentence, exactly one lockstep sentence.
- [ ] Confirm the recommended-first clause still present in all three `consult-issue` gate paragraphs (nothing deleted).
- [ ] Confirm `### Forbidden-pattern guard` byte-unchanged in all three `seed-issue` copies.
- [ ] Record post-edit hashes for all six in the implementation brief for the check phase.

**Stage 5 — cleanup**

- [ ] Delete the six backups only after every Stage 4 item passes.

# Preservation Constraints

- Gate firing conditions, trigger position, batching mechanics, option counts, free-text escape, authorized edit lane, termination, short-circuit, exit, scope-of-application, Auto-Mode interaction, capture format, and the forbidden-pattern guard: byte-unchanged in every copy.
- No repository-local TypeScript, hook, schema, config, or non-lifecycle skill changes.
- No new file, folder, script, or validator anywhere.

## Rebuttal Addendum

Codex and I converged on more than we diverged on. We independently reached the same two-lane replication shape — edit one `seed-issue` copy and `cp` it to the other two; edit `.codex` `consult-issue`, `cp` to `.pi`, patch `.claude` separately — and the same reasoning for it: copying makes byte-identity true by construction, and copying Codex-owned role text into `.claude` would corrupt the Claude copy. We also both landed on paste-the-unit-once as the anti-drift control and on hash/extraction/classified-diff as the verification triad. That is real agreement reached without contact, and it should be read as evidence the shape is right.

Three things I want to press on, one I concede, and one grounding correction I accept.

**1. Codex's `consult-issue` insertion point is structurally unsafe.** Its recommendation 5 places the unit "after the existing `**What the gate does.**` paragraph and before the authorized-edit paragraph." I do not think Codex could have seen the problem from the planning brief, because the brief specifies the same anchor — this is the brief's defect, inherited. But `## Planning Grill Gate` structures its interior with bold lead-ins, not headings (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`). A `###` heading dropped mid-section re-parents every bold paragraph after it — authorized edit lane, termination, short-circuit, exit, scope of application — underneath the Question Authoring Standard. Codex's own third risk is "mechanics drift," and its stated preservation surfaces include exactly those paragraphs. The nesting hazard *is* mechanics drift, arriving through document structure instead of through edited words. Codex's risk analysis argues against Codex's insertion point; it just never got to look at the heading map. Appending the unit as the gate's final subsection avoids it with no cost to anything either of us locked.

**2. Pre-edit hashes are detection, not rollback.** Codex's first checklist item is "capture pre-edit hashes for all six global files," and its checklist has no backup step. Hashes will tell you a file changed in a way you did not intend. They will not give you the prior bytes back. None of `~/.claude`, `~/.codex`, or `~/.pi` is under version control (searched surfaces: those three directory roots; grounded absence), so there is no `git checkout` behind the hash check the way there is on every other issue in this lifecycle. This is the one place I think Codex's plan has a genuine hole rather than a difference of taste: it can prove damage occurred and cannot undo it. Backups are cheap, this is a six-file text edit, and the failure mode is corrupting the skill that runs the rest of the lifecycle.

**3. Codex under-weights the self-modification hazard.** Neither its risk list nor its checklist mentions that this issue edits `consult-issue/SKILL.md` while `consult-issue` is the skill executing the edit. The running pass is safe — SKILL.md is read at invocation — but a malformed edit lands on the *next* invocation, which is the implementation synthesis or the check pass. That is the moment the operator has the least ability to recover, and it argues for verifying in the same turn as the edit rather than deferring verification to `check-issue`.

**Conceded: `seed-issue`'s mirror sentence.** I put it in `## Output Contract` by analogy to where `consult-issue` keeps its own (`## Canonical File Model`). Codex argues for the top-level execution declaration on the grounds that a three-home byte-identity claim governs the whole skill, not one section. Codex is right and my argument was the weaker one — structural parallelism between two documents is a nicety; placing a skill-wide claim where it visibly scopes to the skill is a correctness property. `## What This Skill Does` (line 46) is the right home (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md`). I withdraw the `## Output Contract` placement.

**Not conceded, but downgraded: `seed-issue`'s insertion point.** Codex places the unit between `### Gate behavior` and `### Auto Mode interaction`. That gate already uses `###` siblings, so unlike `consult-issue` there is no nesting hazard and Codex's anchor is safe. My argument for appending after `### Forbidden-pattern guard` was symmetry — identical relative position in both skills is easier to verify and keep in lockstep. That is a real but minor benefit, and it only survives if the `consult-issue` block moves to the end, which is what point 1 argues for on independent grounds. Treat this as a tiebreak for synthesis to settle, not a defect in Codex's plan.

**Grounding correction I accept.** Codex checked `.claude/docs/reference-index.md` and found no entry for either global lifecycle skill; I did not consult that surface. I confirmed it live — the file exists and contains zero references to `seed-issue` or `consult-issue` (`.claude/docs/reference-index.md`). Codex's conclusion follows: the index cannot serve as a replication registry, and the six live global files are the only authoritative surfaces. This strengthens my "`check-issue` cannot see this work" risk, since there is no repository-local registry the reviewer could check against either.

## Addendum Log

- 2026-07-20: Scaffold created from seed import.
- 2026-07-20: Independent implementation position written against the approved planning synthesis. Two live findings drove it: no version control on any of the three agent homes, and a heading-nesting hazard in `consult-issue`'s bold-lead-in gate section that makes the planning checklist's stated insertion point unsafe as written.
- 2026-07-20: Rebuttal round 1 against Codex's independent implementation position. Pressed the `consult-issue` insertion point, the hashes-are-not-rollback gap, and the unaddressed self-modification hazard; conceded `seed-issue`'s mirror-sentence placement to Codex; downgraded the `seed-issue` insertion-point difference to a synthesis tiebreak; accepted Codex's reference-index finding after live confirmation.
