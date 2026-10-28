# Review B: reviewed-brand-publish

Date: 2026-10-28. Phase: check.review. Verdict: **fix**.

Base: `d9d9d7b25018e9422ca4109fdea1ca1060d219bf`.
Reviewed head: `451f91e1b2fee9191999110fdc639102f5a95c1b`.

Reviewed the whole five-file diff against brief, design, plan and implementation report. No peer review was read. No code or tests were changed or committed.

## Fixes

### F1: Reviewed brand files still depend on the old unassigned-file membership filter

Location: `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts:470` and `:499`.

**Source and trace:** A custom composition can review `/.spec/shared/business/brand/assets/screenshots/06-nalazi.webp` through its `images[].media_path`. The real `assignImageSlots` implementation resolves those bytes and writes the verbatim identity, matching SHA-256 and `pool_revision: reviewed` (`image-slot-assignment.ts:330–339`). The review proof used that producer, a real Sharp-generated WebP, and `computeMediaMap`, rather than inventing an assignment manifest. The publisher's brand walk skips this file because its basename is not chrome/SEO, it is not the declared logo, and WebP is not in `BRAND_ENCODE_EXTS`. Consequently `brandByPath` has no entry and the new reviewed lookup refuses it.

**Consequence today:** The assignment step succeeds for this supported image content, but map fails with `SITE_MEDIA_DERIVATIVE_MISSING:/.spec/shared/business/brand/assets/screenshots/06-nalazi.webp`; publish cannot proceed. SVG and other non-encodable reviewed brand files meet the same filter.

**Contract hit:** The brief's What promises exact-path resolution under brand assets. Design's Leaf architecture explicitly requires a reviewed-assigned brand file to join the brand lane even when it is neither a chrome/SEO name, declared file nor encodable raster. Plan D2 and the report's preserved-behavior limitation narrow that requirement to already-planned members. This is an implementation gap against the design, not a request to publish every unreferenced file.

**Required repair:** Include exact contained brand paths referenced by reviewed assignments in brand-lane membership, preserving bundle precedence and the recorded source-hash check. Keep unreferenced non-members excluded. Add the reproduction at the existing publisher boundary and show red before repair and green afterward.

Evidence, read back with `akrogon log`:

`check review-b-assigned-webp: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/reviewed-brand-publish/implementation/check-review-b-assigned-webp-1793157556458-2633222.log`

Reproduction: generate a 120×60 WebP at the named spec-relative path; write `custom/shot.json` under `.spec/workspaces/ws/deliverables/design/compositions` with `$schema: composition-v1`, `slug: shot`, and a section containing `images: [{ slot: screenshot, media_path: <verbatim identity> }]`; run `assignImageSlots` with that compositions directory and the absent default photo-map path; then call `computeMediaMap` with the temporary spec root and compositions directory. No bundle is needed. The kept output first records the real producer's reviewed assignment and then the publisher refusal. The temporary project was removed in `finally`. Setup ran first through `check review-b-proof-setup: 0 implementation/check-review-b-proof-setup-1793157548627-2632832.log`. This red is the reviewed lookup's product gap, not an unrelated configured-check failure.

## Verification

- **E1:** `check smp-tests: 0 implementation/check-smp-tests-1793157361021-2611986.log`: read through `akrogon log`; 39 pass, 0 fail. Covers the specified PNG alias, one destination/copy, changed-byte refusal, outside-lane refusal and bundle precedence.
- **E2:** `check spine-s6: 0 implementation/check-spine-s6-1793157368382-2613575.log`: read through `akrogon log`; 3 pass, 0 fail. Real assignment, map, publish and Astro build prove the PNG URL consumer and dist bytes. The report's `-t 'stage 6'` runs the planned `reviewed custom assignment` case plus both existing stage-6 cases. It removes no planned case or runner option.
- **E3:** Configured `akrogon verify` run `e08821c5-c324-45fd-a189-702fa7e153f2` completed with status 0 on the reviewed head and base. Its record and status were checked through `check review-b-verify-receipt: 0 implementation/check-review-b-verify-receipt-1793157609298-2637661.log`. Read `implementation/check-cheap-1793157400646-2616317.log` through `akrogon log`. No checks, runner configuration or test filtering changed in this diff.
- **E4:** Read planning's `check smp-red: 1 implementation/check-smp-red-1793157185183-2566802.log` and `check spine-s6: 1 implementation/check-spine-s6-1793157194914-2567276.log` through `akrogon log`; both reproduce the original PNG refusal. Latest test change is commit `b97f72965e747bc2a4d7d2823759462bf6caa284`, before the final green runs. No later test/helper/fixture/config change invalidates those runs.

Existing green evidence was reused. The additional proof targets F1, which those PNG cases do not catch. No grants, credentials, outside calls or model calls were needed.

## Test-Change trailers

Commit `b97f72965e747bc2a4d7d2823759462bf6caa284` contains both trailers in `base..HEAD`:

```text
Test-Change: .claude/hooks/tests/site-media-publisher.test.ts — three added cases for reviewed-brand-publish criteria 1-4 (brand-lane alias, recorded-hash pin, outside-lane refusal, bundle precedence); real source: plan.synthesis red run smp-red, fail output 'reviewed assignment is not in the reviewed bundle'
Test-Change: .claude/hooks/tests/media-intake-spine.test.ts — one added stage-6 case for criterion 5 (real assign + publish + astro build consuming a brand-assets screenshot url) plus an optional compositionsDir param on runPublisher; real source: plan.synthesis red run spine-s6, same fail output
```

Both paths match `src/test-files.ts` via the `tests` segment and `.test.ts` basename. The cited red logs support both additions. Existing assertions and cases remain unchanged. The spine helper forwards the new optional compositions argument without changing existing callers' behavior. No other commit changes a test path.

## Documentation and scope

Opened both publisher phase pages and the unchanged `phases/image-prop-wiring.md` consumer contract, following `docs/reference-index.md` and `.claude/skills/AREA.md`. The two changed doc lines correctly describe the intended exact-path behavior, but currently overstate support for F1's reviewed non-member. No AREA.md file changed, so no changed-area path listing was required. No lesson removal or index change occurs in this diff.

No Nits or operator actions.

## 2026-10-28 check.repair

Repair base (prior reviewed head): `451f91e1b2fee9191999110fdc639102f5a95c1b`.
Repaired head: `172d6c0d82c9879c4d2665be499e62fe7dbaeba8`.
Repository base remains `d9d9d7b25018e9422ca4109fdea1ca1060d219bf`.

**F1 repaired.** Read both initial reviews; A has no Fixes. Added the design-required membership step as one dated line under plan.md Implementation notes before editing code. No locked decision, proof command, existing expectation or live action changed.

Commit `48f4fb14279f07c773352276d049d4fe1f4911fb` adds the single F1 reproduction. It uses real `assignImageSlots` over a custom composition naming a real WebP, then requires matching verbatim/brand URLs, one destination, one copy and exact original published bytes. An unreferenced SVG remains excluded. The test was red against the prior product code before its separate test commit.

Commit `172d6c0d82c9879c4d2665be499e62fe7dbaeba8` adds the exact normalized paths of reviewed assignments that miss the bundle to the brand membership predicate. The existing directory walk constrains membership to brand assets. The bundle-first lookup, source-hash check, shared item/URL alias and destination deduplication remain in place. No other publisher path uses the skipped membership predicate. This resolves A's N1 too and supersedes the implementation report's old limitation about reviewed non-members.

### Repair evidence

- **P1:** `akrogon run-check --name repair-b-f1-red -- bun test --isolate -t 'reviewed WebP assignment' ./.claude/hooks/tests/site-media-publisher.test.ts` → `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1793157735369-2654928.log`: the real writer succeeds, then map refuses the WebP by name. Same invocation with label `repair-b-f1-green` after the fix → `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1793157755477-2677253.log`, 1 pass. Both logs read back with `akrogon log`.
- **P2:** Planned command `akrogon run-check --name smp-tests -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts` → `check smp-tests: 0 implementation/check-smp-tests-1793157771443-2695066.log`, 40 pass on the repaired head. Read back with `akrogon log`. The original A-authored proofs for C1–C4 pass, including hash freshness, outside-lane refusal and bundle precedence.
- **P3:** Exact planned command `akrogon run-check --name spine-s6 -- bun test --isolate -t 'reviewed custom assignment' ./.claude/hooks/tests/media-intake-spine.test.ts` → `check spine-s6: 0 implementation/check-spine-s6-1793157768812-2695064.log`, 1 pass on the repaired head. Read back with `akrogon log`. The A-authored C5 proof runs real assign/map/publish and Astro build with the identity resolved and bytes in dist. These planned proofs were not written by B.
- **P4:** `akrogon verify` → `verify leaf 172d6c0d82c9879c4d2665be499e62fe7dbaeba8: green`, exit 0, run `6d33a61f-135b-474e-912d-ec49e7ec81e9`. Configured checks ran on the committed head. No merge checks were run in this pass.
- **P5:** `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1793157790404-2727478.log`: clean worktree, whitespace check clean, repair changes only the publisher and its reproduction test. Temporary fixture cleanup uses the existing test's `finally` helper. Both planned proof commands were rerun because the publisher changed; no unchanged earlier proof substitutes for them.

The reproduction commit ends with:

```text
Test-Change: .claude/hooks/tests/site-media-publisher.test.ts F1: real assignImageSlots accepts a reviewed custom composition naming a brand-assets WebP, but map refuses it; reproduce membership and publish original bytes once while unreferenced files stay excluded.
```

The path matches the installed test-file rule, and F1's traced real producer plus the red run support the trailer. Existing cases and assertions remain unchanged.

All Fixes repaired. Nothing handed to A. No operator actions, reusable Nits held by B, external calls or fixtures requiring cleanup remain. Verdict after repair: **ready**. Next requested phase: merge.
