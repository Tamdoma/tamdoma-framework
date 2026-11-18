# Merged map: verify-load-flakes

Sources: map-A to map-E. A tag names the slots whose own map says the claim.

## F1 Test 1 (storefront image evidence): capture order bugs in the product

- The red diff is image state only: the gallery `<img>` read as `current_src "/product"`, `loaded false`, `natural_width 0` in one capture and as loaded `gallery-640w.png`, 7923 bytes, in the other. PNG hashes matched (A,B,C,D,E).
- Sub-mode 1A, resize after load (6 of 8 logged reds per C): `measureOnce` loads the page at the window width, then sets the viewport (`page-measure.mjs:1346,1348`). The `sizes` rule first picks `gallery-320w.png`, and resizing to 360 makes Chrome fetch `gallery-640w.png`. `settlePage` waits for fonts and animations only (`page-measure.mjs:87-91`). `EXPR_IMAGES` samples whatever state the swap is in (`site-capture.ts:381,392,626`) (B,C,D,E). Reproduced without CPU load by delaying the 640w image (C,D), and line for line by preempting Chrome's network process (C).
- Sub-mode 1B, lazy image inside Chrome's preload margin (2 of 8 reds: 337cfb63, 587b9166): the unsized gallery image leaves `lazy-below.png` at 1999 px, inside Chrome's 2050 px lazy preload distance at 360x800 (`product.html:17,29`). It loads in one capture and not the other (C). D saw the same in its reorder probe (D P3).
- CPU load alone did not reproduce it: 0 of 12 at load average 280 (D), 1- and 2-core pins passed (B,E). Load widens the window only (C,D).
- It is a product defect: live site reviews record a slow srcset image as `unobserved` with no source (A,C,D,E).
- Both tests read one shared default capture, and scroll-0 also reads a second capture, so scroll-0 fails more often (9 vs 5) (C, also B,D,E on the shared capture).
- The same navigate-then-resize order is in 6 of 7 capture ops (`page-measure.mjs:1451,1485,1543,1566,1614,1631`). `captureAnchor` (`:1586-1596`) already does viewport first (B,C,E). A nav-group capture flaked on 2026-11-18 in 6b7beabb (C).
- `toLocal('')` records the page path as `current_src` when no source is chosen (`site-capture.ts:373-382`) (B,C,D,E).

## F2 Test 2 (reject-branch): a timeout, then a cascade

- Timeout: bun's 5000 ms default applies, because `test:satellite-update-discard` has no `--timeout` (`package.json:201`) (A,B,C,D,E). Reproduced on unmodified tests by CPU pinning (B,E) and by `systemd-run -p CPUQuota=8%/15%` (C). Idle cost per case is 0.2 to 1 s.
- Cascade: `createTempProjectRoot` sets two process-wide env variables and `cleanup()` restores them (`temp-project-root.ts:28-45`). After a timeout, bun starts the next case while the old one's `finally` still runs. The late cleanup resets the env during the next case's setup, `publishSnapshot` writes into the wrong root, and the reject CLI halts `UPDATE_BASELINE_MISSING` with exit 1 (B traced it, C reproduced it). This explains the `all-open` exit 1 in 7a0e9268 (B,C). D found no exit 1 in 384 runs without a timeout, which fits (D).
- A timeout floor alone leaves the cascade reachable whenever any case in a `createTempProjectRoot` suite times out or throws mid-setup (B,C).
- 20 of 21 exit-code asserts in the discard tests drop child stderr (A,B,D).

## F3 Test 3 (verify-aliases): not a flake

- A real wiring defect, fixed by `2f1ce72a0`, green since. `akrogon flaky` lists 0 flips for it (A,B,C,D,E). No flake repair.
- But it sits in core, not cheap. 10 merge runs in 7 days (4 on 2026-11-18) spent about 11 minutes of core to learn about an unwired test that the check finds in 0.16 s (C).

## Systems

- Measured: since 2026-11-11, 36 merge verify runs went red and then green on the same tree (C, recount by A: 36 of 281). Each costs a second full verify, about 11 minutes.
- R1 Retry hides the cause. A green rerun on the same tree is accepted (`requireGreenReceipt`, akrogon `verify.ts:154-162`) (C). `akrogon flaky` only prints, and nothing drains its stock (A,C,D,E). scroll-0 went from 4 to 9 while an earlier chart held it as "cause not proven" (D).
- R2 Load makes load. A red adds a full verify on a shared host where other landings verify too. Commit `22bd7438b2` (2026-10-24) removed `full: [verify]`, so merge verifies overlap (C, confirmed by A).
- R3 Budgets granted after injury. 65 of 77 `bun test` scripts set no `--timeout` (C,D,E). Per-suite floors sized from measurement are the 2026-10-10 rule (`merge-gate/forks/load-flakes.md:30`, Taken 2a). A global raise, capacity limits and retries were foreclosed (`:35`) (B,D,E). A's global-bound pick is withdrawn: it is foreclosed, and bunfig `timeout` is not honored (E).
- R4 Undiagnosable reds: asserts without child stderr (A,B,D).
- R5 Late wiring discovery: the alias check runs only in core (C, A K3).
- B1 A lane cap exists, unused (`TAMDOMA_VERIFY_JOBS`, `run-verify-stages.ts:144`) (B,C,E). Off by default. No evidence yet warrants turning it on (B,E).
- The essence: capture reads browser state its own steps just disturbed, and test cases share process-wide env across awaits. Load only widens the window. Retries hide both.

## Forks

- K1 Test 1 order fix: set the viewport before navigating (`openBlankTab`, `setViewport`, `navigateTab`) (B,C,D,E). D's probe: 640w loads directly, `innerWidth 360` holds across navigation. Plus `width`/`height` on the fixture gallery image so the lazy image position does not depend on load timing (C,D). Settled.
- K1b Scope of the order fix: `measureOnce` only (D,E, and C's 2a-narrow) or all 6 navigate-then-resize ops (C 2a). Disagreement.
- K1c Image wait in `settlePage` as well: yes, for non-lazy incomplete images, resolving on load or error (C), or no, because the order fix removes the second fetch and a wait guards instead of removing (B,D,E, A withdrawn). Disagreement.
- K1d `toLocal('')` fix: in this leaf (C) or record only (B,E). Disagreement.
- K2 Test 2 timeout: `--timeout=30000` on `test:satellite-update-discard` per Taken 2a (C,D,E). Settled.
- K2b Cascade fix: make `createTempProjectRoot` safe when cleanups run out of order, which covers 20+ callers (C), or stop async cases binding process-wide env by passing owned paths or a root-bound child (B). Also: shared prebuilt fixture template to cut 52 redundant two-site builds (B,C), or not (D,E). Operator fork candidate.
- K2c Child stderr in the discard suite's exit-code asserts (A,B,D). Settled unless rebutted.
- K3 Alias check in cheap: separate (C 5a, A) or in this leaf (C 5b). The operator asked for flaky tests only.
- K4 Lane cap: not in this leaf (A,B,E). Foreclosed as capacity limit.
- K5 Proof bar, Taken 5a: reproduce then pass (delayed-image fixture, forced timeout overlap), or path removed plus equal results, then one full parallel `framework:verify` with load recorded. Load repetitions alone do not prove it (B,C,D,E).
- K6 One leaf, two repairs (A,B,C,D,E).

## Pitfalls

- P1 The order change shifts other consumers' capture outputs. The leaf names every recorded capture file whose bytes change (D,E). `page-measure-lifecycle.test.ts:27` needs `capturePage(...,0)` to still reject with `set_viewport failed` and close its tab (C). `storefront-evidence.test.ts:344-365` pins op counts, unchanged by a reorder (C).
- P2 Fixture lazy image near the preload margin (C,D). Sized gallery `<img>` and enough distance.
- P3 A template cache in the discard fixture must write the readiness stamp fresh per call (`fixture.ts:419-422`) (C).
- P4 Synthetic load on the shared host hits live landings. Slot load runs overlapped red pass 48048f05 (blind-capture-consumer). Its 40 fails are 15-25 ms asserts, so load is not shown as their cause (A). Later load proofs run in a cgroup quota (C's `systemd-run -p CPUQuota`) or outside merge windows (D).

## Outside the intake

- blepsis `getWsUrl` 1000 ms probe turns CPU stalls into non-retryable `browser_already_running` (`cdp-core.mjs:507,748`) (C). Blepsis repo.
- `akrogon flaky` has no consumer and same-tree green overrides red (A,C,D,E). Akrogon repo.
- `resolve-gate.ts:129-134` lacks a `.catch` (D).
- Other repeaters: `test:remote-image` 13, font gate, settle bound `<1800ms` assertion (C,D,E).
