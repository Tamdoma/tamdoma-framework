# Slot B position: size-fixture-boundary

## Recommendation

D1. Keep the locked architecture: a fixed fixture parent/worker under `.claude/hooks/tests/fixtures/size-fit-worker/`, installed into an actual copy of `.claude/` in a unique OS temp root. Exercise copied production modules and CLIs without changing production code or real skills. Move only the size-dependent slot case, page-equality case and stable-order repair case to this fixture. Keep the real-worker pool cases and other refusal coverage.

D2. Size the rendered fixture, not the source file. Use short plain padding lines with literal, checked lengths and a declared size contract. Include a fixed parent context and fixed worker body around ten ordered inject lines. Do not import write-content, write libraries or write principles. Use a registered prefix such as `test-size-fit-worker`; install fixed fixture principles into the copy's `principles-test.md` for this isolated environment so even automatic principle loading cannot change its size. Real-worker cases continue against the original root.

D3. Keep the existing acceptance assertions and add boundary premises: worker context fits ten pages while the slot render exceeds ten, both equality batches need two pages, and repair prefixes of three fit while four do not. Choose literal padding once with the real pager and meaningful margins. Do not dynamically resize padding until current production behavior passes, and do not derive expected splits from the partitioner under test.

## Read first

- Authoritative leaf `brief.md` and `design.md`, especially the K3 exception to the false-pass proof and runtime-root decision.
- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`, `.claude/hooks/README.md`, `package.json`, `bunfig.toml`.
- `learnings/LESSONS.md`: the Bun `./` test-path lesson and the Git parent-discovery lesson apply to proof commands and temp-root isolation.
- `.claude/hooks/tests/slot-render-fit.test.ts`, `.claude/hooks/tests/batch-size-fit.test.ts`, `.claude/hooks/tests/context-paging-walk.test.ts:293`.
- `.claude/skills/_shared/scripts/context-build.ts`, `context-pages.ts`, `batch-size-fit.ts`, `batch-lane.ts`, `check-batch-reads.ts`.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`, `normalize.ts`, `hook-state.ts`, `paths.ts`, `skill-registry.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts`, `.claude/skills/_shared/constants/batch-slot-pool.json`.

## Concrete changes

A1. Add fixture files and a small shared setup helper inside the owned fixture tree. Copy `.claude/` without following links back to the checkout or copying secret environment files. Initialize the temp root with `git init --quiet`: `batch-lane.ts:45` obtains REPO through `git rev-parse`, independently of context-build's module-relative root. Provide dependency resolution through the checkout's installed node_modules. No install, commit or remote is needed. Set child cwd and CLAUDE_PROJECT_DIR to the copy and TAMDOMA_TEST_SPEC_ROOT to its private spec directory. Remove the temp root after use.

A2. Give the fixture worker genuine batch frontmatter, parent mapping, unit/repair subroutines, read keys, log output type, handoff argument kind, ten page lines and model/effort pins matching an existing slot-pool group. Keep all size-bearing content within the fixture. Calibrate the fixed context and wrapper against PAGE_SIZE=28000, PAGE_USABLE=27871 and PAGE_COUNT=10. Keep padding lines below PAGE_USABLE.

A3. Run the slot scenario through copied builder, normalize, rule and dispatch-state modules in the same isolated environment, preferably a child process. Copying just the builder would leave the original validator anchored to the original skill tree. Preserve the claimed-slot identity assertion and require the specific context-over-limit block, rather than any block. Keep an explicit failure if the handoff search never reaches the boundary.

A4. Route only the equality and stable-order repair scenarios through copied batch-lane and inject-context. Retain both emitted handoffs, all ten page reads, fingerprints, body reassembly and independent fit-page comparison. Assert exact unit sequences r1,r2,r3 then r4,r5 with units_per_batch=8 so size, rather than the count cap, causes the split. Keep the twelve real-worker pool cases and context-paging-walk unchanged.

No agent or human documentation is affected. Fixture size requirements belong beside the fixture and its assertions. The leaf report records proof results.

## Acceptance evidence

F1. Baseline observed in this checkout: `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts` passed 24 tests with 133 expect calls in 2.22 seconds. Preserve at least these test and assertion totals, including new fixture cases, and record before/after totals.

F2. Criterion 1 needs two disposable copies with identical shortened production text and identical real runtime code: one using baseline tests, one using repaired tests. Preserve valid frontmatter and ordered inject lines while shortening the worker body, and shorten rendered parent/library/principle prose as necessary to expose the old page and repair dependencies. Record exact paths, scratch transforms and which original assertions fail. A missing-file, malformed frontmatter or unmapped-subroutine error is not evidence. Run the repaired files against the same shortened text and require success. Never save these edits in the checkout. The design names four rewrite surfaces, so this proof may include their shorter prose rather than pretending the worker body alone controls all context size.

F3. Criterion 2: run repaired files on current valid code, then independently mutate copied production code. Disable checkFit's context-over-limit branch to make the slot block assertion fail. Change fit's reported page count to an incorrect value to make equality fail. Force repair to cut after two items to make the independent 3+2 order assertions fail. Run each targeted case once, record the exact mutation and assertion failure, discard each mutation and rerun valid tests. Do not raise PAGE_COUNT globally because the test imports it and may adapt to the mutation.

F4. Run unchanged `context-paging-walk.test.ts` to preserve real write-batch fit coverage. Run configured `bun run hooks:parity`, `bun run contracts:verify`, and `bun run hooks:selftest`. The targeted runs and scratch probes should take seconds, full selftest minutes. Rerun targeted tests after fixture/setup edits, scratch proof after changing the final assertions or size, and configured checks after final edits. No extra whole-framework or merge-check requirement is introduced.

## Risks and simpler alternative

R1. Root mismatch can skip dispatch-time fit because validate-handoff-schema checks buildSeesProjectDir and skillBuildable. A copied rule with aligned environment and a specific refusal assertion prevents a silent pass.

R2. Fixed fixture size can still accidentally depend on automatic principles or inherited real libraries. Fix every rendered source in the isolated fixture environment and assert actual page-boundary premises. Keep real-worker coverage in its existing environment.

R3. The old slot test searches up to 2000 handoffs and depends on a gap between worker context and wrapper. Its shorter-text counterexample may take longer than a normal test. Record the actual failure, not a timeout, and allow sufficient time for this scratch-only proof.

The simpler alternative is increasing filler in the existing write-batch tests. Reject it because later valid text rewrites can still change the slot gap and repair boundary. A production root parameter would simplify setup but violates the locked no-production-change architecture.

Open limitation: exact fixture padding sizes and scratch shorter-text transforms require implementation-time measurements. The fixture proves size enforcement, paging agreement and stable repair splitting. It does not establish semantic quality of rewritten skill prose.
