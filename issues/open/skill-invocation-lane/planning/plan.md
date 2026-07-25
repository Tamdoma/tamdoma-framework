# Planning Brief

Seed: `issues/open/skill-invocation-lane.md`
Issue root: `issues/open/skill-invocation-lane/`

## User Intent Snapshot

**Requested change**: Make cross-skill invocation inside composed framework skills resolve to the canonical `Agent` spawn lane on the first attempt, and stop the framework from documenting an enforcement guard that cannot fire.

**Outcome sought**: A composed skill's own text tells its executor which lane to use, a deterministic check keeps that wording from regressing, and `invoke-contract.md` plus the rule header state the guard's real reachability.

**Why this matters now**: The operator ran `admin-factory-update` and its executor followed the bare instruction `Run \`admin-fetchmerge\`` into a native `Skill` call. The harness refused it with `Skill admin-fetchmerge cannot be used with Skill tool due to disable-model-invocation`, and the framework's own corrective message never appeared. Recovery depended entirely on whether `invoke-contract.md` happened to be in the executor's context.

**Constraints and exclusions**: Do not change the `disable-model-invocation: true` policy. Do not treat harness rejection ordering as fixable. Inline execution after a rejection stays forbidden. No changes to the orchestrator runtime model, handoff schema, or spawn-authority gates.

**Decision trigger**: The operator settled all five forks during the planning grill (see `## Decision Framing`). Both consultants now write independent positions against this sharpened brief; synthesis resolves any residual design detail and hands a merged brief to implementation planning.

## Observed Symptom

`admin-factory-update/SKILL.md:49` reads:

> Run `admin-fetchmerge` as the independent merge owner — remote repair, upstream-preferred `.claude/` resolution, `.spec/` consumer preservation, and the protected-root connector transaction all remain inside that skill.

The sentence names a skill and an imperative verb, and names no lane. The executor reached for the native `Skill` tool. The harness rejected the call before PreToolUse ran, so `skill-invocation-non-canonical` (`.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`) — whose entire purpose is to answer that exact call with a redirect to `invoke-contract.md` — never executed.

Six live composed skills carry the same shape:

| File | Line | Prose |
|------|------|-------|
| `.claude/skills/admin-factory-update/SKILL.md` | 49 | ``Run `admin-fetchmerge` as the independent merge owner`` |
| `.claude/skills/admin-satellite-decommission/SKILL.md` | 35 | ``Invoke `admin-satellite-network-decommission` with action `stage_1`.`` |
| `.claude/skills/admin-satellite-decommission-stage2/SKILL.md` | 30 | ``Invoke `admin-satellite-network-decommission` with action `stage_2`.`` |
| `.claude/skills/admin-satellite-decommission-abort/SKILL.md` | 33 | ``Invoke `admin-satellite-network-decommission` with action `abort`.`` |
| `.claude/skills/admin-satellite-status/SKILL.md` | 35 | ``Invoke `cast-satellite-status-report` for the active network when the status surface is stale.`` |
| `.claude/skills/admin-satellite-publish-cadence/SKILL.md` | 30 | ``Invoke `write-satellite-publish-cadence` with the active network handoff.`` |

The seed reported "at least seven" such skills including a PBN drip wrapper and an operator-DS bootstrap; the grounded scan in this pass found six matches for imperative-verb-plus-skill-name at line start. Broader reference forms (mid-sentence directives, table cells) were not exhaustively swept and are an open scope item, not a settled count.

## Expected Behavior

1. **Prose layer**: every `SKILL.md` sentence that directs execution of another registered framework skill states the canonical lane — resolve a handoff through `handoff-resolver.ts`, spawn through `Agent` — so a directly slash-invoked or forked executor needs no external runbook to route correctly.
2. **Enforcement layer**: framework documentation states what `skill-invocation-non-canonical` can actually intercept. It fires only for registered skills that are *not* flagged `disable-model-invocation: true`; for flagged skills the harness rejects first and the rule is unreachable.
3. **Regression layer**: a repeatable check in the verify suite fails when a bare cross-skill directive is introduced.
4. **Authoring layer**: `_template/SKILL.md` and the `meta-create-skill` kit templates carry the lane wording guidance, so new skills inherit it.

## Scope

- `.claude/workflow/skill-shape-contract.md` — the durable cross-skill lane-annotation clause and the canonical sentence's single definition.
- Every registered `SKILL.md` body carrying a cross-skill execution directive in any form. The six sites in `## Observed Symptom` are the known floor; the full-form sweep sets the final list.
- `.claude/workflow/orchestrator/invoke-contract.md:10` and `:165` — correct the reachability claim.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts:1-8` — correct the header comment; possibly the block message.
- `.claude/hooks/scripts/scan-skill-shape.ts` — the deterministic check, as one added `check*` function.
- `.claude/hooks/tests/test-scan-skill-shape.ts` — fixtures for the new check.
- `.claude/skills/_template/SKILL.md` and `.claude/skills/meta-create-skill/kit/skill-template.md` (plus `partitioned-skill-template.md`, `orchestration.md`) — authoring guidance.
- `.claude/docs/reference-index.md` — row updates for any file whose description changes.
- Out of scope by operator decision: subroutine markdown under `.claude/skills/*/subroutines/` and `_shared/subroutines/`.

## Non-Goals

- Changing `disable-model-invocation: true` on any skill, in `_template`, or in the kit templates.
- Attempting to work around harness rejection ordering, or tracking upstream issues #26251 / #38969 / #43809 / #17283 to resolution.
- Adding any pre-harness interception layer for flagged skills. The rule stays a PreToolUse backstop only.
- Deleting `skill-invocation-non-canonical`.
- Revisiting the inline-execution prohibition.
- Touching the handoff schema, spawn-authority classifier, library injection, or declared-output windows.
- Rewriting the composed skills' actual orchestration logic — only their lane wording changes.
- Sweeping or linting subroutine markdown; `SKILL.md` bodies are the whole surface.
- Introducing an inline lint-suppression marker vocabulary.
- Building a standalone cross-skill scanner alongside `scan-skill-shape.ts`.

## Deliverables

1. A new clause in `skill-shape-contract.md` requiring lane annotation on cross-skill execution directives, carrying the canonical sentence's single authoritative definition.
2. Every registered `SKILL.md` directive site annotated with that exact sentence, with the sweep's final site count reported.
3. Corrected reachability prose in `invoke-contract.md` and the rule's header comment.
4. One `check*` function plus `FindingKind` member in `scan-skill-shape.ts`, with fixtures, running under `skills:scan`.
5. Tracker allowlist entries for any intentional anti-pattern example, or a note that none were needed.
6. Authoring-template guidance in `_template` and the `meta-create-skill` kit.
7. Reference-index rows updated for every changed file whose index description drifts.
8. A recorded live `admin-factory-update` observation showing first-attempt `Agent`-lane routing.

## Inputs Reviewed

- `issues/open/skill-invocation-lane.md` — the portable seed.
- `issues/config.yaml` — grounding configuration.
- `.claude/docs/reference-index.md` — grounding index.
- `.claude/workflow/orchestrator/invoke-contract.md` — full read.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` — full read.
- `.claude/workflow/skill-shape-contract.md` — heading map plus the `disable-model-invocation` and `Agent`-lane passages.
- `.claude/hooks/scripts/scan-skill-shape.ts` — structure and check-function pattern.
- `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/` — authoring surfaces.
- `package.json` — `framework:verify:core`, `hooks:verify:core`, `skills:scan` wiring.
- The six composed `SKILL.md` bodies.

## Findings

- **The flag is universal.** 72 of 72 skill directories under `.claude/skills/` set `disable-model-invocation: true` in `SKILL.md`. The rule's live reachable set for registered skills is empty.
- **The doc claim is false as written.** `invoke-contract.md:10` asserts "the `skill-invocation-non-canonical` guard blocks those calls at priority slot `19`", and `:165` asserts "The `skill-invocation-non-canonical` rule refuses that lane before `handoff-schema`". Neither happens for a flagged skill.
- **The recovery clause already exists and is correct.** `invoke-contract.md:167` already tells the executor that a `disable-model-invocation` rejection is not permission to inline, and to draft a handoff and spawn. The gap is not the recovery text — it is that this text lives in an orchestrator runbook, not in the composed skill that issues the directive.
- **The rule is not entirely dead.** `skill-invocation-non-canonical.ts:25` gates on `getSkillByName(skillName)`. It still blocks any registered skill that is *not* flagged. Today that set is empty, but the rule remains a live backstop if any future skill drops the flag.
- **`scan-skill-shape.ts` is the natural host.** It already discovers every skill directory (`findSkillDirs`, `discoverSkills`), reads markdown bodies, and composes `check*(skill, root): Finding[]` functions into `scanRepo`, with a `FindingKind` union and tracker-based allowlisting. It runs as `skills:scan` inside `framework:verify:core`. Adding a check is an extension, not a parallel scanner.
- **No existing cross-skill authoring guidance.** Searched `.claude/skills/meta-create-skill/` (all files) and `.claude/skills/_template/SKILL.md`; neither mentions cross-skill references or the invocation lane. The kit's `orchestration.md` covers subroutine dispatch, not sibling-skill invocation. No existing primitive covers this need, so new guidance text is warranted.
- **Lintability depends on the annotation form.** A free-prose boilerplate sentence gives a scanner no reliable anchor; the check would have to accept fuzzy matches and would produce false passes. A fixed canonical sentence or a structured declaration is deterministically checkable. This coupling makes the annotation-form decision the load-bearing fork.
- **Verify-suite entry point is settled.** `framework:verify:core` already chains `skills:scan`; `hooks:verify:core` does not. A check hosted in `scan-skill-shape.ts` inherits the correct wiring with no `package.json` change.

## Recommended Direction

Fix the layer that actually reaches the executor — the composed skill's own prose — and make that layer machine-verifiable by fixing its wording exactly. Demote the enforcement rule to a documented backstop rather than deleting it, because its guard condition is still correct for unflagged registered skills.

Concretely: define one canonical lane sentence in `skill-shape-contract.md`; append it verbatim after every cross-skill execution directive found by a full-form sweep of registered `SKILL.md` bodies; extend `scan-skill-shape.ts` with an exact-string check over the same surface, allowlisting intentional examples through the existing tracker; correct the reachability claims in `invoke-contract.md` and the rule header; add the clause to the authoring templates; and gate merge on one live `admin-factory-update` run that shows the executor taking the `Agent` lane on the first attempt.

## Decision Framing

All five forks were resolved by the operator during the planning grill. They are settled inputs, not open questions; consultants may argue about *how* to implement them but not about *whether*.

### Settled: the annotation is one fixed canonical sentence

Every cross-skill execution directive is followed by one exact boilerplate sentence, defined once in `skill-shape-contract.md` and reproduced verbatim at every site. Working form:

> Invoke through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.

Rationale: an exact string gives the scanner a zero-ambiguity anchor — no false passes, no false failures. Free prose would force fuzzy keyword-proximity matching, which lets real violations through. A frontmatter `invokes:` field was rejected because the executor reading the body would still meet a lane-less "Run X" sentence at the exact moment it decides which tool to reach for, which is the failure being fixed. The contract clause owns the canonical wording; the exact final phrasing is a synthesis-level detail.

### Settled: the check extends `scan-skill-shape.ts`

One `check*` function plus a `FindingKind` member inside `.claude/hooks/scripts/scan-skill-shape.ts`, wired into `scanRepo`, with fixtures in `.claude/hooks/tests/test-scan-skill-shape.ts`. Rationale: that scanner already owns skill discovery, markdown body reading, finding construction, report rendering, tracker allowlisting, and `skills:scan` wiring inside `framework:verify:core`. A standalone scanner would duplicate all of it for no gain. Accepted cost: an already-large file (735 lines) grows.

### Settled: keep the rule, correct the documentation

`skill-invocation-non-canonical` keeps its file, its guard condition, and priority slot 19. `invoke-contract.md:10`, `:165`, and the rule's header comment are corrected to state its real reachable set: a backstop for registered skills that are *not* flagged `disable-model-invocation: true`. No second pre-harness interception layer is attempted — harness ordering stays out of scope. Deletion was rejected because the guard would fire correctly the moment any registered skill drops the flag. Accepted cost: the framework carries a rule that fires on nothing today.

### Settled: full directive sweep, `SKILL.md` bodies only

The repair and the lint both cover every directive form — line-start, mid-sentence, list item, table cell — across every registered `SKILL.md` body. The six grounded line-start sites are the known floor, not the boundary; the implementation sweep is expected to surface additional sites and must report the final count. Subroutine markdown under `.claude/skills/*/subroutines/` and `_shared/subroutines/` is explicitly out of scope for this issue. Rationale: repair surface and lint surface must be identical, or a mid-sentence directive would pass the check and reproduce the original failure.

### Settled: the live re-run blocks merge

Seed acceptance criterion 5 stands as a hard gate. `check-issue` holds merge readiness until the operator runs `admin-factory-update` once and confirms the executor routes sub-skill execution through the canonical `Agent` lane with no native `Skill` rejection. Rationale: the lint proves the prose is present; only a live run proves annotated prose actually redirects an executor, which is the issue's central bet. A synthetic scratch-agent probe was rejected as a substitute because it tests a synthetic context rather than the real composed run. Accepted cost: one real factory-update run before merge.

### Settled: intentional examples use the existing tracker allowlist

Where a `SKILL.md` must quote a bare directive as a teaching example, it is registered in `scan-skill-shape.ts`'s existing tracker table with a documented reason. No new suppression-marker vocabulary is introduced. One implementation-time verification is required: the tracker currently allowlists per skill, and this check may need per-check exemption granularity — if the tracker cannot express that without structural change, the fallback is to author template examples that already carry the canonical sentence so no exemption is needed.

## Detailed Checklist

### Workstream A — Contract clause

- [ ] Choose the insertion point in `.claude/workflow/skill-shape-contract.md` — likely under `## SKILL.md Ownership` or as a new subsection near the `Agent`-lane passage at line 56.
- [ ] Write the clause: any `SKILL.md` prose directing execution of another registered framework skill must be immediately followed by the canonical lane sentence, verbatim.
- [ ] Fix the canonical sentence's exact final wording and mark it as the single authoritative copy. Every other occurrence in the repo is a verbatim reproduction, not an independent statement.
- [ ] State in the clause that the sentence is matched exactly by `skills:scan`, so paraphrase is a contract violation rather than a style choice.
- [ ] State the directive forms the clause covers: line-start, mid-sentence, list item, and table cell.
- [ ] Add the clause to `## Citation Anchors` if that section indexes clauses.
- [ ] Confirm the clause does not contradict the existing `disable-model-invocation` passage at line 53 or the `Agent`-lane passage at line 56.

### Workstream B — Composed-skill prose repair

- [ ] `.claude/skills/admin-factory-update/SKILL.md:49` — annotate the `admin-fetchmerge` directive.
- [ ] `.claude/skills/admin-satellite-decommission/SKILL.md:35` — annotate the `stage_1` directive.
- [ ] `.claude/skills/admin-satellite-decommission-stage2/SKILL.md:30` — annotate the `stage_2` directive.
- [ ] `.claude/skills/admin-satellite-decommission-abort/SKILL.md:33` — annotate the `abort` directive.
- [ ] `.claude/skills/admin-satellite-status/SKILL.md:35` — annotate the `cast-satellite-status-report` directive.
- [ ] `.claude/skills/admin-satellite-publish-cadence/SKILL.md:30` — annotate the `write-satellite-publish-cadence` directive.
- [ ] Sweep every registered `SKILL.md` body for directives in all four covered forms — line-start, mid-sentence, list item, table cell — resolving backticked names against the live skill registry.
- [ ] Annotate every additional site the sweep surfaces beyond the six above, and report the final site count in the implementation log.
- [ ] Confirm each annotation reproduces the canonical sentence verbatim; no site paraphrases it.
- [ ] Verify each edit preserves the surrounding step's ownership language (for example `admin-factory-update`'s "Do not extract or re-implement its merge logic here").
- [ ] Check whether any edited `SKILL.md` requires a `version` or `_schema_version` bump under `test:schema-version-bumps` / `test:schema-version-gate`.
- [ ] Check whether `.claude/hooks/checksums.json` covers any edited file.

### Workstream C — Reachability correction

- [ ] `.claude/workflow/orchestrator/invoke-contract.md:10` — replace the unqualified "blocks those calls at priority slot `19`" with the real reachable set.
- [ ] `.claude/workflow/orchestrator/invoke-contract.md:165` — qualify "refuses that lane before `handoff-schema`" the same way.
- [ ] Preserve `:167` verbatim in substance — the recovery clause is correct and load-bearing.
- [ ] `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts:5-7` — correct the header comment to state the flagged-skill reachability gap.
- [ ] Decide whether the block message at `:30` needs any change, or is already correct for the cases it reaches.
- [ ] Grep `.claude/workflow/` and `.claude/docs/` for any other statement of the guard's blocking behavior and correct each.
- [ ] Confirm the correction does not weaken the prohibition itself — native `Skill` invocation stays non-canonical.

### Workstream D — Deterministic check

- [ ] Add one `checkCrossSkillLane(skill, root): Finding[]` to `.claude/hooks/scripts/scan-skill-shape.ts`, following the existing `check*` signature and `makeFinding` convention.
- [ ] Add the corresponding `FindingKind` member and wire the check into `scanRepo`.
- [ ] Define the detection surface: an imperative verb plus a backticked registered skill name, across all four covered directive forms. State the recognized verb set explicitly in the code.
- [ ] Resolve backticked names against the live skill registry so the check cannot flag a non-skill token.
- [ ] Implement the pass condition as an exact match of the canonical sentence adjacent to the directive. No fuzzy or keyword-proximity matching.
- [ ] Verify whether the existing tracker table can express a per-check exemption; if it only allowlists per skill, either extend it minimally or fall back to authoring template examples that already carry the canonical sentence so no exemption is needed. Record which path was taken.
- [ ] Add fixtures to `.claude/hooks/tests/test-scan-skill-shape.ts` — one failing bare directive, one passing annotated directive, one paraphrased annotation that must fail, one non-skill backtick token that must not flag, and one mid-sentence directive that must be caught.
- [ ] Confirm the check runs under `bun run skills:scan` and therefore under `framework:verify:core`.
- [ ] Verify the check passes against the whole repo after Workstream B, and fails when a Workstream B edit is reverted.

### Workstream E — Authoring templates

- [ ] `.claude/skills/_template/SKILL.md` — add the cross-skill lane-annotation instruction to the body guidance.
- [ ] `.claude/skills/meta-create-skill/kit/skill-template.md` — same.
- [ ] `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — same, if it carries body guidance.
- [ ] `.claude/skills/meta-create-skill/kit/orchestration.md` — add the sibling-skill invocation lane alongside the existing subroutine-dispatch guidance.
- [ ] `.claude/skills/meta-create-skill/kit/quickref.md` — add a one-line pointer if the quickref indexes contract clauses.
- [ ] Confirm the template placeholders still satisfy whatever placeholder requirement `_template` declares.

### Workstream F — Index and verification

- [ ] Update `.claude/docs/reference-index.md` rows for every file whose description or related-docs column drifts.
- [ ] Run `bun run docs:audit-drift`.
- [ ] Run `bun run skills:scan`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify:core`.
- [ ] Perform the merge-blocking live observation: run `admin-factory-update` once and confirm the executor routes sub-skill execution through the canonical `Agent` lane with no native `Skill` rejection.
- [ ] Record that observation in the implementation log. `check-issue` holds merge readiness until it is present.

## Preservation Constraints

- `disable-model-invocation: true` stays on all 72 skills, in `_template`, and in the kit templates.
- `invoke-contract.md:167`'s recovery procedure keeps its meaning.
- The `skill-invocation-non-canonical` rule's file, guard condition (`getSkillByName`), and priority slot 19 stay unchanged.
- Composed skills' orchestration semantics, ownership boundaries, and halt behavior stay unchanged.
- No new scanner may duplicate `scan-skill-shape.ts`'s discovery logic.
- The canonical sentence has exactly one authoritative definition, in `skill-shape-contract.md`. Every other occurrence is a verbatim copy.
- `scan-skill-shape.ts`'s existing checks, tracker semantics, report shape, and exit-code behavior stay intact; the new check is additive.

## Acceptance Criteria

- [ ] `skill-shape-contract.md` carries an explicit cross-skill lane-annotation requirement naming the canonical `Agent` spawn lane, and holds the single authoritative copy of the canonical sentence.
- [ ] Every cross-skill execution directive in every registered `SKILL.md` — in all four covered forms — is followed by that sentence verbatim.
- [ ] `invoke-contract.md` and the rule header state the guard's real reachable set; no surviving framework document claims the rule intercepts native `Skill` calls on flagged skills.
- [ ] `bun run skills:scan` fails on an introduced bare directive, fails on a paraphrased annotation, and passes on the repaired repo, with fixtures proving each case.
- [ ] Any intentional anti-pattern example is allowlisted through the existing tracker with a documented reason, or the implementation records that no exemption was needed.
- [ ] `_template/SKILL.md` and the `meta-create-skill` kit templates emit compliant lane wording for newly authored skills.
- [ ] `bun run framework:verify:core` passes.
- [ ] A live `admin-factory-update` run is recorded showing first-attempt canonical `Agent`-lane routing with no native `Skill` rejection. This gate blocks merge.

## Done Means

A composed skill's own text tells its executor to spawn through `Agent`, a check in the verify suite keeps that true, and the framework no longer promises an enforcement guard the runtime cannot deliver.

## Grounding Anchors

- `issues/config.yaml` - grounding configuration and lifecycle roots for this issue.
- `.claude/docs/reference-index.md` - grounding index; consulted for the invoke-contract and skill-shape-contract rows.
- `.claude/workflow/orchestrator/invoke-contract.md` - canonical invocation procedure; source of the two false reachability claims and the correct recovery clause.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` - the guard whose reachability is in question; source of the `getSkillByName` gate.
- `.claude/workflow/skill-shape-contract.md` - the contract that must carry the new clause; vocabulary source for `Agent` lane and `disable-model-invocation` posture.
- `.claude/hooks/scripts/scan-skill-shape.ts` - existing skill-body scanner and the extension point for the deterministic check.
- `.claude/hooks/tests/test-scan-skill-shape.ts` - existing fixture host for that scanner.
- `.claude/skills/_template/SKILL.md` - authoring template; grounded absence of cross-skill guidance.
- `.claude/skills/meta-create-skill/kit/` - authoring kit; grounded absence of cross-skill guidance.
- `.claude/skills/admin-factory-update/SKILL.md` - the reported failure site.
- `.claude/skills/admin-satellite-decommission/SKILL.md`, `.claude/skills/admin-satellite-decommission-stage2/SKILL.md`, `.claude/skills/admin-satellite-decommission-abort/SKILL.md`, `.claude/skills/admin-satellite-status/SKILL.md`, `.claude/skills/admin-satellite-publish-cadence/SKILL.md` - the other five grounded directive sites.
- `package.json` - verify-suite composition; confirms `skills:scan` runs inside `framework:verify:core`.
- `issues/.scripts/lifecycle.ts` - lifecycle state creation for this issue root.

## Doc/Code Tensions

- **Confirmed, and the seed's central claim holds.** `invoke-contract.md:10` states the `skill-invocation-non-canonical` guard "blocks those calls at priority slot `19`" and `:165` states it "refuses that lane before `handoff-schema`", while `skill-invocation-non-canonical.ts:5-7` claims it "Blocks registered framework skills from using the native Skill tool". All 72 registered skills set `disable-model-invocation: true`, and harness rejection precedes PreToolUse, so the rule's reachable set for registered skills is empty. The docs describe an enforcement path the runtime does not honor.
- **Diverged from the seed's count.** The seed asserts "at least seven composed skills" with bare run/invoke prose, naming three PBN teardown wrappers, a PBN status wrapper, a PBN drip wrapper, and an operator-DS bootstrap. The grounded scan found six line-start matches; the satellite decommission/status/publish-cadence skills correspond to the described wrappers, but no operator-DS bootstrap or separate drip wrapper matched the scanned pattern. The count is recorded as six grounded sites plus an open sweep-breadth item rather than seven.
- **Not a defect, but worth recording.** The seed frames the rule as universally dead. It is dead only for flagged skills; `skill-invocation-non-canonical.ts:25` still gates on registry membership, so the rule would fire for a registered skill that dropped the flag. The correction is a reachability qualification, not a deletion mandate.
- **Vocabulary resolution.** The seed uses "Agent/Task lane". `invoke-contract.md:12` records that Claude Code formerly exposed the spawn tool as `Task` and that Tamdoma now recognizes only `Agent`, with no legacy alias in `normalize.ts`. This brief uses **canonical `Agent` spawn lane** throughout.
- **Index drift spot-check.** `.claude/docs/reference-index.md` rows referencing `.claude/workflow/skill-shape-contract.md` and `.claude/workflow/orchestrator/invoke-contract.md` were consulted and match live file existence and subject matter. No row-level drift observed for the files this issue touches.
- **External, recorded as constraint context.** Upstream Claude Code docs describe `disable-model-invocation` as blocking only autonomous invocation while preserving slash-command access; upstream reports (#26251, #38969, #43809) indicate broader blocking, and #17283 records that the native `Skill` tool ignores `context: fork`. Out of scope per the seed; harness semantics are taken as-is.

## Addendum Log

- 2026-07-25 — Imported from `issues/open/skill-invocation-lane.md`; planning brief seeded with grounded scan of all 72 registered skills, the six composed directive sites, and the `scan-skill-shape.ts` extension point. Operator requested an interview, so the planning grill gate fires in place of the creating consultant's first independent position.
- 2026-07-25 — Planning grill round 1 complete: six operator answers sharpened annotation form (fixed canonical sentence), lint host (extend `scan-skill-shape.ts`), rule disposition (keep and correct docs), sweep breadth (all directive forms, `SKILL.md` only), acceptance gating (live `admin-factory-update` run blocks merge), and example handling (existing tracker allowlist). No consultant position written this pass.
