# U3 report: advance-phase close commit + manifest output_dir

Commit: 654459410c6f7840ec1e86e26769e502c224e4f9

Changed files and reasons: `.claude/workflow/scripts/advance-phase.ts` — advanced `AdvanceDecision` gains `closingRoots` and `commitPhaseEnteredAt`; `decide` collects `collectClosingRoots` at `to === 'completed'` (records kept for the walk receipt), takes the swept-root return of `deleteBlueprintPhaseRecords` otherwise, and unions the manifest `output_dir` resolved through `unitOutcomes().resolveOutputDir(dirname(manifestAbs), output_dir)` → `normalizeRepoRelative` (non-empty string only; absent/non-string adds nothing). `OutcomesApi` gains `resolveOutputDir`. `main()` runs `commitPhaseClose` with key `phase-close:<blueprint>:<from>:<enteredAt>` after `commitStepOutputs` and before `renderHeldPrint`, inside a warn-only try/catch mirroring the step commit. All collection stays inside `withProgression`; the git commit runs after it returns.

Tests run:
- `bun run hooks:typecheck` — clean.
- `akrogon run-check --name u3-tests -- bun test --isolate --timeout=30000 -t "P5" ./.claude/hooks/tests/phase-close-commit.test.ts` — PASS (1 pass, 6 expect() calls; `late.md` committed under `output_dir`, advance exited 0).
- `akrogon run-check --name u3-c3b -- bun test --isolate --timeout=30000 -t "C3b" ./.claude/hooks/tests/step-commit-baseline.test.ts` — FAIL, expected (U4 updates the held-evidence assertions; `extra.md`/`late.md` now commit at close instead of printing as held). Verbatim failure lines:

```
368 |     cwd: project.root,
369 |     encoding: 'utf8',
370 |     timeout: 30000
371 |   });
372 |   expect(result.status, 'advance-phase closes: ' + result.stderr + result.stdout).toBe(0);
373 |   expect(result.stdout, 'advance stdout names the held file').toContain('out-c3b/extra.md');
                                                                    ^
error: advance stdout names the held file

Expected to contain: "out-c3b/extra.md"
Received: "advance-phase: par-phase -> after\n"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/phase-close-commit-u3/.claude/hooks/tests/step-commit-baseline.test.ts:373:63)
(fail) C3b: advance-phase close holds drift and ignores post-completion files [118.53ms]
```

Known limitations: the manifest YAML is read a second time in `decide` (once by `checkManifestRule`/`coverageMissingUnits`, once for `output_dir`) — a cheap, already-validated read per plan D7. A manifest unreadable at the second read throws inside `withProgression` and refuses the close rather than silently skipping the root union.

Unverified criteria: none — typecheck clean, P5 green, C3b's failure matches the changed sweep semantics exactly as the brief predicts.
