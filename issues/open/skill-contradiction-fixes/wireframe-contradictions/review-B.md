# Review B: wireframe-contradictions

Date: 2026-10-05. Phase: check.review, initial blind review.
Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`.
Reviewed head: `b50979ee3a22e97ccc488c0e7c3d859799ea1bce`.
Verdict: **fix**.

Read the brief, plan, design, implementation report, scan record, blind judge result references and second-agent result. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read or consulted. No code was changed or committed.

## Fixes

### F1: R3 is an unfixed in-skill contradiction, incorrectly excluded as a seed

Source and trace: the parent skill's parallel execution metadata is read for the wireframe workflow. At the reviewed head, `.claude/skills/arch-create-wireframe/SKILL.md:127-130` still says "Only definition (section-list) is batched per template type." The default route also advertises `prep/compute-template-batches`; that subroutine's frontmatter at lines 7-8 says "only definition and pattern steps are parallelized", and its body at line 36 says "Only the definition and pattern-referencing steps are parallelized per template type." These are the two conflicting sides quoted in scan-record.md R3, and both reside inside the owned skill.

Consequence today: the wireframe workflow still supplies incompatible instructions about whether pattern referencing runs in parallel. This is the exact true row the scan and second agent accepted, but there is no R3 fix commit and both claims survive.

Criterion: brief done-criterion 2 requires every true row inside this skill fixed at every occurrence. Criterion 3's seed exception applies to a disputed side outside the skill, not corroborating evidence outside it. `.claude/skills/arch-template-build-batch/SKILL.md:19-20` is deciding evidence (`template-type: patterns/section-referencing`), not an outside occurrence that must be changed. The report's assertion that an R3 correction requires edits on both sides outside the owned scope is unsupported. The existing batch worker need not change to correct the parent's description of it.

Verification: read the live SKILL.md and compute-template-batches.md and compared them with the R3 scan/adjudication artifacts and the eight-commit log. The quoted losing claims are present in the live files. No mechanical test detects this prose contradiction; the brief explicitly requires the row proof and no new prose-only tests.

Repair: correct the in-skill R3 occurrences in one row-named commit using the accepted evidence, and correct its seed/completion claims in the report. If the current plan's seed interpretation or protected description requires a plan/design clarification, hand that part to A rather than editing plan.md or design.md in B's repair pass.

### F2: The report does not contain the required evidence for every candidate

Source: `implementation/report.md` is the acceptance artifact the brief requires a reviewer to use for the complete scan. The section headed "Scan record (done-criterion 1)" compresses R7, R8 and R10 into conclusions without both disputed quotes and their locations. R13-R19 are reduced to one-line dispositions with neither side's quotes or locations. R9's old-side gate has no line citation, and R11's context-loading side has no line citation. This is missing content, not a demand for exact headings or wording.

Consequence today: the report claims that criterion 1 is satisfied and that no criteria remain unverified, but its candidate record cannot substantiate all classifications or identify the original disputed statements. The full original rows exist in scan-record.md, so the evidence can be folded into the report without a new scan or a new test.

Criterion: brief done-criterion 1 explicitly requires the report to hold every candidate's two quotes with file and line, its class, and each true row's deciding evidence or accepted judge decision. Plan Wave 4 likewise requires folding the artifacts into the report. Merely stating that separate artifacts are preserved does not supply the omitted candidate content in the requested acceptance artifact.

Verification: inspected the complete report and compared its compressed rows with scan-record.md and second-agent-result.md. A heading-count command would pass even when these substantive candidate details are absent.

Repair: restore both original sides with accurate source locations for each candidate in the report, retain the final adjudicated class, and correct the completion assessment after F1. Do not add tests of report wording or formatting.

## Other review results

The eight implemented rows each have a separate row-named commit. Their edits agree with the accepted decisions for R1, R2, R4, R5, R6, R9, R11 and R12. R20 remains a valid outside-skill seed. Look-alike and unsure rows were not changed. The judge's recorded blind score is 7/7.

R4 and R5 alter the fenced notes skeleton. Reviewed the second agent's accepted replacements against the unchanged, same-field writer contract at `subroutines/finalize/wireframe-merge.md:60-70` and the waiver promotion contract at `kit/contracts.md:106`. The writer requires Pattern Decisions, Custom Patterns and Omission Waivers. The changes follow those named fields. No test or fixture changed, so the two-direction test-change proof does not apply. The in-skill notes references and the section-contract validator show no parser of these renamed notes headings.

Changed documented behavior is described by the skill's SKILL.md, kit/process-wireframing.md, kit/quickref.md, kit/contracts.md and the affected subroutines. Followed docs/reference-index.md and the unchanged creating-skills.md context_loading example. The quickref change agrees with the live selection logic in `.claude/skills/_shared/scripts/context-build.ts:224-234`. The extraction mapping points to the live authoritative scope tables. No AREA.md is changed or deleted in this diff, so the AREA path-listing rule has no applicable file.

## Verification evidence

- `git status --short`: clean at review start.
- `git diff --check e612d10ee07104ad28aa51abe8a1a6520b4dad76..HEAD`: exit 0.
- A direct base/head comparison confirms SKILL.md's description is byte-stable. The diff contains exactly six markdown files, all under the owned skill, with no script or fixture changes.
- Inspected all eight commit subjects and their changed-file scope.
- Reused implementation evidence for base and reviewed head: hooks:parity exit 0, 17 pass; contracts:verify exit 0 with the same unrelated warning; hooks:selftest exit 0, 2196 pass and 0 fail; test:section-traceability exit 0, all fixtures pass. No code changed, and neither finding calls those recorded command results into question, so no test rerun was needed.
- The leaf's checks/test_changed command chains parity and contracts, whose successful results are recorded for the same head and base. Merge checks belong to merge and were not run here.

## Test-Change trailers

None in `e612d10ee07104ad28aa51abe8a1a6520b4dad76..HEAD`. Read `/home/ivan/Work/infra/akrogon/src/test-files.ts`: no changed file matches its test-file rule, so no trailer is required.

## Operator actions

None. No secrets or live resources were accessed.

## check.repair — 2026-10-05

Previous reviewed head: `b50979ee3a22e97ccc488c0e7c3d859799ea1bce`.
Repaired head: `5e10935e0`.
Read both reviews for the previous reviewed head. A has no Fixes. B's F1 and F2 are repaired; no operator actions or Handed to A items remain.

### F1 repaired — commit 5e10935e0

Used the second agent's already accepted R3 replacement. The changed side is SKILL.md:129, inside the owned skill; the external worker manifest remains read-only deciding evidence. No plan or design change was necessary: both disputed sides are inside the skill, so the general outside-side seed rule does not apply.

Before: "Only definition (section-list) is batched per template type."
After: "Definition and pattern-referencing are batched per template type (unit `template-type` → `patterns/section-referencing`)."

The prep subroutine already carries that accepted side at lines 7-8 and 36, so it needs no additional edit. The losing-phrase search under the skill returns exit 1 (no matches). This is a prose Fix: its proof is the before/after wording, accepted second-agent decision and unchanged live batch manifest, rather than a new test of prose. The commit changes one line in one file. Main SKILL.md description remains byte-stable.

### F2 repaired — leaf report artifact

Updated `implementation/report.md` in the authoritative leaf folder. The report is a pass artifact, not a tracked code-worktree file, so this repair creates no repository commit or outside-skill code diff. All 20 original candidate records now carry both sides, original base source locations, final classes and the accepted outcomes. Corrected inherited subroutine line references against the base files. R3 is listed as fixed with commit 5e10935e0, R20 is the sole deferred true seed, and the fixed-row count is nine.

Before, R19 was only: "unsure (judge cannot decide; no in-repo arbiter for frontmatter-vs-table authority). No change."
After, R19 includes the four-input frontmatter at `subroutines/extraction/ia-deliverable.md:4-17` and the two-input body table at `:67-70`, with the final unsure classification and the judge/second-agent disposition. The equivalent omitted details for R7, R8, R10 and R13-R18 are restored, and R9/R11 have the missing source locations. Inspected every candidate record. No report wording tests were added.

### Proof and checks

Criterion 1: all 20 report candidates have their two sides, locations and final dispositions; true rows include deciding evidence or the accepted judge decision. Judge blind score remains 7/7.
Criterion 2: nine in-skill true rows each have their own row-named commit. The R3 losing phrase is absent, as are the previously checked losing step claims.
Criterion 3: base-to-head diff contains only the same six owned markdown files. Look-alike/unsure rows and outside seed R20 remain unchanged. No tests, scripts or fixtures changed.

Ran every configured checks command at 5e10935e0 with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`:

- parity: `bun run hooks:parity`, exit 0, 17 pass / 0 fail.
- contracts: `bun run contracts:verify`, exit 0, contracts ok; existing unrelated outputs_written warnings.
- test: `bun run hooks:parity && bun run contracts:verify`, exit 0.
- test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, exit 0.
- selftest: `bun run hooks:selftest`, exit 0, 2196 pass / 0 fail, 17858 assertions, 117.49s.
- plan section-traceability proof: `bun run test:section-traceability`, exit 0, all fixtures pass.

Full logs: `implementation/check-repair-logs/{parity,contracts,test,test_changed,selftest,section_traceability}.log` under this leaf. The temporary log directory was removed after moving the logs into the leaf. `git diff --check` passes and the worktree is clean. No merge checks were run. No Test-Change trailer is needed because the repair touches no file matched by src/test-files.ts.

Disposition: all doable Fixes repaired. Request merge.

## Merge — 2026-10-05

Prior repaired head: `5e10935e057e97004e0df4c9b6525f4397c44746`.
Old base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`.
Fetched origin and rebased onto origin/main at `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583` without conflicts.
Rebased head: `fa33d707b9cc5d17a311a34a0df63b91f8606116`.
Refreshed AKROGON_BASE from akrogon config: `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`.

`git range-diff e612d10ee07104ad28aa51abe8a1a6520b4dad76..5e10935e057e97004e0df4c9b6525f4397c44746 33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583..fa33d707b9cc5d17a311a34a0df63b91f8606116` confirms all nine patches are unchanged:

```text
R1  b27e4edc9 = f4942915b
R2  8ff3e00f6 = f8752ea50
R12 134ecadf5 = a8c63c091
R4  fc0e636b2 = 58a33eccf
R5  b08d2d104 = 7264935e0
R6  8f95cbd64 = 4b0d1312f
R9  025558b54 = 167cb18f4
R11 b50979ee3 = ed78514b1
R3  5e10935e0 = fa33d707b
```

No outstanding scoped edits or held B Nits. Gathered every current leaf brief under the skill-contradiction-fixes epic before completion. Checks are running at the rebased head; push has not yet occurred.

All checks completed at rebased head fa33d707b9cc5d17a311a34a0df63b91f8606116:

- `bun run hooks:parity`: exit 0, 17 pass / 0 fail.
- `bun run contracts:verify`: exit 0, contracts ok; existing unrelated outputs_written warnings.
- `bun run hooks:parity && bun run contracts:verify`: exit 0.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0.
- `bun run hooks:selftest`: exit 0, 2206 pass / 0 fail, 17891 assertions, 114.55s.
- `bun run framework:verify`: exit 0; core completed in 1805.53s. Intermediate FAIL outputs in negative fixtures were expected and accepted by their fixture runners, including the missing .ghost scenario. No failing check or advisory remains.

Full logs are preserved in `implementation/merge-logs/` in this leaf. Temporary log directory removed after saving them. No code or integration changed during this check run.

The merge gate initially refused the untracked Python bytecode cache generated by framework:verify. Removed only `.claude/skills/test-audit-backlink-portfolio/scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc` and its cache directory; worktree returned clean. No source changed, so the successful checks remain applicable.

`akrogon phase wireframe-contradictions merged --slot B --check`: ok.
`git push origin HEAD:main`: exit 0, confirmed fast-forward `33d21cb7b..fa33d707b HEAD -> main`.
