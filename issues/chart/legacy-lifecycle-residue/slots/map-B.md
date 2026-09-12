# Map B: legacy-lifecycle-residue

## 1. Seed verification

| # | Report claim | Live tree now | Verdict |
|---|---|---|---|
| S1 | `issues/.scripts/issue-master-watchdog.ts` flakes red in gate runs; quarantined pending two greens | File and the whole `issue-master/watchdog/` tree deleted in `9cc65bf3a` ("cover produced code with current machinery gates"). No live reference to `issue-master-watchdog` outside `issues/worktrees` and `issues/history`. Nothing runs it, so it cannot flake. | Moot — surface deleted |
| S2 | `audit-reference-index-drift.ts --worktree design-tokens-path` returns 3 `added` rows; `.claude/docs/reference-index.md:91-92` Purpose text stale | `.claude/docs/reference-index.md` no longer exists. `docs/reference-index.md` is a 15-line prose index with no per-file rows and no lines 91-92. The three satellite test files now live on main (`.claude/hooks/tests/test-satellite-token-*.ts`). `worktree-design-tokens-path` branch exists but is not merged and its worktree is gone. Audit self-test still passes (`docs:audit-drift` green). | Moot — index rewritten, rows landed on main |
| S3 | Merged plan `issues/open/anonymizer-pipeline-integrity/.../03s-anonymize-stylesheet-invariant/implementation/plan.md` carries 3 stale self-descriptions (lines 338, 246, 348) | Path deleted in `f08f60726` ("remove merged issue folder"). Confirmed the drift was real in the last revision (583c70d3a still shows all three strings) — the "close plan consistency findings" commit `5fe272ee4` touched only yaml state, never plan.md. But the artifact itself is gone; there is nothing left to edit. | Was real, now moot — file deleted |

## 2. Material forks

- **F1 — S1 watchdog flake: drop.** The file no longer exists; a flake report against a deleted binary has no repair target and no ongoing risk.
- **F2 — S2 index drift: drop.** Both halves of the claim dissolved: the index moved and changed shape (no per-file rows to drift), and the three test files are on main. The audit script's self-test is green, so no live gate is broken.
- **F3 — S3 plan self-description: drop.** The plan file was deleted with the merged issue folder. Editing a nonexistent artifact is impossible; the drift died with the file.
- **F4 — `issues/.scripts` residue (42 files, still wired into `framework:verify:core` via `lifecycle.ts --self-test`, `docs:audit-drift`, `docs:classify-merge`, `quality:maintainer`): separate intake, not this chart.** Reason: this chart's three reports are all "surface no longer exists" drops, but `.scripts` is live machinery — `verify:core` invokes it on every run and `docs/reference-index.md` still lists `issues/.scripts/lifecycle.ts` as the lifecycle entry point. Removing or migrating it is a machinery decision with real blast radius (verify chain, quality maintainer, index text), a different decision class that needs its own chart and its own inspection of which scripts are still load-bearing versus stamped-payload residue.
- **F5 — stale `docs/reference-index.md` "Issues lifecycle" bullet pointing at `issues/.scripts/lifecycle.ts`:** fold into the F4 intake as evidence, not a fix here. One-line doc edits inside a drop chart invite scope creep; the bullet is only wrong if `.scripts` is actually retired, which is F4's question to answer.

## 3. Practitioner questions and pitfalls

- **Q1** Does the operator want the `.scripts` residue charted now (new intake) or deferred until the akrogon migration settles? The verify chain still depends on it, so "retired" is only half true.
- **Q2** `issues/config.legacy.yaml` still points `grounding.index` at `.claude/docs/reference-index.md`. Is it kept as migration history or should it be archived/removed with the F4 work?
- **P1** Pitfall: treating S2 as "fix the index rows." The new index has no rows; any repair framed against the old table shape invents work.
- **P2** Pitfall: treating S3 as "three one-line edits." The file is deleted; the only honest dispositions are drop or restore-then-edit, and restore has no justification.
- **P3** Pitfall: assuming `issues/.scripts` is dead because the lifecycle moved to akrogon. `framework:verify:core` and `quality:maintainer` still execute it; dropping files without unwiring package.json breaks the gate.
- **P4** Collision check: open leaves are `hook-test-consolidation` and `skill-lane-rebuild`. Nothing proposed here touches hooks tests or skill lanes; F4 would touch `package.json` scripts, which neither open leaf owns, but confirm at intake time.

## 4. Proposed disposition

- **S1, S2, S3: drop all three.** Each named surface is gone (deleted file, rewritten index, deleted plan). No work survives from the reports themselves; nothing to split, no destination leaf needed.
- **F4 residue: new intake** under a separate chart (suggested territory: "retire or re-home `issues/.scripts` machinery still wired into `framework:verify:core`, `quality:maintainer`, `docs:audit-drift`, `docs:classify-merge`, plus `config.legacy.yaml` and the stale index bullet"). That chart decides keep-in-place vs migrate-to-akrogon vs delete; it is not a drop candidate and must not be folded into this one.
- Net chart outcome: close `legacy-lifecycle-residue` as all-drop, spawn one follow-up intake for the `.scripts` machinery question.
