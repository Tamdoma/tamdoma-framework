# Review A: motion-probe-scroll

Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`. Reviewed head: `178428cc09ae5c27db4f7e957872b6619e9a1384` (3 commits: spec+config, mjs fix, recorded-path repair).

## Scope checked

- `kit/scripts/lib/motion-probe.mjs`: `behavior: "instant"` on all three `scrollIntoView` sites (reachSnapExpr, clickSnapExpr, reachSnapExprSync); four functions exported; settles untouched — matches design verbatim ("explicit `behavior: \"instant\"` on the three probe calls, keeping the bounded settle").
- `test/motion-probe/motion-probe.spec.ts`: new `motion-probe smooth-scroll positioning` block — recorded-variant case via route-fulfill (bytes served unmodified, no copy), labelled-synthetic root-smooth/nested/inert/js-off/reach cases, expression-source guard; imports the probe's own exports (no second copy of the expressions or effect judgment).
- `test/motion-probe/playwright.config.ts`: `trace: 'on'` per the design.
- Design exclusions held: no page CSS, animation policy, or `playback-probe.mjs` changes.
- Docs: no `AREA.md` or `SKILL.md` in the diff; SKILL.md carries no scroll/trace claim — no documented behavior changed.

## Evidence

- `check motion-probe-smooth: 0` — 7/7 smooth-scroll tests pass on head (`implementation/check-motion-probe-smooth-1792269847206-4140622.log`).
- `check motion-probe: 0` — 11/11 spec tests + real blepsis probe records match Playwright observations on the 4 unchanged non-smooth fixtures (`implementation/check-motion-probe-1792269893112-4141906.log`).
- `check motion-probe-smooth-red: 1` — discriminating cases red on export-only pre-fix code (root-smooth `effect:false`, nested `effect:false`, js-off `visible:false`, source guard); fail-before/pass-after shown.
- `akrogon verify` → `verify leaf 178428cc09ae5c27db4f7e957872b6619e9a1384: green`.
- `Test-Change:` trailers on both spec commits; mjs fix commit needs none (not a test-file path).

## Criterion coverage

1. Smooth root + nested container, offscreen working FAQ reports effect at either starting position: `[synthetic] root-smooth FAQ` (startY 0/800), `[synthetic] nested smooth scroller FAQ`, plus the recorded real case — red pre-fix, green post-fix. Covered.
2. Inert button → `control_no_effect`: `[synthetic] inert button` asserts `effect:false` before and after. Covered as a guard.
3. Sync no-JS path positions instantly: `[synthetic] js-off sync path` — red pre-fix (`visible:false`), green post-fix. Covered.
4. Non-smooth pages unchanged verdicts: existing `run.js` suite green on unmodified fixtures. Covered.

## Findings

### Nits

- **N1** — `test.describe.configure({ mode: 'default' })` inside the smooth-scroll describe does not override the file-level `mode: 'serial'`: the red run still skipped five sibling tests after the first failure, so the line and its comment claim an override that does not occur. Reproduction: `check motion-probe-smooth-red` second run shows `5 did not run`. Deferred because it does not fail today — on the green path every test runs, and run.js treats first-failure as fail either way; the comment is misleading but harmless. Promote to a Fix if a red run needs per-case failure aggregation in one pass.
- **N2** — `setScroll` uses `document.documentElement.scrollTop = y`, which honors `scroll-behavior: smooth`, so the "800" starting position is actually mid-animation when the click lands. The criterion still holds (any offscreen starting position must give the verdict, and a mid-scroll start is more adversarial), and it passed every run, but the helper name implies a deterministic start it does not have. Promote if start-position determinism is ever required for a timing-sensitive case.
- **N3** — `installSmoothRoutes` runs in `beforeEach` on the `page` fixture for every test in the describe, including `js-off` (which builds its own context) and `positioning expressions` (no page), so an unused page/context is created each run. Cosmetic overhead only.

### Operator actions

None.

## Verdict

nits — all done-criteria have behavioral proof at the real boundary, the fix is exactly the locked design, checks and verify are green on the reviewed head, and no Fix meets the bar.
