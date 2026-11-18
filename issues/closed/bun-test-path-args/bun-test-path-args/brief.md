# Brief: bun-test-path-args

## What

The coverage check in `verify-aliases.test.ts` refuses a `bun test` argument under a dot-directory written without `./`, naming the script and the argument, instead of counting it as covered. Runnable instruction lines under `.claude/` that tell a session to run `bun test .claude/...` without `./` get `./`. These are the 4 `Run:` header comments in test files and the 2 `unit-outcome` fixture READMEs outside `recording/` folders. The 3 READMEs inside `recording/` folders and the 2 client-voice-spine `meta.json` `proof` fields stay as recorded. `.claude/skills/dev-cf-pages-deploy/kit/quickref.md:83` is owned by `client-skill-verify`. (A,B,C,D,E)

## Why

#669: Bun reads `bun test .claude/x.test.ts` as a name filter. Alone it exits 1 with a hint. In a mixed command (`bun test .hidden/a.test.ts vis/v.test.ts`) it skips the hidden file and exits 0. `normalizeTestArg` strips `./`, so the coverage check counts the bare form as covered. The one gate that owns "every listed test file runs" cannot see the failure.

## Done-criteria

1. Given a fixture manifest whose script runs `bun test .claude/x.test.ts vis/v.test.ts`, the coverage check fails naming that script and `.claude/x.test.ts`. With `./.claude/x.test.ts` it passes. The repo's own `package.json` still passes. Proof: `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` with the leaf's good case and broken case. (A,B,C,D)
2. Outside `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` (owned by `client-skill-verify`) and committed recording artifacts (files inside `recording/` or `recordings/` folders, and recording `meta.json` files), no line under `.claude/` tells a session to run `bun test .<dir>/...` without `./`. Proof: the leaf report's grep at its head, with each remaining match named as that file or a recording. (A,B,C,D,E)
