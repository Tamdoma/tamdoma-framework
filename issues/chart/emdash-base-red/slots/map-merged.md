# Opening map: merged (A, B)

## Evidence

- Six fail, 35 pass in the six files on b64d897ba (`.claude/skills/dev-build-emdash` identical to 022d40cf1). B: 29s for the six-file run. (A,B)
- All six are tests behind a deliberate product change, no product defect shown. (A,B)
  - write-profile requires `--composition-maps` (65c9ec983) because it runs the fit check before writes (`write-profile.ts` arg check and fit call). `helpers/content-fixture.ts` `setupContentFixture` and `import.test.ts` beforeAll omit it, while their build-seed calls already pass the maps dir. (A,B)
  - fixture home page declares gallery-1 and gallery-2 (7a10e4153). The second image backs the same-size swap case in `crawl-compare.test.ts`. `build-seed.test.ts` happy path expects one. (A,B)
  - `runLaunch` probes liveness after import (0af9d2af5). The fixture deploy.yaml has no `liveness_routes`, so `/` is probed. `checkLiveness` needs 200 and `text/html`. `stubLaunchFetch` defaults to 404. (A,B; content-type requirement B)
- Gate surfaces: no framework:verify lane and no akrogon `checks` entry reaches the conversion directory. akrogon `checks` holds only framework:verify:cheap; `merge_checks` runs `akrogon verify --attempt`, which runs full framework:verify at merge. So a core lane would gate merges, not leaf checks. (A; surface split B)
- Full directory 1488s isolated (A, measured on the bun-test-isolation head; B did not rerun it).

## Options

1. Repair the six by updating tests to current contracts, citing each product commit. (A,B)
   - write-profile calls: pass the existing maps dir. Making the flag optional widens product behavior for a fixture problem. Rejected. (A,B)
   - media plan: keep both images, assert both sources and their metadata, not a bare count, and not via the production helper. Removing gallery-2 breaks the swap case. Rejected. (B; A asked the same as a practitioner question)
   - route-cli: add a root GET that returns 200 with `text/html` to the existing fetch stub, keep the 404 default. Injecting `checkLiveness` would skip the launch-to-liveness wiring. Rejected. (B; A same direction)
2. One leaf for all six. Three leaves would be three suite proofs for a few lines each. (A,B)
3. Gate gap. (A,B both raise it)
   - Add the conversion directory script as a core lane: gates merges, about 25 min, parallel load. (A)
   - Add an akrogon `checks` entry: gates every leaf, same cost per leaf. (B)
   - A six-file list: gates these regressions only, never directory-wide coverage. Kept open until the coverage requirement and green runtime are settled. (B, rebuttal 2)
   - Separate dependent leaf or separate decision, not bundled with the repair. (A,B)

## Pitfalls and the step that removes each

- Four beforeAll failures hide the tests behind them. After the setup repair, the full six files run, and any newly exposed failure is classified by cause, never suppressed. (B)
- Blessing current output without reading the product commit. Each changed expectation cites its product commit. (A)
- Proving with the 25-minute directory. Prove with the six files, and measure their green runtime, since the red run stopped before seed, fill, startup and import work (B, rebuttal 1). (A,B)
- Package script edits must keep `--isolate` from 022d40cf1. (B) This chart edits no scripts if the gate stays out.

## Open questions

- Does the gate gap belong to this chart? (A: fog; B: Q1)
- Which boundary would gate it: merge (core lane) or every leaf (checks)? (B Q2)

## Where slots differ

- None on the repair. On the gate, A framed it as a core lane and B showed the checks vs merge split.
