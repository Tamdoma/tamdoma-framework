# Slot B review

Base `915c373d08a9b8490d25e9915a10d6540741c0bb`. Reviewed head `62ebd071c9db359338dc073b075b6889cb70b88f`. Verdict `fix`.

## Fixes

- **F1 — C4 lacks proof of one stderr line.** The stub case at `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts:118` checks that the stderr contains the stub name. It accepts repeated diagnostics from the real save-check CLI and gives a green result when the one-line contract in the brief and D5 is broken. I duplicated the diagnostic write in a temporary checkout and ran the same four cases. All four passed. Count the nonempty stderr lines in the existing stub case and keep the check for the stub name.
- **F2 — C6 lacks proof that designers receive the header-fit rule once.** The real create and repair contexts print the live `SITE_PACKAGE_RULES` export. The tests at `.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts:75` and `:81` compare the contexts to that same export. The agreement sweep at `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts:75` scans only `site-design.ts` outside its rules block, while the new refusal key is emitted by `pinned-renderer-check.ts`. Deleting the rule leaves the save check enforcing it while both designer contexts lose the instruction. I removed the published line in a temporary checkout and ran the planned design tests. All 154 passed. Count the fixed `SITE_PACKAGE_HEADER_FIT:` key in the existing create and repair context cases.

Both deliberate breaks and the final fixture on pre-measure code are in `implementation/check-review-B-diagnostics-1795513647714-542600.log`. The diagnostic run completed and the temporary checkout was removed.

## Verification

- **C1, C2 and C5.** The planned `bun test --timeout=70000 ./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` passed all four cases on the final product tree. See `implementation/check-header-fit-tests-1795513192758-371465.log`. The implementation report's head `aeb7a96e85` and the reviewed head have identical trees. I reran the final fixture and command in a temporary checkout with the two pre-measure product files from `f27a25451c`. The #863-shaped case, stub diagnostic case and launch-refusal case failed as expected. The fitting package passed.
- **C3.** The moved judge matches the base function byte for byte. I followed the one executable width list into capture, save and review and confirmed capture still hashes the source containing the list. The exact planned `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` passed 27 cases on the reviewed head. See `implementation/check-review-B-shared-judge-1795513605707-512707.log`.
- **C4.** The source trace covers each CLI spawn and the one in-process caller. `--network` exits on its own path. Each existing suite spawn supplies the stub, the in-process test sets it, and `record-homepage-chain.ts` clears it for the recorded session. The homepage-design lane passed 262 tests, including the stubbed save tests. The cheap receipt is green and the fixture replay has zero mismatches. See `implementation/check-homepage-design-lane-1795513247269-378169.log`, `implementation/check-cheap-1795513355358-449186.log`, and `implementation/check-fixture-network-1795513327336-440442.log`. F1 remains.
- **C6.** The exact planned `bun test --timeout=30000 ./.claude/skills/design-satellite-homepage/test/` passed 154 cases on the reviewed head. The diff has one published rule line. See `implementation/check-review-B-rules-context-1795513605246-512711.log`. F2 remains.
- The measure runs after the live rules and frozen prepare, inside scratch cleanup. I traced the flat preview filename through all frozen package-era renderer bundles and checked browser, context and server cleanup. The site-design and repair final-gate docs and skills area still describe the correct CLI and refusal contract. The designer context takes the new line from the live rules export.
- The lane change adds the criterion test to `test:homepage-design`. Planned cases and runner flags stay enabled. The proof runs were local and used no paid sessions.

## Test-Change trailers

I compared `origin/main..HEAD` against `src/test-files.ts` and the changed-path and frozen-test citation rules in the installed workflow.

- `ddb4833328` lists `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` and `package.json`. These path-only entries mark the new criterion test and the lane wiring from design pick 3a. The package runner diff adds that one file.
- `e4239e5f34` lists nine basenames only, without reasons. The exact-path citations at `9cb420d4d8` cover the same files and are evaluated below.
- `f27a25451c` lists `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` without a reason. The full citation at `62ebd071c9` names #863 and the measurable chrome shape. The final fixture red-before and green-after evidence supports it.
- `a7afeb21b9` cites `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`. The brief calls out these design-check spawns and the change gives them the stub through `childEnv`.
- `9cb420d4d8` cites `.claude/skills/_shared/scripts/check-site-design.test.ts` and `.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`. The brief adds the stub and gives its notice to stderr. The diff sends the stub and keeps the existing violation assertions on stdout. The first file also scopes the in-process stub.
- `9cb420d4d8` cites `.claude/skills/_shared/scripts/check-site-design-content.test.ts`, `.claude/skills/_shared/scripts/check-site-design-network.test.ts`, `.claude/skills/_shared/libraries/site-design.test.ts`, `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`, `.claude/skills/dev-render-satellite/test/home-display-render.test.ts` and `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts`. These each supply the brief's stub to the CLI child and keep their existing expectations.
- `9cb420d4d8` cites `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`. Design pick 1a moves the judge and the test import follows that move. The expectation and judge body match the base.
- `62ebd071c9` cites `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` for the #863 staging correction. It completes the path-only trailer at `f27a25451c`. The C1 boundary stayed the same and the corrected fixture produced the expected red and green results.

## 2026-11-24 check.repair

Repaired head `4ab73011e5aa353ce9d3b3aae03b76c3e0329b4f`.

- **F1 — C4** (`50b877a8b5`). The old CLI assertion checked that stderr contained the stub name. The existing case now also requires one stderr line, as specified by the brief and design pick 3a. The old test passed with the notice duplicated. The corrected test failed with two lines on the same deliberate break (3 pass, 1 fail), then all four cases passed on the repaired head. Green log `implementation/check-repair-B-header-fit-1795513787228-671106.log`.
- **F2 — C6** (`4ab73011e5`). The old create and repair context cases counted the whole live export. Each now also requires exactly one `SITE_PACKAGE_HEADER_FIT:` key, as specified by criterion 6. The old design suite passed with the rule removed. The corrected suite failed in both contexts with a count of zero (152 pass, 2 fail), then all 154 cases passed on the repaired head. Green log `implementation/check-repair-B-designer-context-1795513836918-671074.log`.

The old tests on the broken behavior are in `implementation/check-review-B-diagnostics-1795513647714-542600.log`. The red runs of the corrected tests are in `implementation/check-repair-B-deliberate-breaks-1795513839065-671078.log`. The same planned commands and cases ran on both sides. Both deliberate breaks ran in a temporary checkout that was removed afterward.

`akrogon verify` returned a green leaf receipt for the repaired head. Configured check log `implementation/check-cheap-1795513821980-690684.log`.
