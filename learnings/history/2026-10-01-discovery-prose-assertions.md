# 2026-10-01: discovery tests must not require prose wording

## Case

Strategy-output-relocation review B retained F3 as a Nit. The discovery test requires exact phrases describing precedence and staleness in a Markdown guide.

## Evidence

At reviewed head 474e6a2353bd8f8dcd04ae8997be5274f6b24f68, .claude/hooks/tests/strategy-output-relocation.test.ts requires phrases including `surface the staleness` and `older than the raw business folders`. The eight tests pass, but equivalent wording would fail these assertions without changing the guide's behavior. No current behavior defect was established.

## Learning

Mechanically check executable references and required file paths. Have an agent judge the meaning of prose instructions. Exact phrase assertions couple checks to editorial choices and can block equivalent instructions.

## Case: block-changes, 2026-11-14

Review B retained N1 at head `10d79e7a7524eb6fbaf7c683a5469a09fb1cd271`. `.claude/hooks/tests/architecture-url-depth.test.ts:36–43` requires `non-empty path segments`, `at most 2` and `exempt` in a model-read audit rule. Equivalent instructions can miss those phrases. The current rule is correct and its four tests pass, so this remains a wording-coupling concern without a present failure. Evidence: `issues/open/website-url-blocks/block-changes/review-B.md` and `implementation/check-proof-c1-c2-1794647998359-1835729.log` beside it. The design explicitly permits diff review of the rule as criterion 1's proof. Apply the existing learning by judging instruction meaning in review and reserving literal assertions for executable contracts.

Transferred 2026-11-25 to /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md § Standing design lines "A script decides only what has one right answer" at release 4325f9ce566c5d8588f84b7a214422e1dffe62a0, approved by Ivan Juras
