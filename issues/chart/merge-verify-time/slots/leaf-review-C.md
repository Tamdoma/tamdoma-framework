# Leaf review C: merge-verify-time drafts

Disagreements only, per file. Tiers: T1 measured log, T2 source or draft inspected 2026-10-28, T3 estimate.

## chain-recorded-audit/brief.md

- Criterion 4's font example cannot reach the binding check. A one-byte change to a package font breaks the manifest's recorded font sha256, and the `chain-per-site-design-check` step (`SITE_PACKAGE_FONT_SHA` in the site-design validation) refuses before `chainRunBuild` runs, with its own error that does not name the capture command. As written, the implementer proves criterion 4 with a font mutation and gets the wrong refusal. Specify the deliberate break as a font change with its manifest sha updated (then the design hash changes and the binding fires), or drop the font from this criterion's examples and keep chrome.json. (T2: `_shared/libraries/site-design.ts` `SITE_PACKAGE_FONT_SHA`; step order in `run-fixture-network.ts` `buildSteps`; inspected 2026-10-28.)
- Criterion 5 can pass vacuously for the same reason. A stub-font capture whose manifest sha is left stale refuses at design-check sha validation and writes no recording, satisfying the criterion's words while proving nothing about decode/apply detection. The criterion must state that the stub-font case carries a matching manifest sha, so only the capture's font detection can refuse it. (T2: same sha validation; draft design correction "Font proof moves to capture time"; 2026-10-28.)

## chain-recorded-audit/design.md

- The capture has no source for the recording files, and the file that must change is not an owned surface. A live audited run does not write `lighthouse.json` or `contrast.json` anywhere: `runLighthouse` and `loadContrastPages` compute the recorded shapes in memory inside `audit-core.ts`, neither is exported, and only readiness summaries are persisted. So "the same helper with recordings absent under the capture script only" (Open for the plan) runs the tools and discards their output; there is nothing to collect. The capture either reimplements sampling, slug and scheme order, and tool aggregation in the runner (duplicating audit-core logic that the replay's drift checks must match exactly) or audit-core gains an export or a write-back of the recorded outputs. Design's Standing design section says this leaf builds no replay machinery and Owned surfaces lists only the runner, the two tests, and a package script. Add `audit-core.ts` to owned surfaces with the capture-output mechanism named, or name a different collection mechanism; as drafted the implementer discovers this mid-implementation. (T2: `audit-core.ts` exports list, `checkLighthouse`, `loadContrastPages`, `renderedContrastResult`; inspected 2026-10-28.)
- Binding scope is inconsistent between the brief and the design's open item. Brief criterion 3 binds "every input the audited render reads"; the correction and the open item scope the list to per-site inputs checked against `site-package-render.ts`. The audited render also reads chain-level inputs through `renderSites`: the seeded network config (site list, geography, lighthouse floors and sample size, domain names feeding `site_url`) and the ledger. A seeded config change that alters `site_url` changes dist bytes with no per-site input hash moving. Either hash the seeded chain control inputs in the manifest too, or narrow criterion 3 to the per-site list and say why chain-level inputs are safe (floors and sample drift are applied at replay; `site_url` is not). (T2: `render-sites.ts` `siteUrlFor`, `readSatelliteConfig`; `build-record.ts` `currentBuildInputHashes` keys; 2026-10-28.)

## chain-recorded-audit/readiness.yaml

none

## verify-lane-balance/brief.md

- Criterion 1 measures a proxy for the binding target with an unstated tolerance. The correction in lanes-and-loop binds `framework:verify` below 4.01 min; the leaf instead requires `framework:verify:core` below 226 s, derived by subtracting one log's cheap stage (14.5 s, T1). Cheap is outside this leaf's ownership and its duration at proof time is not fixed at 14.5 s, so core at 225 s plus a 20 s cheap stage passes this leaf while the chart destination (verify below 4.01 min) fails. Either prove the whole `framework:verify` time as the correction states, or state the cheap-stage bound the 226 s derivation assumes and record the actual cheap time beside it. (T2: draft brief criterion 1 and design correction "Lane target"; T1 for the 14.5 s source, merge log 2026-10-28.)

## verify-lane-balance/design.md

- Owned surface contradicts the brief's What. The brief allows only moving scripts between the four rest lists; Leaf architecture adds "and if needed which members `framework:verify:core` starts directly." Moving a script from a rest list into core's direct parallel set is a different mechanism (it changes that script's concurrency from three lanes to every core member) and may be exactly what reaching 226 s requires (T3: post-L1 rest-lane total is roughly 850 s over four lanes, mean about 213 s, so a sub-226 maximum from list moves alone needs near-perfect packing under unchanged contention). The implementer is left guessing whether core-direct membership is in bounds. Settle it in one place. (T2: draft brief What vs draft design Leaf architecture; T3 from T1 lane times in the 2026-10-28 merge log.)

## verify-lane-balance/readiness.yaml

- The leaf's one real dependency has no home here. `inputs: []`, yet the brief's Why says this leaf consumes chain-recorded-audit's output and the design's Open item requires per-script times "from a merge log at this leaf's base" after that leaf lands. Started at a base before chain-recorded-audit, criterion 1 is impossible within this leaf's ownership (rest-d alone is 1215.8 s at that base, T1). The final shape recorded this as blocked-by L1; the draft drops it. Declare the input or the blocked-by ordering in this file. (T2: draft readiness.yaml, brief Why, design Open for the plan; T1 rest-d time, merge log 2026-10-28.)

## Corrections in the forks

Checked as quoted in both design files. No disagreement with the correction picks themselves: full input binding, non-spawning version sources with the manifest setting the pin after matching the installed lighthouse, machine-level tools as provenance only, font proof at capture, real `exiftool.json`, restated chain proof target, the 4.01 min lane target, and the fixture-script time limit each adopt or answer the final-check defects they name. The defects above are in how the leaf drafts carry those corrections, not in the corrections.

Nothing else in the six files leaves a guess, an unowned criterion, or a missed consumer that I can evidence. The one change that must land before implementation is the capture-output mechanism in chain-recorded-audit's design: today a live run writes no recording files, and the leaf's owned surfaces do not include the file that has to change to fix that.
