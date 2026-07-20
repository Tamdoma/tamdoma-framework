# Implementation Brief

## Inherited Intent Snapshot

Requested change: Add a shared four-rule question-authoring standard to the grill-gate sections of the global `seed-issue` and `consult-issue` skills, replicated across all agent-home copies.

Execution outcome sought: Identical standard text in every copy of both skills; other operator-question moments reference it; gates' existing mechanics untouched.

Why this implementation matters now: Question answerability is currently unowned by any contract; the operator wants the observed live style made durable.

Constraints and exclusions: Inherited from `planning/plan.md` — no changes to firing conditions, batching, termination, forbidden-pattern guard; no non-lifecycle skills; no minimum question count.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

Six live global files, all outside this repository:

| # | Path | Role |
|---|------|------|
| 1 | `C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` | seed-issue edit source |
| 2 | `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md` | seed-issue copy target |
| 3 | `C:/Users/ijura/.pi/agent/skills/seed-issue/SKILL.md` | seed-issue copy target |
| 4 | `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` | consult-issue Claude-home edit target |
| 5 | `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` | consult-issue edit source for the `.pi` copy |
| 6 | `C:/Users/ijura/.pi/agent/skills/consult-issue/SKILL.md` | consult-issue copy target |

Pre-edit SHA-256 baselines, captured during the implementation synthesis pass:

```
06696f141c80555f4fa46eeb1fdb8b18ebee45a09d46f02f5b2152a347f91958  .claude/skills/seed-issue/SKILL.md
06696f141c80555f4fa46eeb1fdb8b18ebee45a09d46f02f5b2152a347f91958  .codex/skills/seed-issue/SKILL.md
06696f141c80555f4fa46eeb1fdb8b18ebee45a09d46f02f5b2152a347f91958  .pi/agent/skills/seed-issue/SKILL.md
f039f9439091551967cae0c5b4e465ba3403a95ebcb884ef27976fc9591791ec  .claude/skills/consult-issue/SKILL.md
bea9cd4ae23f2b6a2af20d4cc389eca436e41b62cedc2ea2e5e450ec05743208  .codex/skills/consult-issue/SKILL.md
bea9cd4ae23f2b6a2af20d4cc389eca436e41b62cedc2ea2e5e450ec05743208  .pi/agent/skills/consult-issue/SKILL.md
```

These baselines independently confirm the replication model both consultants asserted: the three `seed-issue` copies are byte-identical, the `.codex` and `.pi` `consult-issue` copies are byte-identical, and the `.claude` `consult-issue` copy legitimately differs.

## Non-Goals

- No repository-local TypeScript, hook, schema, config, or non-lifecycle skill change.
- No new file, folder, script, or validator anywhere — including no permanent verification script and no seventh contract surface.
- No issue worktree. Every target is outside the repository, so a worktree would isolate nothing.
- No change to the standard's approved wording. Implementation pastes; it does not re-author.

## Deliverables

1. One canonical paste unit, authored once, pasted unchanged into both gate sections across all six files.
2. A repaired three-home mirror sentence in `consult-issue`'s `## Canonical File Model`.
3. A new three-home mirror sentence in `seed-issue`'s `## Output Contract`.
4. Post-edit SHA-256 values for all six files, recorded as completion evidence.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. This is a text-only contract change: author once, paste, copy, verify. Every deviation from that shape must be justified by a structural hazard, not by preference.

## Risks

- **No repository-backed rollback.** None of `~/.claude`, `~/.codex`, `~/.pi` is under version control, so there is no `git checkout` behind the hash checks. Severity: highest. Mitigation: the blocking backup gate in Stage 0; hashes detect damage, backups undo it.
- **Self-modification mid-flight.** This issue edits `consult-issue/SKILL.md` while `consult-issue` is the skill executing the lifecycle. `SKILL.md` is read at invocation, so the running pass is safe; a malformed edit lands on the *next* invocation — the check pass — which is when recovery is hardest. Mitigation: run verification in the same turn as the edit, not deferred to `check-issue`.
- **Markdown scope creep without text change.** A `###` heading placed mid-section in `consult-issue` re-parents every following bold-lead paragraph. Mitigation: the insertion anchors fixed in `## Decision`.
- **False lockstep.** Retyping the standard six times invites punctuation or whitespace drift that reads as equivalent. Mitigation: author once, paste unchanged, copy rather than re-edit, then prove by hash.
- **Role-text corruption.** Copying the completed `.codex` `consult-issue` into `.claude` would overwrite Claude-owned role and tool text. Mitigation: `.codex` copies only to `.pi`; `.claude` is patched independently.
- **`check-issue` has no repository evidence.** The repo diff for this issue contains only issue artifacts, and `.claude/docs/reference-index.md` carries no entry for either lifecycle skill, so there is no local registry either. Mitigation: pre- and post-edit SHA-256 values recorded in this brief are the check phase's evidence.
- **Windows path hazards.** The filesystem is case-insensitive, and the `.pi` home is `~/.pi/agent/skills/`, not `~/.pi/skills/`. A path typo hits the wrong target or none, silently. Mitigation: confirm each target resolves before writing and confirm each post-edit hash actually changed.
- **Approved-but-known text gap.** Merged rule 1 dropped the seed's "no presumed knowledge of prior sessions or framework internals" clause and the operator approved without restoring it. Implementation writes the approved text as-is. Reversing it costs nothing before the first paste and becomes a six-file re-edit after.

## Decision

Both consultants converged. Two of the four differences were resolved by mutual concession before synthesis, and no operator decision is required.

**Insertion anchors are asymmetric on purpose.**

- `consult-issue`: append after `**Scope of application.**`, immediately before `## Start Gate`. The gate's interior uses bold lead-ins rather than headings, so any `###` placed earlier would silently re-parent the authorized edit lane, termination, short-circuit, exit, and scope rules under the new standard — the opposite of the preservation closer's promise, achieved without editing a single existing character. Codex withdrew its earlier mid-section anchor on seeing the live heading shape.
- `seed-issue`: insert after `### Gate behavior`, before `### Auto Mode interaction` — the anchor the approved planning brief already specifies. That gate uses sibling `###` headings, so the following heading closes the new subsection and no re-parenting occurs. Positional symmetry with `consult-issue` is not a sufficient reason to deviate from an approved, structurally safe anchor. Lockstep binds the standard's bytes, not its ordinal position inside two differently-shaped sections.

**Paste-unit order is fixed:** heading, four rules, preservation closer, blanket sentence, lockstep sentence. The unit contains no tool name, no consultant role name, and no repository-relative path — that is what lets it be byte-identical in all six files.

**Backup is a blocking gate, bounded and temporary.** Copy all six files to one temporary directory outside the three skill trees, verify each copy by SHA-256, retain it through the edits and the verification pass, and delete it only after every check passes. Bounded and temporary so it provides rollback without leaving a permanent seventh contract surface.

**SHA-256 throughout.** One hash algorithm, matching the baselines already recorded above. No parallel MD5 evidence lane.

**Replication runs in two lanes.** `seed-issue`: edit `.claude`, copy verbatim to `.codex` and `.pi/agent`. `consult-issue`: patch `.claude` and `.codex` independently, then copy `.codex` verbatim to `.pi/agent`. Copying rather than re-editing makes byte-identity true by construction and removes four of six chances for paste drift.

**`seed-issue`'s mirror sentence goes in `## Output Contract`.** Both consultants crossed positions here — each withdrew toward the other's placement — but agreed on the criterion: the sentence states a whole-skill property and belongs on the closest whole-skill contract surface. `## Output Contract` is that surface, and it is also `seed-issue`'s structural analog of `## Canonical File Model`, where `consult-issue` keeps its own mirror sentence.

## Ordered Execution Structure

**Stage 0 — backup gate (blocking; no edit proceeds until every item passes)**

- [ ] Create one temporary backup directory outside all three skill trees.
- [ ] Copy all six `SKILL.md` files into it under distinguishable names.
- [ ] SHA-256 each backup and confirm it matches its source's baseline in `## Implementation Scope`.
- [ ] Confirm all three `.pi` paths resolve under `~/.pi/agent/skills/`, not `~/.pi/skills/`.

**Stage 1 — author the paste unit once**

- [ ] Transcribe the `### Question Authoring Standard` block verbatim from `planning/plan.md` — heading, four rules, preservation closer.
- [ ] Append the blanket sentence: `Any operator-facing question this skill asks follows the Question Authoring Standard.`
- [ ] Append the lockstep sentence stating the two blocks must remain word-for-word identical.
- [ ] Confirm the unit contains no tool name, no consultant role name, and no repository-relative path.
- [ ] Confirm the unit does not use the bare phrase "consequence surface", already bound in `consult-issue`'s gate to the five fuzz categories.

**Stage 2 — `seed-issue`**

- [ ] Insert the unit into `C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` after `### Gate behavior`, before `### Auto Mode interaction`.
- [ ] Add the three-home mirror sentence to `## Output Contract`, naming `.claude`, `.codex`, and `.pi/agent` explicitly and asserting byte-identity across all three.
- [ ] Confirm `### Gate scope`, `### Gate behavior`, `### Auto Mode interaction`, `### Capture format`, and `### Forbidden-pattern guard` are otherwise byte-unchanged.
- [ ] Copy the edited file verbatim over the `.codex` and `.pi/agent` copies.

**Stage 3 — `consult-issue`**

- [ ] Append the identical unit to `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` after `**Scope of application.**`, before `## Start Gate`.
- [ ] Replace the stale mirror sentence in `## Canonical File Model`: three homes; `.codex` and `.pi` byte-identical; `.claude` differs only by Claude<->Codex role swaps and the `AskUserQuestion`/`request_user_input` tool-name swap.
- [ ] Apply both edits to `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, preserving that copy's existing role and tool-name adaptations.
- [ ] Confirm both gate sections are append-only — no existing paragraph edited or deleted, including the recommended-first clause in `**What the gate does.**`.
- [ ] Copy the edited `.codex` file verbatim over `C:/Users/ijura/.pi/agent/skills/consult-issue/SKILL.md`.

**Stage 4 — verification (same turn as the edits)**

- [ ] SHA-256 the three `seed-issue` copies: all three identical, and different from the baseline.
- [ ] SHA-256 the `.codex` and `.pi` `consult-issue` copies: identical to each other, and different from the baseline.
- [ ] SHA-256 `.claude` `consult-issue`: changed from baseline.
- [ ] Extract the six standard blocks by heading; SHA-256 each; all six identical.
- [ ] Count per file: exactly one standard heading, exactly one blanket sentence, exactly one lockstep sentence.
- [ ] Diff `.claude` against `.codex` `consult-issue`; classify every hunk as role-token or tool-name. Zero unclassified hunks.
- [ ] Confirm the recommended-first clause is still present in all three `consult-issue` copies.
- [ ] Confirm `### Forbidden-pattern guard` is byte-unchanged in all three `seed-issue` copies.
- [ ] Record post-edit SHA-256 for all six files in `## Review Addendum`.

**Stage 5 — cleanup**

- [ ] Delete the temporary backup directory only after every Stage 4 item passes.
- [ ] Confirm no repository-local file changed except this issue's own artifacts.

## Review Addendum

Post-edit SHA-256 values: pending execution. Record all six here so `check-issue` can verify out-of-repository work the repository diff cannot show.

## Regression Checklist

- Gate firing conditions, trigger position, batching mechanics, option counts, free-text escape, authorized edit lane, termination, short-circuit, exit, and scope-of-application in `consult-issue`: byte-unchanged in all three copies.
- Gate scope, gate behavior, Auto Mode interaction, capture format, and the forbidden-pattern guard in `seed-issue`: byte-unchanged in all three copies.
- No minimum question count introduced anywhere.
- No standard text duplicated outside the two gate sections; other question moments inherit via the blanket sentence only.
- No non-lifecycle skill touched.

## Rollout Notes

The blast radius of a malformed edit is the *next* lifecycle invocation, not the running one, because `SKILL.md` is read at invocation time. Stage 4 therefore runs in the same turn as Stages 2 and 3 — deferring verification to `check-issue` would mean discovering corruption through the corrupted skill. Backups survive until Stage 4 passes for the same reason.

## Done Means

All six global skill files carry the identical Question Authoring Standard at their agreed anchors, both mirror sentences state the true three-home contract, every preserved surface hashes unchanged in substance, and the pre/post SHA-256 evidence is recorded for the check phase.

## Grounding Anchors

- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — gate structure, mirror sentence location, worktree rule.
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — replication source for the `.pi` copy; role/tool adaptation boundary.
- `C:/Users/ijura/.pi/agent/skills/consult-issue/SKILL.md` — third-home copy target.
- `C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — gate heading structure; `## Output Contract` placement surface.
- `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md` — copy target.
- `C:/Users/ijura/.pi/agent/skills/seed-issue/SKILL.md` — copy target.
- `.claude/docs/reference-index.md` — checked as a possible replication registry; carries no entry for either lifecycle skill.
- `issues/config.yaml` — grounding configuration read via the lifecycle parser.

## Doc/Code Tensions

- `consult-issue`'s `## Canonical File Model` claims two mirrored global copies differing only by role swaps. Live reality is three homes, and the `.claude` copy also differs by the question-tool name. Repaired by this implementation.
- `seed-issue` carries no mirror sentence at all despite existing in three byte-identical homes. Repaired by this implementation.
- `.claude/docs/reference-index.md` has no row for either global lifecycle skill, so the repository's own index cannot serve as a replication registry or verification primitive for out-of-repository skill files. Recorded as a standing gap; not repaired by this issue.

## Addendum Log

- 2026-07-20: Scaffold created from seed import.
- 2026-07-20: Implementation synthesis. Adopted Claude's `consult-issue` anchor correction and blocking backup gate; retained planning's `seed-issue` anchor per Codex; settled the crossed concession on `seed-issue`'s mirror sentence at `## Output Contract`; standardized on SHA-256 and captured the six pre-edit baselines. No operator decision required.
- 2026-07-20: Carried forward as a known open item — merged rule 1 still omits the seed's "no presumed knowledge of prior sessions or framework internals" clause; reversal is zero-cost before the first paste.
