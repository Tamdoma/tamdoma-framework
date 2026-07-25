# Position

The approved planning brief is executable as written. Its twelve decisions survive contact with the live surfaces, and its load-bearing sequencing constraint — repair classification, prove the scanner can fail, then annotate — is the right spine for execution. I do not reopen any settled decision.

What implementation planning still owes is not design. It is the set of concrete facts the planning pass either left as an explicit open item or asserted at a granularity the live files do not have. I found six such gaps by opening the files the checklist points at. Each changes a checklist step, not a decision.

**1. Workstream A's one open item resolves cleanly, and the answer is "no new section."** The checklist asks where the amendment's addendum-log entry lands, because `## Citation Anchors` requires one while the file has no `## Addendum Log`. The live sentence is narrower than the brief assumed: "These anchor IDs are frozen. Renaming one is a contract amendment and requires an addendum-log entry." (`.claude/workflow/skill-shape-contract.md#Citation-Anchors`) The obligation attaches to *renaming* an existing anchor. This issue adds a new anchor and does not rename any of the fifteen. No addendum-log entry is contractually required, so no `## Addendum Log` section needs inventing in a frozen-anchor contract. Record the amendment in the issue's implementation log and stop there. Incidentally the planning brief says twelve frozen anchors; the live list holds fifteen. (`.claude/workflow/skill-shape-contract.md#Citation-Anchors`)

**2. The Option-A carve-out has two homes, not one.** Workstreams A and E both name only the deferral bullet "issue 02 owns generator and template changes, including `meta-create-skill/SKILL.md` and `_template/SKILL.md`". But `## Purpose and Scope` independently states the contract "does not migrate any skill, change hook/runtime validation, set scanner thresholds, or update generators/templates". (`.claude/workflow/skill-shape-contract.md#Purpose-and-Scope`) Workstream E updates generators and templates. Amending only the bullet leaves the scope paragraph asserting the opposite in the same file. Both sentences need the narrow current-state repair.

**3. `hooks:typecheck` cannot see the fixture file, which fixes where the exhaustive map must live and how AC6 gets proven.** `tsconfig.hooks.json` includes `.claude/hooks/**/*.ts` but excludes `.claude/**/tests/**`. So `bun run hooks:typecheck` type-checks `scan-skill-shape.ts` and never type-checks `test-scan-skill-shape.ts`. Two consequences. First, decision 6's exhaustive typed map must live in `scan-skill-shape.ts` itself — placed in the test file it would enforce nothing. Second, acceptance criterion 6's clause "adding an unclassified `FindingKind` fails `bun run hooks:typecheck`" cannot be a committed test, because a committed unclassified member would fail the suite permanently. It has to be executed the same way the live `admin-factory-update` run is: add a throwaway `FindingKind` member, observe `tsc` reject it, revert, and record the observation verbatim in the implementation log. The plan lists it under Acceptance Criteria with no checklist step that produces the evidence.

**4. The scanner file's own header is a third false-documentation surface, inside a file this issue already edits.** Workstream C names `invoke-contract.md:10`, `:165`, and the rule header. It misses `scan-skill-shape.ts:9`: "Exit codes: 0 clean or report-only legacy shape findings; 1 size violations, migrated regressions, or tracker-row findings." (`.claude/hooks/scripts/scan-skill-shape.ts` header block, lines 9 and 17) After D1 and D3, exit 1 also covers cross-skill-lane findings, so line 9 becomes false. Line 17's claim that `shape_findings` is "the stable report-only array for legacy static shape findings" stays true precisely because the new kind must never enter that array — which is a reason to keep it out, not a reason to edit line 17.

**5. Three functions must be left alone to preserve the stable JSON report shape.** `shapeChecksFromFindings` returns exactly five hardcoded keys, and `renderJsonReport` re-emits exactly those five. (`.claude/hooks/scripts/scan-skill-shape.ts#shapeChecksFromFindings`; `.claude/hooks/scripts/scan-skill-shape.ts#renderJsonReport`) A blocking finding belongs in `violations`, so the new kind needs no `shape_checks` key and adding one would change the report shape the file header calls stable. Separately, `classifyFindings`'s first branch routes *every* finding to `regressions` when a tracker row reads `migrated`. (`.claude/hooks/scripts/scan-skill-shape.ts#classifyFindings`) That branch never fires under `skills:scan`, which supplies no `--tracker`, and `regressions` is already exit-1, so the new kind cannot be downgraded through it. No change there either. The D1 edit is confined to `isShapeFinding` and the map it reads.

**6. Workstream F points at index rows that do not exist, and `docs:audit-drift` does not check the ones that do.** There is no file-level `reference-index.md` row for `scan-skill-shape.ts`; the scanner is described inside the directory row for `.claude/hooks/scripts/`, which already says `scan-skill-shape.ts` "gates `framework:verify`". (`.claude/docs/reference-index.md` row `` `.claude/hooks/scripts/` ``) `_template` and `meta-create-skill` are likewise directory rows with short descriptions that say nothing about lane guidance. (`.claude/docs/reference-index.md` rows `` `.claude/skills/_template/` `` and `` `.claude/skills/meta-create-skill/` ``) And `framework:verify:core` invokes the auditor as `docs:audit-drift` → `audit-reference-index-drift.ts --self-test`, whose `--self-test` path runs internal fixtures and prints `audit-reference-index-drift: self-test ok` rather than auditing the working diff. (`package.json#scripts`; `issues/.scripts/audit-reference-index-drift.ts`) Running it proves nothing about this issue's rows. Index accuracy is a review obligation here, exactly like template compliance.

Two smaller live facts worth carrying into execution.

**The canonical sentence's working wording collides with the sites it annotates.** Five of six directives read `Invoke \`X\` …`, and the working sentence begins "Invoke through the canonical lane:". (`.claude/skills/admin-satellite-decommission/SKILL.md:35`) Appending it produces "Invoke `admin-satellite-network-decommission` with action `stage_1`. Invoke through the canonical lane: …" — a stutter reproduced verbatim at five sites. Worse, the sentence would open with a base-form verb from the published recognition set, so the boilerplate flirts with matching its own grammar. The path it cites is real. (`.claude/hooks/infrastructure/handoff-resolver.ts`)

**No negated cross-skill directive exists, so the matcher does not need a negation guard.** Searching every `SKILL.md` for a prohibition-shaped phrase followed by a base-form verb and a backticked hyphenated token returns nothing. (`.claude/skills/` `SKILL.md` bodies, searched in this pass) I also re-ran the resolution sweep independently — base-form verb, backticked token, token resolved against live skill directories — and got exactly the six sites at exactly the six line numbers the brief lists. The count is confirmed, not inherited.

# Recommended Direction

Execute the brief's workstreams in its stated order with the following concrete shape.

**Finalize the canonical sentence first, before anything is written anywhere.** It is copied to seven places (the contract plus six sites) and matched exactly, so its wording is the highest-fanout decision left. Recommend:

> Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.

This reads correctly after both live forms, and it does not open with a published recognition verb. Whatever wording is chosen must satisfy one testable property the brief does not state: **the canonical sentence must not itself match the directive grammar.** That deserves its own fixture — the sentence alone in a `SKILL.md` body produces no finding — because an annotation that triggers the check makes every compliant site permanently dirty.

**Workstream D1 as a diffable proof, not an assertion.** Capture `bun run skills:scan --json` to a scratch file before touching `isShapeFinding`, apply the map, capture again, and diff. "Exit code unchanged" is weak; byte-identical `violations`/`shape_findings`/`regressions`/`skills` arrays is the real preservation claim, and it is cheap to produce. Type the map as `Record<FindingKind, 'blocking' | 'report-only'>` so omitting a member is a `tsc` error, and read it from `isShapeFinding` so the call sites in `classifyFindings` do not move.

**Workstream D3 line-based, matching the file's existing idiom.** The scanner has no markdown parser; every check is regex-and-line work over normalized content. Keep `checkCrossSkillLane(skill, skillNames, root)` in that idiom, reading `skill.content` only, and reporting through the existing `makeFinding(skill, root, kind, message, filePath, line)` helper so paths and line numbers stay consistent with sibling checks. (`.claude/hooks/scripts/scan-skill-shape.ts#checkPluralFieldVisibility`; `.claude/hooks/scripts/scan-skill-shape.ts#makeFinding`)

Adjacency, concretely, in line terms:

- **List-item form** — the directive line plus any indented continuation lines up to the next blank line or next list marker. All five live list-item sites are single physical lines, so the sentence lands on the same line. Continuation handling exists so a future wrapped item is not a false positive.
- **Paragraph form** — the containing paragraph, plus the next non-empty block if the sentence is not inside it. `admin-factory-update`'s directive already wraps across three lines, so paragraph scope must be block-based rather than line-based. (`.claude/skills/admin-factory-update/SKILL.md:49-53`)
- **Table-cell form** — the same cell. Zero live instances; implement the minimum the contract publishes and no adjacent-cell grammar.

**Order the contract carve-out before the template edits, and the header correction with the code it describes.** The scanner header line 9 changes in the same commit as D1/D3, not in Workstream C, because it documents the exit-code behavior those steps change.

**Treat three items as recorded observations rather than checkboxes.** The live `admin-factory-update` run (already specified), the negative control (revert one annotation, confirm exit 1, restore, confirm exit 0), and the new `tsc` exhaustion proof from position item 3. All three are evidence a later regression can be compared against; a checked box is not.

# Risks

1. **The exhaustion proof is transient by nature.** Nothing in the committed tree records that the map is exhaustive — only that it currently compiles. A future contributor could widen `FindingKind` and satisfy `tsc` by classifying the new member `report-only`, reproducing exactly the defect this issue fixes. Mitigation: the contract clause should state that new scanner finding kinds default to blocking, so the classification choice is a documented decision rather than a free parameter. Low cost, and it is the only durable part.
2. **Seven-way wording drift.** The sentence lives in the contract and six bodies, matched exactly. A well-meaning copy-edit at one site turns the build red with a message that must be good enough to explain why. Mitigation is already in the brief — quote the full expected sentence in the failure message — and it is load-bearing rather than a nicety.
3. **The sentence embeds an infrastructure path.** If `handoff-resolver.ts` ever moves, six skill bodies and the contract break together. This is acceptable and arguably desirable: the lint names all six sites immediately. Worth recording so a future mover is not surprised.
4. **Boilerplate weight in scanable process lists.** The five list-item sites sit in short numbered `## Process` lists whose value is quick scanning; each annotated item roughly triples in length. (`.claude/skills/admin-satellite-status/SKILL.md:31-36`) Decision 1 settles the form, so this is a cost to accept and state, not reopen. It is also the strongest argument for keeping the sentence short.
5. **Verify-suite silence on two surfaces.** Neither index-row accuracy (`--self-test` only) nor template compliance (`findSkillDirs` excludes `_template`; kit files are not `SKILL.md`) is machine-checked. Two of ten acceptance criteria therefore rest on review, and `check-issue` should be told which ones.
6. **`checksums.json` covers exactly one file this issue edits.** `.claude/hooks/checksums.json` contains a row for `tests/test-scan-skill-shape.ts`; it contains no row for `scripts/scan-skill-shape.ts`, because its generator skips the `scripts/` directory. (`.claude/hooks/checksums.json`; `.claude/hooks/scripts/generate-checksums.ts`) No `package.json` script verifies that file, so nothing fails. Recommend **not** regenerating it: the generator rewrites `_generated` and all 200-plus hashes, which would bury this issue's diff in unrelated churn. Record the stale row instead. This answers a Workstream B checklist question with "no action," which is the useful outcome.
7. **Schema-version gates are probably irrelevant but unverified.** `test:schema-version-gate` and `test:schema-version-bumps` both run out of `admin-schema-sync`. (`package.json#scripts`) The Workstream B question is whether editing a `SKILL.md` body triggers a version-bump requirement. I did not open the producer gate, so I am flagging it as unresolved rather than answering it — the first execution step should read `run-producer-gate.ts`'s trigger set before assuming prose edits are free.

# Simpler Alternative

If the exhaustive typed map turns out to fight the file's existing shape, the smaller change is to widen `isShapeFinding` into a two-member blocking set — `finding.kind !== 'size' && finding.kind !== 'cross_skill_lane'` — and drop the compile-time guarantee. That is a one-line diff, preserves all seven current classifications identically, and makes the new kind blocking today.

I do not recommend it, because the compile-time guarantee is the only part of decision 6 that survives the author who wired the check. But it is the honest fallback, and it fails safe: the lint still exits non-zero, only the future-proofing is lost. If it is taken, acceptance criterion 6's `tsc` clause must be struck rather than quietly reinterpreted.

A second, smaller-still alternative I reject outright: annotate the six sites and skip the scanner entirely. The brief already rejected prose-only repair, and position item 3 shows why — without the check, nothing distinguishes "annotated" from "was annotated once."

# Checklist

## Pre-execution

- [ ] Finalize the canonical sentence's exact wording; confirm it reads correctly after both live directive forms and does not itself match the recognition grammar.
- [ ] Read `.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts` and settle whether a `SKILL.md` prose edit triggers a version-bump obligation. Record the answer either way.
- [ ] Capture `bun run skills:scan --json` to a scratch baseline before any edit.

## Workstream A — contract

- [ ] Insert the clause under `## SKILL.md Ownership`; publish the verb set, name resolution, the per-form adjacency rule, exact-match semantics, and the single authoritative sentence.
- [ ] State that new scanner finding kinds default to blocking (risk 1 mitigation).
- [ ] Add the new frozen anchor ID to `## Citation Anchors`. No addendum-log entry is required — the obligation attaches to renaming, not adding.
- [ ] Repair the deferral bullet "issue 02 owns generator and template changes…" with the explicit Option-A carve-out naming this issue.
- [ ] Repair `## Purpose and Scope`'s "does not … update generators/templates" clause the same way. Both sentences, not just the bullet.
- [ ] Repair the scanner-deferral sentence so "Legacy shape findings are reported but non-blocking…" no longer contradicts a blocking clause. Keep it current-state and narrow.
- [ ] Confirm no contradiction with the `disable-model-invocation` passage or the `## Subroutine Ownership` `Agent`-lane prohibition.

## Workstream D1/D2 — classification, before any check exists

- [ ] Add `Record<FindingKind, 'blocking' | 'report-only'>` in `scan-skill-shape.ts`; `size` blocking, the six legacy kinds report-only.
- [ ] Rewrite `isShapeFinding` to read the map. Do not move its call sites in `classifyFindings`.
- [ ] Leave `classifyFindings`'s `migrated` branch, `shapeChecksFromFindings`, and `renderJsonReport` untouched.
- [ ] Run `bun run hooks:typecheck` and `bun run skills:scan --json`; diff against the baseline and confirm the arrays are byte-identical, not merely the exit code.
- [ ] Temporarily add an unclassified `FindingKind` member, confirm `bun run hooks:typecheck` fails, revert, and record the observation in the implementation log.

## Workstream D3 — the check

- [ ] Add `checkCrossSkillLane(skill, skillNames, root)` and the `cross_skill_lane` `FindingKind`; classify it blocking in the map.
- [ ] Wire it into `scanRepo`'s findings array; pass the `skillNames` set already built there. Do not import `getSkillByName`.
- [ ] Read `skill.content` only; report via `makeFinding`.
- [ ] Declare the base-form verb set as a named constant; do not inline it and do not accept inflected forms.
- [ ] Resolve every backticked token against `skillNames`; an unresolved token is never a finding.
- [ ] Add a fence predicate local to this check; skip fenced content. Do not touch `checkSingularResidue`.
- [ ] Implement adjacency per form: list item = directive line plus indented continuation lines; paragraph = containing block plus next non-empty block; table cell = same cell.
- [ ] Quote the full expected sentence in the failure message.
- [ ] Amend the file header's exit-code line to include the new blocking kind. Leave the `shape_findings` stability line alone.
- [ ] Confirm the check fails against the unrepaired repo before Workstream B runs.

## Workstream D-tests

- [ ] All twelve fixtures listed in the planning brief.
- [ ] Plus: the canonical sentence alone in a body produces no finding (self-non-triggering).
- [ ] Plus: a wrapped multi-line list item annotated on its continuation line is clean.
- [ ] Plus: a multi-line paragraph directive annotated in the following block is clean.
- [ ] Assert `toExitCode` in every positive case, not finding presence.

## Workstream B — the six sites

- [ ] All six sites annotated verbatim, per the planning brief's per-file list.
- [ ] `admin-factory-update/SKILL.md:40` left unannotated as the live negative case.
- [ ] Surrounding ownership and halt language preserved verbatim at every site.
- [ ] Re-run the independent resolution sweep; confirm still six, and the check reports clean.
- [ ] Record that `checksums.json`'s `tests/test-scan-skill-shape.ts` row goes stale, that no gate verifies it, and that it is deliberately not regenerated.

## Workstream C — reachability

- [ ] `invoke-contract.md:10` and `:165` qualified to the real reachable set; `:167` preserved in substance.
- [ ] `skill-invocation-non-canonical.ts:5-7` header corrected; decide on the block message at `:30`.
- [ ] Grep `.claude/workflow/` and `.claude/docs/` for other statements of the guard's blocking behavior; correct each.
- [ ] Confirm the native-`Skill` prohibition itself is not weakened.

## Workstream E — templates

- [ ] Contract carve-outs (both sentences) land before any template edit.
- [ ] `_template/SKILL.md`, `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/orchestration.md`, and `kit/quickref.md` per the planning brief.
- [ ] Every template example written in compliant form.
- [ ] Note in the implementation log that issue 02's template scope narrowed and it must be told.

## Workstream F — index and verification

- [ ] Update the `.claude/hooks/scripts/` **directory** row, not a nonexistent `scan-skill-shape.ts` row.
- [ ] Update the `.claude/workflow/skill-shape-contract.md` and `.claude/workflow/orchestrator/invoke-contract.md` rows.
- [ ] Update the `.claude/skills/_template/` and `.claude/skills/meta-create-skill/` directory rows if their descriptions now understate lane guidance.
- [ ] Run `bun run hooks:typecheck`, `bun run skills:scan`, `bun run hooks:verify`, `bun run framework:verify:core`.
- [ ] Run `bun run docs:audit-drift`, and record that its `--self-test` mode does not audit this issue's rows.
- [ ] Negative control: revert one annotation, confirm exit 1, restore, confirm exit 0. Record it.
- [ ] Live `admin-factory-update` run recorded verbatim. Merge stays blocked until it is present.
- [ ] Tell `check-issue` which acceptance criteria are review-only: index rows and template compliance.

## Rebuttal Addendum

The peer's independent implementation position holds up against the live surfaces on every claim I checked, and its seven ordered change sets are the same spine as mine. I confirmed four of its load-bearing assertions rather than assuming them: `FindingKind` has exactly seven members, so "preserve all seven current classifications" is a complete statement of the D1 obligation (`.claude/hooks/scripts/scan-skill-shape.ts#FindingKind`); the fixture suite really does assert `toExitCode === 0` for each of the six legacy kinds and `=== 1` for size, so those existing fixtures are already the regression baseline D1 needs and should be supplemented rather than rewritten (`.claude/hooks/tests/test-scan-skill-shape.ts`, `toExitCode` assertions); `getSkillByName` is genuinely the runtime rule's gate and belongs to the enforcement layer, so keeping the scanner on its own `skillNames` discovery avoids a second discovery contract (`.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts#rule.run`); and `## What This Contract Does Not Govern` exists as a real heading, so the peer's contract citations resolve (`.claude/workflow/skill-shape-contract.md#What-This-Contract-Does-Not-Govern`). I also accept its sharper framing of one point I stated loosely: define the canonical sentence once as a scanner constant and once authoritatively in the contract, and do not build a runtime markdown-section parser to couple them. Fixtures plus review are the right coupling.

Five corrections.

**1. Change set 7 moves the live observation out of implementation, and the approved brief puts it inside.** The peer defers the `admin-factory-update` observation to the check phase on the grounds that automated implementation cannot manufacture operator-visible harness evidence. That reasoning is right about who can *fake* the evidence and wrong about who *produces* it. The approved brief lists "Perform the merge-blocking live observation: run `admin-factory-update` once and confirm the executor routes sub-skill execution through the canonical `Agent` lane" as an implementation checklist item, and separately assigns `check-issue` only the hold: "`check-issue` holds merge readiness until it is present." Those are two different roles. If performance moves into the check phase, the issue reaches `C-ready` with the annotated prose never once exercised, and `check-issue` stops verifying implementation and starts generating its primary evidence. Keep performance in implementation and the hold in check — which is also what my own Workstream F checklist says.

**2. The schema-version open item is answerable now, and the answer is "no obligation."** The peer's checklist defers it as "check schema-version and checksum obligations for edited skill files," and my own risk 7 left it explicitly unresolved. Both can be closed. All three capture functions in the producer gate collect changes under the git pathspec `-- .claude/schemas/` and nothing else, and the analyzer requires a top-level string `version` field on every collected file. (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts#captureIndexInputs`; `#captureWorktreeInputs`; `#captureUntrackedInputs`; `.claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts#analyzeSchemaChanges`) This issue edits no file under `.claude/schemas/`, so no `SKILL.md` prose edit can trigger a version-bump obligation under `test:schema-version-gate` or `test:schema-version-bumps`. Record the reason and strike the open item; it is not a runtime check to perform later.

**3. There are two live third-person negative cases, not one.** Change set 3 says "preserve the third-person negative case," singular. The second one matters more than the first. `admin-factory-update/SKILL.md:40` sits inside a file this issue edits, so any regression there is visible in the diff. `write-content/SKILL.md:448` — "That phase runs `test-content-quality`" — sits entirely outside the edited skill set. (`.claude/skills/write-content/SKILL.md:448`) Both use the `-s` inflection, so base-form matching excludes both deterministically, but only the `write-content` case proves the matcher did not quietly widen to inflected forms in a file no other checklist item touches. List both as preservation constraints and confirm both unflagged after D3 lands.

**4. "The form-specific adjacency point" is a label, not a specification, and the single live paragraph site defeats the naive reading.** The peer's position defers adjacency to that phrase without stating it in line terms. The one live paragraph directive wraps five physical lines, from "Run `admin-fetchmerge` as the independent merge owner" through "Do not extract or re-implement its merge logic here." (`.claude/skills/admin-factory-update/SKILL.md:49-53`) A line-scoped paragraph check would look for the canonical sentence on the directive's own line and miss it wherever the annotation actually lands. This has to be published in line terms *before* D3 is written, because the same definition is copied three ways — into the contract clause, into the matcher, and into the fixtures — and a definition that exists only in the implementer's head cannot be copied consistently.

**5. Change set 1's verification is unfalsifiable as written, and my own baseline claim was too strong.** "Run the existing scanner plus typecheck before adding the new kind" produces nothing to compare against unless the output is captured. And the exit code is unchanged by construction under D1 — `size` stays blocking, the six legacy kinds stay report-only — so an unchanged exit code cannot distinguish a correct map from one that mis-slots a legacy kind into `violations`: the arrays would move while the exit code held. Capture `--json` before the edit. My own position overreached in calling for a byte-identical document: `renderJsonReport` emits `elapsed_ms`, which varies per run. (`.claude/hooks/scripts/scan-skill-shape.ts#renderJsonReport`) The comparison is the classification-bearing fields — `skills`, `violations`, `shape_findings`, `regressions`, `tracker_orphans`, `scanner_errors` — with timing excluded.

One smaller note. The peer's verification list runs `bun run docs:audit-drift` alongside four commands that do real work. Run it, but per position item 6 it resolves to `--self-test` and audits no rows from this diff, so it must not be counted as evidence that the reference-index rows are correct. (`package.json#scripts`; `issues/.scripts/audit-reference-index-drift.ts`)

## Addendum Log

- 2026-07-25 — Wrote Claude's independent implementation position against the approved planning brief, grounded in the scanner's classification path, `tsconfig.hooks.json` include/exclude, the contract's frozen-anchor and scope sentences, the reference-index row granularity, the drift auditor's `--self-test` mode, `checksums.json` coverage, and an independent re-run of the six-site resolution sweep.
- 2026-07-25 — Added implementation rebuttal round 1: confirmed the peer's seven-kind, fixture-baseline, `getSkillByName`, and contract-heading claims; corrected the live-observation phase placement, closed the schema-version open item against the producer gate's `.claude/schemas/` pathspec, added the second third-person negative case, required adjacency to be published in line terms, and narrowed my own JSON baseline claim to exclude `elapsed_ms`.
