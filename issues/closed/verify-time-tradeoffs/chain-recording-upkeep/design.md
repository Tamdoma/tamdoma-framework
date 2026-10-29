# Design: chain-recording-upkeep

## Binding decisions, verbatim

### tradeoffs (issues/chart/verify-time-tradeoffs/forks/tradeoffs.md)

#### Taken

Operator, 2026-10-28: "yes." to the full option presented:

- D1: per-package-state keys so the capture re-records only the state whose inputs changed (about 2.5 min instead of 7), and a staleness check in `framework:verify:cheap`, the leaf's own 15 s check, so a leaf learns before the merge lane.
- D2: capture runs lighthouse in the Chromium pinned by the installed playwright-core; the manifest records its revision and replay refuses on a different installed revision. Blepsis needs nothing (capture only).
- D3: file one akrogon intake for a merge-verify slowdown alarm (compare each run with the recent normal, flag a large jump, name the leaf), through seed-issue.

Foreclosed: "leaf only" (no alarm, slowdowns stay silent), "no" (keep the trade-offs).

Ownership here: D1 and D2. Excluded: D3 belongs to akrogon (filed, not a leaf).

Leaf review corrections (A, from slots/leaf-review-B.md and leaf-review-C.md, 2026-10-28): the cheap-stage check is the existing `test:satellite-fixture-network` moved into `framework:verify:cheap`, not a second key checker; the Chromium revision is a key entry of every state; partial capture's unit is the site and package state inside one network render; criterion 3 protects the merge-time gains against verify-lane-balance's delivered total.

### Carried from merge-verify-time (issues/chart/merge-verify-time/forks/chain-evidence.md, Taken and correction)

Machine-level tool versions stay provenance only. The pinned Chromium is not machine-level: it is selected by the lockfile through playwright-core, so enforcing it cannot turn a host update into a red merge. Blepsis stays provenance only.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Recorded-output rule: re-capture stays a real capture with the capture command; a partial capture replays unchanged states' committed recordings and captures changed states live, never patching a recording by hand.
- Writer and checker share one rule: capture (which states changed), replay refusal and the cheap-stage check all go through chain-evidence-capture's evidence-key function and chain-recorded-audit's replay; the cheap stage reuses the existing fixture-network script rather than a second key checker (A, B F4, C F5).
- Cost criteria are structural (live audits only for changed states) or against a measured baseline on this host (criterion 3, against verify-lane-balance's delivered total and the 4.01 min best pre-cutover green run).
- Deliberate breaks turn red in criteria 1, 2, 4 and 5.

## Leaf architecture

Owned surfaces:
- The capture script and manifest layout (from chain-evidence-capture): one entry per site and package state with its input hashes, key and capture date; shared entries repeated in each state that binds them (B F1, C F1).
- audit-core's live lighthouse collection (`runLighthouse`, exposed by chain-evidence-capture): keeps the report's browser user agent per page in the recorded output so the capture can check it (C F3, C F6). The replay ignores the extra field; production audit results are unchanged.
- `chainRunBuild` and the summary in run-fixture-network.ts (from chain-recorded-audit): read the per-state manifest entry for the current state, compare the Chromium revision, report per-state capture dates in `tool_checks` (C F7).
- package.json: `test:satellite-fixture-network` moves from the `framework:verify:rest-*` list verify-lane-balance left it in to `framework:verify:cheap`, keeping its time limit from chain-recorded-audit.
- The committed recording set (re-captured).

Unit of partial capture (C F2, B F5): the capture calls `renderSites` with its existing `siteIds` argument for the changed site-states only and without `audit_evidence_dir`, so live collection runs for those sites alone; unchanged states' committed files are not touched. `render-sites.ts` is not changed, and the merge replay path still passes `audit_evidence_dir` for every site, so a missing file still refuses (A,B). Open for the plan: that a single-site render gives the same per-site recorded shape and sampled pages as the whole-network render (the network comparison does not feed per-site recordings), checked, not assumed.

Chromium selection (C F6): the capture sets `CHROME_PATH` to `chromium.executablePath()` from the installed playwright-core (full Chromium, not the headless shell; honours `PLAYWRIGHT_BROWSERS_PATH`), which spawns nothing. `runLighthouse` spawns the lighthouse CLI with the inherited environment (inspected 2026-10-28), and lighthouse honours `CHROME_PATH` (proof in readiness.yaml). A missing executable fails the capture naming `bunx playwright install chromium`, never falls back to system Chrome. The revision entry comes from `node_modules/playwright-core/browsers.json` entry `chromium`; the version check compares the report's HeadlessChrome major with that entry's `browserVersion` major, since the user agent carries only the major.

Consumers: chain-recorded-audit's replay (reads per-state entries, gains the revision refusal); `framework:verify:cheap` members run under `bun run --parallel` beside `lint`, `skills:scan`, `sections:scan` and the rest, and the fixture-network script keeps its own temp roots; verify-lane-balance's arrangement loses one rest-list member; `homepage-chain-spine.test.ts` step table unchanged.

Open for the plan: the fixture-network script's measured time in cheap beside the other members (estimate after chain-recorded-audit: about 15 s, from the 2026-10-28 step report with live tools removed); whether rest lists need a follow-up move after it leaves (criterion 3 decides).

Exclusions: blepsis browser choice (capture only, provenance); the slowdown alarm (akrogon); other verify lane moves beyond what criterion 3 needs.
