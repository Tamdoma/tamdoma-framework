# Review A: photo-gate-holds-reply (initial check.review)

Base: `148ce5e882`. Reviewed head: `508f289cc2`. Verify receipt: `verify leaf 508f289cc2...: green` (setup + cheap). Verdict: **fix**.

## Verification evidence

Independent reviewer runs on the committed head, all through `akrogon run-check`:

- `check ra-photo-gate-suite: 1` — `check-ra-photo-gate-suite-1796217728092-3398892.log` — `photo-gate.test.ts`: 28 pass, **2 fail** (both at `render-sites.ts:664`, the leaf's floor).
- `check ra-operator-photos: 1` — `check-ra-operator-photos-1796217790801-3660830.log` — whole file dead at evaluation (`ReferenceError: rmSync is not defined` at line 55).
- Green: `check ra-favicon: 0` (favicon-e2e 15 pass), `check ra-address: 0` (site-address-binding 11 pass), `check ra-sitepkg: 0` (site-package-render 9 pass), `check ra-trial: 0` (satellite-trial 3 files 42 pass) — the remaining plan-D12 sweep consumers, confirming the blast radius is exactly the two failing suites.

The implement-end proof never ran `photo-gate.test.ts` or `operator-photos-e2e.test.ts` on the committed head (brief-2 reserved them for A and A did not run them), so both reds reached review.

## Fixes

### Fix 1 — `operator-photos-e2e.test.ts` never evaluates: missing `rmSync` import

The planning-era test commit adds a `rmSync(...)` call in `beforeAll` (stripping the seeded peer photos.json so peer-absence assertions keep meaning) but never adds `rmSync` to the `node:fs` import list. File evaluation throws `ReferenceError: rmSync is not defined` at `operator-photos-e2e.test.ts:55`, so the suite dies at 0 pass / 1 unnamed fail before any test runs — observed live on the reviewed head: `check-ra-operator-photos-1796217790801-3660830.log`.

Realistic source: the merge land run's `test:render-satellite` lane (`framework:core-lane-a`) runs `bun test ./.claude/skills/dev-render-satellite/test/` unfiltered over this file. Consequence today: merge_checks is red on this leaf, blocking the merge outright, and the whole e2e suite's coverage (operator photo lane, placement, render, audit) is absent. Hits the done-criteria evidence chain — the criteria are proven by tests that must actually run in the lane they live in — and the implement protocol's fixture-collateral rule the leaf itself committed to.

Repair: add `rmSync` to the `node:fs` import in `.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts` (`Test-Change:` trailer required), then run the file green.

### Fix 2 — `photo-gate.test.ts`: two red cases from pre-gate fixture render call sites

Two cases in `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` fail on the reviewed head with `RenderNetworkHalt PHOTOS_FILE_MISSING` thrown at `render-sites.ts:664` — the leaf's own floor halting renders whose fixtures carry no `photos.json`:

1. `network pre-pass through the photo gate > criterion 1: fresh 5-site network spreads pairs, prepare writes no assignment, files equal renderSites output, rerun stable` — copies the network into `rootB` **before** the gate answers (`photo-gate.test.ts:~921`) and renders the pre-gate clone; the new floor forbids rendering exactly that state.
2. `package-era gates > criterion 4: a package site's ignored legacy design builds while pooled halts survive` — renders `site-1`/`site-2` targets without any gate answer (`photo-gate.test.ts:~2051`).

Live evidence: `check-ra-photo-gate-suite-1796217728092-3398892.log` (28 pass, 2 fail, failure stacks end at `render-sites.ts:664`).

Realistic source: same lane as Fix 1 — `test:render-satellite` runs this file in merge_checks. Consequence today: merge_checks red, merge blocked; additionally the pre-pass assignment-equality coverage (criterion 1) and the package/legacy-design halt coverage (criterion 4) are dark. Hits plan D12 — these are exactly the "consuming suites" the fixture-collateral sweep was charged with — and implement-end's own change-detection rule (`photo-gate.ts` changed, and its direct suite was never rerun).

The right shape of repair is seeding, not deletion: a schema-valid empty `photos.json` for the rendered targets preserves each case's proven intent (assignment equality; `DESIGN_BINDING_UNRESOLVED` and the below-`DESIGN_MIN_RENDERER` halt). For case 1 the equality claim survives only if assignments stay pre-pass-owned — copying post-gate state into rootB, or seeding `photos.json` into the clone, whichever keeps `renderSites` proving what the case was written to prove; the repair seat decides the minimal faithful seed. Case 2 needs `photos.json` on the rendered sites so the floor passes and the design-binding halts the case exists for surface again. `Test-Change:` trailers required on every touched file, and the file must run green end-to-end on the repaired head.

## Nits

### Nit 1 — malformed `renderer-upgrade.json` ordering inversion in design-prep

The leaf's floor silently ignores a malformed `00-network/renderer-upgrade.json` (worker-added parse guard), resolving the floor without the pin and writing prep units before the script's own `RENDERER_UPGRADE_INVALID` refusal fires later. Realistic operator-error edge (hand-edited or truncated file); deferred because a malformed upgrade file is outside every normal flow and the alternative crash was worse. Promotion evidence: a realistic flow that leaves a malformed upgrade file behind, plus a case asserting refusal-before-any-write for it.

### Nit 2 — vacuous assertion in the doc test

`photo-gate-doc.test.ts` ends the gate-step case with `expect(gateStepLine + stepMatch?.[0]).toBeTruthy()` — a string concatenation that can never be falsy. Harmless dead assertion; the meaningful assertions above it carry the case. Promotion evidence: none needed beyond cleanup when the file is next touched.

## Positive observations

- Gate mechanism verified against the live consume chain: non-zero script exit records `{kind:'failed'}` → `failGate` → `blocked`/`GATE_FAILED` (verification-gates.ts:808-818, skill-completion.ts consume) and unrun gates block as `GATE_UNRUN`; the completion test exercises the real runner + in-process `completeDispatch` path, no unit-under-test mocking.
- The `gateExcused` operator-accept path can pass the gate (skill-completion.ts:470-476) — the plan's D9 reading is correct and the two consumer floors are the compensating hard stop, as designed.
- `spawnSync(cwd: resolveInRepo('.'))` for script gates plus `specPath` workspace indirection means production dispatch resolves the workspace state the same way the tests prove; the hook-path tests pass on the committed head.
- No `AREA.md` files exist in or were touched by the diff; no doc claims in other files contradict the new behavior (greps for the old auto-advance claim come back empty); `design-satellite-homepage/SKILL.md:79` and `quickref.md` remain accurate as written.
- Lesson retirement meets the rule: mechanism stopped on the dispatch path (gate blocks advancement), consumer paths floor-stopped, removal + `Applied` line in one diff; the file:line citation form survives rebases, which a commit hash would not.
- The D6 correction (no `recordPrepassFailure` for the floor) is sound: the floor is a precondition refusal, not a build outcome, and the locked tree-identity assertion is a deliberate contract.
- Doc/index authorship: no documented behavior changed beyond what photo-gate.md itself now states, and that file is the leaf's own deliverable.
