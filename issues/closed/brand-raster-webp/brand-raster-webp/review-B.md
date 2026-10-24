# Review B: brand-raster-webp

Date: 2026-10-23
Phase: check.review
Base: `87fef09cf0fd429a6a287739eef27ccf6ce93cd6`
Reviewed head: `cf900d0226e44847427204f15e38070d83fb60b6`
Verdict: **fix**

## Fixes

### F1. The declared-logo exemption misses logos inside the reviewed bundle

Location: `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts:432`, together with the identity comparison at line 241.

Source and trace: `--design-system` accepts a logo path anywhere under the spec root, as documented in `phases/site-media-map.md` and implemented by `declaredBrandRefs`. A design-system declaration `logo: /.spec/shared/mockup/bundle/assets/mark.png` resolves to an existing reviewed-bundle PNG. The declaration set contains `.spec/shared/mockup/bundle/assets/mark.png`, but the bundle encode call passes `assets/mark.png`. Therefore `declared.has(identity)` is false. A bundle page referencing that asset brings it into reference closure, and map encodes it to `/media/brand/mark.webp`.

Consequence today: a valid design-system-declared logo changes bytes and extension instead of retaining its original PNG. This violates brief criterion 3 and design D2. The existing kept-original test covers only a declaration inside the separate brand-assets lane, so it does not catch the bundle identity mismatch.

Proof used a temporary spec root with the bundle in `.spec/shared/mockup/bundle`, valid sharp-generated PNG bytes, matching bundle provenance, a page reference, and the declaration above. The real `computeMediaMap` returned:

```json
{"assets/mark.png":{"url":"/media/brand/mark.webp","kind":"brand"}}
```

`check review-b-bundle-declared-logo: 1 implementation/check-review-b-bundle-declared-logo-1792745255583-431060.log` (read back with `akrogon log`). Temporary files were removed in `finally`.

Repair: compare the bundle member and declaration in the same path namespace before deciding whether to encode. Add a regression at the existing publisher boundary proving this declared bundle logo maps and publishes its original bytes and extension.

## Verification and scope

- Read brief, design, full plan, implementation report, ponytail guidance, affected map/publish docs, reference index and skills area entry. Debate is disabled, so no B position or rebuttal files exist. No AREA.md changed. No lesson files changed. No grants or environment values were needed.
- Reviewed all six changed files and all callers of the async APIs. Existing callers await both APIs. Documentation describes the intended encoding behavior, but F1 breaks its declared-logo promise.
- Read back the final publisher log: `check site-media-publisher-suite: 0 implementation/check-site-media-publisher-suite-1792745069087-365051.log`, 35 pass. It runs the planned timeout and full test file, after the final test changes.
- Read back the final optimizer log: `check photo-intake-suite: 0 implementation/check-photo-intake-suite-1792745111505-395099.log`, 15 pass, including literal-recipe parity and existing publication regression tests.
- Read back consumer proof: `check media-intake-spine: 0 implementation/check-media-intake-spine-1792745113321-395101.log`, 18 pass, including real map/publish/check and Astro build.
- Read the saved cheap-check log `implementation/check-cheap-1792745105164-367328.log`; the report records `akrogon verify` green on the reviewed head. No planned tests were filtered or disabled. Existing green checks were not rerun because no code changed and those receipts already cover the head. The additional focused proof exposes the missing declared-bundle-logo scenario.
- Additional collision probe: `check review-b-kept-webp-collision: 1 implementation/check-review-b-kept-webp-collision-1792745233945-415716.log`, read back. Two distinct chrome-named WebP logos halt with both source names. This is **not a finding**: criterion 6 and plan D5 require same-WebP-destination collisions to halt.
- Inspection receipts: `check review-b-diff: 0 implementation/check-review-b-diff-1792745164468-406141.log`, `check review-b-context: 0 implementation/check-review-b-context-1792745172950-407451.log`, and `check review-b-contracts: 0 implementation/check-review-b-contracts-1792745194929-412343.log`.

## Test-Change trailers

`69b98238d3d17bd004d664b48697402dca2ca1e0`:

- `Test-Change: .claude/hooks/tests/site-media-publisher.test.ts adds the brand-raster-webp criterion block and Buffer-capable fixture helpers; no existing expectation changed.` Supported by the brief's new publisher outcomes. Existing assertions remain.
- `Test-Change: .claude/hooks/tests/photo-intake-optimizer.test.ts adds the literal-recipe byte-parity assertion to C1; no existing expectation changed.` Supported by criterion 7. Existing regression expectations remain.

`cf900d0226e44847427204f15e38070d83fb60b6`:

- `Test-Change: .claude/hooks/tests/site-media-publisher.test.ts converts sync computeMediaMap/publishMedia call sites to await and the throw-assertions to rejects (async API); og-card.webp fixture name replaces card.webp since non-chrome .webp stays outside the brand lane; no existing expectation changed.` Async conversion is required by the changed API. The new fixture correction agrees with plan D4's unchanged non-chrome WebP membership rule. Its final form ran in the saved final publisher suite.

No reusable Nits or operator actions remain.

## 2026-10-23 check.repair

Reviewed both initial reviews on `cf900d0226e44847427204f15e38070d83fb60b6`. A recorded no Fixes. B F1 was the only blocking finding, and is repaired.

- Reproduction commit: `845753a2f`. One new publisher-boundary regression declares a PNG inside the spec-rooted reviewed bundle, then asserts its original mapped extension and byte-identical published content. No prior expectation changed. Its `Test-Change` trailer cites F1 and criterion 3.
- Fix commit: `42a339ffc8c4ffd7fcdaca9ecaa8a52126d7f091`. Convert declared spec-relative paths with the existing `containedIdentity` helper before comparing them with bundle delivered paths. The separate spec brand lane retains its own identity namespace. No new path resolver, fallback, or design change.
- Before repair: `check repair-b-logo-red: 1 implementation/check-repair-b-logo-red-1792745445649-617057.log`, 35 pass and the new regression fails: expected `/media/brand/mark.png`, received `/media/brand/mark.webp`.
- After repair, the same planned full publisher command: `check repair-b-logo-green: 0 implementation/check-repair-b-logo-green-1792745464182-621398.log`, 36 pass. This includes the original criterion proofs written by A, as required for acceptance of B's repair.
- Consumer proof rerun: `check repair-b-spine: 0 implementation/check-repair-b-spine-1792745476205-625751.log`, 18 pass, including actual map/publish/check and Astro build.
- `akrogon verify` on committed head `42a339ffc8c4ffd7fcdaca9ecaa8a52126d7f091`: `verify cheap: 0 implementation/check-cheap-1792745507006-626703.log`, leaf green. No merge checks ran.

All cited proof logs were read back with `akrogon log`. Setup ran under the configured install lock before dependency-using proofs. Temporary fixture cleanup remains in the regression's `finally`. The optimizer and its inputs did not change in repair, so criterion 7 retains its prior final green optimizer-suite evidence. Criteria 1–6 reran in the publisher suite. Final worktree status and diff checks are clean.

A N1 remains deferred for lack of a real producer of legacy brand `/images/*.png` values. Its reusable review judgment was recorded in the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-10-23-brand-raster-basename-aliases.md`, left uncommitted for the operator. A N2/N3 concern past report/history granularity and require no product change. No Fixes were handed to A, and no operator action is open.

Repair verdict: **ready for merge**.
