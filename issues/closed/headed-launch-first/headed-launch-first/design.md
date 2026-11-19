# Design: headed-launch-first

## Binding decisions, verbatim

From issues/chart/satellite-build-blockers/forks/headed-launch-order.md, Taken (A's pick under autopilot, 2026-11-18): **2a**, by signposts 2a and 3a. The framework connector doc states the opposite of blepsis's tested behavior (`browser-automation.md:223`), so correcting it removes the false claim at its source. A new blepsis command or a changed contract adds a check and a cross-repo order that the halt does not need. A's map pick 2b (low confidence) is withdrawn because it breaks a documented, tested blepsis contract.

1. `search-providers.md`: `blepsis launch --headed` runs exactly once, as the first blepsis command of the invocation. Its `browser_already_running` refusal is the status check. On refusal there is no list, no Maps read and no quit. The never-quit rule and the named recovery (wait, or the operator closes the idle browser) stay.
2. `browser-automation.md`: states that an implicit launch (any control command that connects to the dedicated browser: `list_tabs`, `open_tab`, target commands; corrected 2026-11-18 by B, C, D, E from "any command other than `launch`", since `quit`, `stop`, version, self-check and render commands never launch, `cdp-core.mjs:3243-3252,3266-3277,3422`) starts the browser headless, so a caller that needs headed runs `launch --headed` first. Fix the `:39` launch usage to show `[--headed]`. Fix the Typical flow (`:90-95`) and Drive-a-live-tab (`:187-191`) steps to match. Replace the false `:223` claim, and correct the `chrome_not_found` rows (`:147`, `:162`) to errors blepsis throws. `quit` is not added to `## Canonical Operations` (`pack-registry.ts:311-372` gate).
3. No blepsis change, no new command, no hook or lint on order.
4. Done-criteria: the connector agreement and browser-default tests pass. A reviewer reads the Maps startup sequence on a cold and an occupied profile. No literal-string test pins the prose (signpost 4a). Proof P689-1 is evidence for blepsis behavior, not for the framework repair.

Rejected: 2b (breaks blepsis's auto-launch contract and 7 callers); 2c (new command and cross-repo order for a trap the framework text made); 2d (quits a browser whose owner cannot be proven).

Held dissent: slot E holds 2c and says op order stays the failure mode and the recovery stays operator-bound. Slot C preferred 2b.

Signposts: issues/chart/satellite-build-blockers/forks/signposts.md (2a, 3a, 5a: the refusal keeps its named recovery).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: this leaf changes instruction prose only. Whether the prose is right is a reading, not a test. The reviewing seat reads criteria 1 and 2 against blepsis source and records the reading in its review. No string-matching test is added. Criterion 3 rests on the existing connector agreement check (`checkConnectorDocMatchesAdapter`), which already runs. No live browser run is required: charting proof P689-1 observed blepsis's launch and refusal behavior.

## Leaf architecture

- Owned: `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (startup and refusal text), `.claude/skills/_shared/subroutines/connectors/browser-automation.md` (launch usage, Typical flow, Drive-a-live-tab step, error-code table `chrome_not_found` and `invalid_port_file` rows, auto-spawn note).
- Consumers of the changed text: `.claude/hooks/infrastructure/pack-registry.ts` `checkConnectorDocMatchesAdapter` parses `## Canonical Operations`. The table's operation set must still equal `CANONICAL_BROWSER_OPS` in `pack-manifest-shared.ts`. `.claude/docs/browser-default.md` and `kit/quickref.md` also describe blepsis use. Open for the plan: whether either states the false auto-spawn claim. If one does, correct that sentence in this leaf. Otherwise leave it.
- Exclusions: the `chrome_not_found` branches in `form-integration.md`, `page-speed.md` and `build-check.md`, and the other `list_tabs`-first callers, are recorded off route (those callers want headless). No blepsis repo change. No `quit` permission change in `.claude/settings.json`.
