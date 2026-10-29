# Implementation report: chain-evidence-capture

Delegated run (`implement: subagents`), three waves, four units.

## Base and head

- Base after refresh: `40123045e` (origin/main at implement start).
- Committed head: `73afc597a` (verify ran green on `80c007448`; two trailer-only citation commits followed).
- Refresh: leaf rebased onto `origin/main` at pass start (prior base `fd55cc7cc`, prior head `c8ca84a41` → `328f14bab`).

## Units and commits

- U1 audit-core collectors — worker commit `ee4aacd5b` → lane `0aff1d14e`. Exported `collectLighthouseEvidence`/`collectContrastEvidence`/`collectExiftoolEvidence`; private `readExifEntries` extracted, shared with `exifMetadataKeysForImage`. Worker evidence: typecheck exit 0; `check u1-audit-test: 0` (`package-audit.test.ts`, 3 pass).
- U2 evidence-key lib + runner seating — worker commit `3390b5a94` → lane `53e5e805e`. `chain-evidence.ts` (`chainEvidenceInputs`, `evidenceKeyForSite`, `installedLighthouseVersion`, `ChainEvidenceContext`); `withChainRunRoot` extracted verbatim from `chainRunBuild`, which now wraps it; `chainRunBuild`/`chainConfigSites`/`CHAIN_SITE_PACKAGES` exported. Worker evidence: `check u2-evidence-key: 0` (all 5 mutation cases move the right key).
- U3 capture script + font gate — worker commit `68debfc10` → lane `f4367edd5`. `capture-chain-evidence.ts` with `assessFontEvidence`/`assertSiteFonts`/`FontFaceEvidence`; all blepsis spawns async `Bun.spawn`, tab target from `list_tabs` URL column, one `cdp_timeout` retry after re-navigate, `quit` in `finally`; `package.json` gains `chain-evidence:capture`, not in any `framework:verify*` list. Worker evidence: `check u3-font-gate: 0` (7/7).
- U4 captured evidence set — worker commit `ec191b274` → lane `fd6bcb80a`. 13 files under `audit-evidence/` (`manifest.json`, `v1`/`v2` × `site-1`/`site-2` × lighthouse/contrast/exiftool). Captured by the real script: two audited chain passes, live lighthouse CLI 12.8.2, blepsis 0.1.0, Chrome 156.0.8078.47. Capture wall time ~14 min total (9 min to first failure, ~5 min rerun with restart boundary skipping 9 completed trios). Worker evidence: `check u4-capture: 1` (pre-fix ENOENT) then `check u4-capture: 0`; `check u4-manifest: 0` (3/3, 282 expects).

## In-lane fixes during implementation

- `284873f53` — `mkdirSync(v2/site-1)` before the v1→v2 `copyFileSync`; fresh-checkout ENOENT at the cheapest point of the run.
- `b586f42d4` — test expectation correction (A's permitted correction): `synthCtx` wrote `renderer-upgrade.json` `site_ids` in `SITE_IDS` order; the real writer (`chainConfigSites` → `chainRunBuild`) writes seed-config order `[site-2, site-1]`. Verified hash-for-hash by U4 (`9a958f7a…` committed vs `c4349521…` recomputed — only diverging input). Carries `Test-Change` trailer.
- `80c007448` — `run-fixture-network.ts` latent tsc errors: `tsconfig.hooks.json` globs `.claude/workflow/**/*.ts`, so the new `capture-chain-evidence.ts` pulled this test module into the hooks typecheck program for the first time (its errors predate the leaf but were unreachable). Fixed by annotating dynamic-import callback params, casting `readSitemap`'s pages, typing the network-trap originals record, and fixing `err()` arity. No test expectations changed; carries `Test-Change` trailer.
- `ff291bad0` — doc lines: fixture-network README names `audit-evidence/`; `docs/reference-index.md` names the capture command.
- `095369202`, `73afc597a` — trailer-only commits carrying the `Test-Change:` citations the phase gate requires for test-tree paths the leaf added or touched (README line, `chain-evidence.ts`, the 12 `audit-evidence/` files).

## Criterion proofs (committed head `80c007448`)

- C1 (recordings accepted + manifest + committed set): `check c1-c3-evidence-key: 0` — manifest field/shape asserts + `gitTracked` checks pass; and `check c1-c2-recorded-replay: 0` — both audited passes run green with lighthouse/blepsis/exiftool shimmed to marker-writing exit-127; no markers created; `_lighthouse_version === '12.8.2'`; `comparisonStatus 'pass'` both states.
- C2 (same audit results live and recorded): recorded path replayed green (same check); live path unchanged — U1 only added exports plus the `readExifEntries` extraction; `u1-audit-test` green; `hooks:typecheck`/`skills:typecheck` green.
- C3 (key moves on any one input; identical on rerun): `check c1-c3-evidence-key: 0` — 5 mutation cases move the right site's key, recomputation byte-identical.
- C4 (font refusal): `check c4-font-gate-final: 0` — 7/7 incl. live-browser cases: corrupt woff2 + updated manifest sha refuses; valid-but-unused `Unused Sans` face refuses; clean package passes.

## verify

- `akrogon verify` on `ff291bad0`: red — `hooks:typecheck` exit 2 (`run-fixture-network.ts` latent errors pulled into the lane by the new workflow-script import; see fix above).
- `akrogon verify` on `80c007448`: **green**.
- `akrogon verify --known-red` had earlier run base `40123045e` green, confirming the red was leaf-owned.

## Command notes

- All kept output via `akrogon run-check`; cited logs under `implementation/`.
- Worker worktrees `chain-evidence-capture-u{1,2,3,4}` created at lane HEAD per wave, all removed after landing.
- U4's first capture run failed at the manifest step (ENOENT, pre-fix); rerun reused the per-state restart boundary.
- Live tool use: lighthouse/blepsis/Chrome on this host inside the capture only — readiness-covered operation class, recorded here per plan.

## Known limitations

- `blepsis eval` payload is minimally shape-validated (faces/used arrays) in `assertSiteFonts`.
- `assessFontEvidence`'s family clause is exercised by the unit leg; live Chrome reports a preloaded-but-unapplied face as `unloaded`, which the status clause already catches.
- `versions.chrome` in the manifest is provenance only (design decision D8).

## check.fix after merge attempt `b3ceb1e1` (red merge, finding M1)

Recorded rejected run: `4f6bfbd7` — `akrogon verify --attempt b3ceb1e1` → `bun run framework:verify`, exit 1; the only failure was `hooks:selftest`'s `repo tree has zero default-browser-policy violations` (`import { chromium } from '@playwright/test'` in `capture-chain-evidence.ts`). Rejected run base `cb23c5e58`, rejected/tested head `eba6a9001`.

Reproducing command (narrowest on run-check): `./node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/default-browser-policy.test.ts`
- Red on rejected head `eba6a9001` (base `cb23c5e58`): `check m1-repro-red: 1` — 13 pass, 1 fail, violation at `capture-chain-evidence.ts:26`.
- Green after repair on head `9b039cb64` (same base): `check m1-policy-green: 0` — 14/14.

Repair `9b039cb64`: removed the Playwright/CDP attach and `fontkitten` use; the font gate now observes the identical refusal contract through `blepsis eval` only. Faces still come from `document.fonts`; `used` is the first family in each visible text element's computed stack that `document.fonts.check(<computed-weight> 1em <family>)` can serve — the browser's actual selection, so a loaded-but-unused fallback is refused and every earlier gate regression holds. `assertSiteFonts`/`assessFontEvidence` signatures unchanged; tests untouched.

Post-repair proofs on `9b039cb64`:
- `check m1-font-gate-green: 0` — 8/8 incl. the loaded-fallback reproduction.
- `check m1-final-criteria: 0` — all four criterion files, 13 tests / 313 asserts, no filters.
- `akrogon verify` → `verify leaf 9b039cb640dca6164036fc334b1be074c2700e7e: green`.

## Unverified criteria

None — all four done-criteria have green proof on the committed head, `akrogon verify` green.


## check.repair — 2026-10-28

Current committed head: `3eb52810f1afa5024f68b5448b159327d15268bd`. Both review-B Fixes are repaired. Details and fail-before/pass-after evidence are appended to `review-B.md`.

- F1: `c9bb90a6b` adds the red-first recapture reproduction, and `efedb1dcd` removes existence-only reuse and its force flag. Default capture recollects before rebinding inputs.
- F2: `8d4afbdf8` adds the red-first loaded-fallback browser case, and `3e103902f` observes Chrome's actual custom-font glyph use on visible text nodes in the blepsis-launched browser. Existing decode/status validation runs before glyph collection. Only existing dependencies are used.
- Capture evidence: `3eb52810f` commits output of the real `bun run chain-evidence:capture` on the repaired source. `check repair-live-capture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair-live-capture-1793179253400-3250108.log`. All twelve measurements reproduced byte-identically; the generated manifest date is the only recording-set diff. No hand edits.
- Final proof command: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts`. `check repair-final-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair-final-criteria-1793179290767-3322912.log`: thirteen tests, 313 assertions, no filtering. This reruns the three original planned files and the separate planned replay proof, plus the F1 regression.
- `akrogon verify` on `3eb52810f1afa5024f68b5448b159327d15268bd`: green. `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-cheap-1793179324328-3324892.log`.
- Working-root cleanup proven by `check repair-capture-cleanup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair-capture-cleanup-1793179303273-3324730.log`. No operator action, A handoff, unverified criterion or uncommitted source change remains.

The plan has one dated implementation note replacing the unsafe restart shortcut and requiring the design's actual rendered-font observation. No design decision, existing test expectation, dependency pin or verify lane changed.


## Merge rejection — 2026-10-28

Attempt `b3ceb1e1-4f0e-46b7-9fd7-1fbd55b92636`, run `4f6bfbd7-5395-444f-85ec-0bb3f605003f`.
Rejected base: `cb23c5e58a9eb9547459f7309e6ecd8f43ded7de`.
Rejected head: `eba6a9001633beb02df6e54736a99e3e87a3b540`.
The command-applied rebase preserves all sixteen leaf commits unchanged.

`akrogon verify --attempt b3ceb1e1-4f0e-46b7-9fd7-1fbd55b92636` ran `bun run framework:verify` and returned red. `hooks:selftest` failed `repo tree has zero default-browser-policy violations`: the direct `@playwright/test` import at `capture-chain-evidence.ts:26` introduced by B's F2 repair violates `.claude/docs/browser-default.md`. Expected route: `blepsis <op>` via `connectors/browser-automation`. Full log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-verify-1793180699967-3335869.log`.

Narrow red reproduction on that unchanged head:

```sh
./node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/default-browser-policy.test.ts
```

`check merge-browser-policy-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-merge-browser-policy-red-1793180831120-3652985.log`: 13 pass, 1 fail, same import violation. This is a product integration defect rather than a wrong test expectation. B hands M1 to A's check.fix, preserving criterion 4 and the existing regressions. See the merge entry in `review-B.md` for the rejected run, trace, rebase comparison and required repair evidence. No source changes or push were made by this merge pass.


## check.repair F3 completed — 2026-10-28

Current committed head: `6309e7cf71a5628aa96c0dad591e93eb8d117911`. F3 is repaired. See the latest `review-B.md` entry for the root search, repeated-repair diagnosis, scoped policy exception and exact fail-before/pass-after evidence.

- `ad99f67f3` adds one real-browser glyph-fallback reproduction without changing old expectations. `check repair3-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-f3-red-1793182089078-3725278.log` shows that case falsely accepted before the repair.
- `8864cf3dd` replaces loading-readiness inference with Chrome's actual rendered custom-font glyph counts. One bulk body-text read replaces per-node object evaluation. Blepsis owns browser launch/navigation, and the native reader attaches only after each page loads. The existing browser-policy exception mechanism documents and names this capture-only observation in verification. No dependency pin, design decision, old test expectation or verify lane changed.
- `check repair3-f3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-f3-green-1793182703635-3776973.log` passes all ten font/recapture tests, including the original planned proof and F3.
- Fresh `bun run chain-evidence:capture`: `check repair3-live-capture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-live-capture-1793183279118-3780232.log`. All twelve measurement files reproduced byte-identically; `6309e7cf7` commits the generated date change to `2026-10-28T10:27:58.371Z` with a real-run trailer.
- Final proof command: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts`. `check repair3-final-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-final-criteria-1793183366572-3815189.log`: fourteen tests, 317 assertions, no filters on the final committed set.
- Browser-policy proof: `check repair3-policy-committed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-policy-committed-1793182820293-3782817.log`: fourteen tests, 49 assertions; zero violations; the capture appears as the third sanctioned exception. Existing policy expectations are untouched.
- `akrogon verify` on `6309e7cf71a5628aa96c0dad591e93eb8d117911`: green. `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-cheap-1793183389998-3817886.log`.
- Cleanup: `check repair3-cleanup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-cleanup-1793183416133-3862249.log`; no fixture resource retained. Worktree clean. No A handoff, operator action or unverified criterion remains.
