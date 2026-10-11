# Core-speed rebuttal B, 2026-10-11

## G1. Change my pick: assertion edits first

F1. C's measurement overturns my O5 deferral and A's scheduling-only first step. I reproduced the slowdown in an external scratch archive of revision `57e4c56826f401b52f76c029140c1f675e90f3dd`, Bun 1.4.2, with checkout node_modules linked and one filtered test per process:
- Original dropped-route `.rejects`: **36.887 s** test, **37.15 s** process, pass with four assertions.
- Same test, only replacing the awaited rejection matcher with try/catch and the same object matcher outside the catch: **4.366 s** test, **4.74 s** process, four assertions still pass.
- Restoring the original source: **35.912 s** test, **36.15 s** process. The slowdown returns despite warmed caches.
- The emdash dropped-route test with the same replacement: **4.375 s** test, **4.61 s** process, all eight assertions pass. I did not separately remeasure its original form.

F2. Replace both wrappers before adding concurrency. Keep the object assertion outside the catch so unexpected resolution fails. A scratch mutation replacing runPrep with a resolving promise failed at that matcher, exit 1. This supports equivalent refusal checking, but C's “zero behavioural risk” and “never slower” exceed the measured evidence. A complete-core speedup remains unmeasured.

## G2. One extraction before a balanced rest-a split

F3. C's roughly 240 s core projection omits rest-b's **293.19 s** in the same retained run (`merge-base-verify.log:12274`). Splitting rest-a cannot remove that lane. Its duration may change with reduced contention, so 293 s is a measured baseline limit, not an immutable prediction.

F4. After the assertion edits, measure the full core, then retain my single motion-probe extraction if rest-a still limits it. In the retained run this projects rest-a **327.02 − 56.54 = 270.48 s**, already below rest-b. A two-half split changes more scheduling without evidence that it improves the remaining core wall. C's eight-run evidence also narrows my original 13.65 s extraction benefit to that specific rest-a-limited run, not a typical gain before fixing Workers.

## G3. Defer the Workers file split

F5. The 29-case split may cut the Workers lane, but an estimated 100 s Workers lane does not imply a 100 s core. Resolve the measured rest lanes first. Per-pid fixture paths establish one isolation property, not complete parallel safety. Shared helper imports must not register duplicate tests or run module-level writers, and the split must retain all 355 cases and failure propagation.

## G4. Flake dependency applies to added load

F6. I disagree with waiting for the flake leaf before the two assertion edits. They remove a demonstrated matcher slowdown without adding browser processes, shortening observation windows or changing capture widths. Keep added concurrency behind the flake/readiness work and aggregate-load proof. The assertion repair can proceed independently.

Evidence: local scratch executions above, 2026-10-11; C's permitted “Where the cf time goes”; retained base-log lane times. Scratch was deleted. Only this return file was written in the checkout.
