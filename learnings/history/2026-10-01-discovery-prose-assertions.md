# 2026-10-01: discovery tests must not require prose wording

## Case

Strategy-output-relocation review B retained F3 as a Nit. The discovery test requires exact phrases describing precedence and staleness in a Markdown guide.

## Evidence

At reviewed head 474e6a2353bd8f8dcd04ae8997be5274f6b24f68, .claude/hooks/tests/strategy-output-relocation.test.ts requires phrases including `surface the staleness` and `older than the raw business folders`. The eight tests pass, but equivalent wording would fail these assertions without changing the guide's behavior. No current behavior defect was established.

## Learning

Mechanically check executable references and required file paths. Have an agent judge the meaning of prose instructions. Exact phrase assertions couple checks to editorial choices and can block equivalent instructions.
