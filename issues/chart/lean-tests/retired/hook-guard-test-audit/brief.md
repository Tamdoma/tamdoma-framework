# Brief: hook-guard-test-audit

## What

Give every test case in this leaf's list (77 files, 16162 lines) a verdict with a reason code, delete what the verdicts and guards allow, and judge the leaf's custom runner commands and fixtures the same way (cut-rule 1a step 2, 3a; wiring 2a; fixtures 2a; flaky 1a). Also: `unit-verdict-blocks.test.ts` (8 rescues, otherwise walk-control) gets one recorded cause fix only, never a delete verdict; the four scans (`skills:scan`, `sections:scan`, mojibake, context loading) are objective checks and stay, and the `skills:scan` double run (second run in `scan-skill-shape.test.ts`) is judged here with both kept. Assigned shared fixture folders: `.claude/hooks/tests/fixtures/context-delivery/`, `video-intake/`. Consumes: from `scripted-class-cut` the tree without class files; from `verify-pin-unlock` the on-demand list that lets a runner line go while its file stays.

## Why

Cut-rule 1a step 2 with the operator's words "focus on removing garbage": every mixed file is audited by area; whole test cases are judged (3a); rescued tests come first (flaky 1a).

## Done-criteria

- A1 · Every test case on this leaf's list has a recorded verdict with a reason code (duplicate of a named test; a kept end-to-end test catches the same defect; all asserts are text checks on framework files; tests a deleted part; cannot fail; keep, naming the outcome it guards) and one line of reason, recorded in the implementation report by the worker who read the file, its history row and any plant output.
- A2 · Every delete claimed as a duplicate or as caught by a kept test, and every delete touching login and access, money and spend, data loss or an outside service, has a plant record: the planted defect in a scratch worktree, the deleted test red under it, the named catcher red under it.
- A3 · A second agent's objection to each delete, and to each all-keep batch, is recorded with its answer.
- A4 · Protected files are never deleted and keep every case: files flagged C below, kept spines, walk-control replays and tests, step-bench files (`.claude/workflow/scripts/lib/session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts` and the inputs they read), the renderer sweep files. They stay byte-unchanged except a recorded A5 cause fix.
- A5 · Each file flagged R below is handled first: deleted under A2 (never when also protected), or its cause named and fixed in the owning test, helper or product source, with the failure shown under the forced cause and gone after.
- A6 · Each custom runner command this leaf owns has a recorded verdict under the same codes; survivors stay as written. Fixtures no surviving test reads are gone, shown by a deletion run over every tracked test that reads the folder. A file a surviving test still reads is trimmed only with the reading cases' output and `expect` counts unchanged before and after, recorded. No owned or assigned test-data file exceeds 512 KB, except files reported under the shared fixture rule.
- A7 · The leaf reports its yield after its first batch (rescued, then often-changed never-red files): files and cases deleted, kept, fixed.
- A8 · Each deleted or modified test file has one `Test-Change` line, written by script, citing its verdict.
