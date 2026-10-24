# Slot B leaf review

One disagreement: the browser proof instructions conflict.

**Evidence:** `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, Standing design lines, requires “Browser flows use Playwright only: headless Chromium, trace on”. The draft `focus-walk-identity/design.md`, Binding decisions, instead requires the existing `measurePage` → blepsis → managed Chromium fixture path and calls for no new machinery. That path uses blepsis `eval` and `press_key`, not Playwright browser control, and the draft supplies no trace route. An implementer must guess which instruction wins.

**Exact fix:** record an explicit leaf-specific ruling in the design: “For this leaf, the existing page-measure/blepsis fixture is the required proof boundary and is an exception to the standing Playwright-only and trace requirements. Use the existing Bun runner and preserve its output as evidence.” Have the chart owner authorize that exception before handoff. If the exception is rejected, replace the proof instructions with a concrete way to satisfy the standing rule through the real `measurePage` boundary within the owned surfaces.

No disagreement with the criteria, fixture sequences, ownership, consumers, or placement of the settled decisions. Q3 now has an explicit autopilot ruling in Taken, resolving the contract ambiguity raised in my rebuttal.
