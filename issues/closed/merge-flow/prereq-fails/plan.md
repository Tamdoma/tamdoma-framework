# Plan: prereq-fails

Debate is off (`debate: "no"`); synthesis is direct from brief + locked design.

## Decisions

- D1 — One failure convention: every required proof that cannot run throws/fails with `MISSING_PREREQ(<prereq>): <where it is looked up>. Provide it: <how to provide>`. The marker `MISSING_PREREQ` is the grep-able contract the new tests assert; no skip-status parsing is added (foreclosed).
- D2 — `run-fixtures.ts` 'rendered-review prep captures real pages through headless chrome' (~line 3043): drop the inline four-name `which` probe and call `resolveBrowserBinary(process.env)` exported from `.claude/skills/_shared/libraries/page-measure.mjs` (add the export there and to `page-measure.d.mts`). `null` → `fail("MISSING_PREREQ(headless Chrome): CDP_BROWSER_BINARY or CHROME_PATH env, else PATH lookup of google-chrome-stable / google-chrome / chromium / chromium-browser / brave-browser / microsoft-edge. Provide it: install one of those browsers or set CHROME_PATH to a Chrome binary")`. A new `--only <substring>` flag filters which cases `run()` executes so the gate can be exercised in isolation; filtered-out cases are reported `SKIP <name>`, never `PASS`.
- D3 — `manifest-enforcement.test.ts` test 'unit manifest_path symlink under .spec/ that resolves outside is rejected' (:433-451): the nested `catch` that logs `[SKIP]` and returns instead throws `Error("MISSING_PREREQ(unprivileged symlink creation): fs.symlinkSync at :435 and :438. Provide it: run hooks tests on a host that permits unprivileged symlinks (Linux, or Windows developer mode)")`.
- D4 — `csp-spine.test.ts` (:358-359, :383-427, :399-400): remove `stage1Present`/`stage1Suite`; the `stage 1` describe always registers. `load()` throws `Error("MISSING_PREREQ(csp-spine stage-1 recording): fixtures/csp-spine/recordings/stage-1/session.json. Provide it: it is committed; recapture with .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts --stage 1")` when absent. The `if (!stage1Present) test.skip(...)` placeholder at :399-400 and the header note "Absent recording -> test.skip" go away.
- D5 — `variant-count-proofs.test.ts` (:31-66): delete the three `existsSync` early-return guards; every test calls `runCheck(['--recording', <dir>])` unconditionally, and `runCheck` itself fails hard (throw, not soft return) with `Error("MISSING_PREREQ(variant-count recordings): .claude/workflow/scripts/recordings/variant-count-proofs/cases/{one-design,mini-blueprint,targeted,conflict}. Provide it: they are committed; regenerate with bun .claude/workflow/scripts/check-variant-count-proofs.ts --record")` when a case's `evidence.json` is absent. `check-variant-count-proofs.ts` is untouched — a missing case already prints `FAIL <case>: no evidence.json`, exit 1.
- D6 — `lens-closure-proof.test.ts` (:725-740): the `catch` that logs 'skipped: this platform cannot create a symlink unprivileged' instead throws `Error("MISSING_PREREQ(unprivileged symlink creation): fs.symlinkSync at :731. Provide it: run integration tests on a host that permits unprivileged symlinks")`.
- D7 — `package.json` `test:cf-pages-deploy`: replace the `./.claude/skills/dev-cf-pages-deploy/test/` directory arg with the nine remaining test paths (deploy-core, network-deploy, offline-cloudflare/self-test, redeploy-reconcile, regression/concurrent-ledger-write, renderer-deploy-contract, subroutines/prep/pick-hosting-account, subroutines/validation/liveness — the smoke file excluded). The smoke file keeps its path so the reason sits beside it.
- D8 — `real-cloudflare.test.ts`: add a comment block at the top: "Outside merge coverage: test:cf-pages-deploy does not run this file. It never calls Cloudflare; it only checks env presence. A real provider proof is separate work (its own chart)." The `CF_SMOKE_TEST === "1"` routing skip inside stays — it points to a required separate runner (brief criterion 4).
- D9 — Proof tests (this pass, committed red before product code): new `.claude/hooks/tests/prereq-fails.test.ts` drives each gate with the prerequisite genuinely removed and asserts the `MISSING_PREREQ` failure, then re-runs with it present where cheap:
  - run-fixtures: `bun run-fixtures.ts --only 'headless chrome'` with `PATH=<scratch-bin>` (scratch dir symlinks only `git`, `bun`, `which`; no Chrome/blepsis) → non-zero, output contains `MISSING_PREREQ(headless Chrome)`; then normal env → exit 0.
  - csp-spine: rename `stage-1` aside (scratch, restored in finally) → `bun test -t 'stage 1' csp-spine.test.ts` non-zero with `MISSING_PREREQ(csp-spine stage-1 recording)`; restore → same command exits 0.
  - manifest-enforcement + lens-closure: `bun test --preload <harness>/spec-sandbox-preload.ts --preload <new>/deny-symlink-preload.ts -t <name>` (deny-symlink-preload uses `mock.module` on `fs`/`node:fs` to make `symlinkSync` throw EPERM) → non-zero with `MISSING_PREREQ(unprivileged symlink creation)`.
  - variant-count: `runCheck` equivalent (`bun check-variant-count-proofs.ts --recording <scratch-empty>`) → exit 1 with `MISSING_PREREQ(variant-count recordings)`; committed dir → 0.
  - cf-pages selection: parses `test:cf-pages-deploy`, asserts it covers every `*.test.*` file under the skill test dir except `smoke/real-cloudflare.test.ts` and does not contain the directory form or `smoke`; asserts the reason block exists in the smoke file.
  - routing skips stay: asserts the lighthouse `process.exit(0)` routing skip and the `CF_SMOKE_TEST` `test.skip` gate are still present in source.
- D10 — Concurrency: hooks selftest runs files sequentially (verified: `bun test` without `--parallel` serializes files), so the stage-1 rename window cannot collide with `csp-spine.test.ts` in the same run; `--isolate` in the selftest command only resets globals per file.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (~:3043-3046 chrome case; `capture`/`fail`/`printResults` helpers :78-110; `run()` tail :3660-3674)
- `.claude/skills/_shared/libraries/page-measure.mjs` (`resolveBrowserBinary` :240-248, `probePath` :236-239) and `page-measure.d.mts`
- `.claude/hooks/tests/manifest-enforcement.test.ts` :420-465
- `.claude/hooks/tests/csp-spine.test.ts` :352-401 (`STAGE1` :64, header note :11)
- `.claude/hooks/tests/variant-count-proofs.test.ts` :31-66 (`runCheck` :18-27)
- `integrations/tests/lens-closure-proof.test.ts` :725-740
- `package.json` :50 (`test:cf-pages-deploy`)
- `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts`
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (must be passed again when `--preload` is used)
- `.claude/workflow/scripts/check-variant-count-proofs.ts` (`replay` :428-439 — untouched, proves missing-case failure mode)

## Needed interfaces

- `resolveBrowserBinary(env)` — new export from `page-measure.mjs`; signature `(env: Record<string, string | undefined>) => string | null` in `page-measure.d.mts`. Called by `run-fixtures.ts`.
- `bun run-fixtures.ts --only <substring>` — new case filter in `run-fixtures.ts` (D2); `SKIP`-labelled, never `PASS`, for non-matching cases.
- Failure strings carry the `MISSING_PREREQ(<name>)` marker per D1 — the proof tests match on it.

## Wave checklist

### Wave 1 — U1, U2, U3 (disjoint paths, no shared resource, no deps)

- U1: `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/_shared/libraries/page-measure.d.mts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — D2. Done when `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'` exits 0 with Chrome present.
- U2: `.claude/hooks/tests/manifest-enforcement.test.ts`, `.claude/hooks/tests/csp-spine.test.ts`, `.claude/hooks/tests/variant-count-proofs.test.ts` — D3, D4, D5. Done when `bun test` on each file passes with prerequisites present.
- U3: `integrations/tests/lens-closure-proof.test.ts`, `package.json`, `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts` — D6, D7, D8. Done when `bun run test:cf-pages-deploy` passes and excludes the smoke file.

(Already committed by this pass, before product code: `.claude/hooks/tests/prereq-fails.test.ts` and `.claude/hooks/tests/harness/deny-symlink-preload.ts` — proof tests for every criterion; they stay red on current code and turn green as units land.)

## Done-criteria → proof map

| # | Criterion | Proof command | Catches | Size | Rerun trigger |
|---|-----------|---------------|---------|------|---------------|
| 1 | Each of the five proofs fails naming the missing prerequisite + how to provide it | `bun test ./.claude/hooks/tests/prereq-fails.test.ts` (break cases assert MISSING_PREREQ via removed-env / rename / deny-preload / empty-dir) | A silent pass or an unnamed failure at any of the five sites | minutes (real Chrome capture once) | Any change to the five sites or the proof file |
| 2 | Each proof runs and passes with prerequisite present | `bun test ./.claude/hooks/tests/csp-spine.test.ts ./.claude/hooks/tests/variant-count-proofs.test.ts`, `bun test -t 'symlink' ./.claude/hooks/tests/manifest-enforcement.test.ts`, `bun test -t 'symlinked evidence' ./integrations/tests/lens-closure-proof.test.ts`, `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'` | Over-strict guards failing with prerequisites present | minutes | Same |
| 3 | Smoke file leaves merge coverage with reason recorded | the cf-pages case inside `prereq-fails.test.ts` + `bun run test:cf-pages-deploy` green | Accidental re-inclusion via directory form; missing reason block | seconds | package.json or smoke file change |
| 4 | Routing skips to a required separate runner stay | the routing-skip case inside `prereq-fails.test.ts` | Accidental conversion of the lighthouse/`CF_SMOKE_TEST` skips | seconds | Any |

Leaf checks to run: `bun run hooks:selftest` (runs `prereq-fails.test.ts` plus the three modified hooks test files under isolation), `bun run test:csp-spine`, `bun test ./integrations/tests/lens-closure-proof.test.ts`, `bun test ./.claude/hooks/tests/variant-count-proofs.test.ts`, `bun run test:cf-pages-deploy`, `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'` (full `test:audit-satellite-network` stays covered by merge). No whole-suite requirement beyond these; `merge_checks` unchanged.

## Doc impact

One line each: `real-cloudflare.test.ts` gets the reason comment (D8); `csp-spine.test.ts` header note (:11) updated from "Absent recording -> test.skip" to the MISSING_PREREQ behavior (D4). No agent or human doc file is affected — no `.md` references `test:cf-pages-deploy` or the smoke file (verified by grep).

## Observed red (plan.synthesis, 2026-10-11)

`bun run hooks:selftest` ran `prereq-fails.test.ts` red before any product code; each failure is the planned one:

- C1 run-fixtures: `--only` is not implemented, so the break run executes the whole suite and exits non-zero without `MISSING_PREREQ(headless Chrome)`.
- C1 csp-spine: stage-1 renamed aside → `bun test -t 'stage 1'` exits 0 (describe.skip), no MISSING_PREREQ.
- C1 manifest-enforcement: deny-symlink preload → test logs `[SKIP] symlink/junction creation not permitted` and passes, exit 0.
- C1 lens-closure: deny-symlink preload → logs `skipped: this platform cannot create a symlink unprivileged`, exit 0.
- C1 variant-count: `--recording <empty>` exits 1 with `FAIL <case>: no evidence.json`, no `MISSING_PREREQ(variant-count recordings)`.
- C3: `test:cf-pages-deploy` is still `bun test ./.claude/skills/dev-cf-pages-deploy/test/` (directory form); smoke file has no reason block.
- Green already present: C2 csp-spine/variant-count with prerequisites present, C4 routing skips unchanged. (C2 run-fixtures passed only because the whole suite ran under the 240s timeout; with `--only` it exercises just the chrome case.)

Result: 3548 pass / 7 fail across 238 files, all failures inside prereq-fails.test.ts.

## Implementation notes

2026-10-11: D5's "check-variant-count-proofs.ts untouched" is refined — the `MISSING_PREREQ(variant-count recordings)` marker must live in `assertEvidence`'s 'no evidence.json' message inside `check-variant-count-proofs.ts`, because the proof asserts on that script's output and the test file's only output for a missing recording comes from it. The brief requirement (message names the prerequisite and how to provide it) is unchanged; no other line of the script moves.

## Open limitation

The deny-symlink break proofs patch `fs`/`node:fs` via preload rather than revoking OS symlink permission; the failure path exercised is identical (the real `fs.symlinkSync` call throws inside the real test), but it is a simulated denial, not a Windows-restricted host. Recorded honestly; the mechanism proven is the MISSING_PREREQ branch, which is what the criterion names.
