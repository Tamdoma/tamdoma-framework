# Implementation report: hero-first-paint

Base: `origin/main` @ `042d4644d` (branch already at tip; refresh rebases were
no-ops). Head: `e19488d1c`.

## Changed files and reasons

| File | Why |
|---|---|
| `kit/pattern-motion-observer.js` | D1: `intersectsViewport` helper; `initMotion()` reveals in-viewport elements at init, never arms them; armed elements keep document-order stagger indexes (commit `821bcbe43`, written by A — see U3 below). |
| `libraries/motion-reference.md` | D7: "Staggered reveals" drops the hidden start; both sections state first-viewport content uses transform-only motion at opacity 1 (worker U1, commit `17ff2d090`). |
| `infrastructure/default-browser-policy.ts` | D6: `ALLOWLIST_PATHS` + comment, `SANCTIONED_EXCEPTIONS` map, `sanctioned` result field, summary suffix (worker U2, commit `b12f197f5`). |
| `.claude/docs/browser-default.md` | D6: `Hero first-paint gate` documented exception + verifier bullet clause (U2). |
| `scripts/verify-first-paint.js` | D3: two-pass rendered gate; ESM so the `import` policy pattern sees it (worker U4, commit `274b69d9f`). |
| `verification-gates.json` | D5: `first-paint` blocking gate, 3 routes, `timeout_ms: 110000` (U4). |
| `subroutines/phases/post-build-gate.md` | D8: Content Safety bullet (U4). |
| `package.json` | D8: `test:sb-hero-first-paint` + `framework:verify:rest-d` (U4). |
| `kit/fixtures/motion-runtime/{first-paint,stagger,init-failure}.html`, `scripts/motion-runtime-fixtures.js`, `test/hero-first-paint/*`, `test/motion-reference.test.mjs`, `tests/default-browser-policy.test.ts`, `tests/fixtures/browser-policy/copycat-playwright.js` | Planned tests (commit `68f2db37c`), plus A's corrections (`e19488d1c`): `format:'file'` in fixture config, scroll-io geometry (80vh + `-20%` rootMargin + trailing spacer), `first-paint.html` scroll room, scroll `block:'center'`, and waiting on the pre-existing armed opacity transition instead of an instant `0`. |

## Worker waves

- Wave 1 (3 workers, separate detached worktrees): U1 docs, U2 policy, U3 kit.
  U1 and U2 landed clean. U3 returned a mismatch: the `first-paint` fixture
  geometry made the scroll reveal unreachable, and its arm-first +
  `getAnimations().finish()` implementation changed product behavior beyond the
  brief (fade-to-armed suppressed; armed `--motion-delay` applied before
  classification). A fixed the committed fixtures and implemented the
  classify-first form per D1 directly; U3's commit was not picked.
- Wave 2: U4 gate unit landed (`274b69d9f`) after two test-side mismatches it
  correctly reported were fixed by A (`e19488d1c`), then the suite went green.

## Commands and results

- `check sb-motion-astro: 0` …`check-sb-motion-astro-1792612473875-1052985.log`
  on `821bcbe43` — criterion 1 proof (was red `…1170256` at planning).
- `check sb-hero-first-paint: 0` …`check-sb-hero-first-paint-1792613478068-1091962.log`
  on `e19488d1c` — criteria 2–6; 16/16 cases (was red `…1196867` at planning).
  ~7 min including fixture `bun install` + `astro build` + Chromium.
- `check browser-policy: 0` …`check-browser-policy-1792613491475-1102716.log`
  on `e19488d1c` — criterion 7 (was red `…1191464` at planning).
- `check motion-reference: 0` …`check-motion-reference-1792613493403-1103958.log`
  — criterion 8 (was red `…1176309` at planning).
- `akrogon verify`: `verify leaf e19488d1c9e86136741e5b2ade7972d58581249c:
  green`; `check cheap: 0` …`check-cheap-1792613529110-1104709.log`.
- U4's measured timeout inputs: 10-route built fixture dist, 33.4 s elapsed
  (sentinel-free subset 31.9 s) → `timeout_ms: 110000` per plan formula.

## Known limitations and unverified criteria

- Gate coverage per design Q2: timer-driven script hides and clip/mask/
  off-screen-transform hides are out of scope; recorded in the gate
  description.
- The `verify-motion-coverage` self-test prints
  `MOTION_HIDE_WITHOUT_DRIVER:styles/motion.css:1:[data-animate]` — a
  pre-existing finding inside its `fail` fixture lane, not a leaf regression.
- `merge_checks` not run (per implement rule; reserved for merge).
- All criteria verified by the commands above; none unverified.

## check.fix repairs (2026-10-21)

Reviewed head `e19488d1c` → repaired head `9c6f4c166`. Refresh was a no-op
(branch at `origin/main` tip).

B repaired F1/F2 in `035354c4e`, `35d5eaabe`, `42ced3328` (details in
`review-B.md` check.repair entry). Handed to A: F3 (missing trace capture and
deliberate-break evidence).

A's F3 repair:

- `abc831613`: gate contexts start/stop Playwright tracing when
  `FIRST_PAINT_TRACE_DIR` is set (screenshots + snapshots, no video);
  `run.js` sets it per-run and prints the dir.
- `f46fc1f8e`: `run.js` honors a `FIRST_PAINT_TRACE_DIR` override and prints
  the effective dir so proof runs retain artifacts outside the ephemeral
  run tmpdir.
- `9c6f4c166`: trace filename slug strips leading/trailing slashes.
- Deliberate break (scroll read removed from `passB`, uncommitted):
  `check repair-a-f3-break: 1`
  `implementation/check-repair-a-f3-break-1792614041805-1187331.log` —
  `gate case hidden-scroll-io` red, all other cases green.
- Restored green: `check repair-a-f3-green: 0`
  `implementation/check-repair-a-f3-green-1792614086838-1192312.log`.
- Retained trace artifacts (35 zips, 9 routes × 2 viewports × 2 passes for
  the probed subsets): `check repair-a-f3-traced: 0`
  `implementation/check-repair-a-f3-traced-1792614147888-1205255.log`, traces
  at `implementation/first-paint-traces/`.
- `akrogon verify` on `9c6f4c166`: green;
  `verify cheap: 0 implementation/check-cheap-1792614184617-1214474.log`.

No operator actions open. No proof-command corrections. No refresh moved the
branch during check.fix.

## check.fix #2 — red merge ending (2026-10-21)

Rejected run: verify `2d7d0955-a522-41da-b306-63887da9e248` (attempt
`c09a384f`), base `6189a4dfa`, rejected head `eb232f26d`. Reproducing command
is the recorded merge check verbatim; kept red log
`implementation/check-verify-1792615074050-1582429.log`.

- M1 (leaf-caused): `gate-route-binding-replay.test.ts` expected today's
  registry in a pre-leaf recording. Repaired by adding
  `scripts/verify-first-paint.js` to the deferred set with its citing
  comment — same treatment as the five post-recording gates; a refreshed
  recording needs a live claude-sonnet-5-5 run (paid action, no grant).
  Commit `c57a71350` (`Test-Change` trailer cites merge B M1).
  Proof: `check repair-a-m1: 0`
  `implementation/check-repair-a-m1-1792615199839-1781575.log`.
- M2 (unrelated): `test:remote-image` CONNECT `cdn.shopify.com:443` did not
  recur in the rerun; no leaf file involved.
- Reproducing-command rerun on `c57a71350`: `check verify: 0`
  `implementation/check-verify-1792615519657-1789468.log` (full
  `framework:verify`, ~5 min), green.
- `akrogon verify` on `c57a71350`: green;
  `verify cheap: 0 implementation/check-cheap-1792615558710-2109578.log`.
