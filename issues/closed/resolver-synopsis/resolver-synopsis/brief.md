# Brief: resolver-synopsis

## What

The handoff resolver's command synopsis appears once, in `.claude/workflow/orchestrator/handoff-drafting.md` `## Resolver Command`, and names `<json-file>` for each flag the resolver reads as a file. `invoke-contract.md` Step 2 and `input-resolution.md` replace their copy with a pointer to that section. In `handoff-resolver.test.ts`, the test "resolver documented command surfaces expose project interpolation flag" loses its loop over the three runbooks and keeps its no-argument CLI check (non-zero exit, empty stdout, usage on stderr) under a name that says what it checks. (A,B,C,D,E)

## Why

#653: three identical synopses show `<json>`; the resolver reads those flags as file paths, so a model that passes inline JSON gets ENOENT. A test pins a literal flag in all three runbooks, so every flag change edits three docs and the test. The no-argument check is a behaviour check of the code and stays.

## Done-criteria

1. The one drafting synopsis names `<json-file>` for each flag the resolver reads as a file, and following it with an overlay file produces a draft holding that file's input. Proof: the leaf report runs the documented command form with `--overlay <file>` on its head and shows exit 0 with the file's input in the draft; the reviewing seat compares the section with the resolver's file reads and confirms it is the only full flag synopsis in `.claude/workflow/orchestrator/` (the worked example in `parallel.md` stays). (A,B,C,D)
2. The resolver run with no arguments still exits non-zero with empty stdout and prints its usage on stderr. Proof: `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` passes on the leaf's head. (B,C,D,E)
