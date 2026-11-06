# Implementation report: kind-arrangement-spread

Serial-solo run (plan waves 1–3 each hold one unit; A implemented directly, no workers).

Base: `fe9b363b37` (origin/main at implement). Head: `1af01afbd6`. check.fix refreshed the branch onto `ae04800dd6` (prior head `1af01af` → rebased `d8b000ab`, test commit `f44a30b`); report proof rows name the head they ran on.

## Commits

- `dd24abc` test(kind-arrangement-spread): criterion tests + fixture migrations (committed at planning close).
- `1af01af` feat(kind-arrangement-spread): validator, spec emission, instruction surface.

## Changed files and reasons

- `check-homepage-directions.ts` — `arrangements` on `DirectionEntry`/`ValidatedDirection`, `ARRANGEMENT_VALUES`, `ARRANGEMENT_SPREAD_RULE` exports, per-entry key-set and value validation (refusals name site and kind), per-kind spread over participating sitemap sites (≥3 sites: ≥2 values, no value over `floor(2n/3)`, refusals name kind and participating sites).
- `design-prep.ts` — site spec emits `arrangements: direction!.arrangements` beside lockup/pinning.
- `check-design-instructions.ts` — `arrangements` in `SITE_KEYS`; refuses `network-plan.md` missing `ARRANGEMENT_SPREAD_RULE`.
- `network-plan.md` — JSON shape gains `arrangements`; rule 7 carries the exported spread rule verbatim; repair paragraph scopes arrangements-only violations to adding/replacing those values keeping direction and idea text.
- `site-design.md` — Inputs lists `arrangements`; reading-inputs paragraph binds each kind's container arrangement; template output bullet states it.
- `site-design-repair.md` — repair keeps each kind's declared container arrangement unless reasons name it.
- `SKILL.md` — network-plan row names per-kind arrangement.
- `design-prep.test.ts` — three expectation corrections (see below).

## Test corrections (A's cited-expectation exception)

`check design-prep: 1` (first implement run) showed three reds caused by the planned test, not the product:

1. `non-string direction` fixture lacked `arrangements` — my planning-era migration missed this literal (it is an inline object, not a `writeDirections` user). Added `arrangementMap(...)`; the two-violation pin restored, then corrected to three (below).
2. `gate/prep same violations` expected 2 — site-2's `about` omission now yields missing-idea AND missing-arrangement, plus the duplicate direction = 3. Expectation corrected to 3 with comment.
3. `non-string direction` count — same mechanism = 3. Corrected to 3.
4. `repair bound` expected `toContain("arrangements")` — my validator message read "missing an arrangement". The repair clause scopes on the `arrangements` field name, so the product message was corrected to "arrangements missing a value for sitemap page kind …" instead of editing the expectation.

Committed inside `1af01af` with `Test-Change:` trailer citing the real validator output.

## Proof results (all on head 1af01af unless noted)

| Command | Result | Log |
|---|---|---|
| `bun test homepage-directions.test.ts` | 25/25 pass on rebased head `d8b000ab` (25 tests incl. F1 cap cases; 23/23 on `1af01af`) | `check homepage-directions: 0 …check-homepage-directions-1793804009292-61099.log` |
| `bun test design-prep.test.ts` | 35/35 pass (after corrections) | `check design-prep: 0 …check-design-prep-1793803481872-3847728.log` |
| `bun test design-instructions.test.ts` | 17/17 pass | `check design-instructions: 0 …check-design-instructions-1793803527747-3856039.log` |
| `bun test homepage-chain-spine.test.ts` | 9/9 pass | `check chain-spine: 0 …check-chain-spine-1793803530173-3857239.log` |
| `bun test repair-regressions.test.ts` | pass | `check repair-regressions: 0 …` |
| `bun test check-site-design-network.test.ts` | pass | `check site-design-network: 0 …` |
| `bun test unit-path-authority.test.ts` | pass | `check unit-path-authority: 0 …` |
| `bun test record-design-step-timing.test.ts` | pass | `check record-design-step-timing: 0 …` |
| `bun test photo-gate.test.ts` | pass | `check photo-gate: 0 …` |
| `bun test chrome-gate.test.ts` | pass | `check chrome-gate: 0 …` |
| `bun run test:satellite-fixture-network` | PASS (CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST, RENDERED_PAIRS, CHAIN_NEGATIVE all PASS; ~30 s runner, ~40 s wall) | `check fixture-network: 0 …check-fixture-network-1793803584141-3871861.log` |
| `akrogon verify` | `verify leaf 1af01af…: green` | receipt under leaf implementation/ |

## Criteria

1. Green — missing map/key, out-of-set value, and extra kind refused naming site and kind; idea checks unchanged (all pre-existing cases still pass).
2. Green — `blog_post` 3-site subset at one value refused naming kind and site-2/3/4; single-value subset refused; 2-site kinds unconstrained; spread accepted. check.fix added the missing cap case (review-B F1): a 4-of-6 `blog_post` subset at a 3/1 split refuses on the cap alone (red under a disabled cap and under a `configSites.length` denominator, both shown with `check cap-break-*: 1` logs), and a 2/2 boundary passes.
3. Green — rule verbatim check + staged-drop refusal; repair clause scoped; repair-route test shows violations carrying `arrangements`.
4. Green — spec carries `arrangements` verbatim, `layout` never a top-level spec key, `--spec` accepts with and without, both design docs bind the container arrangement, no `layout:` token.
5. Green — committed directions fixture and seed specs pass real gate and `--spec`; full fixture-network replay suite PASS (recorded stages replay byte copies — no re-capture, per standing design).

## check.fix — 2026-11-04

Review-B F1 (Handed to A): criterion 2 lacked a case catching a disabled arrangement cap or a config-site denominator — every negative gave the kind one value, so the diversity refusal masked both.

- Repair: added `capSetup` + two cases to `homepage-directions.test.ts` (6 config sites, 4 `blog_post` participants): `grid×3/split` refuses naming kind and site-1..4 (cap only — diversity already holds); `grid×2/split×2` at exactly `floor(2n/3)` passes. Before commit `d8b000ab` (rebased product head), after commit `4acdb679b7`.
- Deliberate-break evidence (product edited temporarily, restored, diff-verified clean): `check cap-break-disabled: 1 …check-cap-break-disabled-1793803997971-42822.log` — only the new case fails under `if (false && count > cap)`; `check cap-break-denominator: 1 …check-cap-break-denominator-1793804005546-56141.log` — only the new case fails under a `configSites.length` denominator. Restored run: `check homepage-directions: 0 …check-homepage-directions-1793804009292-61099.log` (25/25).
- plan.md row 2 + C2 trace and the criterion-2 report line corrected: they claimed a "3-of-4 participants at one value" cap case that did not exist; dated `## Implementation notes` added to plan.md.
- `akrogon verify` on `4acdb679b7`: green.

## check.fix — 2026-11-04 (red merge attempt ce5b9b09)

Rejected run `8acb8fb5` on head `4acdb679b7` (base `ae04800dd6`): `akrogon verify --attempt ce5b9b09-…` → `bun run framework:verify` exit 1, child `bun run test:remote-image` FAIL `no network attempts during build: GET /`. Allowed retry (run `5fae3a70`) also exit 1, different child `bun run test:hero-first-paint` FAIL `gate case hidden-scroll-io: missing FIRST_PAINT_HIDDEN … desktop finding`. `verify --known-red` judged fail (green merge-base row exists; green base does not cover a red head). review-B.md merge section holds both red logs and the green base log.

Reproducing commands on the same head `4acdb679b7` (narrowest commands per the merge-red rule, no product change made):

- `akrogon run-check --name repro-hero-first-paint -- node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` → exit 0, all gate cases PASS incl. `hidden-scroll-io`. Log: `check repro-hero-first-paint: 0 …check-repro-hero-first-paint-1793806203669-1374144.log`.
- `akrogon run-check --name repro-remote-image -- node .claude/skills/dev-build-astro/test/remote-image/run.js` → exit 0, all assertions passed. Log: `check repro-remote-image: 0 …check-repro-remote-image-1793806216008-1486158.log`.

Both green: the merge reds were environment flake (browser timing in hero-first-paint; proxy timing in remote-image, itself green on B's retry) with no cause in the leaf's diff — the diff touches no dev-build-astro fixture, runner, package or lockfile path. No repair, no expectation correction. `akrogon verify` on `4acdb679b7`: green (reused receipt 0fa4a2dc, same tree).

## Known limitations

- Arrangement is a declared value with no package check (locked 3a accepted limit).
- Repair-scope proof is instruction-level plus the repair-route violation carry; the rewrite itself is a model-run unit (recorded in plan known-limitations).
- No grant, no paid launches (design 4a).
