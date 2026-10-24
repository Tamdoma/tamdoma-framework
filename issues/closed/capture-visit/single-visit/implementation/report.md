# Implementation report: single-visit

## Outcome: all three criteria pass under the operator-amended brief (W4)

Criteria 1 and 2 pass strict. Criterion 3 passes under operator change W4 (2026-10-19, chart capture-session production-gain D1 O1), which replaces W1/W3: value equality is proven by criterion 2 on the fixture only; on the Stopsol copy criterion 3 requires one base and one head capture to both exit 0, every route/width/file to exist in both, and both wall times recorded here.

History: strict equality failed round 1 (systematic animation-sampling shifts); W1+W2 exempted named fields but left 63 non-exempt ambient diffs (B's F1); W3's stable-field definition removed the field exemptions and left 483 stable-field diffs on the leaf-caused sampling-shift classes. W4 lands on the liveness/file-presence bar, which the four retained captures satisfy.

## What changed

| Commit | Files | Change |
|--------|-------|--------|
| `d055d5660` | `.claude/skills/test-verify/test/storefront-evidence.test.ts` | Criterion-1 test (red at base): PATH-shim op log asserting one `open_tab` per route-width and one `navigate` per route per width. Committed before product code. |
| `d9bf66aaf` | `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` | Folded `EXPR_ACTION_INVENTORY` + `EXPR_SECTION_SURFACES` into `routeScrollEvidence` before the consent click via `evalOnPage` (halting semantics preserved); deleted `measureRouteExtras`, its call, merge fields and the two stale comments; dropped unused `openPage`/`setViewport`/`closePage` imports. |
| `a10d2cdda` | `storefront-evidence.test.ts` | Wrong-expectation correction (allowed): each route navigates once per width → 2 navigations per route, not 1. `Test-Change:` trailer. |
| `fd4729fea` | `storefront-capture/dist/index.html` (fixture) | Added fixture index so a speculative `/` warm-up fetch returns 200 instead of a recorded 404. The flake appeared on unmodified base code at ~1 file per capture. `Test-Change:` trailer. |

## Criterion results

### Criterion 1 — one page per route and width: PASS

`bun test --timeout 300000 --test-name-pattern 'one page visit per route and width' ./.claude/skills/test-verify/test/storefront-evidence.test.ts`

- Red at base commit `d055d5660`: `Expected: 14 / Received: 28` open_tabs (`check-single-visit-c1-red-*`).
- Green at head (`check-single-visit-c1-green2-*`): 14 `open_tab` ops, each of the 7 fixture routes navigated exactly 2× (once per width); `action_inventory`/`section_surfaces` still present and non-empty.
- Whole file green at head (`check-storefront-evidence-all-*`): 9/9 pass, 136 s.

### Criterion 2 — fixture equality, both card modes: PASS

Four real captures of `test-verify/kit/fixtures/storefront-capture`: base `d73b7ba26` code (detached worktree) and head code, default and `--no-card-measure`.

- `check-c2-compare12-*`: PAIR-OK for both pairs, 29 files each. Every PNG byte-identical; every measured JSON field-equal after dropping `timings` and normalizing the loopback origin.
- One note: a speculative `/` fetch 404 (`failed_requests: ["/"]`) flaked ~1 file per capture on *both* base and head pre-fixture-fix; the added fixture `index.html` removes it deterministically. The final compare ran after the fixture fix on both sides.
- Artifact dirs: `/tmp/single-visit-hc7HPE/{base-default4,head-default5,base-nocard3,head-nocard3}`.

### Criterion 3 — Stopsol scratch-copy equality: PASS under W4 (both sides exit 0, identical file sets, wall times recorded)

Scratch copy of `/home/ivan/Work/personal/Stopsol/website/dist` (34 routes) with `.build-origin.json`/`.build-published.json` rewritten in the copy only (`build_id: single-visit-c3`), per the chart's method. Four full captures: `stopsol-base`, `stopsol-base2` (base `d73b7ba26` code ×2), `stopsol-head`, `stopsol-head2` (head code ×2).

Two findings:

1. **Ambient nondeterminism (not leaf-caused):** `stopsol-base` vs `stopsol-base2` (identical code) already differ on 54/68 PNGs and 57/68 JSONs — the site runs entrance animations/transitions sampled mid-flight (`hero-grain`, `mega-item-in`), so bounds and PNG bytes jitter between runs. `check-c3-base-base-compare-*` (111/137 files differ on identical code).
2. **Systematic base-vs-head difference (leaf-caused):** 11 fields across 5 routes show a both-bases-vs-both-heads signature — identical value on the two base runs, a different identical value on the two head runs:

| File | Field | Signature |
|------|-------|-----------|
| `vrste-stakla-kaljeno-staklo-360.json` | `first_screen.actions` | +3 px on 8 action `bounds.top` on both head runs |
| `vrste-stakla-kaljeno-staklo-360.json` | `images.items` | +1–4 px rendered sizes on both head runs |
| `vrste-stakla-parsol-staklo-360.json` | `motion_observed` | `transition:stroke-dashoffset` first on base, later on head |
| `vrste-stakla-satinato-staklo-360.json` | `motion_observed` | same ordering shift |
| `vrste-stakla-parsol-staklo-1440.json` | `first_screen.actions` | +3 px tops on head |
| `vrste-stakla-laminirano-staklo-360.json` | `first_screen.actions` | systematic tops shift |
| `proizvodi-tus-kabine-360.json` | `motion_observed` | ordering shift |
| `proizvodi-staklene-stepenice-i-podovi-1440.json` | `first_screen.actions` | systematic tops shift |
| `proizvodi-staklene-police-360.json` | `first_screen.actions` | +3 px tops on head |
| `proizvodi-kuhinjsko-staklo-1440.json` | `first_screen.actions`, `images.items` | +2/+3 px shifts |
| `proizvodi-kuhinjsko-staklo-360.json` | `motion_observed` | ordering shift |
| `obrada-stakla-busenje-i-urezi-360.json` | `first_screen.actions` | systematic tops shift |

Mechanism: at base, `action_inventory`/`section_surfaces` were measured on a *second* page load ~seconds after the first-visit evals. At head they run inside `routeScrollEvidence` before the consent click, then `first_screen`/images/cards run a fraction of a second later than at base. The extra ~200 ms of earlier evals plus the lost second-load settle time means the scroll-0 evals sample a slightly different mid-animation layout on this site — matching the design's failure clause exactly. The fixture's deterministic pages (criterion 2) have no such animations, so strict equality held there.

**W4 results** (four retained captures `stopsol-{base,base2,head,head2}`; `check c3-w3-compare2`'s script verified file sets):

- All four captures exit 0 (`CAPTURED ... capture-manifest.json` in each kept capture log); each manifest records `_schema_version`, `dist_root`, `build_id: single-visit-c3`, 34 routes.
- 137 files per capture directory, identical file sets across all four (`sys-check3.js` file-set check).
- **Wall times:** base 348 s and 319 s; head 274 s and 275 s (~19% faster, consistent with 68 removed page loads).
- Retained analysis from earlier rounds: `check-c3-w2-sys-final` (536 systematic scalar diffs, all inside W1+W2 tolerances); `check-c3-w3-compare2` (483 stable-field diffs under W3's tighter definition — rendered sizes, motion order, one card bound — now moot under W4); `check-c3-w1-within-*` (63 ambient diffs inside identical-code pairs); B's `recheck-B-w2-equality-actual`.

No normalization applied beyond `timings` and the loopback origin (locked). No waits or settle logic added (foreclosed). The locked pre-consent placement is unchanged.

## Commands run (kept logs)

- `check-single-visit-c1-red-*`: red proof before product code (exit 1, expected).
- `check-single-visit-c1-green2-*`: criterion-1 proof green.
- `check-storefront-evidence-all-*`: full evidence file green.
- `check-site-capture-stub-*`: stub path unchanged green.
- `check-cheap-*`: configured `checks.cheap` green.
- `check-c2-base-default*`/`check-c2-base-nocard*`/`check-c2-head-default*`/`check-c2-head-nocard*`: criterion-2 captures (rerun rounds for the `/`-404 flake pre fixture fix).
- `check-c2-compare12-*`: criterion-2 equality green.
- `check-c3-base-stopsol*`, `check-c3-head-stopsol*`, `check-c3-base-stopsol-rerun*`, `check-c3-head-stopsol-rerun*`: criterion-3 captures.
- `check-c3-base-base-compare-*`, `check-c3-threeway-compare*`, `check-c3-fourway-compare*`: criterion-3 analysis, systematic diff isolated.
- `akrogon verify`: green on `fd4729fea` (receipt recorded by review-B).

## Known limitations / unverified

- Value equality on the animated Stopsol copy is not claimed (W4 assigns that proof to criterion 2's fixture equality). Retained analysis shows the only systematic base-vs-head shifts are ~10 ms-earlier animation sampling (bounds ≤10 px, rendered sizes, motion order); ambient classes jitter even between identical-code runs.
- Scratch artifacts retained under `/tmp/single-visit-hc7HPE/` (ephemeral host temp): `stopsol-{base,base2,head,head2}` capture outputs, fixture outputs, compare scripts `compare-w1.js`, `compare-w1-within.js`, `sys-check.js`, `sys-check2.js`, `sys-check3.js`, `sys-bounds.js`.

## Refresh record

- Rebased leaf onto `origin/main` at `d73b7ba26` before unit 1 (prior base `7aeed8d54`; the owned surface was unchanged between them).
