# Review B: heading-only-ref

2026-11-05, initial `check.review`, slot B. Verdict: **nits**.

Base: `e429308afb88cc067e2d299964a9519a8dd02725`.
Reviewed head: `d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851`.
Reviewed tree: `22f684c73a331402ecece9f23617416e23e58fd0`.

## Findings

No blocking Fixes.

N1 — `.claude/hooks/tests/heading-only-instructions.test.ts:33` requires
`@heading` and the English word `steps` or `rows` on the same physical
line. Equivalent instructions split across lines fail that assertion.
The ref syntax is a valid literal contract to check, but the surrounding
instruction's meaning belongs to review. Deferred because the current
instructions satisfy C5 and the current tests pass. A real prose-preserving
instruction edit rejected by a required check would promote this concern
to a Fix. Trace: `check review-b-final-audit: 0 implementation/check-review-b-final-audit-1793874555052-3858390.log`.

## Contract and scope review

The shared resolver parses the suffix once, retains the bare fragment for
existing consumers, resolves exactly one heading without expansion, and
preserves plain-ref expansion. `checkBinding` uses that resolver for both
own and sibling claims and permits unique heading-only H2 refs on shared
sources. Extraction retains block-heading precedence, requires heading-kind
fields for the form, and emits the process heading only when bound or shown.
The locked exclusions and shared-file regions are respected.

Read the candidate-binding contract, both composition build instructions,
the reference index and skills area, and the unchanged Mode A content
extraction instructions. The three changed instruction pages teach the
exact form and its heading-beside-steps/rows purpose. No other documented
behavior changed. No `AREA.md` or index was changed or deleted, so no
changed-area path listing is required. No lesson was removed by this diff.

## Verification

Existing evidence is current on the reviewed head. No product changes or
missing behavioral proof justified rerunning completed tests.

- C1/C3/C4: `check final-resolver: 0 implementation/check-final-resolver-1793874369701-3684634.log` proves heading-only values, both Gate CLI invocations, plain/label/bare-ref compatibility, invalid and duplicate targets, ordered ref lists, and shared H2 acceptance.
- C2: the same run executes the real extraction, coverage and extracted-entry checker chain. It asserts a separate heading and three ordered step titles. The run contains all three planned criterion files, 17 passing tests, with no filtering or skipped cases. Grouping the files in one isolated Bun invocation preserves the planned scope.
- C5: manually inspected the contract and both build instructions. The literal-form assertions also pass, subject to N1.
- Extraction compatibility: `check final-extract-golden: 0 implementation/check-final-extract-golden-1793874375268-3685014.log` runs the planned `bun run test:extract-template-family`; all fixtures pass, including `pass-three-families`.
- Configured checks: completed leaf verify receipt `7a93b702-79dd-4dc2-8fde-1db63e79a685` matches the reviewed SHA and tree, setup exits 0 and `cheap` exits 0. Read back `check cheap: 0 implementation/check-cheap-1793874393749-3686618.log`. Receipt and clean worktree/diff evidence: `check review-b-final-audit: 0 implementation/check-review-b-final-audit-1793874555052-3858390.log`.

Read back the natural-red resolver and extraction logs
(`check-c1-c4-resolver-1793873790382-3226896.log` and
`check-c2-extraction-1793873794442-3227163.log`) and the deliberate-break log
`check-e1-resolver-ignores-form-1793873932684-3380966.log`, all under
`implementation/`. They show unresolved refs/blank heading before the
change and broken step relations plus invalid-target acceptance when the
heading-only resolver branch is removed. Final proof runs postdate the
latest commits to the tests and their changed product inputs. No planned
runner configuration or existing expectation was changed, disabled or
deleted. No proof-command correction needs adjudication.

## Test-Change trailers

`e429308afb88cc067e2d299964a9519a8dd02725..HEAD`: **none**.
All three test paths matched by `src/test-files.ts` are newly added against
the target. No old test file, fixture or recording was changed, so no
existing-test trailer is required.

## Grants and operator actions

No grants or required env names are configured. No paid or live operations
were launched. No operator actions remain.

## Reusable nit record

N1 matches the existing prose-coupled guide-test lesson at the registered
checkout's `learnings/LESSONS.md` entry dated 2026-09-30. Appended this case,
evidence and learning to
`learnings/history/2026-09-30-offer-analytics-guide-checks.md`, leaving it
uncommitted for the operator. No duplicate active lesson was added. This
is a judgment lesson, so no intake issue is filed.
