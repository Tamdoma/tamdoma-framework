# Slot B review

Verdict **fix**.

- Base `caa15235b46560e62a407855ea92523a443b8b18`
- Reviewed head `90e0e072d77c83fdd838e49d6fb0123d1e827a2f`

## Fix

**F1. C1 does not prove that a drip entry without a new article skips the binding.** The cadence engine admits a live refresh-only proposal site through `ideaCount` and writes a `refresh` idea with the actual proposal hash (`run-drip-cadence.ts:217`, `:361`, `:531`, `:600`). C1 instead gives site-4 zero ideas and the hash of the exact proposal row it leaves on disk (`dilutor-fit.test.ts:949`, `:953`). Apply never emits that zero-idea row. A reader that wrongly binds refresh-only drip entries would still pass C1 and could halt an operator's next plan if the saved refresh-only proposal row changed. The older cap case lists only site-3 in its proposal (`dilutor-fit.test.ts:643`), so it cannot catch this either. The current reader implements D1 correctly. The gap is the proof for plan C1's explicit no-`new_article` condition and the matching brief behavior.

Use a refresh-only row shaped as cadence apply writes it for site-4, then change only that site's proposal row after computing its ledger hash. The existing C1 proof command and callers should stay green, and a deliberate break that also binds refresh-only rows should make the case fail. The reader comment at `link-allocator.ts:193` also conflates skipping a binding with having no proposal hash. A refresh-only drip entry has the hash.

## Verification

- Traced `network-plan.ts:1189` and `site-draws.ts:828` through `openCycleSite` to the shared predicate, hash comparison, and per-idea fit lookup. The CLI maps `--preview` to the tested `runPlan` mode and prints the allocator error message with the site ID. The swap fixture uses the production ledger writer per D6.
- Read the planned proof logs with `akrogon log`. `check pbs-criteria: 0 implementation/check-pbs-criteria-1795108945107-2547204.log` reports 3 pass. `check dilutor-fit-file: 0 implementation/check-dilutor-fit-file-1795108951409-2547987.log` reports 14 pass. `check callers: 0 implementation/check-callers-1795109050268-2553237.log` reports 142 pass.
- Read the red-first and deliberate-break logs. `check pbs-main-red: 1 implementation/check-pbs-main-red-1795108808753-2389452.log` shows C1 and C2 refusing site-1. `check pbs-break-drop-check: 1 implementation/check-pbs-break-drop-check-1795108837556-2417666.log` shows C3 catching a dropped refusal. `check pbs-break-skip-all: 1 implementation/check-pbs-break-skip-all-1795108835527-2414809.log` shows C1 catching a lost fit and C3 catching a lost refusal.
- The refreshed test commit has an unchanged patch per `git range-diff`. Current-head proofs use the planned commands and current inputs. The diff contains no test-runner or filter change. The head has green leaf verify receipt `bf85c47d-8599-4389-ae1c-52ea163b831e` with `check cheap: 0 implementation/check-cheap-1795109081858-2602126.log`. `git diff --check` passed. Existing runs were reused.
- No documented behavior changed. The planner SKILL describes appended-page planning. The cadence runbook and its workspace README describe the engine's separate input binding. The proposal mapping still correctly describes the recorded fit. No AREA or index files changed.
- This leaf has no operation grants. Its completed proof and setup logs match the timing records and show local fixtures only.

## Test-Change

- `e35dd75ba` carries `Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts adds three proposal-binding-scope cases and their fixture helpers; no existing expectation changed.` The path matches the installed rule. The cited motivation is the preceding #725 case summary, backed by the brief and plan. The diff adds cases, imports, and helpers without changing an existing expectation. No other Test-Change trailer appears in the reviewed range.

## 2026-11-19 check.repair

- Repaired the comment identified in F1 with `ffd6cad083d7ef0041351aee185dc4c7661b2d8b`. The previous comment said unbound entries `store no proposal hash`. The revised comment states the binding predicate and mismatch refusal. Cadence apply stores the proposal hash even for refresh-only entries. The commit changes only that comment.
- On the committed head, `check pbs-criteria: 0 implementation/check-pbs-criteria-1795109374566-2705843.log` reports 3 pass, and `check dilutor-fit-file: 0 implementation/check-dilutor-fit-file-1795109390728-2709246.log` reports 14 pass. Both logs were read with `akrogon log`. These runs cover the existing cases. C1's refresh-only proof is pending.
- Review A has no Fixes. No operator action is required.

### Handed to A

- F1 (C1, missing case in the existing Bun suite). Update `dilutor-fit.test.ts` to exercise a refresh-only drip fixture with its saved proposal row edited after the ledger hash is captured. Keep the three existing planner paths and the recorded-fit assertion. Run the existing `pbs-criteria` command and show C1 going red under a deliberate break that binds the refresh-only row.

## 2026-11-19 check.review after check.fix

- Verdict **ready**. Base `caa15235b46560e62a407855ea92523a443b8b18` and reviewed head `d6bd750d901d5b1eb0595b1392810b66b6d82ff3`. The recorded refresh kept the same base. `git range-diff caa15235b..90e0e072d caa15235b..d6bd750d9` shows the original commits unchanged and the two repair commits added.
- F1 is resolved. `d6bd750d9` gives C1 a refresh-only drip row with the proposal hash that cadence apply would record, then edits only that proposal row before planning. The direct draw preview, planner preview and writing run still execute, and the bound site's recorded-fit assertion remains. The deliberate break failed C1 with `PROPOSAL_BINDING_MISMATCH` for site-4 and left C2 and C3 green. `check pbs-break-bind-refresh: 1 implementation/check-pbs-break-bind-refresh-1795109461031-2733942.log`.
- Read the current-head evidence with `akrogon log`. `check pbs-criteria: 0 implementation/check-pbs-criteria-1795109473661-2735949.log` reports 3 pass. `check dilutor-fit-file: 0 implementation/check-dilutor-fit-file-1795109471672-2735078.log` reports 14 pass. Green leaf verify receipt `2eeaec14-fef8-4220-af3e-3ea85a3e3ed7` matches the reviewed tree and records `check cheap: 0 implementation/check-cheap-1795109500425-2737771.log`. Reused these runs. `git diff --check` passed.
- The `d6bd750d9` Test-Change trailer names the exact test path and cites F1, the brief's no-binding requirement, the cadence writer, and the deliberate-break log. The fixture change matches those sources. The original `e35dd75ba` trailer and the existing runner and filters are unchanged.
- The comment repair in `ffd6cad08` describes the existing rule accurately. The cadence refresh mapping still matches the fixture's idea fields. No documented behavior changed. No new findings.

## 2026-11-19 merge verification

- Attempt `bb3c3308-5e19-461c-8f67-e7e7367a46bd` tested head `994130bdda452b68699672ea383d357741c5acba` on rebase target `5dc02de2ae6314d44e74bc0dbcc3b898762b0a7a`. The worktree was clean. `git range-diff caa15235b..d6bd750d9 5dc02de2..994130bd` shows all four patches unchanged, with no conflict edits. `git diff --check` passed.
- Land run `040b4a95-8b61-45bc-a7f8-2b47d6b0455e` ran `bun run framework:verify`. `check verify: 1 implementation/check-verify-1795115702297-1753999.log`. The only failing test was `startLocalEmDash resolves after listen on 127.0.0.1 and localhost`. Its launcher command `bunx astro dev --background --force --host 127.0.0.1 --port 43861` exited 1 before the local fixture port listened. The rest-a wrapper and full command completed with exit 1.
- The leaf changes the satellite planner and its tests. The red test creates an isolated Astro fixture and imports the EmDash kit launcher, with neither in the diff or on the changed planner path. Base merge receipt `66362bae-1309-4bb3-a1ab-c22312771759` is green. Started the prescribed unchanged-head retry via `akrogon verify --attempt bb3c3308-5e19-461c-8f67-e7e7367a46bd`, run `a6ee6815-915a-4415-9df8-135fc818fc82`.
- The unchanged-head retry passed `bun run framework:verify` on the same tree (merge receipt `a6ee6815-915a-4415-9df8-135fc818fc82`). `verify verify: 0 implementation/check-verify-1795116475855-2283316.log`. The same EmDash test passed on retry and in the green base receipt. Recorded the initial failure as inconsistent.
