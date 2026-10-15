# favicon-render implementation report

Slot A, serial-solo (every wave held one unit; no workers). All four units
implemented in wave order on branch `favicon-render`, 6 commits over base
`5870a83d` (`AKROGON_BASE`), head `4b9eacef4`.

## What shipped

- `.claude/shared/favicon-marks/` — `catalog.ts` (pure constants + mark ids,
  the only favicon code the frozen bundle imports), `draw.ts` (deterministic
  SVG→PNG via sharp; letters are glyph outlines of the committed
  LiberationSans-Bold.ttf 2.1.5 via fontkitten@1.0.3, never `<text>`),
  `favicon-assignment.schema.json`, `version.json` 1.0.0, font + OFL LICENSE.
- `favicon-assign.ts` — `planFavicons` (runs before any write; held set =
  config sites minus ledger-archived, marks from committed records; halts
  FAVICON_MARKS_EXHAUSTED / FAVICON_REASSIGN_NOT_TARGET /
  FAVICON_RECORD_MISMATCH for corrupt records), `verifyFaviconRecord`
  (pre-bundle redraw compare, halts FAVICON_RECORD_MISMATCH /
  FAVICON_RENDER_FAILED), `commitFavicon` (record atomic write, PNG into
  dist before treeHash).
- `render-sites.ts` — plan after `versionBySiteId`, verify before the bundle,
  commit before `treeHash`; favicon runs only when resolved === 1.7.0 so a
  1.6.3 pin ships no favicon. `favicon-assignment.json` is listed in the
  site's `site-render` phase-log deliverables.
- `render-page.ts`/`site-dist.ts` — dist pages emit
  `<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">`;
  photo-gate previews pass `favicon: null` and emit no icon link.
- Renderer frozen at 1.7.0 (`renderers/1.7.0/` + expectations 1.7.0.json).
- `run-sites.ts --favicon-reassign <site-id>` (repeatable, dedupes).
- Fixture spine `07-build` trees re-recorded at 1.7.0 (all four sites now
  carry `favicon-assignment.json` + `dist/favicon.png`); `run-fixture-network`
  writes the stub build record at the live `RENDERER_VERSION`.
- `atomic-write` exports `writeAtomic` accepting bytes (PNG writes use the
  same temp+rename path as JSON).

## Deviations from plan.md

- D2: constants split to `catalog.ts`; `draw.ts` re-exports so test imports
  keep working. Frozen `render.js` contains only `FAVICON_SIZE` — no sharp.
- D9/D10: verify draws the record's PNG for an exact byte compare (required
  by criterion 3's png_sha256 drift check), so `RENDER_FAILED` can also fire
  at verify for recorded sites. New records draw at commit, not verify,
  because `tokens.yaml` does not exist until the bundle writes it — the
  design's "record before the bundle" note is unreachable for fresh sites;
  the record still lands before treeHash/audit.
- Ledger site-row stamp skipped: `site_ledger` schema is closed
  (`additionalProperties: false`); the phase-log deliverables entry covers
  "the site's ledger row says the mark is now authoritative".
- D15: `test-changed-paths.json` left unchanged (a planned map entry failed
  `test:changed-reads` on a nonexistent dir).

## Proofs

- `bun test` favicon-marks + favicon-e2e + photo-gate + render-page +
  photo-emission + variant-geometry + site-dist-* + run-render-sites:
  all green (16 + 14 + 92 + 12 cases across the touched files).
- `bun run skills:typecheck`: 0 errors.
- Manual runner reproductions during debugging: fav-exhausted, fav-held,
  fav-stable, fav-record all pass their halt/tree-equality contracts.
- Checks: all green under the gate (run on head `4b9eacef4`).
  - `test_changed`: exit 0, ~7 min
    (implementation/check-test_changed-1791906738555-3967382.log).
    Two earlier attempts failed on unrelated flakes — a spawnSync kill in
    `design-bootstrap-image-slots` and a 50-site timeout in
    `cast-satellite-status-report` — each passed standalone; the real
    failure they caught (readable-outbound-links ctx missing `favicon`)
    is fixed in 4b9eacef4.
  - `selftest`: exit 0, 3732 tests, ~3 min
    (check-selftest-1791907021166-1106244.log).
  - `cheap`: exit 0, ~1 min (check-cheap-1791906894757-1106243.log).

## Commands run

- `bun test` on touched test files: minutes, all green (results above).
- `bun run skills:typecheck`: seconds, 0 errors.
- `bun run test:changed` under `akrogon run-check`: ~11 min per attempt,
  4 attempts (2 flake exits, 1 real failure fixed, 1 clean pass).
- `bun run hooks:selftest` / `bun run framework:verify:cheap` under
  `akrogon run-check`: ~3 min and ~1 min.
- Fixture re-record + manual runner invocations: minutes each.

## Known limitations

- `favicon` record `site_id` unverified on read-back (redraw equality is
  the invariant).
- Ledger site-row carries no favicon stamp; phase-log deliverables carries
  the record path instead (closed schema).

## Self-checks for review

- `writeAtomic` signature widened to `string | Buffer | Uint8Array` — a
  shared-library change; callers unchanged.
- `check-colour-allowlist.ts` fixture literal gained `favicon` to satisfy
  the required SiteAssets field.
- The runner's held-site fabrication now clones schema-valid `site-N` ids
  on `info_or_blog` (local_qa is count-capped by config if/then clauses) and
  bumps `site_type_distribution`; `reconcileIdentityBindings` rewrites
  `02-schema` binding hashes whenever the runner mutates config or a
  persona so the recorded-config audit stays green.
- Record `site_id` is written but never compared on verify (redraw equality
  is the invariant); noted for review.

## check.fix (2026-10-13)

B's `Handed to A` at reviewed head `f2ee6a31d`: F3 (wrong glyph lookup),
V1 (fresh selftest), V2 (fresh test_changed).

- F3 reproduction `248e797f0`: `favicon-marks.test.ts` "the letter is drawn
  from the character's cmap glyph" — red on head (`getGlyph(84)` emits the
  'q' outline for letter T). Fix `6ce960dad`: `glyphForCodePoint` in
  `draw.ts`; same suite green (7 pass).
- F3 fixture re-record `263fce89d`: all four spine `07-build` trees
  re-recorded from a real 1.7.0 `render-fixture-run` under the corrected
  draw; `test:satellite-fixture-network` PASS (CONTRACT/POOLS/RENDERED_PAIRS
  all green, 356 files compared, no mismatches).
- `10a89bdf1`: `sys.dont_write_bytecode` in
  `verify-single-cohort-benchmark-fixture.py` — the selftest checkout
  guard failed on an untracked .pyc the importlib import leaves behind;
  unrelated-host-noise root cause, not a favicon defect.
- Gate, head `10a89bdf1`: `test_changed` exit 0
  (check-test_changed-1791920486988-759246.log), `selftest` exit 0, 3732
  tests (check-selftest-1791920814399-2645701.log), `cheap` exit 0
  (check-cheap-1791920144631-759247.log). Earlier selftest attempts hit
  host-load timeouts plus the .pyc residue; cleaned `.temp/` before the
  green run.
