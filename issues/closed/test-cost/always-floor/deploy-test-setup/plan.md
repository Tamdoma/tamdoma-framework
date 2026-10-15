# Plan: deploy-test-setup

Synthesis by A, debate no. Base 287d22b1d (includes shared-test-browser).

## Read first
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:7347-7440` gate wiring helpers and loop.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:737` `captureSite`, `:822` `compareSites` (pure, does not mutate its inputs).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1630-1640,1865` join prep build and capture inside `runPrep`.
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/*/{live,candidate}` gate fixtures.
- `learnings/LESSONS.md`: no lesson on this lane. `issues/chart/test-cost/forks/always-floor.md:12` locates the cost.

## Where the time goes (base lane, 222 s)
- Gate wiring loop: 140 s over 29 cases. Each case captures live (about 2 s) and candidate (about 3 s) in a real browser.
- Join prep tests: 58 s. Each `runPrep` builds live and candidate at two commits and captures both.
- Everything else: about 11 s.

Fixture content: one live dist is shared by 14 site captures (cases 01-09, 14, 15, 18, 20 live and case 10 candidate). Case 30 live, 30 candidate and 31 live are a second identical set of 3. Every other site is distinct.

## Decisions
- D1. Gate wiring captures each distinct fixture site once per file. `captureFixtureSite` keys a site by its routes.json bytes (or the dist mode marker) plus the sorted relative paths and bytes of its dist, and holds one `Promise<SiteCapture>` per key. Live and candidate both go through it. 58 captures become 43.
- D2. Every case keeps its own `compareSites` call and verdict assertion. No case is removed or merged, so every behavior keeps the case that proved it. Sharing a capture is safe because `compareSites` is pure and the captured inputs are immutable files. Capture uses `globalThis.fetch`, which every gate case sets to the same pass-through wrapper, and the cases stay sequential.
- D3. Join prep is not changed. Build and capture happen inside `runPrep(handoffPath)`, which has no dependency seam, and the product script is outside this leaf's owned paths. Open limitation: the 58 s join prep cost needs a product seam in a later leaf.
- D4. No new proof machinery. The proof is one counter test in the same file plus the existing lane script.

## Interfaces
- `fixtureSiteKey(siteDir: string): string` and `captureFixtureSite(siteDir: string): Promise<SiteCapture>` in deploy-core.test.ts. `fixtureSiteCaptureCounts: Map<string, number>` counts real captures per key.

## Waves (serial-solo)
- W1 U1: owns `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Shared resource: the shared capture browser. No prerequisite.

Docs: no agent or human doc is affected.

## Criteria and proofs
| Criterion | Proof command | Failure it catches | Size | Rerun when |
|---|---|---|---|---|
| 1 every behavior stays covered | `bun run test:cf-workers-deploy` base and head, test-name lists compared, plus all pass | a case removed, merged or renamed away, or a verdict changed by shared captures | minutes | deploy-core.test.ts or fixtures change |
| 2 identical inputs not captured again | `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "gate wiring"` (test "gate wiring: fixture sites with identical inputs are captured once"), plus base and head lane timings | a repeated capture of an identical site | minutes | capture helpers or fixtures change |
| 3 checks pass | `bun run test:changed`, `bun run framework:verify:cheap` | regressions in changed tests and cheap verify | minutes | any commit |

The counter test passes trivially when the gate loop is filtered out. It proves criterion 2 only in a run that includes the loop, which both proof commands do.

### Red evidence (criterion 2, before D1)
Log `implementation/check-gate-red-1791979330562-4144813.log`, head with the counter test only:

```text
(fail) gate wiring: fixture sites with identical inputs are captured once [0.92ms]
- []
+ [
+   [ "3a8d450dda5b987933fc9ef1db748fea90f29d192a8992a4322f63db59d9daec", 14 ],
+   [ "bf45e9395ed30186b10bb3fa845226430aed084403aa94c2573a3bd666f258ff", 3 ],
+ ]
 31 pass
 248 filtered out
 1 fail
```

## Timing record
Base: `akrogon run-check --name cfwd-base -- bun run test:cf-workers-deploy` at 287d22b1d, log `implementation/check-cfwd-base-1791978933852-2925132.log`: exit 0, 222 s, 360 pass, load average 6.1 at start and 16.1 at end. Head is recorded the same way in `implementation/report.md`.

## Checks at the red commit (ec9a3f440)
- `bun run framework:verify:cheap`: pass, `implementation/check-cheap-red-1791979398237-165303.log`.
- `bun run test:changed`: red, `implementation/check-changed-red-1791980509138-266467.log`. The only failures are the planned counter test (above) and `variant-review-shared-browser.test.ts` "review-variants self-test starts one shared browser plus one spawned-CLI case browser", which fails on retry and on base 287d22b1d. It is `known-red`, record `compare-variant-review-shared-browser.yaml`.
