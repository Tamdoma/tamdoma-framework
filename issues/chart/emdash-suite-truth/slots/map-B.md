# Territory map, slot B: emdash-suite-truth

Runs on HEAD 01b06a57e2, bun 1.4.5. Logs in my scratch dir (`conv.log` full run, `re-<file>.log` solo reruns). Repo status unchanged by the runs.

## 1. Current state on main

Full run: `bun run test:emdash-conversion` → 717 pass, 14 fail, 731 tests, 60 files, exit 1, 1919 s wall. Other seats ran tests at the same time, so the wall time is an upper bound. Solo reruns of the eight red files (`bun test --isolate <file>`) confirm seven red and one green.

Reports:

| Report | State on HEAD | Evidence |
|---|---|---|
| #941 spine headings | Not observable. The spine now fails earlier in the conversion stage, at the `script-execution` gate, so crawl-compare is never reached. | `re-spine.log`: `stage "conversion" failed`, `[run-gates] script-execution: FAIL` |
| #942 English `Body` | Fixed by `28a0a570b4` (test now expects `Content`). | English case passes in `re-acceptance-labels.log` (3 pass) |
| #942/#945 Croatian `Blokovi` | Fixed by `666e0afe8f` (`labels/hr.json` now has `blocks: Blokovi`). | diff in the full run shows only `Tekst` vs `Sadržaj` |
| #945 Croatian `Tekst` | Still red. Test outdated: `labels/hr.json` has `content: Sadržaj`, and the English twin was fixed the same way in `28a0a570b4`. | `acceptance-labels.test.ts:88` |
| #943 block-mapping drift | Green. | unit `block-mapping`, `normalize`, `compare`: 61 pass, 0 fail |
| #944 gallery happy path | Green. | `build-seed.test.ts`: 19 pass, 0 fail |
| #946 refusal cases | Green. | same run |
| #947 island uid | Uid strip landed in `b9f25bd1b7` (`normalize.ts` rule 6). Unit tests green. Not proven end to end: the only end-to-end path is the red spine. | `scripts/lib/normalize.ts` `astro-island` replace |

Every red today, by family:

- F1. Label expectation (1 test): `acceptance-labels.test.ts` Croatian case. Test outdated. Because it stops at line 88, the `selectOptions` and `kindLabel` assertions below it are still unproven.
- F2. `script-execution` gate (2 tests): `spine.test.ts` full run and `route-fidelity.test.ts` "documented convert and import routes". Both end `SCRIPT_EXECUTION_FAILED ... containerGlobal=false loaderRequest=false (consent step: consent_update dispatch)`. The gate changed on 2026-11-18 and 2026-11-21 (`0a6013c642`, `2ebec272fb`: accept must queue a consent update). The emdash fixture's analytics inputs last changed 2026-10-08. Class not established: stale fixture, or the converted site's consent banner really does not dispatch.
- F3. Offer flows (10 tests): `add-offer.test.ts` 2, `end-offer.test.ts` 2, `add-offer-publish.test.ts` 6. The product gates fire: `FIRST_OFFER_CHANGED: ... response bytes changed at /src/styles/app.css; normalized markup differs`, and `PREVIEW_MISMATCH: navigation differs; scripts differ`. Class not established. Either adding an offer now changes the first offer's served CSS and markup (product regression), or the capture compares dev-server output that varies by design (compare too strict). The failing test set in `add-offer.test.ts` differed between the full run and the solo run, so there is also an unstable part.
- F4. Import (1 test): `import.test.ts` "media-less package skips mapping with principals [] recorded" receives one principal id. Class not established.
- F5. Load flake (1 test): `add-offer-sitemap.test.ts` failed in the full run with the F3 error and passed alone (29 s). This file is already in verify through `test:emdash-routes` (`framework:verify:rest-d`), so merge verify can already go red from it under load.

## 2. Structural change under 1a

- Scripts today: `test:emdash-conversion` is the directory script. Six scripts are subsets of it: `test:static-parity`, `test:emdash-content-fixes`, `test:emdash-launch`, `test:emdash-upgrade`, `test:emdash-offer-join`, `test:emdash-routes`.
- Callers by name: none outside `package.json`. Grep of `.claude/`, `issues/config.yaml`, `issues/open`, `docs`, `learnings`, `README.md`, `CLAUDE.md` finds only the two lane entries (`test:static-parity` in `rest-c`, `test:emdash-routes` in `rest-d`). All six can be deleted. `test:emdash-fleet` and `test:emdash-kit` are other directories and stay.
- One exception to flag: `test:emdash-content-fixes` also runs `verify-content-fix-receipt.ts --self-test`, which is not a test file. Deleting the script drops that self-test from every script unless it is moved.
- `test:e2e:emdash-conversion` (playwright, `e2e.spec.ts`) is not picked up by `bun test` and is reached by no lane. It is a separate decision (fork K4).
- The directory includes `test/live/cache-proof-live.test.ts`. Its README says it is pure logic and performs no deploy, so the directory script stays inside 7a. The other files in `test/live/` are not named `*.test.ts` and are not picked up.
- `framework:rerun` (`rerun-named-failures.ts`) maps a failing title to every verify script whose paths cover the file. It handles directory paths. If a subset script stayed in a lane beside the directory script, each rerun would run twice.
- Runtime: 1919 s for the directory under load. The eight red files alone took 735 s when run one at a time. `framework:verify:core` runs its lanes in parallel, and F5 shows this directory fails under parallel load. 3a requires a measured runtime on a quiet machine, which I could not get while other seats ran.
- Ports: test helpers use `listen(0)` only. No fixed port found in `test/*.test.ts` or `test/helpers`. The contention seen is load, not port clash.
- Scratch: 28 test files use tmp dirs. `launch-sequence.test.ts` references `.temp`. Git status stayed clean after the full run.

## 3. Material forks

- K1. Where the directory script runs in core.
  - K1a its own top-level entry in `framework:verify:core`, replacing the two subset entries (pick). Risk: it runs in parallel with 13 other entries, and F5-type load failures recur until F3 stability is fixed.
  - K1b appended to one `rest-*` sequential lane. That lane grows by 20 to 30 minutes and sets the floor for all of verify.
  - K1c split the directory into two or three sub-directory scripts by folder (for example `test/unit/`, `test/`) to spread the time. This keeps membership by directory, but only helps if files move into folders.
- K2. F3 offer-flow reds: who is wrong.
  - K2a investigate first, one leaf, with the outcome "adding an offer leaves the first offer's served bytes equal, or the capture excludes the named varying input" (pick). 4a cannot be applied before the class is known.
  - K2b loosen the compare now. This could hide a real change to live offers.
- K3. F2 gate red: fix the fixture or the converted site. Pick: establish by running the gate against a fresh static build of the same fixture. If static passes and converted fails, it is a product defect in conversion. If both fail, the fixture is stale.
- K4. `e2e.spec.ts` (playwright).
  - K4a leave out of verify, record as known unreached (pick: 2a and 3a cover `bun test` files, and browser e2e cost is unmeasured).
  - K4b add to core. Unknown cost and state.
- K5. Order of lane entry versus green.
  - K5a the lane change lands last, after every red is fixed (pick). Otherwise merge verify is red for every other leaf in the repo.
  - K5b lane first with reds skipped. This invites permanent skips.
- K6. #941 and #947 with the spine red.
  - K6a keep both open inside the spine leaf: its done criterion is the spine green end to end, which proves both (pick).
  - K6b close #947 now on the unit evidence. The end-to-end claim in the report stays unproven.
- K7. The `verify-content-fix-receipt.ts --self-test` call.
  - K7a turn it into a `*.test.ts` case in the directory so the directory script reaches it (pick, one mechanism)
  - K7b keep a separate script in a lane.

## 4. Pitfalls and what removes each

- P1. Verify turns red for all leaves the moment the directory enters the lane. Removed by K5a.
- P2. Load-dependent failures (F5) make merge verify flaky and train people to rerun. Removed by fixing the F3 instability before lane entry, and by a quiet-machine timing plus one full `framework:verify` run as the lane leaf's proof.
- P3. Verify time grows by 20 to 30 minutes and leaves stall at merge. Removed by measuring first (3a), then K1a or K1c.
- P4. A fix for one red masks another, as #941 is masked now. Removed by each leaf's proof being the full file green, and the final leaf's proof being the whole directory green.
- P5. Other open leaves change the same tests while this chart runs (`production-compare`, `seed-fits-emdash`, `static-head-and-urls` all touched this directory on 2026-11-28 and 29). Removed by rerunning the directory on current main at each leaf's start, per 6a.
- P6. The drift returns, as after `emdash-base-red` (6 reds repaired 2026-10-27, 14 reds now). Removed only by the lane leaf. If that leaf is cut, the chart repeats the earlier chart.
- P7. A live test file later added under `test/live/` as `*.test.ts` would run in verify. Removed by keeping live scripts named without `.test.` (current convention in that folder), stated in its README.

## 5. Proposed leaves

- L1. `hr-content-label`: `acceptance-labels.test.ts` Croatian case reads the label from the catalog source per 4a and the whole file is green, including `selectOptions`. Independent. Closes #945 and #942.
- L2. `script-execution-gate-on-emdash`: spine and `route-fidelity` pass the `script-execution` gate (K3 decides which side changes). Then the spine runs to the end, which exposes or clears #941 and proves #947. Done: `spine.test.ts` and `route-fidelity.test.ts` green.
- L3. `offer-flow-compare`: F3 and F5. Done: `add-offer`, `end-offer`, `add-offer-publish`, `add-offer-sitemap` green three times in a row, once while another suite runs.
- L4. `import-principals`: F4. Done: `import.test.ts` green. Independent.
- L5. `emdash-directory-lane`: delete the six subset scripts, move the receipt self-test (K7), place `test:emdash-conversion` in `framework:verify:core` (K1), with a measured runtime. Depends on L1 to L4. Done: `bun run framework:verify` green, and a new empty test file in the directory is run by it.

L1, L2, L3, L4 have no dependencies on each other. If #941 still reproduces once L2 clears the gate, it becomes its own leaf.

## 6. Reports to close now

- #943: green on HEAD (unit run above). Delivering commits `3e96f6cbe2` (declares carried fields on the `body-prose` row) and `643ea5a1b0` (test expectation).
- #944: green on HEAD (`build-seed.test.ts` 19 pass). Delivering commit `3e96f6cbe2` (client-gallery row), carried into the shape contract by `666e0afe8f`.
- #946: green on HEAD, same run and same commits.
- #942: English half delivered by `28a0a570b4`, `Blokovi` by `666e0afe8f`. Its remaining Croatian `Tekst` assertion is the same line as #945. Close #942 as covered by #945.

Low confidence: I matched commits to reports from commit subjects and file lists, not by bisecting. Not closed: #941, #945, #947.
