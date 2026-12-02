# Implementation report: drop-source-text-pins

## Changed files

- `.claude/hooks/tests/verification-gates.test.ts` — deleted the 10 named source-text cases, removed the emptied `4. Bypass removed` and `5. Shell safety` section banners, renumbered the remaining sections (6→4, 7→5, 8→6, 9→7), dropped the two stale bullets in the file header comment. No imports became unused (`fs`/`path` serve 82 remaining uses).
- `.claude/hooks/tests/hook-runtime-overhead.test.ts` — deleted the 2 named source-text cases. `readRepoFile` stays: the surviving settings tests use it.

No product code changed. No test was added. No replacement check, lint rule or source scan was added.

## Base and head

- Base (AKROGON_BASE at refresh): `538f99ce310f5e35291c266ad3ae568f0768da60` — the leaf branch was already at `origin/main`'s tip; the refresh was a no-op (fetch confirmed `origin/main` == base).
- Head: `650ef456267dd88c9f4ff160bf20ce7f11358bc0` (one commit on top of the base: the 12-case deletion).

## Deleted cases and their coverage (done-criterion 2)

Per-case dispositions were pre-verified at planning with mutation probes against the live suite (evidence logs under `implementation/check-probe-*.log`, summarized per row) and confirmed against the unmodified tree at implement time.

1. `skill-completion.ts does not contain skipVerificationGates` — **pinned source text only.** The bypass feature is gone; no runtime test feeds a `skipVerificationGates` input and expects a block, so nothing can catch a reintroduction at runtime.
2. `skill-completion.ts does not contain execSync` — **pinned source text only.** Planning probe `probe-shell-exec` ran the gate executor through `/bin/sh -c` with joined argv: 67/67 tests stayed green, so no runtime test is sensitive to shell semantics.
3. `the gate executor uses spawnSync` — **pinned source text only.** Same probe as row 2: shell-vs-exec-array is invisible to the runtime suite.
4. `the gate executor uses process.execPath for bun binary` — **pinned source text only.** Probe `probe-wrong-binary` (spawning `node`) fails 10 tests, so script-execution harm is runtime-covered — but every passing runtime test is indifferent to which correct binary resolution is used; the pinned means itself has no runtime coverage.
5. `skill-completion.ts consumes verification before core progression dispatch` — **pinned source text only** as an ordering assertion. The harm it guarded (advancement despite gate failure) is runtime-covered: probes `probe-unrun-dropped` and `probe-progression-exit-off` fail `subagent-stop-completion.test.ts` "effort-g: mismatch with unrun ordinary gates still blocks progression" and nine `promotion-recheck.test.ts` tests, while `probe-drop-completion-guard` (dropping the failure-evidence half of the completion guard) stayed green — visible behavior funnels through the verdict chain, not call ordering.
6. `deliverable verification remains deferred until after verification gates in the extracted flow` — **pinned source text only.** Same evidence as row 5.
7. `deliverable verification is guarded by !verificationGatesFailed` — **pinned source text only.** Probes `probe-drop-completion-guard` and `probe-excused-inverted` both stayed green: the pinned guard expression has no runtime-observable effect in the suite.
8. `shared-promotion failure blocks advancement in posttool-core.ts` — **runtime-covered** by `promotion-recheck.test.ts` ("promotion failure notice names the recheck command for the step", "a completion blocked at promotion finishes through recheck once the shared root clears" and the sibling refusal tests). Probe `probe-progression-exit-off` — neutralizing the `ctx.verificationDisposition === 'blocked'` early-exit in `processProgression` — fails 10 tests in that file.
9. `gate consume fails closed: applicability errors and unrun gates block` — **runtime-covered** for both behaviors. Unrun gates block: `subagent-stop-completion.test.ts` "effort-g" and `verification-gates.test.ts` "satellite token gate runner selects only the satellite route" both fail under probe `probe-unrun-dropped`. Applicability errors produce the config finding at runtime: `gate-input-scope.test.ts` "consumeVerificationGates produces the config finding naming the gate" (with sibling "executeVerificationGates refuses the gate naming its id").
10. `the gate executor supports evidence gate type` — **runtime-covered** for mustContain execution: `gate-declared-type-binding.test.ts` "evidence.path resolves to the same absolute path a script arg receives", `gate-route-binding.test.ts` "evidence gate path with an unbound placeholder fails GATE_INPUT_UNBOUND", `residue-gate-runner.test.ts` "evidence gate on dist binds the build" (negative mustContain). Probe `probe-evidence-type-off` fails 4 tests. Residual gap, inherited unchanged: no runtime test exercises `mustNotContain` or `mustMatch` behavior.
11. `deliverable verification rename is wired through runtime` — **runtime-covered** for the wiring harm: `deliverable-verification.test.ts` executes `runDeliverableVerification` across 20+ cases and `userprompt-deliverable-gate.test.ts` drives the disposition end to end. The event-name literal (`deliverable-verification-passed`) has no runtime consumer; only the source read pinned it — that half pinned source text only.
12. `skill-completion wraps commitStepOutputs in a fail-open boundary` — **pinned source text only.** The commit path itself is runtime-covered (`step-commit-disposition.test.ts` four tests drive real `completeDispatch` with passing and blocked dispositions), but nothing in the suite can make the helper throw, so the try/catch boundary is unreachable at runtime.

## Commands run and results

Base/proof environment: worktree `node_modules` already populated (`bun install` declared setup not needed); `js-yaml` present.

- `check impl-owned-base` — `bun test --isolate --timeout=30000 ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/hook-runtime-overhead.test.ts` on the unmodified base: 49 pass / 0 fail. Log: `implementation/check-impl-owned-base-*.log`.
- `check impl-owned-after` — same command after the deletions (proof P3, on the pre-commit tree): 37 pass / 0 fail in ~1.2 s. Log: `implementation/check-impl-owned-after-*.log`. 49 − 37 = the 12 deleted cases.
- `check impl-crit1-green` — proof P1 (grep-absence of the 12 titles + zero added test cases in the leaf diff): green on the pre-commit tree for the absence half; the diff-count half is meaningful only on the committed head and is rerun after the commit below.
- `check impl-crit1-final` — proof P1 rerun on the committed head `650ef456267dd88c9f4ff160bf20ce7f11358bc0`: green (12 titles absent, 0 added test cases). Log: `implementation/check-impl-crit1-final-*.log`.
- `check impl-crit2-green` — proof P2 (report completeness, 12 titles present in this file): green. Log: `implementation/check-impl-crit2-green-*.log`.
- `check impl-owned-final` — proof P3 on the committed head: 37 pass / 0 fail. `check impl-coverage-spot` — the nine covering runtime files on the committed head: 184 pass / 0 fail in ~23 s. Wall time for the minutes-sized verify run: ~4 minutes (setup ~30 s + cheap ~3.5 min).
- `akrogon verify` on the committed head: **green** — `verify setup: 0`, `verify cheap: 0`, receipt `verify leaf 650ef456267dd88c9f4ff160bf20ce7f11358bc0: green`. Logs: `implementation/check-setup-*.log`, `implementation/check-cheap-*.log`.

Planning-pass evidence reused: `check plan-coverage-base` (184 pass / 0 fail across the nine covering runtime files), `check plan-crit1-red` / `check plan-crit2-red` (proofs red before implementation, as intended), and the six mutation-probe logs.

## Known limitations / unverified criteria

- Rows 10 and 11 carry the partial-coverage caveats written into their lines (mustNotContain/mustMatch untested at runtime; event-name literal unpinned at runtime). These are pre-existing suite properties the leaf neither created nor worsens.
- No docs affected: grep of `.claude/skills`, `.claude/hooks/*.md`, `.claude/*.md`, `docs/`, `README.md`, `.claude/workflow` finds no reference to either test file.
