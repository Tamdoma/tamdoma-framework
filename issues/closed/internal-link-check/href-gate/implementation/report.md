# Implementation report: href-gate

Delegated run, `implement: subagents`. Waves per `plan.md`: W1 = U1 (check) + U3 (gates/docs), W2 = U2 (nav-closure surgery). Base `38985e4ad` (unchanged; refresh fetched, no moves). Head `8c630fd8f`.

## Changed files and reasons

| Commit | Files | Why |
|---|---|---|
| `b77a5ea8f` (planned test commit) | `scripts/verify-href-gate.js`, `scripts/fixtures/href-gate/**`, `scripts/fixtures/nav-closure/dangling-target/project/dist/index.html`, `package.json` | Criterion fixtures + self-test skeleton + `test:href-gate`/`rest-a` wiring; fixture anchor per design criterion 5 |
| `aa07d9ec7` (U1) | `scripts/verify-href-gate.js` | Resolver: built-route set via `fileUrl`/`readUrlPolicy`/`normalizePathname`, dist-file check, `_redirects` chain (≤32 hops, visited set), server-pattern tier with unproven reporting |
| `e442f7208` (A, wrong-expectation correction) | `scripts/verify-href-gate.js` | `expectCase` compared the bare pattern field against entries carrying the `HREF_TARGET_UNPROVEN:` prefix — no line could ever match (worker-returned mismatch F1, option O1). Table and expectations unchanged; `Test-Change:` trailer carried |
| `349f7d113` (U3) | both `verification-gates.json`, `.claude/docs/validation.md`, `.claude/docs/canonical-data-sources.md`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` | `href-gate` entries after `nav-closure` in both gate files with defect+variations descriptions; dead-link clauses dropped from nav-closure descriptions and the three docs |
| `8c630fd8f` (U2) | `scripts/verify-nav-closure.js` | `NAV_CLOSURE_DANGLING_TARGET` loop + self-test case deleted; orphan/intent code kept |

## Criterion proof results (all on head `8c630fd8f`)

- C1–C5 fixtures: `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test` → exit 0, all 14 cases green: `check href-gate-selftest: 0 implementation/check-href-gate-selftest-1792168112551-3527550.log` — covers C1 (missing-target/ok-variations), C2 (base-pass, redirect-missing-terminal, redirect-loop, file/relative/absolute/trailing-slash in ok-variations), C3 (ssr-pattern, ssr-missing, getstaticpaths-family, emdash-media), C4 (zero-pages, missing-input, no-links; external links in ok-variations pass with no fetch), C5 anchor case (`dangling-target` → `HREF_TARGET_MISSING:/:/missing:no-built-file`).
- C5 nav-closure side: `bun run test:nav-closure` → exit 0, orphan + intent-stale findings still emit, no `NAV_CLOSURE_DANGLING_TARGET`: `check nav-closure-after: 0 implementation/check-nav-closure-after-1792168112553-3527552.log`; code gone everywhere except nothing to grep: `check nav-closure-code-grep: 0 implementation/check-nav-closure-code-grep-1792168115811-3528800.log`.
- C6 gate parity: routes/phases identical to nav-closure in both files, correct scripts: `check href-gate-gate-equality: 0 implementation/check-href-gate-gate-equality-1792168115658-3528727.log`.
- C7 wall time: `bunx astro build` in `test/mpa-navigation` (140 ms build, 6 pages) then `time node verify-href-gate.js . --dist-root dist-mpa` → **0.039 s real**: `check href-gate-walltime: 0 implementation/check-href-gate-walltime-1792168123430-3532166.log`.
- U3 worker-side checks folded in: `check gates-json-valid: 0` (`check-gates-json-valid-1792167894069-3502634.log`).
- `akrogon verify` on `8c630fd8f`: `verify cheap: 0 ... check-cheap-1792168154515-3533584.log`; `verify leaf 8c630fd8f746db40b1f16569c5db504ea4d196ce: green`.

## Wall times

- `astro build` mpa-navigation: 140 ms (measured, minutes→unknown per plan).
- `verify-href-gate.js` on the built `dist-mpa`: 39 ms real.
- `akrogon verify` (fresh checkout, `framework:verify:cheap`): minutes; log `check-cheap-1792168154515-3533584.log`.

## Worker reports folded

- U1 sa-1: returned F1 mismatch — `expectCase` could never match unproven expectations (comparison bug). A applied its option O1 as a wrong-expectation correction; all 14 green after. Its 11/14 interim pass evidence: `check-href-gate-selftest-1792167998093-3508507.log`.
- U3 sa-2: all three worker checks green on its commit; noted a hooks test it could not run without node_modules — superseded by the `akrogon verify` receipt, which ran the full checks set including `test:href-gate` in `framework:verify:rest-a`.
- U2 sa-3: clean 7-line deletion, `test:nav-closure` green.

## Known limitations

- `_redirects` splat/placeholder sources are not matched (exact sources only, plan D6).
- `/_emdash`/`/_image` unproven patterns require the kit `src/middleware.ts`/`src/worker.ts` to exist (plan D5); non-kit EmDash setups report missing rather than unproven.
- Held disagreement D13 stands: input is built pages only; spec-to-render drift stays with `NAV_COVERAGE_FAILED`/`NAV_PARITY_DRIFT`.

## Unverified criteria

None.

## check.fix (2026-10-16): red merge repair

Rejected merge run: `akrogon verify --attempt cd3aefd7-138e-475c-86b4-5ce259b19a1a` red on base `3ed8a6cf9a10f3474491c81ecf6d930d7a009f78`, tested head `d04c90c623eac25eae22ba05c4db98bfa2fce962`. Recorded command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`. Failing point: `.claude/hooks/tests/gate-route-binding-replay.test.ts:147` `enabled route-bound gates ran exactly once each, in list order` — 3734 pass, 1 fail (`check-verify-1792168830499-3870836.log`).

Reproducing command: `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts` — red on the rejected head (same expectation failure; the historical transcript predates `verify-href-gate.js`).

Repair: `723d146d8` `test(href-gate): exclude href gate from historical gate replay` — `verify-href-gate.js` added to the recording-era exclusion set beside the four deferred gates, `Test-Change:` trailer citing brief criterion 6 and the rejected-run log. Current-set proof preserved: `gate-route-binding-live-list.test.ts` asserts the full enabled list in order for each route.

Rerun: base `3ed8a6cf9a10f3474491c81ecf6d930d7a009f78`, head `723d146d8d84d96d76e7ffd3033e2d49cb023787`. `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts` → 5 pass 0 fail: `check fix-replay-test: 0 implementation/check-fix-replay-test-1792168934423-3963739.log`.

Criterion proofs rerun on the repaired head: `check href-gate-selftest: 0 check-href-gate-selftest-1792168960637-3969036.log` (all 18 cases incl. B's repair fixtures), `check nav-closure-after: 0 check-nav-closure-after-1792168960622-3969038.log`, `check href-gate-gate-equality: 0 check-href-gate-gate-equality-1792168964301-3969483.log`. `akrogon verify` on `723d146d8`: `verify cheap: 0 check-cheap-1792168993367-3969958.log`; `verify leaf 723d146d8: green`.
