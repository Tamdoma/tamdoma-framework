# Review A: gate-token-proof, initial review

Base: `141061cc2e0209c6e3736220cd2e8ef2651976f1`. Reviewed head: `1d53c72ec3e9094aff5fe77b354966dc0df15f4c` (branch `gate-token-proof`, 4 commits: plan-time tests `8a87d4c4bf` + three product commits).

Verdict: **ready**

## Judgment against the contract

The whole initial diff was judged against the plan's D1–D7, the brief's four done-criteria and the design's exclusions:

- D1: `TOKEN_DURATION = "8760h"` is a separate constant passed only to `createAccessServiceToken`; `SESSION_DURATION` `"24h"` still feeds every app input. Matches decision 2a exactly; token lifetime no longer rides the browser session constant (root cause of #901 removed, not guarded).
- D2: `satisfied` final branch `check.verdict === "passed" && (!check.authed || check.status < 400)`. Verdict strings untouched: the Access 302 still reads `gated` through the verdict assignment and never satisfies `passed`; anonymous bypass/public expectations are unaffected because they carry `authed: false` or `public200`. Traced: a rejected token's 401/403 can no longer count as passed (#902 root cause removed).
- D3: exact-match `path === "/_emdash/api" ? "/_emdash/api/health" : path`. Confirmed the production freeze plan's `allowPaths` is exactly `["/_emdash/admin", "/_emdash/api"]` (`upgrade-plan.ts` `FREEZE_ALLOW_PATHS`, unchanged as locked), so the health target fires on the real path plan; a trailing-slash consumer path would probe itself, which matches the locked exact-match decision.
- D4: `proveGate(record, credentials, recordPath, deps?)` writes through `writeGateRecord` after setting `proofs.prove`, before returning. Halt path: `halt` throws inside the probe loop before the write, so a halted proof writes nothing — matches the plan. `runCheck` no longer writes post-prove (#903 root cause removed: prove persistence now lives in the function that owns it).
- D5: all three real callers pass their record path (`run-access-gate.ts` `recordPath`, `launch-core.ts` `recordPath`, `run-upgrade.ts` `ctx.gateRecordPath`); `spine.ts` replay stub accepts the parameter with unchanged behavior, as locked. Grep over scripts: no remaining old-signature caller.
- D6: `parseArgs` refuses `--recover-gate-close` without `--registry` (USAGE, exit 2, naming the flag); `discoverSiblingRegistry` and `REGISTRY_SIBLING_NAMES` are fully deleted (no references remain anywhere in `.claude/` or `docs/`); `defaultDeployPlaceholder` input type requires `registryPath` with both fallbacks gone. Non-recovery modes are untouched.
- D7: `gate-close-recovery.md` declares required `registry_path` and the command carries `--registry <registry_path>`.

Design exclusions respected: `FREEZE_ALLOW_PATHS` unchanged; no consumer state touched; record schema untouched; no new proof machinery (stubs accept the parameter without writing, as planned).

## Tests against criteria

- Brief criterion 1: `openGate worker plan` asserts token `8760h` plus per-app `session_duration` `24h` on allow and bypass inputs. Covers the criterion.
- Criterion 2: authed 401/403/404 halt `ACCESS_PROOF_FAILED` with `error.context.status` asserted per status; Access-302-on-authed halts after exactly 6 attempts all on the first authed expectation; health-probe expectation asserted through the authed URL list. The pre-existing "paths plan checks" case still proves the happy path. Covers the criterion at the real boundary (the real `proveGate` with a stubbed fetch).
- Criterion 3: `proveGate writes the record file` reads the real file and asserts `proofs.prove` equality plus null `close`/`closed_at`. Covers the criterion.
- Criterion 4: subprocess exit-2 case names `--registry`; the positive case runs the real `defaultDeployPlaceholder` with a fake project-local wrangler capturing env, asserting the token/account come from the flag's registry while the sibling file is deleted — exactly the realistic source of #904 (sibling lookup never matching). Covers the criterion.
- Test authorship: all test changes are in the plan-time commit `8a87d4c4bf` with `Test-Change:` trailers per file citing the decisions; the implement pass added no test edits, so the implement commits correctly carry no trailers. Planned tests ran green on the final head (159 tests across the six files, `implementation/check-final-criteria-proofs-1795889612682-3737834.log`) after the last rebase, so no stale green is carried. Deliberate-break evidence (E1–E5) was produced at plan time per the plan's red-output record.

## checks, report and red disposition

- `akrogon verify` green on the reviewed head (`verify leaf 1d53c72ec3e9094aff5fe77b354966dc0df15f4c: green`); the receipt exists as required. Wall time ~2.4 min, recorded.
- Report evidence map links every done-criterion to its test; refresh record names prior and new bases and heads; no paid sessions (none needed); `implementation/report.md` is complete.
- Pre-existing red disposition: `spine.test.ts` conversion crawl-compare failure was retried once (same failure), reproduced identically on merge-base `141061cc2e` in a detached worktree (`check-spine-base-probe` log), and filed as https://github.com/Tamdoma/tamdoma-framework/issues/941. I verified the base-probe log output myself: the failure is in conversion-stage heading extraction before any gate code runs; no cause in this diff exists (the diff's spine.ts change is a parameter addition in the replay stub). I agree with the not-leaf-caused judgment; spine.test.ts is not in the leaf's `checks` and nothing in the leaf depends on it.

## Docs and index

No `AREA.md` in the reviewed diff. Changed behavior docs: `gate-close-recovery.md` (updated, consistent with the CLI), `dev-cf-workers-deploy/SKILL.md` Access gate section (unchanged, still accurate — it never claimed a token duration or a non-writing proveGate), `dev-build-emdash/SKILL.md` subroutine table (unchanged, accurate). Grep for `24h`/`8760` in skill docs: no stale claims. Otherwise no documented behavior changed beyond what the diff updates.

## Findings

No Fixes. No Nits.

Held disagreements and accepted residues are the design's own (C's dissent on the one-year leftover token; authed non-Access 3xx counts as passed; consumer-state tokens untouched) and are not findings.

## Verification evidence

- `implementation/check-final-criteria-proofs-1795889612682-3737834.log` — 159 pass 0 fail on reviewed head
- `implementation/check-setup-1795890026850-3856766.log`, `implementation/check-cheap-1795890047184-3856766.log` — verify receipt green
- `implementation/check-spine-base-probe-1795889743481-3770678.log` — base reproduction of the unrelated red
