# Variety gate

## Question

Q4. How does a network get homepages that look different from each other, and what judges that they do?

### Carries

- Operator 2026-10-23: "These sites must not look the same, they have to look different from each other."
- design-step D10, D11. Opening map K4 and rebuttal B2.

## Findings

- `design_system_slug` is the token input hash (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:634`), so any token change makes it unique. (B, inspected 2026-10-23)
- The DOM check compares sets of exact per-page tag-sequence hashes by Jaccard (`audit-core.ts:1005`, `:1948`). It does not see CSS or partial similarity. (B)
- Rendered review is a model lane judging one site per unit (`test-rendered-satellite-batch/SKILL.md:1-25`), with its repair kind `assignment`. (A)
- Mockup planning already rejects the same structure described in different words (`design-create-mockup/subroutines/prep/variant-planner.md:206`). (B)
- Parallel model units given the same brief tend to converge on similar output. Model knowledge, no outside source searched. (A)

Options:

- O1. A network-level plan step gives every site a distinct direction (composition idea, type pairing, palette family, image treatment) before the parallel per-site units run. After build, one network-level review unit sees every homepage's desktop and phone screenshots together, names any pair that reads as the same design with reasons, and routes those sites back to the design step. Existing DOM and token checks stay as they are. (A,B)
- O2. Same plan step, judged by a new numeric threshold on DOM or pixel similarity. (A at map, withdrawn after B's finding on what the checks measure)
- O3. No plan, judge only after. Invites convergence and paid repair rounds.

## Taken

A's pick (autopilot, 2026-10-23): O1.

Reason: variety is made before the paid units run, so repairs are rare, and it is judged by a thinking reviewer on what people actually see, which no current metric measures. No new threshold to calibrate or game.

Rejected: O2 measures a proxy that a wrapper change can pass while the pages still look alike. O3 spends paid repairs on avoidable sameness.

Binding decisions:

- D14. Directions relate only to the site's industry, never to the client's real website or brand (operator correction 2026-10-23). The design phase starts with one network plan that gives each site a distinct direction, recorded in the network's files and passed to each site's unit.
- D15. The rendered-review lane gains one network unit that compares all homepages' desktop and phone screenshots together and names each pair that reads as the same design, with reasons tied to composition, type, colour and imagery.
- D16. A named pair sends one of its sites back to the design step with the reviewer's reasons. Re-review includes the unchanged sites. (B rebuttal B4)
- D17. Existing DOM and design-system checks keep their thresholds. Their scope (they do not measure appearance) is stated in the review report.

Consultant rebuttal: B4 (`../slots/forks-rebuttal-B.md`) lapsed with the operator correction 2026-10-23 removing supplied picks.

Consultant dissent: none. B's map D4 holds the same recommendation.
