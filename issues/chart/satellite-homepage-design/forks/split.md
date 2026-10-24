# Split

## Question

Q7. How is the settled work split into leaves, and what orders them?

### Carries

- Forks design-form, model-scope, design-step, variety-gate, upgrade-path, cost-budget (D1 to D25).
- satellite-renderer-1-10-3 is handed off and owns renderer 1.10.3 (`issues/open/satellite-renderer-1-10-3/satellite-renderer-1-10-3`).

## Findings

- The design path must ship in a version frozen after 1.10.3 (upgrade-path D18), so the renderer leaf waits on that leaf.
- The renderer binds the h1 to the display-copy sidecar (model-scope D7), so it needs the sidecar's schema.
- The design route writes the saved design the renderer reads (design-form D1), so it needs the renderer's design manifest schema.
- The network review unit judges rendered designed homepages and routes repairs to the design route (variety-gate D15, D16), so it needs both.

Options:

- O1. One epic, four leaves by owner: display copy, render path, design route, network review, ordered only by the schema and output dependencies above.
- O2. One leaf. Four skills and a frozen renderer in one review is too large to check.
- O3. Separate issues. They share one destination, so they belong under one epic.

## Taken

A's pick (autopilot, 2026-10-23): O1.

Reason: each leaf has one owning skill and an independently checkable outcome, and the order follows real input dependencies, not file overlap.

Rejected: O2 too large to review. O3 splits one destination.

Binding decisions:

- D26. Epic `satellite-homepage-design` with leaves:
  - `home-display-copy` (D7): content-lane route and sidecar schema. No blocker.
  - `design-render-path` (D1 to D6, D8, D9, D13 request write, D13a manifest field, D18 to D22): new frozen renderer version. Blocked by `satellite-renderer-1-10-3/satellite-renderer-1-10-3` and `home-display-copy`.
  - `homepage-design-route` (D9 font fetch, D10, D11, D13, D14, D23, D24): new satellite homepage design skill, network plan, blueprint phase. Blocked by `design-render-path`.
  - `network-variety-review` (D15 to D17, D13a acceptance record, D25 first two-homepage proof): rendered-review network unit. Blocked by `homepage-design-route`.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B1 and B9 in `../slots/leaves-review-B.md`): a fifth leaf `homepage-chain-recording`, blocked by `network-variety-review`, owns the capture command (proof machinery, so no product leaf builds it for its own proof), the one paid run (D25) and every homepage stage in the satellite fixture spine. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage, because one real recording run can only happen after all product code exists. `network-variety-review` keeps D15 to D17 and the D13a acceptance record.

Consultant dissent: none recorded.
