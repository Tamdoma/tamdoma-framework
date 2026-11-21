# Implementation report: motion-arms-after-fonts

Slot A, delegated run: one wave, two workers (U1 `sa-1`, U2 `sa-2`), both landed and worktrees removed.

## Base / head

- Original base `011c893c24`; refreshed onto `origin/main` `ba779b2228` before wave 1 (rebase clean, test commit replayed as `9ff40b2b0c`).
- Committed head: trailer commit on top of `bab70d63f1` (5 commits over `ba779b2228`).

## Changed files and reasons

| File | Why | Commit |
|---|---|---|
| `kit/pattern-motion-observer.js` | D1–D3 port: `initSeq`, `initMotion()` promises `document.fonts.ready.then` arm, `armMotion()` extracted, IO default options, teardown bumps seq | `af4c856131` (worker U1 `b9c53dc2`) |
| `test/mpa-navigation/src/scripts/motion-observer.js` | D5 byte-identical pin | same |
| `kit/fixtures/motion-runtime/init-failure.html` | awaits `initMotion()` so deferred throws reach the catch | same |
| `scripts/motion-runtime-fixtures.js` | waits `__initThrew`; drops stale `-10%` rootMargin comment | same |
| `scripts/verify-first-paint.js` | D4: pass A font hold to `domcontentloaded` + `document.fonts.ready` read-wait; recopy-line D4 plan: one `first-paint:` advisory after findings when ≥1 `FIRST_PAINT_HIDDEN` and site src observer differs byte-wise from kit | `f7b8eed0ed` (worker U2 `b4953bc166`) |
| `subroutines/phases/post-build-gate.md` | remedy row for `FIRST_PAINT_HIDDEN` + differing observer | `f7b8eed0ed` |
| `test/hero-first-paint/run.js`, `motion-observer-pre-leaf.js`, `site/src/pages/font-shift.astro`, `site/public/fonts/merriweather-latin-400-normal.woff2` | C1 case + criteria 2/4 proofs (test commits) | `9ff40b2b0c` |
| `font-shift.astro` retune | in-branch fix of the committed fixture after worker evidence: lead lengthened (pre-swap item below 900px fold), `data-motion-armed` `transition-duration:0s` | `bab70d63f1` |

## In-branch fix (worker mismatch → corrected test input)

U2 proved the gate font hold works (woff2 routed, held to `domcontentloaded`, `fonts.status=loaded` post-wait) but old-copy runs printed `ok`. Direct probes showed two fixture defects, neither a product defect:

1. Lead text too short: item `top` was ~620px, already inside the 900px fold pre-swap → never armed.
2. Pass A's `Animation.setPlaybackRate(0)` freezes the animation timeline; the armed `opacity:0` transition created mid-run sits at its start value, so the read saw `opacity:1`. A `transition-duration:0s` override in the fixture snaps the armed state instantly (confirmed by probe: armed `top:803`, `opacity:0`).

Fix committed as `bab70d63f1` with `Test-Change:` trailer. After it, all 33 cases pass including the three font-shift groups.

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1, 2, 4 | `bun run test:sb-hero-first-paint` | `bab70d63f1` | exit 0, 33/33 PASS — `check font-shift-retuned2: 0 .../check-font-shift-retuned2-1795212120693-3197236.log` (~3 min wall) |
| 3 | `bun run test:sb-motion-astro` | `af4c856131` (= U1 `b9c53dc2`, same content) | exit 0 — `check sb-motion-astro: 0 .../check-sb-motion-astro-1795211168602-2610820.log` |
| 3 | `bun run validators:verify-motion-vocabulary-fixtures` | same | exit 0 (76 corpus, 9 drift) — `check motion-vocab-fixtures: 0` |
| 3 | `bun run test:mpa-navigation` | same | exit 0, all 12 gates — `check mpa-navigation: 0 .../check-mpa-navigation-1795211203236-2616527.log` (~10 min wall) |
| 3 byte-identity | `cmp` kit vs pin | same | `identical` — `check byte-identity: 0` |
| checks | `akrogon verify` | `bab70d63f1` | `verify leaf bab70d63f19418558220c32b9930a4a85dfa613a: green` |

Criterion 2 detail: each of the three old-copy runs fails with `FIRST_PAINT_HIDDEN` at 1440x900 naming the item and prints the re-copy line once after findings; each kit-copy run passes with a fresh pass-A trace (`font-shift-1440x900-passA.zip` deleted before, required after each run = cold, measured). The no-recopy run keeps identical `FIRST_PAINT_*` lines byte-for-byte with no advisory.

Criterion 4 line verified additionally by U2 on `dist-hidden-reveal`: prints once after findings when src differs, silent when src equals kit bytes, exit 1, no `FIRST_PAINT_` prefix.

## Red/incident notes

- U2's suite run (`check sb-hero-first-paint: 1 .../check-sb-hero-first-paint-1795211327810-2632322.log`): red only on font-shift cases pre-fixture-fix; root cause was the fixture, repaired in-branch (above). Not a leaf-diff red: the fixture itself was leaf-authored, so no known-red judgment applied.
- No env vars, grants, paid or live operations. No `.env` touched. No operator blockers.

## Known limitations / unverified criteria

- None. All four done-criteria have green proofs on the committed head or the identical-content worker commit.
- `font-shift` finding asserts 1440x900 only (design: "the viewport where the swap moves it across the fold"); mobile layout metrics report a 1958px layout viewport, so a finding there is not expected and not asserted.
- `first-paint-reuse` (sibling leaf) edits this gate next; criterion 2's cold-run asserts tolerate its `ran N, reused M` ok-line shape.
