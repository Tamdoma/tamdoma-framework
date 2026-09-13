# Review A — remaining-module-tests

Base: 28912c0b5667bacf608c9508f457f84ac468c775
Reviewed head: d34590c42 test(remaining-module-tests): fold 83 hook test files into per-module owners

## Verification evidence

- `bun run hooks:parity`: 35 pass / 0 fail.
- `bun run contracts:verify`: ok (pre-existing warnings only).
- `bun run hooks:selftest`: 1469 pass / 0 fail across 102 files.
- `bun run hooks:verify`: green end to end (typecheck, selftest, parity, libraries, mojibake, image-prop-wiring).
- All 31 removed `*.test.ts` inputs match the leaf-log fold/rename map; zero input filenames remain.
- Test-name diff per fold: every base test name from `phase-advancement`, `lock-ownership`, `checkpoint-gate`, `parallel-tracker`, `mode-drift-pretool`, `resume-state-contract`, `effective-phase-closure`, `browser-packs-phase-field`, `migrate-mode-source`, `migrate-patch-archive`, `verify-script-graph`, `root-state-guard`, `shared-deliverables`, `workspace-paths`, `library-injection-regressions` is present in its claimed owner file. No case lost.
- Owner names verified against real modules: `pretool-agent`, `pretool-web-surface`, `hook-state`, `paths`, `run-with-root-state-guard`, `ensure-spec-exists`, `pack-manifest-shared`, `shared-promotion`, `spawn-gate`, `userprompt-controls`, `validate-log-route`, `validate-phase-sequence`, `validate-yaml-frontmatter`, `validate-handoff-fixtures`, `validate-parallel-execution`, `context-embed`, `deliverable-verification`, `engine`, `git-signals`, `handoff`, `manifest-enforcement`, `phase-actor`, `library-injection` all exist under `.claude/hooks/`.
- Evidence-based deviations confirmed: `checkpoint-gate`/`parallel-tracker` require `infrastructure/hook-state`; `browser-packs-phase-field` requires `phase-actor.parseBlueprintPhases`; `secret-env-redactor` imports `pack-manifest-shared`; `shared-promotion-automation` requires `shared-promotion.ts`; `spawn-gate-rule` imports `spawn-gate`; `task-notification` imports `userprompt-controls`; `phase-sequence-done-log` loads `validate-phase-sequence`; `declared-output-window` name already matches `pretool/declared-output-window.ts`.
- `normalize-agent-canonicalization` keep verified: filename is referenced by `normalize.ts:112` docstring and `framework-overview.md:253`; renaming would require banned source/doc edits.
- Criterion 5: no created/edited file imports `harness/test-harness` or `harness/asserts`; `process.exit` hits are inside spawned probe strings; no `process.chdir`; `cwd: sourceRoot`/`repoRootDir` spawns are pre-existing patterns (helper script and the guard script under test, whose contract is guarding a root distinct from cwd).
- Tripwire allowlist (`agent-lane-scope-tripwires.test.ts`) references no renamed/deleted files; hermeticity sanction map correctly rekeyed `workspace-paths` → `paths`.
- Five stale `test-*.ts` files deleted per plan D4.
- No AREA.md files in the diff.

## Findings

### Fix

- **F1 — `checksums.json` is stale (criterion 4).** The regenerated file lists 9 paths that no longer exist on disk (`tests/test-batch-scripts.ts`, `tests/test-fork-probe.ts`, `tests/test-log-route.ts`, `tests/test-phase-sequence-done-log.ts`, `tests/test-task-notification.ts`, `tests/secret-env-redactor.test.ts`, `tests/shared-promotion-automation.test.ts`, `tests/spawn-gate-rule.test.ts`, `tests/task-notification.test.ts`) and omits the 4 brief-4 renames (`tests/pack-manifest-shared.test.ts`, `tests/shared-promotion.test.ts`, `tests/spawn-gate.test.ts`, `tests/userprompt-controls.test.ts`). It was regenerated before brief-4's renames landed. `hooks:verify` passes because nothing validates the file, but the committed artifact is factually wrong — it claims integrity coverage for deleted files and none for live ones. Repair: rerun `bun .claude/hooks/scripts/generate-checksums.ts` and commit.

## Verdict

fix

## Re-check after check.fix (bfda0bd75)

Repair diff: `d34590c42..bfda0bd75`, single file `.claude/hooks/checksums.json` (+5/-10).

- F1 confirmed resolved: 218 entries, exact 1:1 match with on-disk `.ts` files (generator's walk rules), zero stale keys, zero missing keys, all SHA-256 hashes verified against file contents.
- No new defects introduced by the repair diff.
- Earlier findings stand; no other criteria re-examined (repair touched only checksums.json).

Re-check verdict: ready

## Merge evidence (slot A)

Rebase onto `origin/main` required folding into sibling-shipped owner files (plan D3): `hook-state`, `manifest-enforcement`, `shared-promotion`, `validate-phase-sequence`, `ensure-spec-exists`, `phase-actor` were created by `handoff-schema-tests`/`satellite-tests` leaves. Our describes were restructured onto each file's shared `tempRoot` (repoRoot()/claudeDir() cache permanently at first call), collection-time setup moved into describe-level `beforeAll`, `.spec` residue wiped between describes, and spawned-helper env (`TAMDOMA_TEST_SPEC_ROOT`) passed explicitly. `hooks-selftest-hermeticity` sanction map merged keeping both entries (`paths.test.ts` rekey + `validate-handoff-schema.test.ts`). `checksums.json` regenerated post-rebase: 207 entries, exact disk match, all hashes verified.

Post-rebase checks on `cfd5029ca`:
- `bun run hooks:parity`: 36 pass / 0 fail
- `bun run contracts:verify`: ok (pre-existing warnings)
- `bun run hooks:selftest`: 1455 pass / 0 fail, 91 files
- `bun run hooks:verify`: green end to end
