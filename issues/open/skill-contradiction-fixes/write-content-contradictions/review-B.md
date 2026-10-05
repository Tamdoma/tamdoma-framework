# Slot B review

Date: 2026-10-05. Phase: `check.review` (initial, blind).
Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`.
Reviewed head: `e30978a5f90c63074206a8970aa057c5f7968b5d`.
Verdict: **fix**.

Read the brief, design, plan, implementation report and its scan/evidence/decision records, pins, base checks, reference index, affected skill contracts, and the complete diff. Debate artifacts are absent as expected for `debate: no`. No peer review was read.

## Fixes

### F1 — R13 leaves the losing evidence-table labels in 11 unit writers

- Source: normal unit dispatch loads the corresponding `subroutines/units/*.md` writer, whose Process emits its own SEO evidence table. For example, `solution-page.md:395,397,400,403` still emits `Trojan Horse`, `Russian Doll`, `Double Duty`, and `Paragraph Structure` while `kit/contracts.md:485,487,490,493` now requires the chosen full names. The same four old labels remain in buying-guide, case-study-page, category-page, commerce-functional, core-pricing, industry-page, product-page, resource-page, and service-page.
- Trace: `rg -n '^\| (4\. Trojan Horse|6\. Russian Doll|9\. Double Duty|12\. Paragraph Structure) \|' .claude/skills/write-content` returns **44** evidence-table rows at the reviewed head. Commit `df67a0cb1` changed only contracts, quickref, and templates. The report's embedded row line explicitly leaves these occurrences as “F3-owned”, but that ownership is no completed fix.
- Consequence today: a unit following its emitted table continues to produce the losing labels, so R13's chosen side does not hold throughout the skill. This is an incomplete accepted row, not a claim that a parser rejects these names.
- Criterion: brief DC2 and plan D6 require every in-skill occurrence of each true row to state only the chosen side. That named outcome is unmet even though label strings have no deterministic parser.
- Repair: finish R13's four table-label replacements in all 11 writers and update its report evidence. No new prose-wording test is needed.

### F2 — R3 deletes unused text without the required absence evidence

- Source: the actual emitted batch-candidate example in `subroutines/prep/extract-unit-specs.md`, base lines 812–815, includes `rounds`, `round_number`, `batch_ids`, and `units_in_round`. Commit `cd19a4e32` deletes the entire five-line block. The implementation evidence justifies deletion by saying no reader consumes `rounds`.
- Trace: `git show e612d10ee:.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` shows the block; `git show cd19a4e32` shows five deletions. The report's K11 section nevertheless says “no removal anywhere in this leaf”. Neither pins nor the R3 evidence cites a framework test requiring this block absent. `batch-lane.ts` reading only `batches` is not such a test.
- Consequence today: the leaf removes the exact unused-looking payload the binding retention rule protects, and omits that removal from its K11 accounting. No runtime reader failure is asserted.
- Criterion: plan D8 and design round 5 answer 2a require unused-looking text to stay unless a framework test already requires it absent. The retained-text outcome is unmet.
- Repair: retain the block, correct its inconsistent round allocation to respect the chosen batching quantities, and record its unused status under K11. If doing so requires a changed R3 decision/classification, hand that decision change to A rather than inventing an absence requirement.

## Nits

### N1 — Report row-to-commit hashes name source commits rather than reviewed commits

Reproduction: the report names `27e5667c4` for R13, but the reviewed range contains `df67a0cb1`. The former object still exists locally and the current commit subjects identify every row, so the completed review can trace the changes. Deferred because the head and row mapping remain recoverable. Promote to Fix if a row cannot be matched to its actual reviewed change or source objects are unavailable to verification. Prefer updating the acceptance report's mapping to the reviewed hashes when it is next corrected.

## Verification

- All 28 changed files are inside `.claude/skills/write-content/`. The skill description, excluded IA mapping table, and excluded local-business trigger line are unchanged. All 37 owned files are represented by the implementation scan. No AREA.md changed.
- The report carries the 65-row scan, evidence, blind judge picks, second-agent acceptances and 18/22 blind score. Policy prefixes match the decision classifications. R24 spans two commits, both confined to that row. Reviewed this as one completed producer/consumer change rather than treating commit count alone as a functional defect.
- Reused completed base/head proof logs under `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/`: `base-parity.log`/`head-parity.log` show 17 pass, 0 fail, EXIT=0; `base-contracts.log`/`head-contracts.log` show `contracts: ok`, EXIT=0; `base-selftest.log`/`head-selftest.log` show 2196 pass, 0 fail, EXIT=0. The head selftest includes both D9 files (`inject-context.test.ts` and `parallel-execution-mandate.test.ts`). No missing required-check evidence justified rerunning these commands.
- R20/R21 change emitted markers consumed by `dev-build-astro/scripts/extract-template-family.ts`. Read that parser and its fixture runner. The report contains no recorded parser-suite run, so ran `bun run test:extract-template-family`: exit 0, all four fixture groups passed. No existing test or fixture was modified, and no test pins the literal skill examples, so no old/new expectation-change proof applies under plan D7. This verifies the existing downstream parser suite, not model-generated output.
- Affected documented behavior is covered by the live `SKILL.md`, `kit/contracts.md`, `kit/templates.md`, `kit/quickref.md`, unit writers, and cited downstream reader contracts. No outside documentation edit is required. No lesson claim was added by the diff.
- `Test-Change:` trailers in `origin/main..HEAD`: **none**. The changed-path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` matches none of the 28 changed files, so none is required.

## Operator actions

None.

## 2026-10-05 check.repair

Read both initial reviews at `e30978a5f90c63074206a8970aa057c5f7968b5d`. A recorded no Fixes. B recorded F1 and F2. No operator action is open.

### F1 repaired

Commit: `e1ba3591263f47abe651ac128bd1629081afa2ed` (`k4-policy: R13: complete principle labels in unit tables (F1)`).

Before: 44 unit evidence-table rows used the short names, for example `| 4. Trojan Horse | "[actual quote]" |` and `| 12. Paragraph Structure | "[actual quote]" |`. The shared `seo/blueprint-application.md` principle table also had all four short names.

After: those 48 rows in 12 files use `Trojan Horse Strategy`, `Russian Doll Logic`, `Double Duty Rule`, and `Paragraph Structure & Readability`. Example: `| 4. Trojan Horse Strategy | "[actual quote]" |` and `| 12. Paragraph Structure & Readability | "[actual quote]" |`. The losing-label search from F1 plus the numbered bold-label table variant returns zero matches. Only label replacements changed, with the same table rows, quotes, and content. No test or fixture changed, and no new prose-wording test was added. Updated R13's row record and its embedded report copy with the actual initial and repair commits and removed the stale F3 ownership claim.

### Handed to A

- F2 / R3: the accepted implementation decision explicitly selects deletion (`final_side: A (schema stands; drop the emitted rounds block)`), while plan D8 and binding design round 5 require retaining unused-looking text unless an existing framework test requires absence. Repair needs A to reconcile that decision/classification with the binding retention rule, then retain/correct the rounds allocation and K11 accounting. B did not edit plan or design or override the accepted decision. The report now explicitly marks F2 open and removes its false “no removal anywhere” claim.

### Proof at repaired head

Logs: `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/check-repair-B/`.

| Configured check | Result | Log |
|---|---|---|
| `bun run hooks:parity` | exit 0, 17 pass, 0 fail | `parity.log` |
| `bun run contracts:verify` | exit 0, contracts ok | `contracts.log` |
| `bun run hooks:parity && bun run contracts:verify` | exit 0 | `test.log` |
| `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | exit 0 | `test_changed.log` |
| `bun run hooks:selftest` | exit 0, 2196 pass, 0 fail | `selftest.log` |

Each log preserves its command's terminal result and exit status. Existing backlink-portfolio contract warnings remain unrelated. No merge checks were run.

DC1: report remains nonempty with the full scan/decisions/evidence and the corrected R13 record. DC2: all 36 true rows still have named commits and F1's losing labels are gone, but F2 / R3 remains unresolved and completion is not claimed. Other reported losing-side searches remain clear. The literal `Step Na` placeholder search with a word boundary has zero matches, while `[Step Name]` examples are valid non-matches. DC3: all 28 changed paths from base remain within the skill, and the repair only changes the 48 R13 labels. `git diff e30978a5f...HEAD --check` passes, and the worktree is clean. D9's files are included in the passing selftest. No pinned literal prose test exists for these labels, so D7 needs no expectation-change proof. The repair changes no file matched by the Test-Change path rule.

Destination requested: `check.fix` for A's F2 decision repair.
