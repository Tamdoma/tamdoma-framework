# Review B — 2026-10-03

Base: `23fe386316be7f45e4d79e3eb171c936653a109c`
Reviewed head: `b107a56ade314324485be0862c1d98e38ff234fa`
Verdict: **fix**

Initial blind review. Debate is off, so no positions/rebuttal artifacts are expected. No peer review read. No code edited or commits made.

## Verification

Read brief, plan, design, implementation report and U1/U2/U3 verdict evidence, standing design, ponytail guidance, reference index, skills AREA, changed-behavior docs and whole diff. No AREA.md is changed or deleted in this diff.

- Re-ran `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity`: exit 0, 17 pass / 0 fail.
- Re-ran `bun run contracts:verify`: exit 0, contracts ok. Warnings concern unchanged test-audit-backlink-portfolio output declarations.
- Re-ran `bun run test:sb-bootstrap-image-slots`: exit 0, 29 pass / 0 fail across 8 files.
- Re-ran `bun run test:sb-runner-reporting`: exit 0, 28 pass / 0 fail, 94 assertions, 20.03 seconds.
- Reused report evidence for the remaining owned commands and hooks:selftest. Read `/tmp/akrogon-1000/test-cleanup-site-bu-a1485cbf784c/final/summary.txt`: each of its 63 commands is PASS, followed by DONE. Report records hooks:selftest as 2059 pass / 0 fail. No reason to rerun the entire retained group or merge_checks.
- Swapped both pitch-motion-mount fixture directories in a temporary copy of the unchanged reviewed script. Exit 1, output only `positive pitch-motion-mount fixture should pass`; negative case not reported. Scratch removed by TemporaryDirectory cleanup.
- Listed all eight test paths named in bootstrap `kit/quickref.md` from repository root. Seven exist. `./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js` is MISSING. Its documented command exits 1: `Test filter "./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js" had no matches`.
- Working tree remains clean. No external services, credentials or mutations required. Status has no Missing lines.

## Fixes

### F1 — Deleted test remains a mandatory documented command

Location: `.claude/skills/design-bootstrap-image-slots/kit/quickref.md:50`.

Real source: bootstrap SKILL.md Step 6 directs the executing agent to the harness named in this quick reference and tells it to HALT on any check failure. The quick reference still invokes the deleted schema-and-data test. Live root-path listing and command result above establish the dead pointer.

Consequence today: an agent following the supported bootstrap verification procedure hits exit 1 and halts on a nonexistent test. The report's claim that no doc claims name deleted files is false.

Hits: plan Doc surface and brief requirement that replacement proofs remain usable after removal. Update the quick reference to a surviving verification command and correct the report's doc-surface evidence. Follow the existing SKILL → quickref pointer rather than treating SKILL grep alone as the doc audit.

### F2 — All-failure migration leaves owned runners fail-fast

Locations: `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js:116-132`, `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts:83-86`, and the same terminating assertion pattern in offer-privacy, offer-reservation and offer-scoping runners.

Source/criterion: brief explicitly requires runners in the group that stop at their first failure to report every failure. Criterion 3 requires a test proving each changed runner reports two failing cases and exits nonzero. The new pitch self-test is itself a changed multi-case runner. The four offer runners are newly retained and registered owned runners, not excluded files.

Consequence today: the pitch self-test returns after the positive failure, suppressing the negative failure. Swapping its real pass/fail projects produces two wrong outcomes but prints only the positive one (evidence above). Its reporting proof is absent from runner-reporting.test.js. Each offer runner's assert exits the process inside its case loop, suppressing later failing cases. Green clean-case runs do not demonstrate this outcome.

Repair the fail-fast runners and add the smallest two-failure proof for each changed runner. The registered suite and clean commands should still pass. No unrelated production checker changes are needed.

### F3 — Removed-check mappings lack the required seeded proof

Locations: implementation/report.md old-to-new table, primitives and scaffold rows; implementation/verdicts-u3.md mapping table and schema-and-data row.

Source/criterion: done-criterion 2 explicitly requires a surviving or added test to fail on a seeded break for every removed/replaced/advisory check. The report instead records `n/a` for primitives and scaffold. `golden bytes already asserted` and `no named consumer` are judgments, not fail-before/pass-after evidence. The schema-and-data file's four distinct outcomes are mapped to one missing-prompt taxonomy case, which does not establish replacement coverage for schema restrictions, library-version handling, axis data and background weights.

Consequence today: removal is declared proven without showing that the named survivors detect the removed behavior. The primitives catching command even targets the trimmed primitives file, while its claimed survivors are compositions and golden-fixtures.

Provide a behavior-specific seeded/clean result and runnable catching command for each removal batch. Where there truly is no guarantee to seed, resolve that conflict with the criterion through A's plan/design handling instead of declaring the criterion verified. Do not add meaningless tests merely to fill the table. Correct `Unverified criteria: None` until the proof exists.

### F4 — Verdict evidence does not complete the requested outcome audit

Locations: implementation/verdicts-u1.md (whole-runner keep rows), verdicts-u3.md (whole-suite keep rows and whole-file deletion), and verdicts-u2.md offer forms/privacy/scoping rows.

Source/criterion: the brief and D1 require judgment of the distinct assertions/scenarios by whether a real guarantee breaking would be caught. D2 applies that same question before registering orphans. Design Q1 specifically calls out test-local copies as replacement candidates and missing evidence as open, unchanged.

Concrete gap: U1 gives a single keep verdict to the canonical-data runner although it mixes real verifier subprocesses, shared navigation helpers, test-local `projectCountyGroupedCities` / `assertNoPropsMismatch` / `detectCanonicalEnumeration`, and prose regex assertions. U2 keeps the offer-forms wiring model as a money proof and now registers it as blocking, but `wireOfferForms` is defined only in the test runner and emits the pages/form merge that the runner then asserts. The runtime workflow is agent-executed page-assembly/forms-declaration docs. No surviving real-output proof or justified agreement proof is named for that local copy. U3 labels all four schema-and-data scenarios change detectors as one batch without showing which source makes their old expectations invalid or which surviving test covers each distinct guarantee.

Consequence today: this cleanup newly adds blocking checks of test-local behavior while claiming they prove real workflow outcomes, and removes other checks on an unsupported blanket judgment. Passing tests alone cannot settle that question. This is missing substantive judgment, not a request for exact prose or table formatting.

Complete the outcome-level judgments for these mixed checks and the remaining suite-level summaries. Name real consumers/contracts and actual surviving tests. Split mixed verdicts, replace local-copy checks where required, and leave genuinely unresolved rows open and unchanged under the locked design. Changes to old expectations need cited source evidence.

## Test-Change trailers in target..HEAD

All trailers below occur on metadata commit `b107a56ade314324485be0862c1d98e38ff234fa`; the implementation commits contain none. Rule checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`, including paths below test/ and deleted helpers.

| Exact path | Trailer citation and judgment |
|---|---|
| `.claude/skills/design-bootstrap-image-slots/test/helpers/manifest-validator.mjs` | `verdicts-u3 merge→delete: replaced by Ajv manifest-validator.test.js`. A real schema validator replaces the test-local copy; schema path is a valid source. |
| `.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js` | `verdicts-u3 keep: rewritten to Ajv vs image-manifest.schema.json`. Grounded in the live manifest schema contract, with seeded missing drop_path evidence. |
| `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` | `verdicts-u3 keep: updated to schema 1.1.0 + --canonical-path contract`. Producer schema, token gate CLI, and current slot taxonomy are real sources for fixture updates. |
| `.claude/skills/design-bootstrap-image-slots/test/primitives.test.js` | `verdicts-u3 keep: trimmed pinned-output rows, coverage kept`. Insufficient deletion evidence: generic coverage claim and no seeded proof; F3/F4. |
| `.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js` | `verdicts-u3 keep: prose-grep rows removed, no consumer`. Prose grep removal is consistent with outcome judgment, but mandatory criterion-2 mapping is unresolved; F3. |
| `.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js` | `verdicts-u3 delete: all rows change detectors, proofs land in manifest-validator+pipeline-contract`. Blanket judgment does not establish source or equivalence for four outcomes; F3/F4. |
| `.claude/skills/design-bootstrap-image-slots/test/slot-plan-parity.test.js` | `verdicts-u3 keep: fixtures updated to schema 1.1.0`. Producer persona schema is the source; expectations remain parity-based. |
| `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` | `verdicts-u2 keep: per-run BROWSER_CORE_RUNTIME_DIR, criterion-3 runner stays aggregate`. Real shared-profile lock/pin failure is documented in report/commit; assertions retained. |
| `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/run-fixtures.ts` | `verdicts-u3 merge→delete: redundant with deploy-core.test.ts gate-wiring loop over same 31 cases`. Survivor named and fixture expectation flip recorded fail/clean. |
| `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` | `verdicts-u3 keep: fixture creates project_root so git remote exits 128 not ENOENT`. Existing git invocation contract is the source; assertion unchanged. |

## Nits and operator actions

None. All four Fixes concern this leaf's requested outcome or its deletion, not unrelated red-on-base behavior. No base rerun disposition is needed.

## check.repair — 2026-10-03

Repair start: `b107a56ade314324485be0862c1d98e38ff234fa`.
Code after repairs: `7044eeaf6`.

- F1 repaired in `a1618b8cd`. Before: quickref invoked deleted `schema-and-data.test.js`, exit 1/no matches. After: its harness block invokes `bun run test:sb-bootstrap-image-slots`, exit 0 (initially 29 tests, now 36 after F3). Report's doc claim corrected. The command replaces the per-file list with the existing registered whole suite, including slot-plan parity.
- F2 pitch runner repaired by regression commit `a2407a4bd` then fix commit `62437a135`. Command: `bun test ./.claude/skills/dev-build-astro/test/runner-reporting/pitch-motion-mount.test.js`. Before fix: 0 pass / 1 fail, expected stderr to contain `fail-no-mount`, received only `positive pitch-motion-mount fixture should pass`. After fix: 1 pass / 0 fail, four assertions. Test copies the actual script and fixture tree outside the repo, verifies clean exit 0, swaps both cases, and asserts exit 1 with both case names. Scratch removed on success/failure. Production checker unchanged. `bun run test:sb-pitch-motion-mount` also exits 0.
- F3 repaired in `7044eeaf6` by restoring primitives/scaffold/schema-and-data assertions exactly from the base, leaving unsupported deletions open and unchanged under brief/plan D1. No meaningless seeded proof or acceptance change added. Before: 29 bootstrap tests and three unsupported removal batches. After: 36 bootstrap tests across nine files, all pass, and only the Ajv validator replacement and duplicate workers runner removal remain in the mapping. Current report and U3 verdicts corrected. Original schema constants, vocabulary/weights, primitive expectations and targeted-subroutine checks now run unchanged pending A's substantive audit.
- Both remaining replacement batches re-proven with real fixture seeds. Removing `pages[0].slots[0].drop_path` from the golden manifest yields exit 1; restored bytes yield exit 0 using `bun test ./.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js`. Flipping `01-clean-added-offer/expect.json` pass yields exit 1; restored bytes yield exit 0 using `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring: 01-clean-added-offer'`. Logs: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/implementation/check-repair-B-evidence/{manifest,workers}-{seeded,clean}.log`. Both fixture files restored byte-for-byte in finally blocks.

### Handed to A

- F2 (remaining): offer-forms, offer-privacy, offer-reservation and offer-scoping aggregation are missing planned units. They were retained and registered without the required fail-fast migration or reporting proofs. A must complete those units after settling their mixed outcome judgments.
- F4: the group-wide scenario audit, including test-local copies and exact/prose assertions, is too large for this repair pass and requires revisiting the implementation verdicts across the owned group. Restoring the unsupported deletions settles F3 but does not substitute for that audit.

No operator actions. No plan/design edits. The check-issue repair rule excludes “missing planned units” and “work B judges too large for its pass” from B's repairs, so these items route to A's check.fix.

### Repair Test-Change trailers

`7044eeaf6` has one final-block trailer for each restored test path: primitives.test.js, scaffold.test.js and schema-and-data.test.js under `.claude/skills/design-bootstrap-image-slots/test/`. Each cites the brief missing-evidence rule and plan D1 requiring unresolved checks to run unchanged. The new reporting test is a new file, so it requires no existing-test trailer. No other repair commit changes an existing test-path file.

### Final repair verification

At head `7044eeaf6`, all 63 owned scripts exit 0 alone. All five configured checks entries (parity, contracts, test, test_changed, selftest) exit 0. Summary and individual terminal logs: `implementation/check-repair-B-evidence/summary.txt` (68 completed command results). Hooks selftest: 2059 pass / 0 fail, 128.33 seconds. Bootstrap: 36 pass / 0 fail across nine files. Runner reporting: 29 pass / 0 fail, 98 assertions across two files. MPA reporting meta-test passes. Both replacement fixture seeds have exit 1, restored clean runs exit 0.

Criterion 1 and criterion 4 pass. Criterion 2 is proven for the two remaining replacement batches; unsupported removals were restored and remain open. The repaired pitch part of criterion 3 passes, along with existing reporting proofs. Full runner-migration outcome and outcome audit remain incomplete only in the F2/F4 handoff above. No merge_checks run. No unrelated red checks, so no detached-base comparison required. Working tree clean, restored fixture bytes verified by git status, and temporary reproduction trees removed.
