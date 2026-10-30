# Opening map, merged (A, B, C)

HEAD 4561e7959c, 2026-10-29. Sources: map-A.md, map-B.md, map-C.md in this folder. Tags name the slots that wrote the point.

## Per report on HEAD

- Live, mechanism confirmed in source (A,B,C): #471 (also in 1.13.0; `site-package-render.ts:153-165` source), #472 (wrapper opaque, save check renders `photos: []`), #473, #476, #477, #479, #480, #482, #483, #484, #485, #486, #487, #488, #489, #490, #491, #492, #493.
- #484 mechanism is sharper than the seed: the nav-spec validator (`lib/navigation/index.js` `invalidLink`) refuses `href: null` before nav-closure runs (B,C). Probe: B E1.
- #481 live; the kit's OptimizedImage cannot take the `/media/...` strings this pipeline publishes (B). Satellite lane already has 640/1024 derivatives, `f2c4863b75` (A,C).
- #494 live, proven in scratch: exact four-file invocation 20 pass/1 fail; adding `cwd: SKILL_DIR` to `hash-object` gives 21/0 (B). One-line fix (B,C).
- #495 covering repair merged, `8f093c9246`; named cases pass on HEAD (B); loaded full-verify recurrence unproven (A,B,C). A: flaky log shows a red at 01:07Z after the commit's author time; landing time not checked.
- #478 (B,C differ): C says the exact case is fixed because `16b609369e` removed the contact slug pool and only other hyphenless pool slugs remain. B says updates keep a recorded `contact_slug`, so `contactus` still titles as "Contactus" on update.
- #474 cause unlocated (A,B,C). C: every contact brief carries the same `contact_form_fact` (`prepare-briefs.ts:964`) and no rule forbids naming the provider.
- #475 deliberate policy (`chrome-copy-instruction.md:28`, `dedupe-chrome.ts:21`), a product choice (A,B,C).
- #434 cause unknown; Write/Edit fork scratch is already private (`validate-fork-scratch.ts`, `30eb2e894c`), Bash is the stated gap (B). Record only (A,B,C).

## Loops (system view)

1. Fixed hook budget, growing work (A,B,C): 8 s block-on-failure hooks do work proportional to transcript, state (append-only `attempt_records`, B), registry, network root and gate count (740-900 s of declared gate timeouts). Each liveness fix added a scan (`808046af4b`, C). Removal: record event outcomes at event time and delete admission scans (C), or resolve once and read tails (B); gates leave the hook (A,B,C).
2. False finding → acceptance → prescribed rebuild voids it → global veto → no path (A,B,C). Removal differs: closed-phase acceptance becomes history (A,B) vs repair records re-bind acceptances with affected checks rerun (C).
3. Checker re-derives a fact the producer declared (A,B,C): file names vs composition `page`/`variant`; href-only vs action; first load vs consent mode; DOM ancestors vs paint; `""` vs `/`; folder presence vs renderer version; save render without photos. Removal: read the declared field, delete the derivation.
4. Rule written twice (A,B,C): part labels vs normalizer; prose resolver contract with no code (#487); slug as title (#478).
5. Package cutover left legacy authorities live (A,B,C): photo-gate before design; legacy binding check; `PACKAGE_MIN_RENDERER` copied in three files (C). Every renderer fix is a new frozen version (37 versions, 34 MB); batch renderer changes into one freeze (B,C); consumer sites stay on old pins (B,C).
6. Sameness safe harbors (A,C): exemptions define where writers converge; five earlier sameness charts fixed the strings then visible (C).
7. Measurement differs from delivery (A,B,C): uncompressed loopback, loaded host, single derivative found at phase 36.
8. Ambient test state (A,B,C): inherited cwd; single-point quiet check (fixed).

## Forks found (picks)

- Admission scans: event-time recording, delete scans (C); resolve once, tail reads, bound hot state (B); delete from admission if no admission decision needs it (A). Common ground: no timeout raise (A,B,C).
- Gate execution: out of hooks into the existing recheck/close path (A,C); inside the worker's lifetime via the shared completion path, hook consumes the attempt-bound result (B). Common ground: no timeout raise, no new scheduler (A,B,C).
- Closed-phase acceptance: history, not a live veto (A,B); re-bind via repair record with rerun (C).
- Refusal hard-break: a refusal that ran nothing records nothing (A,B,C).
- #493: remove `parallelizable` from the test-verify gate phase (A,B); repair records satisfy coverage (C).
- Duplicate website checks: delete checks 16/18 in favour of one route-aware coverage and fold script-execution into consent (A); one shared route/variant authority and consent-aware script execution, keep both gates (B,C).
- #490: unresolved for out-of-flow text (B,C); sample paint where cheap (C).
- #487: compile refs from canonical typed data, remove slots with no producer (B); executable resolver in write-satellite-content finalize plus audit scan (C); single owner (A).
- #471/#472: package owns appearance, renderer reads `menu_label` (A,B); renderer default for wrapper so saved packages show photos, save check renders with a photo (C); one freeze (B,C).
- #480: collection without rendering, preview after design (B); move phase after design and skip prepare on `skip` (C); remove standalone phase (A).
- #475: strict cross-site label check incl. short labels (C); bounded design judgment, no deterministic uniqueness (B).
- #482: compressed serving plus run-environment evidence, no magic load threshold (B); load guard that refuses to score (C).

## Proposed split (A's merge of three proposals)

1. hook-budget: #476 #479 #488 (A,B,C).
2. phase-validity: #486 #492 #493 (A,B,C).
3. website-checkers: #483 #484 #485 #490 #491 (A,B,C).
4. test-reliability: #494 leaf; #495 recorded with its covering commit (B made #494 its own chart; C folded it into the renderer freeze).
5. satellite-package-seams: #471 #472 #480 #489, one renderer freeze (B: package-transition plus rendered-package-contract; C: renderer seams).
6. satellite-content-output: #473 #474 #475 #477 #478 #487; #434 recorded only (C's C4; B splits these across C4 and C5).
7. website-page-weight: #481 #482 (A,B,C).

Order: as listed. No cross-chart dependency (A,B,C).
