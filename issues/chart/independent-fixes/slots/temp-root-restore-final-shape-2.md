# Proposed final shape, check 2: temp-root-restore (#705)

Base: temp-root-restore-final-shape.md. Corrections from the first final check, marked [c2]; every other item stands.

- [c2] Item 1: the per-case `beforeEach`/`afterEach` pair registers inside the preload's existing `bun:test` mode guard (the try/catch around `afterAll`), so plain `bun --preload` processes keep working (C, D). It also saves and puts back the repo-root override set by `setRepoRootOverride` (`repo-paths/index.ts`), the one process-wide root that is not env (B X3); if repo-paths has no reader for the override, the leaf adds one beside the setter.
- [c2] Items 1 and 2 depend on each other: owner-checked cleanup without a stack is safe only because the preload resets env before the next case (B).
- [c2] Item 4: the snapshot core takes the spec root; the env caller passes `rootSpecDir()`, so `TAMDOMA_TEST_SPEC_ROOT` stays honoured; the discard fixture passes `join(project.root, '.spec')` (D D2).
- [c2] Item 7: the timing-out pair lives in a fixture file no suite glob discovers, run by a child `bun test` with its own short `--timeout`; the parent case asserts the child reported case 1 as timed out and case 2 as passed (B, C, D). The preload proof runs under `--isolate`, the flag the suites use (B X4).
- [c2] Done-criterion: the whole `framework:verify` passes, because the preload hook runs after every case in every test file, and about 105 files set these values themselves (B X2).
