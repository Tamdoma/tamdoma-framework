# Leaf recheck, Slot B

## L2. The correction overstates the first-paint guard's coverage

The tagged correction in `photo-width-candidates/brief.md:20` says a built page that drops the candidate list, width or height is refused by criterion 4. The tagged explanation in `design.md:27` repeats that claim.

Criterion 4 checks whether the rendered image offers a smaller mapped candidate. An image with a valid smaller candidate in `srcset` but no `width` or `height` satisfies that check. It therefore does not prove dimension propagation or refuse every omitted field.

Keep criterion 2's instruction/contract-text proof, but limit the claimed gate coverage to missing smaller candidates. Do not add a dimension guard merely to support the stronger wording.

Evidence: T3, corrected draft `photo-width-candidates/brief.md:20` and `design.md:27`, compared with criterion 4 at `brief.md:22`, checked 2026-10-29. Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fe0cd6a0-0d0f-448d-a85c-63d74f96c053/scratchpad/leaves/website-page-weight/`. T1, `issues/chart/website-page-weight/forks/page-weight.md`, Taken Q2, defines the guard by offered smaller candidates, not dimension equality.
