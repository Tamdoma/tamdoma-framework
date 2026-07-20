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

- [x] Create one temporary backup directory outside all three skill trees.
- [x] Copy all six `SKILL.md` files into it under distinguishable names.
- [x] SHA-256 each backup and confirm it matches its source's baseline in `## Implementation Scope`.
- [x] Confirm all three `.pi` paths resolve under `~/.pi/agent/skills/`, not `~/.pi/skills/`.

**Stage 1 — author the paste unit once**

- [x] Transcribe the `### Question Authoring Standard` block verbatim from `planning/plan.md` — heading, four rules, preservation closer.
- [x] Append the blanket sentence: `Any operator-facing question this skill asks follows the Question Authoring Standard.`
- [x] Append the lockstep sentence stating the two blocks must remain word-for-word identical.
- [x] Confirm the unit contains no tool name, no consultant role name, and no repository-relative path.
- [x] Confirm the unit does not use the bare phrase "consequence surface", already bound in `consult-issue`'s gate to the five fuzz categories.

**Stage 2 — `seed-issue`**

- [x] Insert the unit into `C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` after `### Gate behavior`, before `### Auto Mode interaction`.
- [x] Add the three-home mirror sentence to `## Output Contract`, naming `.claude`, `.codex`, and `.pi/agent` explicitly and asserting byte-identity across all three.
- [x] Confirm `### Gate scope`, `### Gate behavior`, `### Auto Mode interaction`, `### Capture format`, and `### Forbidden-pattern guard` are otherwise byte-unchanged.
- [x] Copy the edited file verbatim over the `.codex` and `.pi/agent` copies.

**Stage 3 — `consult-issue`**

- [x] Append the identical unit to `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` after `**Scope of application.**`, before `## Start Gate`.
- [x] Replace the stale mirror sentence in `## Canonical File Model`: three homes; `.codex` and `.pi` byte-identical; `.claude` differs only by Claude<->Codex role swaps and the `AskUserQuestion`/`request_user_input` tool-name swap.
- [x] Apply both edits to `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, preserving that copy's existing role and tool-name adaptations.
- [x] Confirm both gate sections are append-only — no existing paragraph edited or deleted, including the recommended-first clause in `**What the gate does.**`.
- [x] Copy the edited `.codex` file verbatim over `C:/Users/ijura/.pi/agent/skills/consult-issue/SKILL.md`.

**Stage 4 — verification (same turn as the edits)**

- [x] SHA-256 the three `seed-issue` copies: all three identical, and different from the baseline.
- [x] SHA-256 the `.codex` and `.pi` `consult-issue` copies: identical to each other, and different from the baseline.
- [x] SHA-256 `.claude` `consult-issue`: changed from baseline.
- [x] Extract the six standard blocks by heading; SHA-256 each; all six identical.
- [x] Count per file: exactly one standard heading, exactly one blanket sentence, exactly one lockstep sentence.
- [x] Diff `.claude` against `.codex` `consult-issue`; classify every hunk as role-token or tool-name. Zero unclassified hunks.
- [x] Confirm the recommended-first clause is still present in all three `consult-issue` copies.
- [x] Confirm `### Forbidden-pattern guard` is byte-unchanged in all three `seed-issue` copies.
- [x] Record post-edit SHA-256 for all six files in `## Review Addendum`.

**Stage 5 — cleanup**

- [x] Delete the temporary backup directory only after every Stage 4 item passes.
- [x] Confirm no repository-local file changed except this issue's own artifacts.

## Review Addendum

Post-edit SHA-256 values:

```
88f68debb7bf3a4b454cf61c9a50bff03c0ed0c2c3f4887381b92da88837ce2a  .claude/skills/seed-issue/SKILL.md
88f68debb7bf3a4b454cf61c9a50bff03c0ed0c2c3f4887381b92da88837ce2a  .codex/skills/seed-issue/SKILL.md
88f68debb7bf3a4b454cf61c9a50bff03c0ed0c2c3f4887381b92da88837ce2a  .pi/agent/skills/seed-issue/SKILL.md
7d97cd5f2aa048cc73a7b26e6e154cf1ef50b79026f49aaa4df06b93e65e43f0  .claude/skills/consult-issue/SKILL.md
71a24f76cdbc16d5197378e3fc48944726e45070115c30337f88705c7410a7f5  .codex/skills/consult-issue/SKILL.md
71a24f76cdbc16d5197378e3fc48944726e45070115c30337f88705c7410a7f5  .pi/agent/skills/consult-issue/SKILL.md
```

The CRLF-encoded standard block SHA-256 is `2e0d794ff64045ffd1b7eb905a8b24bed8b69b248654a7dee92459cd8a0a08c1` in all six files. Byte-level restoration against the six verified backups proved that removing only the intended standard and mirror edits reproduces every baseline exactly. The required QA reviewer tool was not exposed in this environment, so a degraded self-QA pass independently rechecked contract compliance, insertion placement, mirror identity, preserved gate text, scope, and new-heading structure; it found no blocking issue.

### Quality Self-Check

Changed-file inventory: the six global `seed-issue/SKILL.md` and `consult-issue/SKILL.md` files listed in `## Implementation Scope`, all assessed in the Agent Markdown Tier-2 band. Measurements used `sha256sum` for mirror and block identity, a byte-restoration comparison against the six pre-edit backups, `wc -l` for file size, exact-heading and sentence counts, and a line-based pre/post comparison for changed-line duplication.

- AQ-DRY-01 — high — DRY — the required 13-line standard is mirrored across six files, accounting for 78 of 87 changed/new lines (89.7%) versus the less-than-3% advisory threshold, and forms a qualifying 100-token/10-line clone family (SonarQube new-code duplication guidance). This is the issue's explicit lockstep deliverable across three independent agent homes; the smallest remedy would be one shared runtime source, which the approved no-new-file contract excludes, so the exceedance remains advisory.
- AQ-MARKDOWN-01 — medium — Agent Markdown size — each modified `consult-issue/SKILL.md` is 926 lines versus the under-500-line advisory band, increased from the 913-line baseline by the required 13-line standard (`wc -l`; Agent Markdown Tier-2 guidance). The smallest remedy is a separate future decomposition of the existing skill body; it is outside this insert-only contract and is not promoted.

The three modified `seed-issue/SKILL.md` files remain 287 lines, below the 500-line band. The new heading in every file is one H3 directly inside the existing H2 grill gate; the diff adds no H1, H2, skipped heading level, bold heading, comment, executable function, dependency, export, dead state, or runtime path. Complexity, cognitive complexity, nesting, function size, signature width, maintainability index, dead code, and execution-speed dimensions are not applicable to this prose-only diff. No advisory item is promoted to mandatory scope.

### Review - Claude

- Last review date: 2026-07-20
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8 (Claude Code session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independently re-verified all six out-of-repository targets against the approved contract. Every acceptance criterion, insertion anchor, preservation constraint, and mirror repair holds. No required fixes.

#### Fix Checklist

None. All verification below was performed independently against the live files, not read from the implementer's evidence block.

Independent verification performed:

- [x] Post-edit SHA-256 of all six files matches the values recorded in `## Review Addendum` and differs from every pre-edit baseline in `## Implementation Scope`.
- [x] Replication model holds: three `seed-issue` copies share one hash; `.codex` and `.pi` `consult-issue` share one hash; `.claude` `consult-issue` legitimately differs.
- [x] The six extracted standard blocks hash identically to each other.
- [x] Insertion anchors match the approved decision exactly — `seed-issue` line 135 between `### Gate behavior` and `### Auto Mode interaction`; `consult-issue` line 231 after `**Scope of application.**` and before `## Start Gate`.
- [x] The nesting hazard the implementation phase was convened to avoid did not occur: the new `### Question Authoring Standard` is the last heading before `## Start Gate`, so it re-parents nothing.
- [x] Paste-unit order matches the locked sequence: heading, four rules, preservation closer, blanket sentence, lockstep sentence.
- [x] Standard text matches the approved normative wording in `planning/plan.md` clause for clause.
- [x] Exactly one standard heading, one blanket sentence, and one lockstep sentence per file, in all six.
- [x] Unit carries no tool name, no consultant role name, and no repository-relative path — the property that lets it stay byte-identical across homes.
- [x] `.claude` versus `.codex` `consult-issue` diff classifies cleanly into the two permitted adaptation classes; no third hunk class.
- [x] `consult-issue` mirror sentence repaired at `## Canonical File Model` line 73: names all three homes, asserts `.codex`/`.pi` byte-identity, and names both the role swap and the tool-name swap.
- [x] `seed-issue` mirror sentence added at `## Output Contract` line 78, asserting three-home byte-identity — the placement the synthesis settled after both consultants crossed positions.
- [x] Preserved surfaces intact: the recommended-first clause and forbidden-pattern lineage survive in all three `consult-issue` copies; `### Gate behavior`, `### Auto Mode interaction`, `### Capture format`, and `### Forbidden-pattern guard` survive in `seed-issue`.
- [x] Scope respected: no repository-local code, hook, schema, config, or non-lifecycle skill changed; the worktree diff touches only `implementation/plan.md` and `state.yaml`.
- [x] Stage 5 cleanup completed — no backup residue for this issue under the temp roots or inside the three skill trees.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DRY-01 — high — Duplication — the 13-line standard is replicated across six files, a qualifying clone family well past the 100-token/10-line threshold and far above the changed-line density band (SonarQube new-code duplication guidance). Independently confirmed by hashing the six extracted blocks. This duplication *is* the issue's deliverable: three agent homes load their skills independently, so a single shared source would require a file the approved contract forbids. Not promotable without reopening the contract.
- AQ-MARKDOWN-01 — medium — Agent Markdown size — each `consult-issue/SKILL.md` measures 926 lines against the under-500-line skill-body band (`wc -l`; Agent Markdown Tier-2). The 13 added lines are a rounding error against a body that was already 913 lines over budget before this issue. Smallest remedy is decomposing the existing skill, which is a separate issue.

The three `seed-issue/SKILL.md` copies measure 287 lines, inside the band. Heading structure is clean: the diff adds one H3 inside an existing H2, skips no level, and introduces no bold-as-heading (markdownlint MD001/MD025/MD036). Complexity, cognitive complexity, nesting, function size, parameters, maintainability index, dead code, and execution speed are not applicable to a prose-only diff. No timing budget applies. No advisory item promoted.

### Review - Codex

- Last review date: 2026-07-20
- Checked by agent: Codex
- Checker LLM: Codex session (model identifier not exposed)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independently verified the six live global skill files against the implementation contract and reconstructed pre-edit baselines. No required fixes were found.

#### Fix Checklist

- [x] No required fixes; contract scope, exact text, placement, preservation, replication, and regression evidence all passed independent verification.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DRY-01 — high — DRY — in-memory reconstruction of all six pre-edit baselines measured 87 repeated-value added lines out of 87 total additions (100%) versus the less-than-3% advisory threshold, including the 13-line/100-token standard clone family across all six files (Python `SequenceMatcher` plus SHA-256; SonarQube new-code duplication guidance). The duplication is the explicit lockstep deliverable; the smallest remedy is one shared runtime source, which the approved no-new-file contract excludes.
- AQ-MARKDOWN-01 — medium — Agent Markdown size — each modified `consult-issue/SKILL.md` is 926 lines versus the under-500-line advisory band, increased from the independently reconstructed 913-line baseline by the required 13-line insertion (`wc -l`; Agent Markdown Tier-2 guidance). The smallest remedy is a separate decomposition of the existing skill body.

The three modified `seed-issue/SKILL.md` files are 287 lines. The diff adds one H3 under an existing H2 and no H1, H2, skipped heading level, executable symbol, dependency, or runtime path. Complexity, cognitive complexity, nesting, function size, signature width, maintainability index, dead code, and execution speed are not applicable to this prose-only diff; no timing budget applies. No advisory item is promoted.

## Regression Checklist

- [x] Gate firing conditions, trigger position, batching mechanics, option counts, free-text escape, authorized edit lane, termination, short-circuit, exit, and scope-of-application in `consult-issue`: byte-unchanged in all three copies.
- [x] Gate scope, gate behavior, Auto Mode interaction, capture format, and the forbidden-pattern guard in `seed-issue`: byte-unchanged in all three copies.
- [x] No minimum question count introduced anywhere.
- [x] No standard text duplicated outside the two gate sections; other question moments inherit via the blanket sentence only.
- [x] No non-lifecycle skill touched.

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
- The synthesized plan said no issue worktree was needed because every target is global, while the active `implement-issue` contract and `.claude/docs/llm-context.md` require a managed implementation root after `I-ready`. Resolved by creating the required worktree for issue-plan bookkeeping and finalization only; all six product edits remained on their named global paths.

## Addendum Log

- 2026-07-20: Scaffold created from seed import.
- 2026-07-20: Implementation synthesis. Adopted Claude's `consult-issue` anchor correction and blocking backup gate; retained planning's `seed-issue` anchor per Codex; settled the crossed concession on `seed-issue`'s mirror sentence at `## Output Contract`; standardized on SHA-256 and captured the six pre-edit baselines. No operator decision required.
- 2026-07-20: Carried forward as a known open item — merged rule 1 still omits the seed's "no presumed knowledge of prior sessions or framework internals" clause; reversal is zero-cost before the first paste.
- 2026-07-20: Implemented the six global skill edits, preserved CRLF byte shape outside the intended insertions, recorded post-edit hashes and advisory quality evidence, and completed a degraded self-QA because no reviewer-agent tool was exposed.
- 2026-07-20: Contract review by Claude (claude-opus-4-8). Independently verified all six out-of-repository targets: hashes, anchors, block identity, mirror repairs, preserved surfaces, scope, and cleanup. No required fixes; verdict merge-ready, awaiting operator approval. Advisory pass recorded 2 items (AQ-DRY-01, AQ-MARKDOWN-01), both inherent to the approved contract; no measurement gaps.
- 2026-07-20: Contract review by Codex (Codex session; model identifier not exposed). Independently verified all six live targets and reconstructed every pre-edit hash. No required fixes; verdict merge-ready, awaiting operator approval. Advisory pass recorded 2 items and no applicable measurement gaps.
