# Leaf re-check, slot C: chain-recording-upkeep

- F1 resolved. Criterion 1 is scoped to an input bound by exactly one state, shared inputs are entries of every state that binds them, and the Chromium revision is a key entry, so a playwright-core upgrade re-captures instead of restamping.
- F2 remaining defect. The capture half is resolved (criterion 1 starts live tools only for the changed state's pages, and the partial-capture unit is defined). The cheap half is not: criterion 3 bounds cheap plus core against the base total, but nothing bounds `framework:verify:cheap` alone. Moving the whole `test:satellite-fixture-network` into cheap makes that script's full duration the cheap stage's floor, and cheap is the check every leaf runs on its own, bought in the Taken decision as "the leaf's own 15 s check". Criterion 3 can pass, through the core lane getting shorter, while every standalone cheap run goes from about 15 s to the fixture script's duration. The draft leaves that duration as an open measurement with no stop bound for the cheap stage itself, unlike criterion 3's stop for the total. Needs a cheap-stage bound (against its base time) or an explicit correction recording that cheap no longer stays near 15 s. Evidence: operator Taken, draft design Binding decisions D1, 2026-10-28; draft brief criterion 3 and What 2; draft design "Open for the plan" (fixture-network time in cheap, unmeasured).
- F3 resolved. Criterion 4 checks the report's HeadlessChrome major against the `chromium` entry's `browserVersion` major, recorded per page in the recorded output, and the capture refuses on mismatch.
- F4 resolved. Cheap now runs the existing fixture-network script on the replay path, so missing-recording and revision refusals surface there, not first in the merge lane.
- F5 resolved. No second key checker; the cheap stage reuses chain-recorded-audit's replay, and the parallel cheap members beside it are named consumers.
- F6 resolved. `CHROME_PATH` comes from playwright-core's `chromium.executablePath()`, `runLighthouse`'s inherited-env CLI spawn is inspected, audit-core's live collection is an owned surface, and a missing executable fails naming the install command with no system Chrome fallback.
- F7 resolved. Per-state manifest entries with capture dates, `chainRunBuild` reading the per-state entry, and per-state dates in `tool_checks` (criterion 6) are all homed.

## New defects

none
