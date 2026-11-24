# Implementation report: history-free-without-rerun

Mode: delegated (subagents config), one wave of three units. Base: `cd021adb3d21c6df66cba68f808a18ac873b86ec`, refreshed mid-pass to `c49b7f2f4aaf6e158715346afd339a222c6ab755` (seed-test-caller-env landed; leaf files and suite inputs byte-identical across the rebase). Committed head: `7e3e6c0166f3bf249378fb7b34f245ee8c133278`.

## Changed files and reasons

- `.claude/hooks/tests/verify-history-free.test.ts` (commit `ef4281ca41`, worker U1 `820979c75d`): deleted `test:satellite-content exits 0`, `scratch marker writes preserve the installed source marker`, `materializeFramework`, `buildConsumerScratch`, `gitFails`, `SUITE_TIMEOUT_MS`, `TEST_TIMEOUT`; gate test builds the minimal scratch inline; header rewritten. 1 file, −116/+25.
- `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` (commit `caa767195f`, worker U2 `f7d7a16832`): deleted `contexts without chrome-copy writers carry only the display-rule delta over the base build` plus `execFileSync`, `createLinkedRepo`, `REPO_ROOT`, `CONTEXT_BUILD_REL`, `PROCEDURE_FILE`, `noChromeBatchHandoff`, `routedHandoff`, `BuildArgs`; header item (b) dropped. −130/+3.
- `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` (commit `7e3e6c0166`, worker U3 `177ab6edbe`): deleted `describe contexts without page-prose writers are untouched` and its only test `routes and a prose-less batch are byte-for-byte the base build`, plus `execFileSync`, `createLinkedRepo`, `REPO_ROOT`, `CONTEXT_BUILD_REL`; header (c) trimmed. −53/+1. `chromeRepairBatchHandoff` kept as pre-existing dead code (plan D6).
- Each commit carries a `Test-Change:` trailer for its file.

## Commands run

- `bun test` per unit in worker worktrees: `u1-gate-test`, `u2-chrome-label`, `u3-writer-contract` — all `check <label>: 0`.
- Lane reruns after each cherry-pick: `lane-u1b` (u1's first lane run red only because the leaf worktree lacked `node_modules`; setup run, then green), `lane-u2`, `lane-u3` — all `check <label>: 0`.

## Criterion proofs

1. Merge verify runs `test:satellite-content` once — `run-check c1-grep` on head: `grep -rn "test:satellite-content" .claude --include='*.ts'` prints nothing (exit 1); `package.json` names it only at line 143 (own script) and line 198 (`framework:verify:rest-b`). GREEN, seconds.
2. Gate skips on the minimal consumer repo — `run-check c2-gate-test` on `7939daa582` and `c2-gate-test-final` on `7e3e6c0166`: 1 pass, 17 expect() calls, all four `expectSkip` cases. Non-vacuity shown at planning: `gate-no-marker-red` (marker absent) produces no `skipped` key so `expectSkip` fails; `gate-skip-head`/`-no-head`/`-blank-base` all green with the marker. GREEN, seconds.
3. Suite reads no consumer-unavailable history (once-only report evidence, not kept):
   - `run-check c3-history-grep` on head: grep for `'show'`, `merge-base`, `AKROGON_BASE`, `origin/` over `.claude/skills/write-satellite-content/test/`, `ranked-window.test.ts`, `provider-ranking.test.ts`, `network-text.test.ts` — exit 1, zero matches (the two deleted tests were the only readers).
   - `run-check c3-scratch-suite` on `7939daa582` tree (inputs unchanged on `7e3e6c0166`): scratch consumer `git init -b main`, site commit as `origin/main` + `origin/HEAD`, framework tree copied as `framework snapshot` commit (issues/, .env, .git excluded; node_modules dir-symlinked), `.claude/installed-release` marker (40 zeros), `merge-base HEAD origin/main` = site commit; `env -u AKROGON_BASE -u CLAUDE_PROJECT_DIR -u TAMDOMA_TEST_SPEC_ROOT -u CLAUDE_PATH bun run test:satellite-content` → 929 pass / 0 fail in 30.26 s. Scratch removed. Wall time: ~31 s.
4. Structural cost removed — same `c1-grep` output plus `grep -n 'materializeFramework\|cpSync\|git archive' verify-history-free.test.ts` empty (in `c1-grep` log). GREEN, seconds.

## Verify

- `akrogon verify` on committed head `7e3e6c0166`: `verify leaf 7e3e6c0166f3bf249378fb7b34f245ee8c133278: green` (checks cheap: setup + cheap lane). Logs under `implementation/` via run-check receipts and `check-setup-*`/`capture-cheap-*`.

## Notes and limitations

- First `akrogon run-check` attempt waited on `framework/seed-test-caller-env` land; rerun after the land completed — no failure, per kept-output rule.
- The mid-pass refresh replayed all three leaf commits; post-rebase head `7e3e6c0166`. Green proofs on the pre-rebase head `7939daa582` stand for unchanged inputs (`git diff 7939daa582 HEAD` over the three owned files and `package.json` empty); `c2-gate-test-final` rerun on the new head for the record.
- `chromeRepairBatchHandoff` in writer-contract-context.test.ts is pre-existing dead code, untouched (plan D6).
- Docs affected: none beyond each file's own header comment.

Known limitations: none known. Unverified criteria: none.

## check.fix pass, 2026-11-23 — locked-decision blocker (F1)

B's `check.repair` handed F1 to A as a locked-decision conflict: deleting the nested `test:satellite-content` run removed the only recurring consumer-boundary check behind #690, and the repo testing guide (`.claude/guides/testing.md:5`) requires a check moved out of a slower test to name a cheaper kept test shown red on a planted defect; standing design likewise keeps coverage of real past regressions.

- Attempted operation: find any recurring, kept check for the consumer-boundary property that preserves the leaf's locked outcomes.
- Identity reference: slot A seat, leaf history-free-without-rerun, head `31ce50938f` (rebased, base `49d70762bd`).
- Error/conflict: every in-locks option is excluded by the design's own lines — "No test is added" (standing-design interpretation in design.md); the C3 grep and scratch-consumer run locked as "neither kept" (verify-load `## Taken` Q1); O4 "a source-text pin on a removed cause" explicitly rejected; `package.json` locked unchanged so the sole suite run cannot move to a consumer-shaped cwd; any nested consumer-shaped run requires the checkout copy the leaf deletes. A within-locks recurring check for this property does not exist.
- Owner: operator — reconciling Q1's locked design with the cheaper-proof/regression-retention rules (reopen or amend the design's "No test is added" / "neither kept" lines, or accept the gap explicitly).
- Next action: operator decides; until then the leaf cannot satisfy F1 without weakening a locked decision, so this pass ends `failed` per the implement-issue locked-decision stop.

## check.fix round 2, 2026-11-23 — F1 resolved by operator

The operator recorded a decision in `design.md` (Standing design section, 2026-11-23): the loss of the recurring consumer-boundary check is an accepted risk for this leaf only, overriding the regression-retention line and the testing guide's cheaper-kept-test rule. No replacement check is added; F1 needs no code change.

No new commits. Head `31ce50938f`, base `49d70762bdf885adb6c81775324852dbc4fb0830`.

Round-2 proofs on this head:
- C1/C4 `c1-grep-r2`: no `test:satellite-content` under `.claude/` (exit 1); 2 package.json hits (script line + rest-b); no `materializeFramework|cpSync|git archive` (exit 1). GREEN.
- C2 `c2-gate-r2`: `bun test ./.claude/hooks/tests/verify-history-free.test.ts` — 1 pass, 17 expects. GREEN.
- C3 grep `c3-grep-r2`: zero history-read matches in the suite's paths. GREEN.
- C3 scratch run: reused `c3-scratch-suite` green (929/0) — the leaf's suite inputs are byte-identical since that run (`git diff` over owned paths empty).
- `akrogon verify` on `31ce50938f`: green (`verify leaf 31ce50938fd8fb4aa9e284ebd3fdde64528ed6c5: green`).

Known limitations: none. Unverified criteria: none.
