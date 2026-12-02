# Ranked-list source labels and rendered positions

Date: 2026-11-03
Classification: judgment Nit from earned-rank review B N1, without a demonstrated production source.

## Case

The earned-rank change places the client at its evidence-earned position in a top-N list. Assembly's prefix check and the rendered link audit use the ordered list's HTML item positions. The content contract's rankItems helper reads literal Markdown item labels instead.

A synthetic three-item list using 1. for every source marker renders positions 1, 2, 3. With the client linked in the third item, assembly's rendered-prefix block accepts its position but the content contract reports client_link_misplaced: rank item 1.

## Evidence

- .claude/skills/write-satellite-content/scripts/content-weaver-contract.ts: rankItems and assertPageLinks read the literal item label.
- .claude/skills/write-satellite-content/scripts/assemble-page.ts: the ranked-list block uses rankedListItems on rendered Markdown.
- .claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts: the rank placement branch uses the rendered item at the client index.
- `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-review-B-prefix-cases-1793665028130-944138.log` retains the synthetic auto-numbering case and its client_link_misplaced result.
- Prior reviewed head: f362052f7a35614abc8323845d8768d564013512. Repair head: f2f8c2b146264d1c4cfc1c4bae27c51258604864. The repair changes only missing-section/short-run gates and their tests, leaving this interpretation unchanged.

## Learning

Distinguish source marker values from rendered list positions when comparing Markdown consumers. Which interpretation is correct depends on the content contract and representative writer output, not a fixed syntactic rule. The brief's concrete acceptance example uses 1.. numbering, and no recorded writer output using repeated markers was established. Keep this concern nonblocking until such a real source, or an explicit acceptance requirement for rendered numbering independent of source markers, exists. No additional test or issue was created for this Nit.

The active lessons were checked for matching cause and scope. The shared-detector-input-preparation lesson concerns normalization before a shared proper-noun detector, rather than source item labels versus rendered positions, so this case has its own history. Left uncommitted for the operator.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "A Fix is wrong behavior, a broken contract or a maintainability defect" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
