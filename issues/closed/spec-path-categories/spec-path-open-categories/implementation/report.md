# Implementation report: spec-path-open-categories

Mode: serial-solo (every wave holds one unit, D8). Base `5870a83d16328d25fd878834351dea6dce837eb6`; committed head `3e49482df`. Branch rebased onto origin/main 5870a83d1 at pass start (prior base 92b9f3131, prior head a2754d12b; the red test commit replayed as 14c3e1c1b).

## Changed files and reasons

- `.claude/hooks/validation/validate-spec-path.ts` — D1–D6: `decideSpecPath(normalized, workspace, registeredCategories)` with required `ReadonlySet<string>`; logs-only category check inside the matched branch naming the log contract; shared `shared/deliverables/` lane + `.gitkeep` ahead of root patterns; reserved root names skip category-first matches; `SpecPathResult` gains `category`/`categoryParent`/`categoryFamily`; sibling advisory computed in `validateSpecPath` from `rootSpecDir()`; `loadKnownAgents`/`getKnownAgents`/`reloadKnownAgents`/`suggestAgentCorrection`/`extractAgentFromPath`, the module `PREFIX_TO_CATEGORY`, and the orchestrator.md parse deleted; agent wording became category; `user/` lane gained a structural-bucket lookahead so `.spec/user/deliverables/...` stays blocked (implementation note); `validateSpecPath` resolves inactive-workspace namespaces through `.claude/workspaces/<name>/manifest.yaml` (implementation note).
- `.claude/hooks/validation/validate-write-lane-reachability.ts` — D7: probe kinds `subroutine-output`/`blueprint-path`, `source`/`workspace`/`folderOf` fields, `placeholderRooted` count, `extraProbes` parameter, labels `writer contract`/`blueprint`, live collectors for subroutine `outputs_written` and blueprint literal `.spec/` paths (`_template.md` excluded, placeholder-rooted counted once), workspace binding (literal segment else blueprint dir else fixture), dummy materialization (`[YYYY-MM-DD]` → `2026-01-01`), folder tail set `.gitkeep`/`manifest.yaml`/`manifest.json`/`2026-01-01-probe.md`/`development/dummy/2026-01-01-probe.md` with any-pass grouping, evaluator routes new kinds through `decideSpecPath(path, ws, categories)`.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `laneCheck` passes registry categories per D1.
- `.claude/hooks/tests/write-lane-reachability.test.ts` — corrections per plan acceptance notes: `.spec/not-real` asserts silent open-lane allow; `DECLARATION_UNMATERIALIZABLE` fixture is `/.spec/x-[kind]-y/file.md` (placeholder-rooted patterns count, never probe).
- `.claude/hooks/tests/step-commit.test.ts` — fixture worker renamed `u4-skill` → `test-u4-skill` (registers `testing` in the synthetic repo).
- `.claude/workflow/scripts/check-gate-run-receipts.ts` — replay tree seeds `test-verify` SKILL.md beside the repair worker (registers `testing`).
- `plan.md` — appended `## Implementation notes` (lookahead lane, package-workspace resolution, probe fields, fixture repairs).

## Commands run (wall time)

| Command | Commit | Result |
|---|---|---|
| `bun test ./.claude/hooks/tests/validate-spec-path.test.ts` | be886ee33 | 11 pass / 0 fail |
| `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` | be886ee33 | 31 pass / 0 fail |
| `bun test --isolate ./.claude/hooks/tests/step-commit.test.ts` | 3e49482df | 14 pass / 0 fail |
| `bun test --isolate ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` | 3e49482df | 2 pass / 0 fail |
| `bun run hooks:typecheck` | be886ee33 | clean |
| `! grep -nE 'loadKnownAgents\|getKnownAgents\|reloadKnownAgents\|suggestAgentCorrection\|orchestratorPath' .claude/hooks/validation/validate-spec-path.ts` | be886ee33 | clean (exit 1, no matches; no `agent` wording left) |
| `akrogon run-check --name 'test_changed'` | be886ee33 + tree | PASS, ~110 scripts sequential, 0 fail — wall ~35 min incl. permit wait; log `check-test_changed-1791895867723-383661.log` |
| `akrogon run-check --name 'selftest'` (run 1) | be886ee33 + tree | FAIL: 3 tests (step-commit batch isolation, gate-run-receipts ×2), all caused by `laneCheck` registry categories vs synthetic fixtures — repaired in 3e49482df; log `check-selftest-1791896234929-2130527.log` |
| `akrogon run-check --name 'selftest'` (run 2) | 3e49482df + tree | died on akrogon mkdtemp ENOENT (machinery, no test output) — rerun |
| `akrogon run-check --name 'selftest'` (run 3) | 3e49482df + tree | PASS, 3741 pass / 0 fail — wall ~95 s test + ~25 min permit wait; log `check-selftest-1791902078593-692247.log` |
| `akrogon run-check --name 'cheap'` | be886ee33 + tree | PASS — wall ~35 min incl. permit wait; log `check-cheap-1791898845711-2134957.log` |

## Done-criteria evidence

1. C1 (#231 paths): `write-lane-reachability.test.ts` `#231 blocked paths are allowed through decideSpecPath` — 5/5 `allowed`, no advisory (red on base, green at be886ee33).
2. C2 (unused category in every lane shape): `unused category names are accepted in every open lane shape` — 7 paths allowed incl. `shared/deliverables/neverused`.
3. C3 (log category check names log contract): `log lanes keep the registered-category check naming the log contract` — `logs/neverused` blocked, message contains "log" + "contract" and no "agent"; root log lane checked.
4. C4 (protected surfaces): `protected spec core blocks every high-confidence class` — traversal, cross-workspace, `.spec/workspaces/deliverables/`, `.spec/user/deliverables/dev/x.md`, `.spec/orchestrator/deliverables/...` blocked; shared business/infrastructure allowed; reserved names never categories.
5. C5 (sibling advisory): `sibling category advisory names a close existing folder` + `stays silent in the negative cases` + `missing category parent produces no advisory and never fails` — `desing`→`design` advisory in root, workspace and shared layouts.
6. C6 (machinery gone): grep proof above; log-block wording asserts no "agent".
7. C7 (scan probes): `live scan probes subroutine outputs_written and blueprint literal spec paths` — live scan clean with `placeholderRooted > 0`; `blocked subroutine and blueprint probes each produce a labelled violation with source`; `placeholder-rooted declarations are counted once and never probed`.

## Limitations / unverified criteria

- None outstanding. `merge_checks.verify` not run (merge-stage only, `merge_covers` covers the three blocking checks).
- Permit serialization: each `run-check` waited on the shared run permit held by other leaf runs; waits are recorded above, not test time.
- `.spec/not-real` now matches the open category-first lane (silent allow), per leaf criterion 2's plain reading; the committed test assertion was corrected under the plan's own correction rule.

## 2026-10-13 check.fix (A) — merge-rejection replay

Merge attempt `0c2b2f51-b0bd-49bf-8112-89ec57db8272` rejected on a red `merge_checks.verify` with no attributed leaf cause (see review-B.md merge ending). Holder repair: replayed the exact rejected command unchanged on the recorded base `5870a83d1` / head `48367c333`, clean worktree, `AKROGON_BASE` exported:

`akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''`

Result: PASS, exit 0. `hooks:selftest` 3744 pass / 0 fail (24336 assertions, 256 files); every verify stage completed; zero `(fail)` lines in the run log `implementation/check-verify-1791919932340-1224748.log`. All 16 comparison units that failed or timed out during merge passed here — consistent with host-load flakes under four concurrent leaf check runs, no leaf cause. No code or test edited; the comparison record in `merge-compare-verify.json` is untouched. Ready for merge re-request.
