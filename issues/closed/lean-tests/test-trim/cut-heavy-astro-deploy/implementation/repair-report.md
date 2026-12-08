# check.repair report — cut-heavy-astro-deploy (slot A)

Head: `ee5230c8743d88e8f61f3505898a574eccc9d8c6`. B-owned F4/F5 already landed
in commits `1a78ec6320` and `a9b83b7c52` before this pass began; A repaired
F1, F2, F3 exactly as handed off in review-B.md's check.repair section.

## F1 — motion self-test browser stage stripped

- Removed the `runMotionRuntimeFixtures` stage from
  `verify-motion-coverage.js` and `verify-pitch-motion-coverage.js`
  `--self-test` (the browser stage, not the deterministic fixture checks).
- Deleted `scripts/motion-runtime-fixtures.js` and both
  `kit/fixtures/motion-runtime/` trees. Caller analysis: no remaining caller
  of the helper in `.claude/` (grep for `runMotionRuntimeFixtures` /
  `motion-runtime-fixtures` returns nothing outside the deleted files).
- Both self-tests pass green in ~120 ms; no owned invocation launches a
  browser anymore.
- The omission is recorded in `implementation/heavy-cases.json` (the runner
  is file entry 92, marked with the review_finding note).

## F2 — consent suite drives the production gate

`test/consent-ad-signals.test.ts` no longer walks a test-owned consent
implementation. Each case spawns `scripts/verify-script-execution.js`
verbatim against the same fixture dists; the new
`test/consent-ad-signals/blepsis-vm-adapter.mjs` shadows `blepsis` on PATH
as an in-process page runtime: a node:vm context per tab that executes each
fixture's real inline consent script, with window/document listener
separation, persistent localStorage, a dataLayer, DOM marker clicks,
getClientRects banner visibility and dynamically injected scripts drained
after every eval. The adapter CLI runs under bun for cheap spawns; the
daemon runs under node because Bun's node:vm coverage is partial. No
browser boots; no reimplementation of the consent decision exists anywhere.

Proofs:
- Head green: 16/16 pass in ~5–8 s (was ~43 s browser lane).
- Product plant: `adsOnConsent` forced false in the gate — every
  ordered-case test fails (run-check `plant-ads-on-consent-red`, exit 1,
  log in implementation/). Reverted; suite green again.

## F3 — build env/argv proof at the real spawn boundary

Two cases added in `deploy-core.test.ts` next to the existing
buildEmdashProject classification cases. A probe build script records the
env it receives to a file; the assertions read the recording:
- the SITE override reaches the child exactly;
- an inherited `NODE_ENV=test` reaches the child through the
  `process.env` spread (the documented leak);
- an explicitly-undefined SITE override stays unset in the child even with
  the parent shell exporting SITE (fresh-clone semantics).

Proofs:
- Plant dropping `...process.env` from the spawn env: the inheritance case
  fails (run-check `plant-buildenv-red`, exit 1).
- Plant dropping `...envOverrides`: both env cases fail (run-check
  `plant-buildoverrides-red`, exit 1).
- Head green: 5/5 classification+boundary cases pass in ~260 ms.

## Verification

- `akrogon verify` green on committed head `ee5230c874`:
  `verify leaf ee5230c8743d88e8f61f3505898a574eccc9d8c6: green`
  (cheap lane in the leaf worktree with the configured frozen setup).
- Named-file run-check logs live in `implementation/` per the door order.
- Iteration notes: the first env/argv plant attempt broke syntax instead of
  semantics (dropped a comma with the spread) and was discarded; the
  recorded plant drops only the spread. The F2 adapter needed
  dynamic-script draining after eval (a consent accept injects the gtag
  loader), a response-flush exit in `stop`, and a node daemon. All were
  repair-implementation failures, not base reds.

## Out of scope notes

- F4/F5 were B-owned and landed before this pass; nothing duplicated.
- `verify --full` not run per the repair rule.
