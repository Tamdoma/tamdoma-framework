# Planning Brief

Seed: `issues/open/skill-invocation-lane.md`
Issue root: `issues/open/skill-invocation-lane/`

## User Intent Snapshot

**Requested change**: Make cross-skill invocation inside composed framework skills resolve to the canonical `Agent` spawn lane on the first attempt, and stop the framework from documenting an enforcement guard that cannot fire.

**Outcome sought**: A composed skill's own text tells its executor which lane to use, a deterministic check that genuinely fails the build keeps that wording from regressing, and `invoke-contract.md` plus the rule header state the guard's real reachability.

**Why this matters now**: The operator ran `admin-factory-update` and its executor followed the bare instruction `Run \`admin-fetchmerge\`` into a native `Skill` call. The harness refused it with `Skill admin-fetchmerge cannot be used with Skill tool due to disable-model-invocation`, and the framework's own corrective message never appeared. Recovery depended entirely on whether `invoke-contract.md` happened to be in the executor's context.

**Constraints and exclusions**: Do not change the `disable-model-invocation: true` policy. Do not treat harness rejection ordering as fixable. Inline execution after a rejection stays forbidden. No changes to the orchestrator runtime model, handoff schema, or spawn-authority gates.

**Decision trigger**: The operator settled five forks during the planning grill. Both consultants wrote independent positions and one rebuttal each. Synthesis resolved every design fork, and the operator resolved the one governance question by choosing Option A — this issue claims the template surfaces. The brief is complete and awaits approval to begin implementation planning.

## Observed Symptom

`admin-factory-update/SKILL.md:49` reads:

> Run `admin-fetchmerge` as the independent merge owner — remote repair, upstream-preferred `.claude/` resolution, `.spec/` consumer preservation, and the protected-root connector transaction all remain inside that skill.

The sentence names a skill and an imperative verb, and names no lane. The executor reached for the native `Skill` tool. The harness rejected the call before PreToolUse ran, so `skill-invocation-non-canonical` (`.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`) — whose entire purpose is to answer that exact call with a redirect to `invoke-contract.md` — never executed.

Exactly six live `SKILL.md` sites carry this shape. The sweep behind this table is now complete (see `## Findings`), not a floor:

| File | Line | Form | Prose |
|------|------|------|-------|
| `.claude/skills/admin-factory-update/SKILL.md` | 49 | paragraph | ``Run `admin-fetchmerge` as the independent merge owner`` |
| `.claude/skills/admin-satellite-decommission/SKILL.md` | 35 | list item | ``3. Invoke `admin-satellite-network-decommission` with action `stage_1`.`` |
| `.claude/skills/admin-satellite-decommission-stage2/SKILL.md` | 30 | list item | ``3. Invoke `admin-satellite-network-decommission` with action `stage_2`.`` |
| `.claude/skills/admin-satellite-decommission-abort/SKILL.md` | 33 | list item | ``2. Invoke `admin-satellite-network-decommission` with action `abort`.`` |
| `.claude/skills/admin-satellite-status/SKILL.md` | 35 | list item | ``3. Invoke `cast-satellite-status-report` for the active network when the status surface is stale.`` |
| `.claude/skills/admin-satellite-publish-cadence/SKILL.md` | 30 | list item | ``3. Invoke `write-satellite-publish-cadence` with the active network handoff.`` |

Five of the six are numbered list items. One is a paragraph. Zero are table cells. The `Form` column is load-bearing for the check's adjacency rule.

## Expected Behavior

1. **Prose layer**: every `SKILL.md` sentence that directs execution of another registered framework skill states the canonical lane — resolve a handoff through `handoff-resolver.ts`, spawn through `Agent` — so a directly slash-invoked or forked executor needs no external runbook to route correctly.
2. **Enforcement layer**: framework documentation states what `skill-invocation-non-canonical` can actually intercept. It fires only for registered skills that are *not* flagged `disable-model-invocation: true`; for flagged skills the harness rejects first and the rule is unreachable.
3. **Regression layer**: a check in the verify suite exits non-zero when a bare cross-skill directive is introduced. Exiting non-zero — not merely printing a finding — is the requirement.
4. **Authoring layer**: `_template/SKILL.md` and the `meta-create-skill` kit templates carry the lane wording guidance, so new skills inherit it.

## Scope

- `.claude/workflow/skill-shape-contract.md` — the durable cross-skill lane-annotation clause under `## SKILL.md Ownership`, the canonical sentence's single definition, a new frozen citation anchor, and a narrow current-state repair to `## What This Contract Does Not Govern`.
- The six registered `SKILL.md` bodies listed in `## Observed Symptom`.
- `.claude/workflow/orchestrator/invoke-contract.md:10` and `:165` — correct the reachability claim.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts:1-8` — correct the header comment; possibly the block message.
- `.claude/hooks/scripts/scan-skill-shape.ts` — the finding-classification repair plus one added `check*` function and a fence predicate.
- `.claude/hooks/tests/test-scan-skill-shape.ts` — fixtures for the new check, the classification change, and the exit code.
- `.claude/docs/reference-index.md` — row updates for any file whose description changes.
- `.claude/skills/_template/SKILL.md` and `.claude/skills/meta-create-skill/kit/*` — authoring guidance. Claimed by this issue per decision 12 (Option A), which requires amending the issue-02 deferral line in `skill-shape-contract.md`.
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
- Adding a tracker exemption surface. The synthesis retires this deliverable; see `## Decision`.
- Changing the exit-code classification of the six existing non-`size` finding kinds.
- Reshaping `checkSingularResidue`'s detection behavior. Its fence handling is narrower than assumed and must not be repurposed.
- Fixing the duplicated `Agent(` emission in `checkLeafStatic`. Confirmed defect, separate issue.

## Deliverables

1. A new clause in `skill-shape-contract.md` under `## SKILL.md Ownership` requiring lane annotation on cross-skill execution directives, carrying the canonical sentence's single authoritative definition, plus a new frozen ID in `## Citation Anchors`.
2. A narrow current-state repair to `## What This Contract Does Not Govern` so its scanner-deferral language does not contradict the new clause.
3. All six `SKILL.md` directive sites annotated with that exact sentence.
4. A finding-classification repair in `scan-skill-shape.ts` making new `FindingKind` members blocking by default while the six legacy kinds keep their exact current classification.
5. One `checkCrossSkillLane` function plus a `FindingKind` member and a fence predicate in `scan-skill-shape.ts`, running under `skills:scan`.
6. Fixtures covering detection, negative cases, adjacency, legacy-kind classification, and the exit code.
7. Corrected reachability prose in `invoke-contract.md` and the rule's header comment.
8. Reference-index rows updated for every changed file whose index description drifts.
9. A recorded live `admin-factory-update` observation showing first-attempt `Agent`-lane routing.
10. Authoring-template guidance in `_template` and the `meta-create-skill` kit, plus a carve-out amendment to the issue-02 template-ownership line in `skill-shape-contract.md`.

## Inputs Reviewed

- `issues/open/skill-invocation-lane.md` — the portable seed.
- `issues/config.yaml` — grounding configuration.
- `.claude/docs/reference-index.md` — grounding index.
- `.claude/workflow/orchestrator/invoke-contract.md` — full read.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` — full read.
- `.claude/workflow/skill-shape-contract.md` — full heading map plus `## Subroutine Ownership`, `## What This Contract Does Not Govern`, and `## Citation Anchors`.
- `.claude/hooks/scripts/scan-skill-shape.ts` — structure, `check*` pattern, and the classification and exit-code path.
- `.claude/hooks/tests/test-scan-skill-shape.ts` — fixture harness shape.
- `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/` — authoring surfaces.
- `package.json` — `framework:verify:core`, `hooks:verify:core`, `skills:scan` wiring.
- Every registered `SKILL.md` body, swept for directive forms.

## Findings

- **The flag is universal.** 72 of 72 skill directories under `.claude/skills/` set `disable-model-invocation: true`. The rule's live reachable set for registered skills is empty.
- **The doc claim is false as written.** `invoke-contract.md:10` asserts the guard "blocks those calls at priority slot `19`" and `:165` asserts it "refuses that lane before `handoff-schema`". Neither happens for a flagged skill.
- **The recovery clause already exists and is correct.** `invoke-contract.md:167` already tells the executor that a `disable-model-invocation` rejection is not permission to inline. The gap is that this text lives in an orchestrator runbook, not in the composed skill that issues the directive.
- **The rule is not entirely dead.** `skill-invocation-non-canonical.ts:25` gates on `getSkillByName(skillName)`. It still blocks any registered skill not flagged. Today that set is empty; the rule remains a live backstop if a future skill drops the flag.
- **`scan-skill-shape.ts` is the natural host.** It already discovers every skill directory, reads markdown bodies, and composes `check*(skill, root): Finding[]` functions into `scanRepo`. It runs as `skills:scan` inside `framework:verify:core`.
- **A new `FindingKind` cannot fail the build.** `isShapeFinding` is `finding.kind !== 'size'`. `classifyFindings` routes every non-`size` finding into `shapeFindings`, and `toExitCode` counts only `violations`, `regressions`, `tracker_orphans`, and `scanner_errors`. A check wired in as originally specified prints a finding and exits 0. This is a documented staged-rollout contract, not an oversight: the file header calls `shape_findings` "the stable report-only array for legacy static shape findings during staged rollout," and `## What This Contract Does Not Govern` states legacy shape findings stay non-blocking until a tracker row moves to `migrated`. Without an explicit classification change, acceptance criterion 4 is unreachable and the issue ships a green build enforcing nothing.
- **The tracker cannot serve as a committed allowlist.** `scanRepo` parses a tracker only when `options.trackerPath` is supplied; `skills:scan` passes no `--tracker`. In every verify run `trackerRows` is empty. The contract agrees in prose: exemption rows "are operator-supplied via the scanner's `--tracker <path>` flag." It is migration triage, not an in-repo allowlist.
- **No exemption surface is needed.** `findSkillDirs` filters out `_template` and `_shared` before discovery, and the settled scope reads `skill.content` (`SKILL.md` only), so `meta-create-skill/kit/*.md` are never scanned. The only residual case is a `SKILL.md` quoting the anti-pattern, which fence-skipping covers.
- **The assumed fence primitive does not exist.** `checkSingularResidue` tracks fence state, but it tests `singularHandoffPattern` on every non-delimiter line regardless of fence state; fence state gates only the YAML/JSON `subroutine:` key check. It does not skip fence contents. Fence exclusion for the new check is therefore new behavior, not an extraction.
- **`Run \`X\`` is heavily overloaded, and name resolution is mandatory.** Fifteen live `SKILL.md` list items take the form `Run \`<token>\`` where the token is a subroutine ID or a script path, not a skill: `admin-bootstrap-operator-ds/SKILL.md:71,75,76,77` (`validation/preflight`, `prep/load-operator-persona`, …), `cast-draft-changelog/SKILL.md:81-85` and `cast-satellite-status-report/SKILL.md:76-80` (`scripts/*.ts`), `admin-satellite-approve/SKILL.md:32`, `meta-update-skill-subroutines/SKILL.md:246` (`bun run contracts:verify`). A separate case is `admin-design-mini-blueprint/SKILL.md:68`, "Use `parallel-with` only when…", where the token is a blueprint field. A verb-plus-backtick matcher without skill-name resolution produces sixteen-plus false positives on unmodified content.
- **The sweep is complete, and the count is six.** Sweeping every `SKILL.md` for base-form `{Run, Invoke, Delegate, Dispatch, Spawn}` followed by a backticked skill-shaped token, then resolving each token against discovered skill directories, yields exactly the six sites in `## Observed Symptom` and zero others. All six targets resolve (`admin-fetchmerge`, `admin-satellite-network-decommission`, `cast-satellite-status-report`, `write-satellite-publish-cadence`); `parallel-with` does not.
- **Third-person description is separable by morphology, not semantics.** The only live third-person cases are `admin-factory-update/SKILL.md:40` ("`admin-fetchmerge` owns and invokes `admin-pre-update-check`") and `write-content/SKILL.md:448` ("That phase runs `test-content-quality`"). Both use the `-s` inflection. Every real directive uses the bare imperative. Matching base-form verbs only excludes description deterministically, with no natural-language understanding required.
- **The contract has no composition/orchestration heading.** `skill-shape-contract.md` contains `## Purpose and Scope`, `## SKILL.md Ownership`, `## Subroutine Ownership`, `## External-Control Boundary and Dispatch Contract`, `## What This Contract Does Not Govern`, and `## Citation Anchors`. The `Agent`-lane sentence at line 56 sits inside `## Subroutine Ownership`, immediately below "Subroutines must not: … spawn another `Agent` worker against another skill" — a prohibition on leaf executors, not a home for a `SKILL.md` authoring permission.
- **The contract already assigns the template surfaces to another issue.** `## What This Contract Does Not Govern` states: "issue 02 owns generator and template changes, including `meta-create-skill/SKILL.md` and `_template/SKILL.md`." Both surfaces this issue's authoring layer targets are claimed there by path.
- **`checkLeafStatic` emits duplicates.** Lines 487-492 contain two identical `line.includes('Agent(')` blocks pushing the same finding twice. Invisible in exit codes because the kind is report-only. Confirmed and out of scope.
- **Verify-suite entry point is settled.** `framework:verify:core` chains `skills:scan`; `hooks:verify:core` does not. A check hosted in `scan-skill-shape.ts` inherits the correct wiring with no `package.json` change.

## Recommended Direction

Fix the layer that reaches the executor — the composed skill's own prose — and make that layer machine-verifiable by fixing its wording exactly. Demote the enforcement rule to a documented backstop rather than deleting it, because its guard condition is still correct for unflagged registered skills.

The synthesis adds one structural precondition the original direction lacked: repair the scanner's finding classification *before* adding the check, so the check can actually fail the build. Without that, every other deliverable lands and the regression layer is inert.

## Decision Framing

### Settled by the operator during the planning grill

These five are settled inputs. Implementation may argue about *how*, not *whether*.

1. **One fixed canonical sentence.** Every cross-skill execution directive is followed by one exact boilerplate sentence, defined once in `skill-shape-contract.md` and reproduced verbatim at every site. Working form: *"Invoke through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design."* An exact string gives the scanner a zero-ambiguity anchor. A frontmatter `invokes:` field was rejected because the executor reading the body still meets a lane-less directive at the moment it picks a tool. Both consultants independently endorsed this and its rationale; the contract owns the wording and semantics, and every copied occurrence is a conformance instance, not a competing definition.
2. **The check extends `scan-skill-shape.ts`.** One `check*` function plus a `FindingKind` member, wired into `scanRepo`, with fixtures in `test-scan-skill-shape.ts`. Accepted cost: an already-large file (735 lines) grows.
3. **Keep the rule, correct the documentation.** `skill-invocation-non-canonical` keeps its file, guard condition, and priority slot 19. Accepted cost: the framework carries a rule that fires on nothing today.
4. **Full directive sweep, `SKILL.md` bodies only.** Repair surface and lint surface must be identical. Subroutine markdown is out of scope.
5. **The live re-run blocks merge.** `check-issue` holds merge readiness until the operator runs `admin-factory-update` once and confirms first-attempt canonical routing. The lint proves the prose is present; only a live run proves annotated prose redirects an executor.

### Resolved during synthesis

6. **New finding kinds must be blocking by construction.** Both consultants found the report-only defect independently and agreed on inverting `isShapeFinding` to a legacy allowlist. Implement the classification as an exhaustive typed map keyed by `FindingKind`, so adding a member without classifying it is a **compile** error rather than a test failure. This absorbs Codex's correction that a `readonly FindingKind[]` cannot prove union exhaustion at runtime, and retires the proposed union/list sync fixture in favor of the type checker.
7. **The clause lives under `## SKILL.md Ownership`.** That section governs `SKILL.md` content and already carries the frozen anchor `#skill-md-allowed-content`. The alternative placement cited a heading that does not exist, and the content it pointed at prohibits `Agent` spawning by subroutines.
8. **No tracker exemption; fence-skipping instead.** Deliverable 5 of the original brief is retired. Anti-pattern examples in a scanned `SKILL.md` live inside fenced code blocks, and the check skips fences.
9. **Fence handling is new code, narrowly scoped.** Add one small fence predicate or line iterator for the new check. Do not repoint `checkSingularResidue` at it; its fence semantics differ and DRY does not justify risking its detection contract.
10. **Adjacency is defined per form, weighted by live evidence.** For a paragraph directive, the canonical sentence is the next non-empty prose unit. For a numbered list item — five of six sites — it is a second sentence within the same list item. Table-cell form stays in the covered set per the operator's sweep decision, specified minimally as same-cell, with no adjacent-cell grammar built: zero table directives exist today.
11. **The verb set is a short base-form constant, and morphology handles description.** The live corpus uses `Run` and `Invoke`. Recognize base-form verbs only, as a named constant, and resolve the backticked token against discovered skill names. Base-form matching excludes third-person description deterministically. The completeness claim is stated relative to the published verb set: sites outside it are by definition not recognized directives, and widening the set is a later amendment with its own sweep.

### Settled by the operator at synthesis

12. **This issue claims the template surfaces (Option A).** `skill-shape-contract.md`'s `## What This Contract Does Not Govern` assigns `meta-create-skill/SKILL.md` and `_template/SKILL.md` to issue 02 by path, and this issue's authoring layer edits exactly those surfaces. The operator chose to claim them here rather than defer: Workstream E executes in this issue, and the issue-02 deferral line is amended with an explicit carve-out for cross-skill lane guidance. Rationale: the templates are where the next generated skill acquires or misses the lane sentence, so deferring them would leave the generator emitting skills that the new lint then flags. Accepted cost: this issue edits a boundary another issue holds, so the carve-out must be explicit in the contract and issue 02 must be notified. The rejected alternative was shipping contract, annotations, corrections, and lint only, leaving templates to issue 02. Either path was invisible to the lint, since `findSkillDirs` excludes `_template` and kit files are not `SKILL.md`.

## Decision

All twelve decisions are final. The brief is complete.

The execution shape is: repair the scanner's finding classification first and prove the repo turns red; annotate the six directive sites and prove it turns green; correct the two false reachability claims and the rule header; land the contract clause under `## SKILL.md Ownership` with a new frozen anchor and the two narrow current-state repairs to `## What This Contract Does Not Govern` (scanner-deferral language and the issue-02 template carve-out); update the authoring templates; refresh reference-index rows; then record the merge-blocking live `admin-factory-update` observation.

The load-bearing sequencing constraint: the classification repair must land and be verified before the check is written, and the check must be observed failing against unrepaired content before Workstream B runs. Without that ordering the lint can pass without ever having been capable of failing.

**Status**: Ready for approval. Approving advances the issue to implementation planning.

## Detailed Checklist

### Workstream A — Contract clause

- [ ] Insert the clause under `## SKILL.md Ownership` in `.claude/workflow/skill-shape-contract.md`. Do not place it in `## Subroutine Ownership`.
- [ ] Write the clause: any `SKILL.md` prose directing execution of another registered framework skill must be immediately followed by the canonical lane sentence, verbatim.
- [ ] Fix the canonical sentence's exact final wording and mark it the single authoritative copy.
- [ ] State that the sentence is matched exactly by `skills:scan`, so paraphrase is a contract violation rather than a style choice.
- [ ] State the recognized directive grammar in the clause: base-form verbs from the published set, plus a backticked name that resolves to a registered skill. Note that third-person description (`invokes`, `runs`) is not a directive.
- [ ] State the adjacency rule per form: paragraph → next non-empty prose unit; list item → same list item; table cell → same cell.
- [ ] Add a new frozen anchor ID for the clause to `## Citation Anchors`.
- [ ] Resolve where the amendment's addendum-log entry lands. `## Citation Anchors` requires one for contract amendments, but the file has no `## Addendum Log` section. Either add that section or record the entry in the issue's implementation log and say so in the contract.
- [ ] Repair `## What This Contract Does Not Govern` so its scanner-deferral sentence ("Legacy shape findings are reported but non-blocking…", "issue 04 owns scanner thresholds") does not contradict a scanner-enforced blocking clause. Keep the repair narrow and current-state.
- [ ] Confirm the clause does not contradict the `disable-model-invocation` passage at line 53 or the `Agent`-lane passage at line 56.

### Workstream B — Composed-skill prose repair

- [ ] `.claude/skills/admin-factory-update/SKILL.md:49` — annotate the `admin-fetchmerge` directive (paragraph form).
- [ ] `.claude/skills/admin-satellite-decommission/SKILL.md:35` — annotate the `stage_1` directive (list-item form).
- [ ] `.claude/skills/admin-satellite-decommission-stage2/SKILL.md:30` — annotate the `stage_2` directive.
- [ ] `.claude/skills/admin-satellite-decommission-abort/SKILL.md:33` — annotate the `abort` directive.
- [ ] `.claude/skills/admin-satellite-status/SKILL.md:35` — annotate the `cast-satellite-status-report` directive.
- [ ] `.claude/skills/admin-satellite-publish-cadence/SKILL.md:30` — annotate the `write-satellite-publish-cadence` directive.
- [ ] Confirm each annotation reproduces the canonical sentence verbatim; no site paraphrases it.
- [ ] Leave `admin-factory-update/SKILL.md:40` unannotated. It is third-person description, not a directive, and must stay a negative case.
- [ ] Verify each edit preserves the surrounding step's ownership language (for example `admin-factory-update`'s "Do not extract or re-implement its merge logic here").
- [ ] Re-run the sweep after editing and confirm the site count is still six and the check reports clean.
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

Ordered. D1 and D2 land before D3, and D3 lands before Workstream B is verified green.

- [ ] **D1.** Replace `isShapeFinding`'s `finding.kind !== 'size'` test with a lookup into an exhaustive map keyed by `FindingKind`, classifying `size` as blocking, the six legacy kinds (`catalog_presence`, `id_shape`, `surjection`, `plural_field`, `singular_residue`, `leaf_static`) as report-only, and the new kind as blocking. Type it so an unclassified `FindingKind` member fails `tsc`.
- [ ] **D2.** Run `bun run skills:scan` and `bun run hooks:typecheck` immediately after D1 and before adding any check, to prove the six legacy kinds did not change classification and the repo's exit code is unchanged.
- [ ] **D3.** Add `checkCrossSkillLane(skill, skillNames, root): Finding[]` following the existing `check*` convention, matching the precedent of `checkCatalogPresence(skill, catalog, root)` and `checkIdSurjection(skill, catalogRows, root)`. Feed it the `skillNames` set `scanRepo` already builds for `tracker_orphans`. Do not import `getSkillByName` — the file's static-vs-runtime boundary forbids a runtime registry read.
- [ ] Read `skill.content` only. Do not iterate `skill.markdownFiles`.
- [ ] Declare the recognized verb set as a named constant of base forms. Do not inline it in a regex and do not accept inflected forms.
- [ ] Resolve each backticked token against `skillNames`. A token that is not a discovered skill is never a finding.
- [ ] Add a fence predicate for this check. Skip directives inside fenced code blocks. Do not modify `checkSingularResidue`.
- [ ] Implement the pass condition as an exact match of the canonical sentence at the adjacency position defined for the directive's form. No fuzzy or keyword-proximity matching, and no whole-file search.
- [ ] Make the failure message quote the full expected canonical sentence so a drifted site tells the author exactly what to write.
- [ ] Confirm the check runs under `bun run skills:scan` and therefore under `framework:verify:core`.

### Workstream D-tests — Fixtures

- [ ] Bare line-start directive → finding present **and** `toExitCode(report) === 1`.
- [ ] Bare list-item directive → caught.
- [ ] Bare mid-sentence directive → caught.
- [ ] Correctly annotated paragraph directive → clean.
- [ ] Correctly annotated list-item directive → clean.
- [ ] Paraphrased annotation → caught.
- [ ] Canonical sentence present elsewhere in the file but not adjacent to the directive → caught. (Guards against false compliance through distant boilerplate.)
- [ ] Backticked non-skill token after a directive verb → not flagged. Use a subroutine-ID shape (`validation/preflight`) and a script path (`scripts/preflight.ts`), both drawn from live content.
- [ ] Third-person description naming a sibling skill → not flagged. Use `admin-factory-update/SKILL.md:40`'s live "owns and invokes" line verbatim.
- [ ] Bare directive inside a fenced code block → not flagged.
- [ ] Each of the six legacy finding kinds → classified as before, `toExitCode` unchanged.
- [ ] `checkSingularResidue`'s existing fixtures → pass unchanged.

### Workstream E — Authoring templates

Authorized by decision 12 (Option A). The contract carve-out lands before the template edits.

- [ ] Amend the `## What This Contract Does Not Govern` line "issue 02 owns generator and template changes, including `meta-create-skill/SKILL.md` and `_template/SKILL.md`" with an explicit carve-out for cross-skill lane guidance, naming this issue.
- [ ] Record the carve-out in the amendment addendum-log location resolved in Workstream A.
- [ ] Note in the implementation log that issue 02 must be told its template scope was narrowed.
- [ ] `.claude/skills/_template/SKILL.md` — add the cross-skill lane-annotation instruction to the body guidance.
- [ ] `.claude/skills/meta-create-skill/kit/skill-template.md` — same.
- [ ] `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — same, if it carries body guidance.
- [ ] `.claude/skills/meta-create-skill/kit/orchestration.md` — add the sibling-skill invocation lane alongside the existing subroutine-dispatch guidance.
- [ ] `.claude/skills/meta-create-skill/kit/quickref.md` — add a one-line pointer if the quickref indexes contract clauses.
- [ ] Write any template example in compliant form, carrying the canonical sentence. Do not demonstrate the bare anti-pattern.
- [ ] Confirm the template placeholders still satisfy whatever placeholder requirement `_template` declares.
- [ ] Record that these surfaces are outside the scanned set (`findSkillDirs` excludes `_template`; kit files are not `SKILL.md`), so template compliance is a review obligation, not a lint-enforced one.

### Workstream F — Index and verification

- [ ] Update `.claude/docs/reference-index.md` rows for every file whose description or related-docs column drifts, including `skill-shape-contract.md`, `invoke-contract.md`, and `scan-skill-shape.ts`.
- [ ] Run `bun run docs:audit-drift`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run skills:scan`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify:core`.
- [ ] Confirm the negative control: revert one Workstream B annotation, confirm `bun run skills:scan` exits 1, restore it, confirm exit 0.
- [ ] Perform the merge-blocking live observation: run `admin-factory-update` once and confirm the executor routes sub-skill execution through the canonical `Agent` lane with no native `Skill` rejection.
- [ ] Record that observation verbatim in the implementation log, not as a checkbox — one run is evidence, not proof, and a later regression needs something concrete to compare against. `check-issue` holds merge readiness until it is present.

## Preservation Constraints

- `disable-model-invocation: true` stays on all 72 skills, in `_template`, and in the kit templates.
- `invoke-contract.md:167`'s recovery procedure keeps its meaning.
- The `skill-invocation-non-canonical` rule's file, guard condition (`getSkillByName`), and priority slot 19 stay unchanged.
- Composed skills' orchestration semantics, ownership boundaries, and halt behavior stay unchanged.
- No new scanner may duplicate `scan-skill-shape.ts`'s discovery logic.
- The canonical sentence has exactly one authoritative definition, in `skill-shape-contract.md`. Every other occurrence is a verbatim copy.
- `scan-skill-shape.ts`'s existing checks, report shape, and tracker semantics stay intact. **Exit-code behavior is preserved for the six existing non-`size` kinds and for `size`; the new kind is blocking by design.** This carve-out is deliberate — the original unqualified constraint forbade the fix that makes the lint work.
- `checkSingularResidue`'s detection behavior stays byte-identical. The new fence predicate is additive.
- `admin-factory-update/SKILL.md:40` stays unannotated as a negative case.
- The `checkLeafStatic` duplicate emission stays as-is; fixing it here would mask whether the classification change altered legacy output.

## Acceptance Criteria

- [ ] `skill-shape-contract.md` carries an explicit cross-skill lane-annotation requirement under `## SKILL.md Ownership`, holds the single authoritative copy of the canonical sentence, publishes the recognized verb set and the per-form adjacency rule, and registers a new frozen citation anchor.
- [ ] `## What This Contract Does Not Govern` no longer contradicts a scanner-enforced blocking clause.
- [ ] All six cross-skill execution directives are followed by that sentence verbatim, and the post-repair sweep confirms the count is six.
- [ ] `invoke-contract.md` and the rule header state the guard's real reachable set; no surviving framework document claims the rule intercepts native `Skill` calls on flagged skills.
- [ ] `bun run skills:scan` **exits 1** on an introduced bare directive and on a paraphrased annotation, and exits 0 on the repaired repo, proven by fixtures asserting `toExitCode`, not merely finding presence.
- [ ] The six legacy finding kinds retain their current classification, proven by fixture, and adding an unclassified `FindingKind` fails `bun run hooks:typecheck`.
- [ ] No directive-verb false positive on the sixteen live non-skill backtick sites, and no false positive on the two live third-person description lines.
- [ ] `bun run framework:verify:core` passes.
- [ ] A live `admin-factory-update` run is recorded showing first-attempt canonical `Agent`-lane routing with no native `Skill` rejection. This gate blocks merge.
- [ ] `_template/SKILL.md` and the `meta-create-skill` kit templates emit compliant lane wording, and the issue-02 deferral line in `skill-shape-contract.md` records the carve-out naming this issue.

## Done Means

A composed skill's own text tells its executor to spawn through `Agent`, a check in the verify suite exits non-zero the moment that stops being true, and the framework no longer promises an enforcement guard the runtime cannot deliver.

## Grounding Anchors

- `issues/config.yaml` - grounding configuration and lifecycle roots for this issue.
- `.claude/docs/reference-index.md` - grounding index; consulted for the invoke-contract and skill-shape-contract rows.
- `.claude/workflow/orchestrator/invoke-contract.md` - canonical invocation procedure; source of the two false reachability claims and the correct recovery clause.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` - the guard whose reachability is in question; source of the `getSkillByName` gate.
- `.claude/workflow/skill-shape-contract.md` - the contract that must carry the new clause; source of the heading map, the `## Subroutine Ownership` leaf-executor prohibition, the issue-02 template deferral, and the frozen-anchor rule.
- `.claude/hooks/scripts/scan-skill-shape.ts` - existing skill-body scanner; source of the `check*` pattern, the `isShapeFinding`/`classifyFindings`/`toExitCode` classification path, `findSkillDirs` exclusions, the `skillNames` set, `checkSingularResidue`'s actual fence semantics, and the `checkLeafStatic` duplicate.
- `.claude/hooks/tests/test-scan-skill-shape.ts` - existing fixture host and `setupFixture` harness shape.
- `.claude/skills/_template/SKILL.md` - authoring template; grounded absence of cross-skill guidance.
- `.claude/skills/meta-create-skill/kit/` - authoring kit; grounded absence of cross-skill guidance.
- `.claude/skills/admin-factory-update/SKILL.md` - the reported failure site, and the live third-person negative case at line 40.
- `.claude/skills/admin-satellite-decommission/SKILL.md`, `.claude/skills/admin-satellite-decommission-stage2/SKILL.md`, `.claude/skills/admin-satellite-decommission-abort/SKILL.md`, `.claude/skills/admin-satellite-status/SKILL.md`, `.claude/skills/admin-satellite-publish-cadence/SKILL.md` - the other five grounded directive sites, all list-item form.
- `.claude/skills/admin-bootstrap-operator-ds/SKILL.md`, `.claude/skills/cast-draft-changelog/SKILL.md`, `.claude/skills/cast-satellite-status-report/SKILL.md`, `.claude/skills/admin-satellite-approve/SKILL.md`, `.claude/skills/meta-update-skill-subroutines/SKILL.md`, `.claude/skills/admin-design-mini-blueprint/SKILL.md` - live `Run \`X\`` sites where the token is not a skill; the false-positive corpus the check must not flag.
- `.claude/skills/write-content/SKILL.md` - second live third-person description case.
- `package.json` - verify-suite composition; confirms `skills:scan` runs inside `framework:verify:core` with no `--tracker`.
- `issues/.scripts/lifecycle.ts` - lifecycle state creation and phase resolution for this issue root.

## Doc/Code Tensions

- **Confirmed, and the seed's central claim holds.** `invoke-contract.md:10` and `:165` describe the `skill-invocation-non-canonical` guard as blocking native `Skill` calls, and `skill-invocation-non-canonical.ts:5-7` claims it "Blocks registered framework skills from using the native Skill tool". All 72 registered skills set `disable-model-invocation: true`, and harness rejection precedes PreToolUse, so the rule's reachable set for registered skills is empty. The docs describe an enforcement path the runtime does not honor.
- **Resolved: the seed's count.** The seed asserted "at least seven composed skills" including an operator-DS bootstrap and a drip wrapper. The completed sweep finds six. `admin-bootstrap-operator-ds/SKILL.md` does carry four `Run \`X\`` directives, but every target is a subroutine ID (`validation/preflight`, `prep/load-operator-persona`, `validation/post-bootstrap`, `finalize/write-bootstrap-log`), not a skill. The seed counted directive *prose* without resolving targets. Six is correct; the discrepancy is explained, not open.
- **Diverged: the scanner cannot fail on a new finding kind.** `## What This Contract Does Not Govern` states the scanner "owns line-budget enforcement, optional operator-supplied tracker exemptions, catalog presence, ID surjection, plural-field visibility, singular-field residue, and leaf-static checks" and that legacy shape findings are non-blocking pending a `migrated` tracker row. Live, `isShapeFinding`/`classifyFindings`/`toExitCode` make *every* non-`size` kind non-blocking unconditionally, and no tracker is supplied under `skills:scan`. The contract's staged-rollout framing implies an opt-in gate that does not exist; the code has a blanket exclusion. Both surfaces need reconciling.
- **Diverged: the tracker is not a committed allowlist.** `## Purpose and Scope` describes exemption rows as operator-supplied via `--tracker`, which matches `scanRepo`'s conditional parse — but the grill's settled fork assumed the tracker could serve as a repo-committed exemption surface for the verify suite. It cannot: `skills:scan` passes no `--tracker`. Recorded as a decision-input divergence, resolved in `## Decision` item 8.
- **Diverged: no composition/orchestration heading exists.** The `Agent`-lane statement at `skill-shape-contract.md:56` sits inside `## Subroutine Ownership`, directly beneath a prohibition on subroutines spawning `Agent` workers. Any citation to a "composition vs orchestration boundary" heading in this contract resolves to nothing.
- **Diverged: `checkSingularResidue` does not skip fence contents.** It tracks fence state but applies `singularHandoffPattern` to every non-delimiter line; fence state gates only the YAML/JSON `subroutine:` key branch. Any claim that the file already contains a reusable fence-skipping primitive is false.
- **Resolved ownership conflict.** `## What This Contract Does Not Govern` assigns `meta-create-skill/SKILL.md` and `_template/SKILL.md` to issue 02 by path, while this issue's authoring layer targets exactly those files. Not a doc-versus-code mismatch but a doc-versus-issue-scope one. Escalated as decision 12 and resolved by the operator in favor of claiming the surfaces here; the deferral line is amended with an explicit carve-out rather than silently overridden.
- **Not a defect, but worth recording.** The seed frames the rule as universally dead. It is dead only for flagged skills; `skill-invocation-non-canonical.ts:25` still gates on registry membership, so the rule would fire for a registered skill that dropped the flag. The correction is a reachability qualification, not a deletion mandate.
- **Vocabulary resolution.** The seed uses "Agent/Task lane". `invoke-contract.md:12` records that Claude Code formerly exposed the spawn tool as `Task` and that Tamdoma now recognizes only `Agent`, with no legacy alias in `normalize.ts`. This brief uses **canonical `Agent` spawn lane** throughout.
- **Index drift spot-check.** `.claude/docs/reference-index.md` rows referencing `skill-shape-contract.md` and `invoke-contract.md` were consulted and match live file existence and subject matter. No row-level drift observed for the files this issue touches; rows will need updating after Workstreams A and D change those files' responsibilities.
- **External, recorded as constraint context.** Upstream Claude Code docs describe `disable-model-invocation` as blocking only autonomous invocation while preserving slash-command access; upstream reports (#26251, #38969, #43809) indicate broader blocking, and #17283 records that the native `Skill` tool ignores `context: fork`. Out of scope per the seed; harness semantics are taken as-is.

## Addendum Log

- 2026-07-25 — Imported from `issues/open/skill-invocation-lane.md`; planning brief seeded with grounded scan of all 72 registered skills, the six composed directive sites, and the `scan-skill-shape.ts` extension point. Operator requested an interview, so the planning grill gate fires in place of the creating consultant's first independent position.
- 2026-07-25 — Planning grill round 1 complete: six operator answers sharpened annotation form (fixed canonical sentence), lint host (extend `scan-skill-shape.ts`), rule disposition (keep and correct docs), sweep breadth (all directive forms, `SKILL.md` only), acceptance gating (live `admin-factory-update` run blocks merge), and example handling (existing tracker allowlist).
- 2026-07-25 — Planning synthesis: merged both independent positions and both rebuttals. Added the finding-classification repair as an ordered precondition, retired the tracker-exemption deliverable, relocated the contract clause to `## SKILL.md Ownership`, corrected the fence-primitive assumption, closed the sweep at six sites with the false-positive corpus recorded, resolved third-person discrimination by base-form matching, and escalated the `_template` / `meta-create-skill` ownership conflict with issue 02 as decision 12.
- 2026-07-25 — Operator resolved decision 12 as Option A: this issue claims the template surfaces and amends the issue-02 deferral line with an explicit carve-out. `## Decision` finalized; Workstream E unblocked with the carve-out ordered before the template edits. All twelve decisions settled; the brief awaits approval to begin implementation planning.
