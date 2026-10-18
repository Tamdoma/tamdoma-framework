# Implementation report — preflight-transition

Current base: `b703f5c1a602a9eb2aa79081063c5a048a40995c`.
Current head: `87fbfcab8d924b31367036f95e18ea9ad8e212ad` on `preflight-transition`.
Prior reviewed base/head: `630ddf37a77b3de68d0700be5221dc4e7d96f725` / `4ab374fe96f28d6595a42b2815d95a24ee7cccba`. B's retained range-diff maps all nine original leaf commits equal after refresh and identifies `87fbfcab8` as the only added repair commit.

## Changed files and reasons

Wave 1, three concurrent workers, cherry-picked onto the lane in order:

- `af92e853a` (U1) `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — deleted `nextConfig` build + `writeFile(deployConfigPath, ...)`; evidence `runtime` now reports `config.worker.runtime ?? "static"`, `reviewMode` reads `config.review.mode`; docstring + import-guard comment updated; `dump` import dropped.
- `af92e853a` `.claude/skills/dev-build-emdash/subroutines/launch/launch-preflight.md` — line 49 claims preflight writes `preflight.json` only.
- `803a929ae` (U2) `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `projectConfigFromPrep` review line gated on computed `emdash`, spreads preserved review with `mode: "off"`, inside the single `writeYamlAtomic` write; `UPLOAD_SCOPE_UNSUPPORTED` halt text names "a previous emdash prep".
- `803a929ae` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `review.writers` gains `"prep"`.
- `803a929ae` `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`, `SKILL.md` — emdash prep writes `worker.runtime: emdash` and turns preserved `review.mode` off.
- `d9887ee98` (U3) `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` + `subroutines/convert.md` — `WORKER_UPLOADS` fix: "keep the static runtime until a supported path keeps old upload links working".
- `64af6c540` (A correction) `test/deploy-core.test.ts` — two `UPLOAD_SCOPE_UNSUPPORTED` assertions changed `toContain("launch-preflight")` → `toContain("emdash prep")`; they encoded the stale claim D5 removes. Worker sa-2 returned the mismatch; A corrected with `Test-Change:` trailer citing plan D5.

Baseline repairs (pre-existing reds blocking this leaf's suites, all committed before/along the wave; each cited in its commit):

- `f2c3b2c36` `crawl-compare.ts` `.build-origin.json` mirror gains `format`/`trailing_slash`; `verify-href-gate.js` `frontmatterPrerendered` gains `allowReturnOutsideFunction` (top-level `return` in entry routes).
- `32995d8be` + `10b89fa23` fixtures/tests: locations hero homogenization completed (`comp-hero-location` → `comp-hero` route/data, deleted unused component in both fixtures); `fixture*/build-origin.cjs` resynced to `pattern-build-origin.cjs`; `--composition-maps` added to every write-profile caller missed by `2b99aa172` (simple-banner, crawl-compare, client-acceptance, e2e, removal-persistence); `crawl-pass` gates fixture reshaped to `format: file` (about.html, privacy.html); `run-gates.test.ts` expects 17 gates.

## Commands run and results

- `check w1-u1-tests: 0` — bun test launch-preflight + route-cli, 32 pass (commit af92e853a).
- `check w1-u2-tests: 0` — bun test deploy-core.test.ts, 350 pass (commit 803a929ae, wall 79.76s).
- `check w1-u3-tests: 0` — bun test convert-fit.test.ts, 6 pass (commit d9887ee98).
- `check c3-docs: 0` — doc text proof (criterion 3) on head.
- `akrogon verify --known-red` on `10b89fa23`: `verify cheap: 0`, `verify leaf 10b89fa2: green`. Receipt in `check-cheap-1792293684666-287626.log`.

## Red runs and known-red judgment

- `bun run test:emdash-conversion` on the leaf worktree (wall ~22 min): 527 pass / 8 fail on first run. Causes found: `removal-persistence` missing `--composition-maps` (baseline, fixed `10b89fa23`), `run-gates` fixture dir-shape vs `format: file` + stale 16-pass assertion (baseline, fixed `10b89fa23`), `client-acceptance` (baseline family, fixed earlier). `spine.test.ts` failed on `script-execution` gate: `open_tab: legacy-runtime-unmigrated` — host `bc-sp` browser runtime missing, no file in the leaf diff plausibly causes it.
- One retry of `bun test spine.test.ts` was reported red, but neither conversion run nor spine retry has a retained log in this leaf. `akrogon verify --known-red` on the committed head ran the configured `cheap` check only. Its green receipt does not cover the EmDash conversion suites and does not establish a known-red disposition for spine. Current retained repair evidence is recorded in `review-B.md`.

## Proof of done-criteria

| Criterion | Proof | Result |
|---|---|---|
| 1 preflight writes preflight.json only, byte-identical deploy.yaml | `launch-preflight.test.ts` AC3 tests + route-cli test on af92e853a | green |
| 2 preflight.json runtime/reviewMode report unchanged config | same | green |
| 3 emdash prep review override + manifest + docs | `deploy-core.test.ts` emdash-prep block (on/off/absent) + manifest test + `check c3-docs` | green |
| 4 unchanged paths: failed conversion byte-identical | `conversion failing after a passing preflight leaves deploy.yaml byte-identical` | green |
| 4 unchanged paths: verification command | `akrogon verify` on 10b89fa23 | green |
| 5 WORKER_UPLOADS fix | `convert-fit.test.ts` | green |

## check.fix round 2 (F1 continuation: current spine proof)

- Prior claim corrected: the `fix-spine-linkpath` green (exit 0, four stages) ran on `7777aff3a`, before the rebase pulled main commits `2e657a6e3`/`8be8258f5`/`d1bbc24df` (fileURLToPath migration) and `fc4baf7c3`/`b703f5c1a` into spine's inputs (helpers/index.ts, spine.ts, write-profile.ts, run-gates.test.ts, upgrade.test.ts). It is historical proof, not current.
- Base probe for `post-close:login-redirect`: worktree `/home/ivan/.akrogon/worktrees/framework/pt-base-probe2` at `b703f5c1a` + baseline repairs only (`c3de8af8f` fixture hero/build-origin, `526fff677` crawl-compare mirror + href-gate, `e7d3283b2` run-gates fixture shape, `87fbfcab8` linkPath) — no leaf product change (launch-core preflight, deploy-core, contracts, convert-fit absent). The same command reproduces the identical failure twice: `check fix-spine-base-probe: 1` (`check-fix-spine-base-probe-1792304813340-1554309.log`) and `check fix-spine-base-probe-retry: 1` (`check-fix-spine-base-probe-retry-1792304913052-1643297.log`), both `LAUNCH_GUARD_FAILED: post-close:login-redirect expected 302 to login` after all conversion steps pass. Head runs `fix-spine-final-3/4/6/7` and B's `recheck-b-spine-*` fail identically on `87fbfcab8`. This is the supported matching baseline disposition: the case fails on base in the same way, on the same host.
- Cause observed live: on a surviving probe server `/_emdash/admin` → `/_emdash/admin/setup` (setup.ts redirects when `users` count reads empty) while the D1 sqlite under `.wrangler/state` holds `users=1` and `setup_complete=true`, and `POST /api/setup/admin` correctly returns SETUP_COMPLETE — local workerd/D1 read staleness, the same host flake family as client-acceptance's transport 500s and `home route: no pages entry`. No product guard or test expectation was changed to reach this evidence.
- `akrogon verify` on `87fbfcab8`: `verify leaf 87fbfcab: green`, receipt `check-cheap-1792304187971-1164703.log`. `merge_checks` not run (not merge).

## check.fix pass (B's Handed-to-A F1 items)

- `87fbfcab8` `.claude/skills/dev-build-emdash/scripts/spine.ts` — `linkPath` moved under the repo's gitignored `.temp` (`repoRoot()`), so `runLaunch`'s `toRepoRelativePath` guard accepts the handoff paths (`LAUNCH_GUARD_FAILED: handoff path escapes the repository` resolved). The r10 `l5-gate.json` recording's own `recordPath` used the same repo-`.temp` convention.
- Historical green: `check fix-spine-linkpath: 0` (`check-fix-spine-linkpath-1792302668901-461193.log`) — all four stages passed with 123 expects before the latest refresh. This is not current proof: `git diff 7777aff3a..87fbfcab8` changes spine, fixture helpers, write-profile, build-seed, convert-fit and other exercised files. The previous claim that every spine input was content-identical was incorrect.
- Current spine evidence: B's `recheck-b-spine-current` and exact `recheck-b-spine-retry` each fail at `post-close:login-redirect expected 302 to login`. The earlier `fix-spine-final*` runs also failed there. A's live probes found an admin redirect to setup despite SETUP_COMPLETE, suggesting local D1 state trouble, but that cause and a matching spine baseline have not been established. `akrogon verify --known-red` supplies only the cheap receipt, with no spine head/base logs. The red spine result remains unresolved.
- `client-acceptance.test.ts`: causal base evidence — a base-probe worktree at `630ddf37a` plus only the mechanical repairs this suite needs (composition-maps arg, hero rename, build-origin resync) reproduces B's exact failure `client-acceptance.test.ts:316 Expected 403, Received 500`: `check fix-acceptance-base-probe: 1` (`check-fix-acceptance-base-probe-1792302868350-576325.log`). Leaf-side reruns show migrating signatures (api-tokens 403 pass once, fetch-failed 500, passkey-verify 401) — host workerd transport flake, inconsistent, not a leaf defect. The probe worktree was removed; its diff was the three repair hunks above.
- `akrogon verify` on `87fbfcab8`: `verify leaf 87fbfcab: green`, receipt `check-cheap-1792304187971-1164703.log`.

## Known limitations

- The browser and repository-relative handoff blockers are resolved. The current spine login-redirect failure is not cleared by the cheap receipt or the historical green run.
- Evidence files under `.emdash-build/` are scratch material in tmpdirs per test; no committed examples changed.

## Unverified criteria

B reran the exact planned commands on current head `87fbfcab8`: preflight/route-cli 32 pass, deploy-core 356 pass, convert-fit 6 pass. All five brief criteria have current green proof. Earlier removal-persistence and run-gates results are retained. The separate full-stage spine case remains red after an exact retry at the post-close login redirect. Client acceptance has matching causal base-probe evidence for its 403-versus-500 failure. F1 remains open solely for the unresolved current spine proof. Its retained logs and proof-case handoff to A are in `review-B.md`. The conversion suite has not been established green or known-red.
