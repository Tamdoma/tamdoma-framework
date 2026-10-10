# Implementation report: motion-coverage-probes (slot A, implement)

Base: `01f44f41d15b7fbd22e5726208a6c3e16d6678c0`
Head: `88206dc7451b1c4beeaaa740ea8675ee6a5e53f4` (4 commits, U1+U2+U3 landed on the lane)
Worktree clean at handoff (`git status --short` empty). No worker worktrees remain for this slug.
No in-branch fixes during verification; all units landed as committed, review is of the lane HEAD.

## Changed files and reasons

U1 — static checker (commits `4f4169a7f`, `01f352d09`):
- `motion-vocabulary/index.js`: `scriptIsExecutable` classifies `<script>` per D1 (src/type/language); `selectorLooksLikeReveal` narrowed to `data-animate` per D2; inline-style candidates gated on `data-animate`.
- `scripts/run-mockup-coverage.js`: `--record` prints `{files:[{path,sha256,status,findings}]}` per D3.
- `fixtures/corpus.json`, `scripts/verify-fixtures.ts`, `fixtures/cli/*.html`: corpus migrated to declared reveals; script-classification cases added; `--record` CLI checks.
- `dev-build-astro` + `dev-create-pitch` motion-coverage fixtures: fail fixtures migrated to declared `data-animate` hide without driver; pass fixtures gain JSON/LD+JSON data blocks beside a reveal.
- `motion-vocabulary/README.md`: Static Scope note (declared reveals only). `variant-assembler.md` Step 6: `--record` line.

U2 — probe engine + review wiring (commit `1b8350c55`):
- `kit/scripts/lib/motion-probe.mjs` (new): `runMotionProbe` + `--serve/--map/--url-path/--out` CLI per D5; `validateProbeMap` + `assertMapBinding` fail closed.
- `page-measure.mjs`: `bcOk` exported (one-word diff).
- `review-variants.mjs`: probe stage writes `variant-NN-probe.json` + `motion_probe` field; 3 probe self-test cases; `pass` case asserts `motion_probe:null` without a map.
- `check-review-summary.ts`: nullable `probe` field + 3 self-test cases.
- `rendered-variant-review.md`: Step 1.5 Probe, P1 additions, summary `probe` line.
- `test/variant-review-fixtures/probe/` (4 pages + 4 maps) and `probe-{pass,no-effect,unmapped}/` self-test fixtures.
- `test/motion-probe/` consumer (spec, config, `run.js` compare runner, server) + `package.json` `test:motion-probe` script.

U3 — judgment recording (commit `88206dc74`):
- `hooks/tests/fixtures/motion-probe-judgment/`: `record.ts` driver, `proof-motion-judge` skill, hand-written `motion-probe-v1` records, 2 committed recordings (acceptable + unacceptable), READMEs.
- `hooks/tests/motion-probe-judgment.test.ts`: pure replay test (11 tests). `hooks/checksums.json` regenerated in the same commit.

## Commands run with results

Cheap proofs (seconds each):
- `bun motion-vocabulary/scripts/verify-fixtures.ts` → `PASS motion vocabulary fixtures (66 corpus, 9 drift)`
- `node verify-motion-coverage.js --self-test` → `[PASS] motion coverage integration fixtures verified` + 4 motion-runtime PASS
- `node verify-pitch-motion-coverage.js --self-test` → same shape, PASS
- `bun run test:motion-coverage` → exit 0 (criteria 1–3)
- `bun check-review-summary.ts --self-test` → all PASS incl. 3 probe cases (criterion 8)
- `bun check-refine-freshness.ts --self-test` → `8 cases pass`, unchanged-green (criterion 8)
- `bun test ./design-create-mockup/test/refine-freshness.test.ts` → 3 pass
- `run-mockup-coverage.js --record` on pass fixture → `status: pass`, exit 0; on fail fixture → `status: fail` + findings, exit 1; printed sha256 `7d73d72d…` matches `sha256sum` of the file bytes (criterion 8)
- `bun test ./hooks/tests/motion-probe-judgment.test.ts` → 11 pass (criterion 10)
- `bun run hooks:parity` → 23 pass; `bun run contracts:verify` → `contracts: ok` (only pre-existing backlink-portfolio warns)
- Composed `test_changed` (`AKROGON_BASE=01f44f41d… && parity && contracts:verify`) → exit 0

Slow runs (wall time recorded):
- `review-variants.mjs --self-test` → all 19 cases PASS incl. `probe-pass`, `probe-no-effect`, `probe-unmapped`. Wall: ~20 min (20 browser cases, ~1 min each; prints only at end). Log: `$TMPDIR/mcp-proofs/review-variants-selftest.log` (leaf TMPDIR `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5`).
- `bun run test:motion-probe` → playwright 4 passed (7.3s) + 4 pages probed + `ok — probe records match playwright observations on 4 pages`. Wall: ~5 min. Log: `$TMPDIR/mcp-proofs/test-motion-probe.log`.
- `bun run hooks:selftest` → 2398 pass, 0 fail (100.97s). Log: `$TMPDIR/mcp-proofs/hooks-selftest.log`.

Fail-before / deliberate-break evidence (criterion-linked):
- Base `index.js` + new corpus → `FAIL corpus/font-json-beside-reveal: expected pass, got MOTION_JS_PARSE_ERROR` (+ jsonld, src-body, importmap, undeclared-hidden, 2 CLI cases). Restored → PASS. Bug #126 reproduction and fix proof.
- `selectorLooksLikeReveal` forced `return true` → `FAIL corpus/undeclared-hidden-transition-not-reveal`. Restored → PASS. D2 narrowing break proof.
- `motion-probe.mjs` effect forced `true` + CLI on `disconnected.html` → `status: not_visible, effect:[true]` (self-test `probe-no-effect` would fail: expects `control_no_effect` + `effect:false`). Restored → `status: control_no_effect, effect:[false]`. Records: `$TMPDIR/mcp-proofs/disconnected-broken.json`, `disconnected-fixed.json`.

## Criterion → proof status

1 ✓ verify-fixtures new cases + fail-before. 2 ✓ verify-fixtures + both entry self-tests + break. 3 ✓ test:motion-coverage exit 0. 4 ✓ playwright reveal/accordion/drawer + probe-pass self-test. 5 ✓ disconnected spec + probe-no-effect + CLI break/fix. 6 ✓ spec reducedMotion/javaScriptEnabled contexts + probe `loads` blocks compared equal. 7 ✓ probe-unmapped self-test (`unknown` + verbatim `next_action`). 8 ✓ summary self-test + freshness self-test + `--record` sha256 binding. 9 ✓ test:motion-probe green. 10 ✓ replay test green inside hooks:selftest; recordings carry real session ids, argv, `leaf_revision: 1b8350c55…`.

## Known limitations

- Open limitation kept from the plan: no claim of complete page-motion coverage; undeclared widgets are probed only when the agent maps them. Stated in README + review doc.
- Plan D1 says `type=importmap` → code; design Taken lists importmap among unparsed data blocks. Code follows the plan (importmap body parsed as JS). Verified empirically that realistic importmap bodies (3 shapes incl. nested scopes/arrays) produce no findings under the babel config; a pathological body that babel rejects would false-fail. Flag for check.review to resolve plan-vs-design wording; no code change made (plan is the contract).
- Probe fresh loads run per item (2 tabs per item) rather than once per artifact; satisfies D5 per-item visibility, costs ~1 min per item on slow runs.

## Unverified criteria

None. Every done-criterion has passing proof above; `merge_checks` not run (merge phase owns it).

## check.fix repair (F3, 2026-10-08, slot A)

B handed F3 to A (F1/F2 repaired by B at `30c8dca37`, verified green there).
Before commit `ae8944b73` / after commit `2c965f4ee` (lane HEAD).

Repair: real pages (`pages/acceptable.html`, `pages/unacceptable.html`,
realistic variant scale) + committed maps with page-byte shas; skill 2.0
reads shipped `rendered-variant-review.md`, runs the product probe CLI,
verifies binding, judges per shipped P1; record.ts stages pages/maps and
copies back the child-generated `probe-record.json`; hand-written
`records/` deleted; replay test asserts page→probe→verdict provenance
(17 tests); checksums regen (1 hash).

Delegation note: two worker spawns (sa-1, sa-2) returned stillborn with
zero tool calls each (harness gave the workers no shell/file tools);
worktree `motion-coverage-probes-u4` created and removed unused. A repaired
inline on the lane instead. No empty commits; both commits carry
`Test-Change:` trailers.

Proof: replay red before (`9 pass, 8 fail` on old recordings), green after
(`17 pass, 0 fail`); live re-record `acceptable→acceptable` (session
13f7fab9) / `unacceptable→unacceptable` (session 1984c6aa), wall ~9 min
for both, log `$TMPDIR/f3-record.log`; local pre-probe of both pages
showed the exact verdict shapes before any live run
(`$TMPDIR/f3-pre-{acceptable,unacceptable}.json`); `hooks:selftest`
2404 pass / 0 fail (105.45s, log `$TMPDIR/f3-selftest.log`); parity 23
pass; contracts ok; composed `test_changed` exit 0. Criteria 1–9 evidence
reused from B's check.repair verification (that code untouched by this
diff). Worktree clean.

## check.fix repair (F4 merge gate, 2026-10-08, slot A)

Merge attempt `d8d65040` (rebased head `ba1620a94`) failed
`test:audit-design-impeccable`: `bun test` over the skill test dir loads
`motion-probe.spec.ts` and Playwright registration throws. Fix commit
`e5cc7f134` (lane HEAD): `underBun` runner guard around the suite, the
repo's existing boundary pattern from `dev-build-astro/test/emdash-kit/
e2e.spec.ts`; no expectation changed.

Proof: `bun test .../test-audit-design-impeccable/test/` red before
(`2 pass, 1 fail, 1 error`, spec line 64), green after (`2 pass, 0
fail`); full `bun run test:audit-design-impeccable` exit 0;
`bun run test:motion-probe` green end-to-end (4 playwright + 4 records
match, ~5 min, log `$TMPDIR/f4-motion-probe.log`); biome lint clean on
the spec; parity 23 pass; contracts ok; `hooks:selftest` 2513 pass / 2
todo / 0 fail (149.76s, log `$TMPDIR/f4-selftest.log`). Criteria 1–10
evidence otherwise reused (that code untouched). Worktree clean.

## check.fix repair (F5 merge gate, 2026-10-08, slot A)

Merge attempt `d0ccc979` (rebased head `2088e87eb`) failed
`framework:verify:core`: `test:audit-satellite-network` (now parallel with
the rest suite) walks `.claude/skills` while `test:motion-probe` recreates
`.temp/probe-records` + `test-results` in-tree → ENOENT on
`reveal-probe.json`. Fix commit `3b2ec1960` (lane HEAD): `run.js` uses a
run-scoped `mkdtemp` dir passed via `MOTION_PROBE_TEMP` (spec states,
probe records, Playwright traces all land there), removed on success,
kept with a printed path on failure; direct `playwright test` runs keep
local `test-results/`. No expectation changed.

Proof: `test:motion-probe` green end-to-end with zero in-tree scratch
created and scratch cleaned on success (log
`$TMPDIR/f5-motion-probe.log`); full `bun run framework:verify:core`
exit 0 — all 5 parallel branches Done (audit-satellite-network
137.67s, rest incl. motion-probe ok 212.84s, variant-review 726.17s),
no `Exited with code` lines (log `$TMPDIR/f5-verify-core.log`);
parity 23 pass; contracts ok; `test:audit-design-impeccable` exit 0;
`hooks:selftest` 2632 pass / 6 todo / 0 fail (165.90s, log
`$TMPDIR/f5-selftest.log`). Gate side effects removed: untracked
`__pycache__/` deleted; `manifest-deterministic.test.ts` rewrites
`checksums.json` on every run (pre-existing main staleness in
composition-spine entries, untouched by this leaf) — restored to HEAD
per the merge-seat precedent. Criteria 1–10 evidence otherwise reused.
Worktree clean.
