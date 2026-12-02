# Plan: drop-source-text-pins

## Decisions

- **D1** — Delete exactly the 12 cases the design names, nothing else, in the two owned files. No test is added, no replacement check of any kind, no product code changes (design signpost 2a, answer 3a, exclusions, standing-design interpretation). Deletions are judged as one batch.
- **D2** — Proof of the done-criteria is shell-command observation, not committed tests. The design's "no test is added" forecloses writing criterion tests into the repo; the two proof commands below are existing tools (grep, git diff, bun test) needing no new machinery. The skill's write-tests step has nothing to write: every criterion is observable by command, and `bun test` on the owned files is the leaf's own test surface.
- **D3** — One deletion unit (U1) holding both test files. The deletions are one batch per the standing-design interpretation; splitting two small files across workers adds worktree churn for no independence. Every wave holds exactly one unit, so the run is **serial-solo**: implement-issue's rule has A implement it with no workers.
- **D4** — `implementation/report.md` carries one line per deleted case: exact title, file, and either the runtime test that still catches the same harm or the statement that it pinned source text only. The per-case dispositions below are pre-verified at planning with mutation probes (evidence in `implementation/check-*.log`); A confirms each still holds at implement time and transcribes them.
- **D5** — Cleanup inside the two files is part of the deletion commit: emptied section banner comments (`4. Bypass removed`, `5. Shell safety`, `8. Runner error fail-closed`) are removed with their cases, remaining section numbers are renumbered to stay sequential, the `verification-gates.test.ts` header comment drops the stale "Bypass removed / Shell safety" bullets, and any import or helper left unused is removed. The `readRepoFile` helper in `hook-runtime-overhead.test.ts` stays — the surviving settings tests use it.
- **D6** — No credentials, grants, paid runs or live sessions. `akrogon status` shows no `Missing:` lines; the declared Google OAuth names are not needed by any command in this plan.
- **D7** — The commit(s) deleting the cases carry one `Test-Change:` trailer per test file citing this design decision as the source and reason.
- **D8** — No documentation is affected. Grep of `.claude/skills`, `.claude/hooks/*.md`, `.claude/*.md`, `docs/`, `README.md`, `.claude/workflow` finds no reference to either test file; the deleted cases were never named in docs. `.claude/hooks/selftest-timings.json` keys durations per file, not per case, so it needs no edit.

## Read-first paths

- `.claude/hooks/tests/verification-gates.test.ts` — the owned file, sections 4-8 hold 10 of the 12 cases.
- `.claude/hooks/tests/hook-runtime-overhead.test.ts` — the owned file, cases at lines 73-98.
- `.claude/hooks/posttool/skill-completion.ts` — the surface most pins read; the guard at `logPath && (failureEvidence === null || gateExcused) && effortEligible`, the consume, the commit boundary and the progression dispatch.
- `.claude/hooks/posttool/posttool-core.ts` — `processProgression` early-exit and the `shared-promotion-failed` block.
- `.claude/hooks/infrastructure/verification-gates.ts` — the executor the pins read.
- `docs/reference-index.md` → `.claude/hooks/AREA.md` — hooks area context.
- `learnings/LESSONS.md` — no lesson blocks this leaf; the relevant ones (path-needs-dot-slash for `bun test`, worktree-destruction by hooks run against live trees) are already encoded in the commands below (all commands use `./` prefixes; no test here mutates the live tree).

## The 12 cases and their pre-verified dispositions

Probe evidence at planning (all mutations restored afterward; full output in `implementation/check-*.log`):

| # | Case (exact title) | File | Disposition |
|---|---|---|---|
| 1 | skill-completion.ts does not contain skipVerificationGates | verification-gates.test.ts | **Pinned source text only.** The bypass feature is gone; no test feeds that input and expects a block, so no runtime test can catch its reintroduction. |
| 2 | skill-completion.ts does not contain execSync | verification-gates.test.ts | **Pinned source text only.** Mutation probe `probe-shell-exec` (gate executor running through `/bin/sh -c` with joined argv) stayed green across 67 tests — no runtime test is sensitive to shell semantics. |
| 3 | the gate executor uses spawnSync | verification-gates.test.ts | **Pinned source text only.** Same probe as case 2: shell-vs-exec-array is runtime-invisible in the suite. |
| 4 | the gate executor uses process.execPath for bun binary | verification-gates.test.ts | **Pinned source text only.** Probes: `probe-wrong-binary` (spawn `node` instead) fails 10 tests, so script-execution harm is runtime-covered — but every passing runtime test is indifferent to *which correct resolution* is used (plain `bun` would also pass); the pinned means has no runtime coverage. |
| 5 | skill-completion.ts consumes verification before core progression dispatch | verification-gates.test.ts | **Pinned source text only** as an ordering assertion. The harm it guarded (advancement despite gate failure) is runtime-covered elsewhere: mutation probes `probe-unrun-dropped` and `probe-progression-exit-off` fail `subagent-stop-completion.test.ts` "effort-g: mismatch with unrun ordinary gates still blocks progression" and nine `promotion-recheck.test.ts` tests. Probe `probe-drop-completion-guard` (dropping the failure-evidence half of the completion guard) stayed green — the visible behavior funnels through the verdict chain, not the ordering. |
| 6 | deliverable verification remains deferred until after verification gates in the extracted flow | verification-gates.test.ts | **Pinned source text only.** Same evidence as case 5. |
| 7 | deliverable verification is guarded by !verificationGatesFailed | verification-gates.test.ts | **Pinned source text only.** Probes `probe-drop-completion-guard` and `probe-excused-inverted` both stayed green; the guard's expression has no runtime-observable effect in the suite (failures reach the verdict chain anyway). |
| 8 | shared-promotion failure blocks advancement in posttool-core.ts | verification-gates.test.ts | **Runtime-covered** by `promotion-recheck.test.ts` ("promotion failure notice names the recheck command for the step", "a completion blocked at promotion finishes through recheck once the shared root clears" and seven sibling refusal tests). Probe `probe-progression-exit-off` — neutralizing the `ctx.verificationDisposition === 'blocked'` early-exit — fails 10 tests in that file. |
| 9 | gate consume fails closed: applicability errors and unrun gates block | verification-gates.test.ts | **Runtime-covered** for both behaviors. Unrun-gates-block: `subagent-stop-completion.test.ts` "effort-g" and `verification-gates.test.ts` "satellite token gate runner selects only the satellite route" both fail under probe `probe-unrun-dropped`. Applicability errors produce the config finding at runtime: `gate-input-scope.test.ts` "consumeVerificationGates produces the config finding naming the gate" (and sibling "executeVerificationGates refuses the gate naming its id"). |
| 10 | the gate executor supports evidence gate type | verification-gates.test.ts | **Runtime-covered** for mustContain execution: `gate-declared-type-binding.test.ts` "evidence.path resolves to the same absolute path a script arg receives", `gate-route-binding.test.ts` "evidence gate path with an unbound placeholder fails GATE_INPUT_UNBOUND", `residue-gate-runner.test.ts` "evidence gate on dist binds the build" (negative mustContain) — probe `probe-evidence-type-off` fails 4 tests. Partially pinned: no runtime test exercises `mustNotContain` or `mustMatch` behavior. |
| 11 | deliverable verification rename is wired through runtime | hook-runtime-overhead.test.ts | **Runtime-covered** for the wiring harm: `deliverable-verification.test.ts` executes `runDeliverableVerification` across 20+ cases and `userprompt-deliverable-gate.test.ts` drives the disposition end to end. The event-name literals (`deliverable-verification-passed`) have no consumer at runtime — only the source read pinned them; note both halves in the report line. |
| 12 | skill-completion wraps commitStepOutputs in a fail-open boundary | hook-runtime-overhead.test.ts | **Pinned source text only.** The commit path itself is runtime-covered (`step-commit-disposition.test.ts` four tests drive real `completeDispatch`), but nothing in the suite can make the helper throw, so the try/catch boundary is unreachable at runtime. |

## Waves

Serial-solo run: one unit, one wave.

### Wave 1 — U1: delete the 12 cases (A implements directly)

Owns: `.claude/hooks/tests/verification-gates.test.ts`, `.claude/hooks/tests/hook-runtime-overhead.test.ts` (worktree); plus `implementation/report.md` in the leaf folder. No shared test resources, no prerequisite units.

Steps:

1. Delete the 10 cases in `verification-gates.test.ts` (titles in the table, rows 1-10) and the 2 cases in `hook-runtime-overhead.test.ts` (rows 11-12), including their `test(...)` blocks and the section banner comments for emptied sections (`4. Bypass removed`, `5. Shell safety`, `8. Runner error fail-closed`).
2. Apply D5 cleanup: renumber remaining section banners sequentially, drop the stale header-comment bullets, remove any newly-unused imports.
3. Verify the files parse and remaining tests pass: `bun test --isolate --timeout=30000 ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/hook-runtime-overhead.test.ts` (targeted proof P3).
4. Run proof commands P1 and P2b; write `implementation/report.md` with the 12 case lines from the table above; run proof P2.
5. Commit on the leaf branch with `Test-Change:` trailers per D7. No other files change.

## Done-criterion proofs

### Criterion 1 — none of the named cases exists; no added test reads hook `.ts` source

**P1** (seconds; rerun trigger: after any edit to the two owned files; final state before/after: before = 12 titles present, after = all absent):

```sh
bash -c '
set -u
files=".claude/hooks/tests/verification-gates.test.ts .claude/hooks/tests/hook-runtime-overhead.test.ts"
titles="skill-completion.ts does not contain skipVerificationGates
skill-completion.ts does not contain execSync
the gate executor uses spawnSync
the gate executor uses process.execPath for bun binary
skill-completion.ts consumes verification before core progression dispatch
deliverable verification remains deferred until after verification gates in the extracted flow
deliverable verification is guarded by !verificationGatesFailed
shared-promotion failure blocks advancement in posttool-core.ts
gate consume fails closed: applicability errors and unrun gates block
the gate executor supports evidence gate type
deliverable verification rename is wired through runtime
skill-completion wraps commitStepOutputs in a fail-open boundary"
rc=0
while IFS= read -r t; do
  if grep -F -q -e "$t" $files; then echo "PRESENT: $t"; rc=1; else echo "absent: $t"; fi
done <<< "$titles"
added=$(git diff 538f99ce310f5e35291c266ad3ae568f0768da60...HEAD -- $files | grep -c "^+.*test(" || true)
echo "added test cases in diff: $added (must be 0)"
exit "$rc"
'
```

The `added` count at 0 proves the second clause: the leaf adds no test cases at all, so it adds none that read hook source. Observes the real boundary (the test files themselves); catches the product failure of a surviving or re-added pin. Red output at planning recorded in `implementation/check-plan-crit1-red-*.log` (all 12 PRESENT, added count 0 — the command's added-test clause is proven green on the same run).

**P3** (minutes, ~10-30 s observed; rerun trigger: after any edit to either owned file): the surviving tests in the owned files still pass, which is the leaf's own test surface proving nothing the deletion depended on broke:

```sh
bun test --isolate --timeout=30000 ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/hook-runtime-overhead.test.ts
```

The named runtime-coverage tests from the table are additionally exercised by the configured `cheap` check (`akrogon verify` at implement end) through `hooks:selftest`'s inclusion in the verify chain — no separate whole-suite requirement is added beyond what the command already runs. A may optionally re-run the planning coverage set as a spot check:

```sh
bun test --isolate --timeout=30000 ./.claude/hooks/tests/gate-declared-type-binding.test.ts ./.claude/hooks/tests/gate-route-binding.test.ts ./.claude/hooks/tests/gate-input-scope.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/step-commit-disposition.test.ts ./.claude/hooks/tests/deliverable-verification.test.ts ./.claude/hooks/tests/residue-gate-runner.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts
```

(Base green at planning: 184 pass / 0 fail in 24 s, `implementation/check-plan-coverage-base-*.log`.)

### Criterion 2 — report lists each deleted case with its runtime coverage or pinned-only statement

**P2** (seconds; rerun trigger: after any edit to `implementation/report.md`; before/after: before = report missing, after = 12 entries present):

```sh
bash -c '
report="/home/ivan/Work/infra/tamdoma/framework/issues/open/drop-source-text-pins/drop-source-text-pins/implementation/report.md"
titles="<the same 12 titles as P1, one per line>"
[ -f "$report" ] || { echo "report missing"; exit 1; }
missing=0
while IFS= read -r t; do grep -F -q -e "$t" "$report" || { echo "missing entry: $t"; missing=1; }; done <<< "$titles"
exit "$missing"
'
```

Red output at planning recorded in `implementation/check-plan-crit2-red-*.log` (report missing). This is a record-completeness observation: it proves each case is named; the reviewing seat judges the substance of each coverage line, and the table above supplies that substance.

## Docs checklist

No agent or human documentation is affected (D8): no doc references either test file, and the deletion removes no documented behavior.

## Implementation notes

- 2026-12-02: the design's `Open for the plan` question — per-case runtime coverage — is answered in the table above as plan decisions (D4): rows 1-7 and 12 pinned source text only, rows 8-11 runtime-covered as detailed per row, each backed by a mutation probe or base-green evidence kept in `implementation/check-*.log`.
- 2026-12-02: the `AKROGON_BASE` sha in P1 is the value `akrogon config` printed at planning (538f99ce310f5e35291c266ad3ae568f0768da60). After an implement-time refresh moves the base, A substitutes the refreshed `AKROGON_BASE` value in the same command shape — this is the plan's own command keeping the same observation, not a proof-command correction.

## Verification notes

- Condition tracing (skill requirement): the criteria state no freshness, retry, refusal or between-conditions beyond absence-in-final-state and report-completeness; P1/P2 observe exactly those end states at the boundary where they live. No decision in this plan can reachably break a criterion condition after its proof runs, since the leaf touches nothing but the two test files and the report.
- Slow-run/restart boundaries: none — every command is seconds to under a minute.
- No model or outside stages; no paid calls; recorded-output rules do not apply.
- `akrogon verify` runs at implement end per the implement-issue protocol; the leaf adds no merge-suite expectations.
