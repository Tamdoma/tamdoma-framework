# Implementation Brief

Seed: `issues/open/skill-invocation-lane.md`
Planning brief: `issues/open/skill-invocation-lane/planning/plan.md`

## Inherited Intent Snapshot

**Requested change**: Make cross-skill invocation inside composed framework skills resolve to the canonical `Agent` spawn lane on the first attempt, and stop the framework from documenting an enforcement guard that cannot fire.

**Execution outcome sought**: The contract clause landed under `## SKILL.md Ownership` with a new frozen anchor, six composed directives annotated with the canonical sentence verbatim, the two false reachability claims plus the rule header and the scanner header corrected, a blocking check in `scan-skill-shape.ts` proven to fail before it passes, authoring templates carrying the guidance under an explicit contract carve-out, reference-index rows refreshed, `framework:verify:core` green, and the live `admin-factory-update` observation recorded.

**Why this implementation matters now**: The operator's `admin-factory-update` run followed the bare directive ``Run `admin-fetchmerge` `` into a native `Skill` call, the harness refused it before PreToolUse, and the framework's corrective message never appeared. Until the composed skill's own prose names the lane, recovery depends on whether `invoke-contract.md` happens to be in the executor's context.

**Constraints and exclusions**: Do not change `disable-model-invocation: true` on any skill, in `_template`, or in the kit templates. Do not treat harness rejection ordering as fixable and do not track the upstream issues. Inline execution after a rejection stays forbidden. No changes to the orchestrator runtime model, handoff schema, spawn-authority gates, library injection, or declared-output windows. Subroutine markdown stays out of scope. `## Preservation Constraints` in the planning brief binds this execution in full.

**Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: no new module, no new package script, no standalone lint command, no tracker allowlist, no markdown-parsing dependency, and no shared abstraction consumed by unrelated checks.

**Execution trigger**: Both implementation consultants wrote independent positions and one rebuttal each. Every fork is resolved on evidence. The brief awaits approval to become execution-ready.

## Implementation Scope

- `.claude/workflow/skill-shape-contract.md` — the cross-skill lane clause under `## SKILL.md Ownership`, the single authoritative canonical sentence, the blocking-by-default statement for new scanner finding kinds, one new frozen anchor in `## Citation Anchors`, and three narrow current-state repairs (`## Purpose and Scope`'s generators/templates clause, the issue-02 deferral bullet, the scanner-deferral sentence in `## What This Contract Does Not Govern`).
- The six registered `SKILL.md` bodies listed in the planning brief's `## Observed Symptom`.
- `.claude/workflow/orchestrator/invoke-contract.md` — `:10` and `:165` reachability claims; `:167` preserved in substance.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` — header comment lines 5-7 only; guard condition, priority 19, and behavior unchanged.
- `.claude/hooks/scripts/scan-skill-shape.ts` — the exhaustive classification map, `isShapeFinding`, one new `FindingKind` member, `checkCrossSkillLane`, a local fence predicate, the `scanRepo` wiring, and the header's exit-code line.
- `.claude/hooks/tests/test-scan-skill-shape.ts` — new fixtures; existing fixtures supplemented, never rewritten.
- `.claude/skills/_template/SKILL.md` and `.claude/skills/meta-create-skill/kit/*` — authoring guidance, authorized by decision 12 and gated behind the contract carve-out.
- `.claude/docs/reference-index.md` — only rows whose descriptions actually drift.

## Non-Goals

Inherited verbatim in force from the planning brief's `## Non-Goals`. Restated here only where execution could drift into them:

- No change to `checkSingularResidue`'s detection behavior, fence semantics, or fixtures.
- No fix for `checkLeafStatic`'s duplicate `Agent(` emission — leaving it makes legacy-output comparison honest.
- No change to `classifyFindings`'s `migrated` branch, `shapeChecksFromFindings`, or `renderJsonReport`.
- No new `shape_checks` key for the new kind.
- No runtime markdown-section parser coupling the scanner constant to the contract prose.
- No regeneration of `.claude/hooks/checksums.json`.
- No `package.json` change; `skills:scan` already runs inside `framework:verify:core`.

## Deliverables

1. The contract clause under `## SKILL.md Ownership`, publishing the recognized verb set, name-resolution requirement, per-form adjacency rule in line terms, exact-match semantics, and the single authoritative canonical sentence.
2. A statement in the contract that new scanner finding kinds default to blocking, so the classification is a documented decision rather than a free parameter.
3. One new frozen anchor ID in `## Citation Anchors`. No contract `## Addendum Log` section is created.
4. Three narrow current-state contract repairs (scope clause, issue-02 deferral bullet, scanner-deferral sentence).
5. An exhaustive `Record<FindingKind, 'blocking' | 'report-only'>` in `scan-skill-shape.ts`, read by `isShapeFinding`, preserving all seven current classifications exactly.
6. `checkCrossSkillLane(skill, skillNames, root)` plus the `cross_skill_lane` `FindingKind`, classified blocking, wired into `scanRepo`.
7. Fixtures: the planning brief's twelve, plus self-non-triggering, wrapped-list-item, multi-line-paragraph, and both live third-person cases — all asserting `toExitCode`.
8. Six annotated `SKILL.md` directive sites, verbatim.
9. Corrected reachability prose in `invoke-contract.md`, the rule header, and the scanner header's exit-code line.
10. Authoring-template guidance in `_template/SKILL.md` and the four named kit files.
11. Refreshed reference-index rows for the directories and files whose descriptions drift.
12. Four recorded observations in this brief's `## Addendum Log`: the `tsc` exhaustion proof, the red/green scanner proof, the negative control, and the live `admin-factory-update` run.

## Judge Synthesis And Decisions

Both consultants proposed the same spine and the same seven-stage order: classify before adding the kind, prove red, repair prose, prove green, then contract, templates, index, and verification. Neither reopened a settled planning decision. The forks below are the only places they diverged; each is resolved on live evidence, and no fork needs an operator call.

**S1. The live `admin-factory-update` observation is performed during implementation; `check-issue` only holds merge.** Codex's change set 7 deferred the run to the check phase because automated implementation cannot manufacture operator-visible harness evidence. That is true about who can *fake* the evidence and wrong about who *produces* it. The approved brief makes performing the run an implementation checklist item and assigns `check-issue` only the hold. Deferring performance would let the issue reach `C-ready` with the annotated prose never once exercised, and would turn `check-issue` from a verifier into the generator of its own primary evidence.

**S2. The schema-version question is closed with "no obligation," not carried as an open item.** All three capture functions in the producer gate collect changes under the git pathspec `-- .claude/schemas/` and nothing else, and the analyzer requires a top-level string `version` on every collected file. (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts#captureIndexInputs`; `#captureWorktreeInputs`; `#captureUntrackedInputs`; `.claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts#analyzeSchemaChanges`) This issue edits no file under `.claude/schemas/`, so no `SKILL.md` prose edit can trigger `test:schema-version-gate` or `test:schema-version-bumps`. The checklist item is struck rather than deferred.

**S3. The checksum question is closed by checking the owning surface, and the answer is "record the stale row."** Codex was right that staleness must not be pre-authorized before the owning contract is read, so it was read during synthesis. `generate-checksums.ts` skips the `scripts/` directory, so `.claude/hooks/checksums.json` carries a row for `tests/test-scan-skill-shape.ts` and none for `scripts/scan-skill-shape.ts`. (`.claude/hooks/scripts/generate-checksums.ts#getTsFiles`; `.claude/hooks/checksums.json`) No script consumes `.claude/hooks/checksums.json` — `verify-astro-checksums.ts` verifies a different file, `.spec/checksums.json`, for Astro projects. (`.claude/hooks/scripts/verify-astro-checksums.ts`) Nothing gates on the row and the generator rewrites `_generated` plus every hash, so regenerating would bury this diff in unrelated churn. Record the stale row and do not regenerate.

**S4. Adjacency is published in line terms before `checkCrossSkillLane` is written.** Codex deferred to "the form-specific adjacency point" without stating it. The single live paragraph directive wraps five physical lines, from ``Run `admin-fetchmerge` as the independent merge owner`` through "Do not extract or re-implement its merge logic here." (`.claude/skills/admin-factory-update/SKILL.md:49-53`) A line-scoped paragraph check would look for the sentence on the directive's own line and miss it wherever the annotation lands. The definition is copied three ways — contract clause, matcher, fixtures — so it must exist on paper first. Note that Claude's own position said the paragraph "wraps across three lines"; the live span is five, and the five-line reading governs.

**S5. Two live third-person negative cases, both preserved.** `admin-factory-update/SKILL.md:40` sits inside an edited file, so a regression there shows in the diff. `write-content/SKILL.md:448` sits entirely outside the edited skill set, which makes it the more valuable control: only it proves the matcher did not widen to inflected forms in a file no other checklist item touches. (`.claude/skills/write-content/SKILL.md:448`)

**S6. The D1 baseline is a captured JSON diff over classification-bearing fields, timing excluded.** Both consultants converged here from opposite directions. "Run the scanner before adding the kind" produces nothing comparable unless output is captured, and the exit code is unchanged by construction under D1, so an unchanged exit code cannot distinguish a correct map from one that mis-slots a legacy kind into `violations`. Claude's original "byte-identical document" was too strong because `renderJsonReport` emits `elapsed_ms`. (`.claude/hooks/scripts/scan-skill-shape.ts#renderJsonReport`) Compare `skills`, `violations`, `shape_findings`, `regressions`, `tracker_orphans`, and `scanner_errors` with timing removed.

**S7. No contract addendum-log obligation, and the anchor count is fifteen.** The frozen-anchor sentence attaches the addendum-log requirement to *renaming* an anchor. This issue adds one and renames none, so no `## Addendum Log` section is invented in a frozen-anchor contract; the amendment is recorded in this brief's log. The live list holds fifteen anchors, not the planning brief's twelve. (`.claude/workflow/skill-shape-contract.md#Citation-Anchors`)

**S8. The contract carve-out has two homes.** `## Purpose and Scope` independently states the contract "does not migrate any skill, change hook/runtime validation, set scanner thresholds, or update generators/templates," so amending only the issue-02 deferral bullet would leave the scope paragraph asserting the opposite in the same file. (`.claude/workflow/skill-shape-contract.md#Purpose-and-Scope`) Both sentences get the narrow repair, and both land before any template edit.

**S9. The exhaustive map lives in `scan-skill-shape.ts`, and its negative proof is transient.** `tsconfig.hooks.json` includes `.claude/hooks/**/*.ts` but excludes `.claude/**/tests/**`, so `hooks:typecheck` never type-checks the fixture file. A test-file-only exhaustiveness assertion would enforce nothing, and a committed unclassified member would fail the suite permanently. Add a throwaway member, observe `tsc` reject it, revert, record the output. (`tsconfig.hooks.json`: `include`, `exclude`)

**S10. `docs:audit-drift` is run but is not evidence for this issue's rows.** `framework:verify:core` reaches the auditor as `audit-reference-index-drift.ts --self-test`, which runs internal fixtures and prints `audit-reference-index-drift: self-test ok` rather than auditing the working diff. Index-row accuracy and template compliance are review obligations, and `check-issue` must be told which acceptance criteria rest on review. (`package.json#scripts`; `issues/.scripts/audit-reference-index-drift.ts`)

**S11. The scanner header's exit-code line is a third false-documentation surface and changes with the code it describes.** Header line 9 currently reads "Exit codes: 0 clean or report-only legacy shape findings; 1 size violations, migrated regressions, or tracker-row findings." After D1 and D3 exit 1 also covers cross-skill-lane findings. It is amended in the same change set as D3, not in the reachability workstream. Line 17's `shape_findings` stability statement stays true precisely because the new kind never enters that array, so it is left alone. (`.claude/hooks/scripts/scan-skill-shape.ts`: header `Exit codes`, `Stability contracts`)

**S12. The canonical sentence is finalized before anything is written, and it must not match its own grammar.** It is copied to seven places and matched exactly, so its wording is the highest-fanout decision left. Five of six live directives read ``Invoke `X` …``, so a sentence beginning "Invoke through the canonical lane:" produces a stutter at five sites and opens with a verb from the published recognition set. Codex independently endorsed the replacement wording, and the planning brief explicitly left exact final wording to implementation, so this does not reopen decision 1. The adopted sentence is:

> Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.

A fixture proves the sentence alone in a `SKILL.md` body produces no finding. An annotation that triggers the check would make every compliant site permanently dirty.

**Fallback, not recommended.** If the typed map fights the file's shape, widen `isShapeFinding` to a two-member blocking test and drop the compile-time guarantee. It preserves all seven classifications and makes the new kind blocking today, but if taken, acceptance criterion 6's `tsc` clause must be struck rather than quietly reinterpreted.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

1. **The exhaustion proof is transient by nature.** Nothing committed records that the map is exhaustive, only that it currently compiles. A future contributor could widen `FindingKind` and satisfy `tsc` by classifying the new member `report-only`, reproducing this issue's defect. Mitigated by the contract statement that new scanner finding kinds default to blocking — the only durable part of the fix.
2. **Seven-way wording drift.** The sentence lives in the contract and six bodies, matched exactly. A copy-edit at one site turns the build red, so the failure message must quote the full expected sentence. Load-bearing, not a nicety.
3. **The sentence embeds an infrastructure path.** If `handoff-resolver.ts` moves, six skill bodies and the contract break together. Acceptable and arguably desirable — the lint names all six sites immediately — but recorded so a future mover is not surprised.
4. **Boilerplate weight in scannable process lists.** Five sites sit in short numbered `## Process` lists whose value is quick scanning; each annotated item roughly triples in length. Decision 1 settles the form, so this is a cost to accept and the strongest argument for keeping the sentence short.
5. **Verify-suite silence on two surfaces.** Neither index-row accuracy (`--self-test` only) nor template compliance (`findSkillDirs` excludes `_template`; kit files are not `SKILL.md`) is machine-checked. Two of ten acceptance criteria rest on review.
6. **False positives from a general matcher.** Sixteen-plus live `Run \`X\`` sites take subroutine IDs, script paths, or a blueprint field. Name resolution against `skillNames` before any adjacency check is what prevents them; a bare verb-plus-backtick matcher fails on unmodified content.
7. **Parser overreach.** Prose scoping can become a markdown-parser project. Implement only the three published forms and no speculative grammar.
8. **The live gate is non-deterministic.** It observes one model's routing choice on one run. A pass is evidence, not proof; a fail may be run variance. Recording the run verbatim is what gives a later regression something concrete to compare against.

## Ordered Execution Structure

The load-bearing sequencing constraint from the planning brief holds: the classification repair lands and is verified before the check is written, and the check is observed failing against unrepaired content before the prose repair runs. Additionally, the contract carve-outs land before any template edit, and adjacency is written down before `checkCrossSkillLane` is coded.

### Stage 0 — Pre-execution

- [ ] Finalize the canonical sentence exactly as adopted in S12. Confirm it reads correctly after both live directive forms and does not open with a verb from the recognition set.
- [ ] Write the per-form adjacency definition in line terms (see Stage 3) into a scratch note before coding, since it is copied into the contract clause, the matcher, and the fixtures.
- [ ] Capture `bun run skills:scan --json` to a scratch baseline file before any edit.
- [ ] Record in this brief's log that the schema-version obligation is closed per S2 and the checksum question is closed per S3. Neither is a runtime check to perform later.

### Stage 1 — Classification foundation, before any new kind exists

- [ ] Add `Record<FindingKind, 'blocking' | 'report-only'>` in `.claude/hooks/scripts/scan-skill-shape.ts`: `size` blocking, the six legacy kinds report-only.
- [ ] Rewrite `isShapeFinding` to read the map. Do not move its call sites in `classifyFindings`.
- [ ] Leave `classifyFindings`'s `migrated` branch, `shapeChecksFromFindings`, and `renderJsonReport` untouched.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run skills:scan --json`, diff against the Stage 0 baseline, and confirm `skills`, `violations`, `shape_findings`, `regressions`, `tracker_orphans`, and `scanner_errors` are identical with timing excluded. An unchanged exit code alone does not discharge this item.
- [ ] Temporarily add an unclassified `FindingKind` member, confirm `bun run hooks:typecheck` fails, revert, and record the failure output verbatim in this brief's log.

### Stage 2 — The check, and the red proof

- [ ] Add the `cross_skill_lane` `FindingKind` member and classify it blocking in the map.
- [ ] Add `checkCrossSkillLane(skill, skillNames, root)` following the existing `check*` convention, matching the precedent of `checkCatalogPresence(skill, catalog, root)` and `checkIdSurjection(skill, catalogRows, root)`.
- [ ] Wire it into `scanRepo`'s findings composition, passing the `skillNames` set `scanRepo` already builds. Do not import `getSkillByName`; runtime registry lookup belongs to the enforcement layer.
- [ ] Read `skill.content` only. Do not iterate `skill.markdownFiles`.
- [ ] Report through the existing `makeFinding(skill, root, kind, message, filePath, line)` helper so paths and line numbers match sibling checks.
- [ ] Declare the base-form verb set as a named constant. Do not inline it in a regex and do not accept inflected forms.
- [ ] Resolve every backticked token against `skillNames`. An unresolved token is never a finding.
- [ ] Add a fence predicate local to this check and skip fenced content. Do not touch `checkSingularResidue`.
- [ ] Define the canonical sentence once as a named constant in this file; the contract holds the authoritative prose copy. Do not parse the contract at runtime.
- [ ] Implement the pass condition as an exact match at the adjacency position for the directive's form. No fuzzy matching, no keyword proximity, no whole-file search.
- [ ] Quote the full expected canonical sentence in the failure message.
- [ ] Amend the file header's exit-code line to include the new blocking kind. Leave the `shape_findings` stability line unchanged.
- [ ] Run the scanner against the still-unrepaired six sites and record exit 1 verbatim. The check must be observed failing before Stage 4 runs.

### Stage 3 — Adjacency, in line terms

The definition published in the contract, implemented in the matcher, and asserted in fixtures:

- **List-item form** — the directive line plus any indented continuation lines up to the next blank line or next list marker. All five live list-item sites are single physical lines, so the sentence lands on the same line; continuation handling exists so a future wrapped item is not a false positive.
- **Paragraph form** — the containing block, plus the next non-empty block when the sentence is not inside it. Block-based, not line-based: the one live paragraph directive spans five physical lines (`.claude/skills/admin-factory-update/SKILL.md:49-53`).
- **Table-cell form** — the same cell. Zero live instances; implement the published minimum and no adjacent-cell grammar.

### Stage 4 — Fixtures

- [ ] The planning brief's twelve fixtures, unchanged in intent.
- [ ] Plus: the canonical sentence alone in a body produces no finding (self-non-triggering).
- [ ] Plus: a wrapped multi-line list item annotated on its continuation line is clean.
- [ ] Plus: a multi-line paragraph directive annotated in the following block is clean.
- [ ] Plus: `write-content/SKILL.md:448`'s live third-person line verbatim → not flagged, alongside `admin-factory-update/SKILL.md:40`'s.
- [ ] Assert `toExitCode` in every positive case, not finding presence.
- [ ] Supplement the existing legacy exit-code fixtures; do not rewrite them. They are the D1 regression baseline.

### Stage 5 — Directive repair, and the green proof

- [ ] Annotate all six sites verbatim per the planning brief's per-file list.
- [ ] Leave `admin-factory-update/SKILL.md:40` unannotated as a live negative case.
- [ ] Leave `write-content/SKILL.md:448` untouched as the out-of-set negative control.
- [ ] Preserve surrounding ownership and halt language verbatim at every site, including `admin-factory-update`'s "Do not extract or re-implement its merge logic here."
- [ ] Re-run the independent resolution sweep; confirm the count is still six.
- [ ] Run `bun run skills:scan` and record exit 0 verbatim.

### Stage 6 — Contract

- [ ] Insert the clause under `## SKILL.md Ownership`. Do not place it in `## Subroutine Ownership`.
- [ ] Publish in the clause: the recognized base-form verb set, the name-resolution requirement, the per-form adjacency rule from Stage 3, exact-match semantics (paraphrase is a violation, not a style choice), and the single authoritative canonical sentence.
- [ ] State that third-person description (`invokes`, `runs`) is not a directive.
- [ ] State that new scanner finding kinds default to blocking (risk 1 mitigation).
- [ ] Add the new frozen anchor ID to `## Citation Anchors`. No addendum-log entry is required and no `## Addendum Log` section is created; the obligation attaches to renaming.
- [ ] Repair `## Purpose and Scope`'s "does not … update generators/templates" clause with the narrow Option-A carve-out naming this issue.
- [ ] Repair the `## What This Contract Does Not Govern` deferral bullet "issue 02 owns generator and template changes…" the same way. Both sentences, not just the bullet.
- [ ] Repair the scanner-deferral sentence so "Legacy shape findings are reported but non-blocking…" no longer contradicts a scanner-enforced blocking clause. Keep it current-state and narrow.
- [ ] Confirm no contradiction with the `disable-model-invocation` passage or the `## Subroutine Ownership` `Agent`-lane prohibition.
- [ ] Correct the anchor count if any prose states it; the live list holds fifteen.

### Stage 7 — Reachability

- [ ] `invoke-contract.md:10` — replace the unqualified "blocks those calls at priority slot `19`" with the real reachable set.
- [ ] `invoke-contract.md:165` — qualify "refuses that lane before `handoff-schema`" the same way.
- [ ] Preserve `:167` verbatim in substance; the post-rejection no-inline recovery clause is correct and load-bearing.
- [ ] `skill-invocation-non-canonical.ts:5-7` — correct the header comment to state the flagged-skill reachability gap. Guard condition, `run` logic, and priority 19 unchanged.
- [ ] Decide whether the block message at `:30` needs any change or is already correct for the cases it reaches.
- [ ] Grep `.claude/workflow/` and `.claude/docs/` for any other statement of the guard's blocking behavior and correct each.
- [ ] Confirm the correction does not weaken the prohibition itself — native `Skill` invocation stays non-canonical.

### Stage 8 — Authoring templates

- [ ] Confirm both Stage 6 carve-outs are in place before touching any template.
- [ ] `.claude/skills/_template/SKILL.md` — add the cross-skill lane-annotation instruction to the body guidance.
- [ ] `.claude/skills/meta-create-skill/kit/skill-template.md` — same.
- [ ] `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — same, if it carries body guidance.
- [ ] `.claude/skills/meta-create-skill/kit/orchestration.md` — add the sibling-skill invocation lane alongside the existing subroutine-dispatch guidance.
- [ ] `.claude/skills/meta-create-skill/kit/quickref.md` — add a one-line pointer if the quickref indexes contract clauses.
- [ ] Write every template example in compliant form, carrying the canonical sentence. Do not demonstrate the bare anti-pattern.
- [ ] Confirm the template placeholders still satisfy whatever placeholder requirement `_template` declares.
- [ ] Confirm `disable-model-invocation: true` is unchanged in `_template` and every kit template.
- [ ] Note in this brief's log that issue 02's template scope narrowed and it must be told.

### Stage 9 — Index and verification

- [ ] Update the `.claude/hooks/scripts/` **directory** row. There is no file-level row for `scan-skill-shape.ts`.
- [ ] Update the `.claude/workflow/skill-shape-contract.md` and `.claude/workflow/orchestrator/invoke-contract.md` rows.
- [ ] Update the `.claude/skills/_template/` and `.claude/skills/meta-create-skill/` directory rows if their descriptions now understate lane guidance.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run skills:scan`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify:core`.
- [ ] Run `bun run docs:audit-drift`, and record that its `--self-test` mode audits no row from this diff.
- [ ] Negative control: revert one Stage 5 annotation, confirm exit 1, restore it, confirm exit 0. Record both observations.
- [ ] Perform the live observation: run `admin-factory-update` once and confirm the executor routes sub-skill execution through the canonical `Agent` lane with no native `Skill` rejection. Record it verbatim in this brief's log.
- [ ] Tell `check-issue` which acceptance criteria are review-only: reference-index row accuracy and template compliance. `check-issue` holds merge readiness until the live observation is present.

## Review Addendum

Pending — populated by `check-issue`.

## Regression Checklist

- [ ] All seven current `FindingKind` classifications preserved exactly: `size` blocking, the six legacy kinds report-only.
- [ ] The existing `toExitCode` fixtures — exit 0 per legacy kind, exit 1 for size, exit 2 for header/status/line-budget/tracker-missing, exit 1 for tracker orphan and migrated regression, exit 0 on the live repo — all pass unchanged.
- [ ] JSON report shape unchanged: `shapeChecksFromFindings` still returns exactly its five keys and `renderJsonReport` re-emits exactly those five. The new kind adds no `shape_checks` key.
- [ ] `classifyFindings`'s `migrated` branch behavior unchanged.
- [ ] `checkSingularResidue`'s detection behavior byte-identical; its fixtures pass unchanged. The new fence predicate is additive.
- [ ] `checkLeafStatic`'s duplicate emission still present and unchanged.
- [ ] No false positive on the sixteen-plus live `Run \`X\`` non-skill sites: `admin-bootstrap-operator-ds` (subroutine IDs), `cast-draft-changelog` and `cast-satellite-status-report` (script paths), `admin-satellite-approve`, `meta-update-skill-subroutines`, and `admin-design-mini-blueprint`'s `parallel-with` blueprint field.
- [ ] No false positive on either live third-person line: `admin-factory-update/SKILL.md:40` and `write-content/SKILL.md:448`.
- [ ] The canonical sentence itself produces no finding.
- [ ] `skill-invocation-non-canonical`'s file, `getSkillByName` guard, priority 19, and block behavior unchanged.
- [ ] `invoke-contract.md:167`'s recovery procedure keeps its meaning; inline execution after a rejection stays forbidden.
- [ ] `disable-model-invocation: true` unchanged on all 72 skills, in `_template`, and in the kit templates.
- [ ] Composed skills' orchestration semantics, ownership boundaries, and halt behavior unchanged; only lane wording added.
- [ ] No `package.json` change; `skills:scan` still reached through `framework:verify:core` with no `--tracker`.
- [ ] `.claude/hooks/checksums.json` not regenerated; the stale `tests/test-scan-skill-shape.ts` row recorded, not repaired.

## Rollout Notes

- Every change is repo-local text and a static scanner check. There is no runtime migration, no schema change, and no state to roll forward.
- The only build-visible behavior change is that `bun run skills:scan` — and therefore `framework:verify:core` — begins exiting 1 on a bare cross-skill directive. Stage 5 lands the six annotations in the same change as Stage 2's check, so the suite is never left red between stages.
- Reverting is a single `git revert` of the branch; nothing outside the repo observes the change.
- Issue 02 must be notified that its template scope narrowed by the Stage 6 carve-out.
- Four observations are recorded as prose in `## Addendum Log`, not as checkboxes, because a later regression needs something concrete to compare against: the `tsc` exhaustion failure, the scanner red/green pair, the negative control, and the live `admin-factory-update` run.

## Done Means

A composed skill's own text tells its executor to spawn through `Agent`, `bun run skills:scan` exits non-zero the moment that stops being true, the framework no longer promises an enforcement guard the runtime cannot deliver, and a recorded live run shows the annotated prose routing an executor correctly on the first attempt.

## Grounding Anchors

- `.claude/hooks/scripts/scan-skill-shape.ts` - the scanner being extended; source of `FindingKind`'s seven members, `isShapeFinding`, `classifyFindings`, `toExitCode`, `makeFinding`, `shapeChecksFromFindings`, `renderJsonReport`'s `elapsed_ms`, the `skillNames` set, `findSkillDirs` exclusions, and the header's exit-code and stability lines.
- `.claude/hooks/tests/test-scan-skill-shape.ts` - existing fixture host; source of the `toExitCode` assertion inventory that is the D1 regression baseline.
- `tsconfig.hooks.json` - `include`/`exclude`; proves `hooks:typecheck` never type-checks the fixture file.
- `.claude/workflow/skill-shape-contract.md` - the contract carrying the new clause; source of the heading map, the frozen-anchor renaming rule and fifteen-anchor list, the `## Purpose and Scope` generators/templates clause, the issue-02 deferral bullet, and the scanner-deferral sentence.
- `.claude/workflow/orchestrator/invoke-contract.md` - source of the two false reachability claims at `:10` and `:165` and the correct recovery clause at `:167`.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` - the guard whose reachability is corrected; source of the `getSkillByName` gate in `run` and the priority-19 header.
- `.claude/hooks/infrastructure/handoff-resolver.ts` - the path the canonical sentence cites.
- `.claude/skills/admin-factory-update/SKILL.md` - the reported failure site; the five-line paragraph directive at `49-53` and the third-person negative case at `40`.
- `.claude/skills/admin-satellite-decommission/SKILL.md`, `.claude/skills/admin-satellite-decommission-stage2/SKILL.md`, `.claude/skills/admin-satellite-decommission-abort/SKILL.md`, `.claude/skills/admin-satellite-status/SKILL.md`, `.claude/skills/admin-satellite-publish-cadence/SKILL.md` - the five list-item directive sites.
- `.claude/skills/write-content/SKILL.md` - the out-of-set third-person negative control at `448`.
- `.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts` - all three capture functions' `.claude/schemas/` pathspec; closes the schema-version question.
- `.claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts` - `analyzeSchemaChanges`'s top-level `version` requirement; the other half of that answer.
- `.claude/hooks/scripts/generate-checksums.ts` - `getTsFiles` skips `scripts/`; explains which rows exist in `checksums.json`.
- `.claude/hooks/checksums.json` - carries `tests/test-scan-skill-shape.ts`, no `scripts/scan-skill-shape.ts` row.
- `.claude/hooks/scripts/verify-astro-checksums.ts` - verifies `.spec/checksums.json`, not the hooks checksum file; establishes that nothing consumes it.
- `.claude/docs/reference-index.md` - grounding index; source of the directory-row granularity for `.claude/hooks/scripts/`, `_template`, and `meta-create-skill`.
- `issues/.scripts/audit-reference-index-drift.ts` - the `--self-test` branch that bypasses the working-diff audit.
- `package.json` - verify wiring; `skills:scan` inside `framework:verify:core` with no `--tracker`, and `docs:audit-drift` passing `--self-test`.
- `issues/.scripts/lifecycle.ts` - phase resolution and guarded transitions for this issue root.
- `issues/config.yaml` - grounding configuration.
- `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/` - the authoring surfaces claimed under decision 12.

## Doc/Code Tensions

- **Confirmed: the seven-member `FindingKind` union.** `FindingKind` is exactly `size`, `catalog_presence`, `id_shape`, `surjection`, `plural_field`, `singular_residue`, `leaf_static`, so "preserve all seven current classifications" is a complete statement of the D1 obligation. (`.claude/hooks/scripts/scan-skill-shape.ts#FindingKind`)
- **Confirmed: the existing fixtures already are the baseline.** The suite asserts `toExitCode === 0` for each of the six legacy kinds and `=== 1` for size, so those fixtures are supplemented rather than rewritten. (`.claude/hooks/tests/test-scan-skill-shape.ts`)
- **Diverged: the JSON report is not byte-stable.** `renderJsonReport` emits `elapsed_ms`, which varies per run, so the D1 preservation claim compares the six classification-bearing fields with timing excluded rather than the whole document. (`.claude/hooks/scripts/scan-skill-shape.ts#renderJsonReport`)
- **Diverged: the scanner header's exit-code line becomes false.** Header line 9 names only size, migrated, and tracker-row findings as exit-1 causes. After D1 and D3 it must include the cross-skill-lane kind. Line 17's `shape_findings` stability claim stays true and is left alone. (`.claude/hooks/scripts/scan-skill-shape.ts`: header `Exit codes`, `Stability contracts`)
- **Diverged: `hooks:typecheck` cannot see the fixture file.** `tsconfig.hooks.json` includes `.claude/hooks/**/*.ts` but excludes `.claude/**/tests/**`, so the exhaustive map must live in the scanner and acceptance criterion 6's `tsc` clause must be discharged as a transient observation rather than a committed test. (`tsconfig.hooks.json`: `include`, `exclude`)
- **Confirmed: the frozen-anchor obligation attaches to renaming.** The live sentence requires an addendum-log entry when an existing anchor is renamed. This issue adds one and renames none, so no contract `## Addendum Log` section is created. The live list holds fifteen anchors, not the planning brief's twelve. (`.claude/workflow/skill-shape-contract.md#Citation-Anchors`)
- **Diverged: the Option-A carve-out has two homes.** `## Purpose and Scope` independently disclaims updating generators/templates, so amending only the issue-02 deferral bullet would leave the same file asserting the opposite. Both sentences take the narrow repair. (`.claude/workflow/skill-shape-contract.md#Purpose-and-Scope`)
- **Confirmed: `getSkillByName` belongs to the enforcement layer.** The rule's `run` gates on it, which is why the scanner stays on its own static `skillNames` discovery instead of creating a second discovery contract. (`.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts#rule.run`)
- **Resolved: no schema-version obligation.** All three producer-gate capture functions collect only paths under `.claude/schemas/`, and the analyzer requires a top-level string `version` per collected file. This issue edits nothing there, so no `SKILL.md` prose edit can trigger `test:schema-version-gate` or `test:schema-version-bumps`. (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts#captureIndexInputs`; `.claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts#analyzeSchemaChanges`)
- **Resolved: nothing consumes `.claude/hooks/checksums.json`.** `generate-checksums.ts` skips `scripts/`, so the file carries a row for `tests/test-scan-skill-shape.ts` and none for `scripts/scan-skill-shape.ts`; `verify-astro-checksums.ts` verifies the unrelated `.spec/checksums.json`. The row goes stale, nothing gates on it, and it is deliberately not regenerated. (`.claude/hooks/scripts/generate-checksums.ts#getTsFiles`; `.claude/hooks/scripts/verify-astro-checksums.ts`)
- **Diverged: `docs:audit-drift` does not audit this diff.** The configured script passes `--self-test`, whose branch runs internal fixtures instead of auditing the working diff, so running it is not evidence for this issue's reference-index rows. (`package.json#scripts`; `issues/.scripts/audit-reference-index-drift.ts`)
- **Diverged: reference-index granularity.** There is no file-level row for `scan-skill-shape.ts`; the scanner is described inside the `.claude/hooks/scripts/` directory row. `_template` and `meta-create-skill` are likewise directory rows. Stage 9 updates directory rows, not invented file rows. (`.claude/docs/reference-index.md`)
- **Diverged within this issue's own artifacts.** Claude's independent position described the paragraph directive as wrapping three lines; the live span is five (`49-53`), and the five-line reading governs the adjacency definition. (`.claude/skills/admin-factory-update/SKILL.md:49-53`)
- **Confirmed: two live third-person cases, not one.** Both `admin-factory-update/SKILL.md:40` and `write-content/SKILL.md:448` use the `-s` inflection, so base-form matching excludes both; the second is the more valuable control because it sits outside the edited skill set. (`.claude/skills/write-content/SKILL.md:448`)
- **Inherited unchanged from the planning grounding pass.** The universal `disable-model-invocation` flag, the false `invoke-contract.md` claims, the tracker's non-participation in `skills:scan`, `checkSingularResidue`'s non-fence-skipping behavior, the absent composition/orchestration heading, and the `checkLeafStatic` duplicate all stand as recorded in the planning brief.

## Addendum Log

- 2026-07-25 — Scaffold created during seed import. Implementation planning begins after the planning phase is synthesized and approved.
- 2026-07-25 — Implementation synthesis: merged both independent positions and both rebuttals into one execution brief. Adopted the shared seven-stage spine and resolved twelve items (S1-S12): live observation performed in implementation with the hold in check, schema-version obligation closed as none, checksum question closed by reading the owning generator and its absent consumer, adjacency published in line terms against the five-line paragraph span, both third-person negative cases preserved, the D1 baseline narrowed to classification-bearing JSON fields with timing excluded, no contract addendum-log section created and the anchor count corrected to fifteen, the carve-out extended to both contract sentences, the exhaustive map placed in the scanner with a transient `tsc` proof, `docs:audit-drift` excluded as row evidence, the scanner header's exit-code line folded into the check's change set, and the canonical sentence finalized with a self-non-triggering fixture. No fork required an operator call.
