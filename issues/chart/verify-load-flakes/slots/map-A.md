# Map: verify-load-flakes, slot A

## 1. Reproduction

- T1 storefront evidence. Red run 39b716f2 (2026-11-18T13:26Z, sha 07c71ab3a1): `image evidence ...` failed at `storefront-evidence.test.ts:173` "srcset image not recorded". In the same run `scroll-0 evidence ...` failed at `:266` `expect(b.images).toEqual(a.images)`. The default run recorded the gallery `<img>` with `current_src: "/product"`, `loaded: false`, `natural_width: 0`, `bytes: "unavailable"`. The no-card run recorded `current_src: "/assets/gallery-640w.png"`, `loaded: true`, `bytes: 7923` (`~/.akrogon/verify-passes/39b716f2-.../out` around lines 9744-9781). `akrogon flaky`: scroll-0 9 times, image evidence 5 times since 2026-11-17. Not reproduced by A under load (low confidence on the timing trigger).
- T2 reject-branch. Red run 7a0e9268 (2026-11-18T13:13Z, same sha): L1 `whole-network reject` ran 5119 ms and hit `this test timed out after 5000ms`. bun printed `killed 1 dangling process`, and `runReject` returned code -1 (`reject-branch.test.ts:284`). The next test, `all-open reject`, returned code 1 after 4283 ms (`:308`). Its stderr is not in the log, because the test's `expect(result.code)` carries no message. Quiet run by A at head 2026-11-18: 14 pass. Green verify runs had L1 at 906 ms (a0210461) and 2082 ms (39b716f2), and all-open at about 500-600 ms.
- T3 verify-aliases. Not a load flake. The 2026-11-18 accepted-residue-close red was a real wiring defect, `unwired=[.claude/workflow/scripts/residue-close-docs.test.ts]`, fixed by commit 2f1ce72a0 and then green (`issues/closed/accepted-residue-close/accepted-residue-close/review-B.md`, final merge verification section and the paragraph before). Its retry passed because the leaf repaired its own wiring, not because load dropped.

## 2. Mechanism

- T1: a capture race in the product, not in the test. `site-capture.ts:381` records `loaded = img.complete && natW > 0` once, right after `capturePage` returns (`site-capture.ts:626` `EXPR_IMAGES`). The capture's page settle does not wait for in-viewport `<img>` elements to finish loading or decoding. Under load the srcset gallery image is still pending when evidence is read, so two captures of the same page differ. Real site reviews have the same race: a slow image is recorded as "unobserved". Fix direction: the capture waits, within its existing settle bound, until every `<img>` that is in the viewport and not `loading=lazy` is `complete`. A bound that expires records status `incomplete` with the pending URLs, never a silent "unobserved". Low confidence on where the settle code lives (`capturePage`, outside this file).
- T2: bun's default per-test timeout of 5000 ms against a test whose real work is 1-2 s quiet and 5+ s under load. It does two `rebuildCycleSite`, a `rereview` and a `spawnSync` reject script. `test:satellite-update-discard` runs `bun test --isolate` with no `--timeout` (`package.json`), while `hooks:selftest` passes `--timeout=30000`. The timed-out test's killed child may also explain the next test's code 1. Unproven: the stderr is missing.
- Shared root: `framework:verify:core` runs about 20 suites at once (`bun run --parallel --no-exit-on-error ...`), and several leaves' verify passes overlap on the same 32-core machine. On 2026-11-18, 9 passes ran between 13:01Z and 14:01Z (`~/.akrogon/verify-passes/*/record.yaml` `created`).

## 3. Systems

- R1 (reinforcing): a flake makes a landing red, the retry doubles its wall time (12 to 25 min), so more verify passes overlap, so load rises, so more flakes.
- R2 (reinforcing): retries make flakes cheap to ignore. `akrogon flaky` is a stock that only grows (30 entries listed). Nothing drains it: no leaf, check or owner reads it.
- B1 (balancing, missing): no limit on concurrent verify passes per machine. The verify-lane-limit leaf (pass a0210461) may be that limit; check its scope before adding anything.
- Inconsistent bounds: each suite picks its own per-test timeout (default 5000 ms or 30000 ms), so a timeout under load is set by accident, not by a named bound.
- Diagnosis cost: failing asserts without the child's stderr (`reject-branch.test.ts:284,308`) turn one red into a rerun to learn why.

## 4. Forks

- K1 T1 fix site. O-a (pick): fix the capture's image settle in the product (wait for in-viewport non-lazy images within the existing bound, record `incomplete` with pending URLs when it expires). The test stays as is. O-b: make the test compare only fields that cannot race. This loosens the test, so the operator's "not loosen them" rules it out. O-c: serve the fixture images faster. That hides the product race.
- K2 T2 timeout. O-a (pick): one shared per-test timeout for every `bun test` suite under `framework:verify`, from one named place (for example `bunfig.toml` `[test] timeout`, if bun 1.4.4 honors it), set to the selftest value of 30000 ms. O-b: raise only this suite's timeout. That is quick, but the next 5000 ms suite repeats it. O-c: make the test faster. Its work is real and also legitimately slow under load.
- K3 scope of T3. O-a (pick): out of scope, because it is not a flake. Record it as a wiring check that could run in the cheap stage, so a leaf learns about an unwired test in seconds, not after 12 minutes. O-b: include that cheap-stage move in this leaf.
- K4 load source. O-a (pick): no load limiter in this leaf. Check whether verify-lane-limit already covers concurrent passes. O-b: add a per-machine verify pass limit.

## 5. Pitfalls

- Raising timeouts hides real hangs. Removed by one named bound, still finite, at the selftest value already trusted.
- "Wait for images" can wait forever on a broken image. Removed by the existing settle bound and an `incomplete` record.
- Proving a race fix needs a reliable red-first case. Removed by a fixture route whose srcset image is delayed by the static server (deterministic delay, not CPU load).
- bunfig `timeout` may not reach nested `bun test` runs started with explicit flags. Removed by a probe before handoff.

## 6. Outside the intake

- T3's wiring check moving to the cheap stage (K3).
- `akrogon flaky` lists 30 entries with no owner (R2). That is a process question for akrogon, not this repo.
- `all-open reject` code 1 cause is unknown until stderr is visible.
