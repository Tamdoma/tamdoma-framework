# Slot B position: spec-mutation-anchors

## Recommendation

D1. Add the two preconditions directly to each existing wording test: the literal anchor occurs exactly once, then the replacement produces text different from the original. Only after those assertions run should the existing checker assertion execute. Keep both tests and their current replacement strings.

D2. Change only `.claude/skills/test-verify/test/spec-contracts.test.ts`. Preserve all other mutations, spec markdown, checker code, test registration and documentation. No model, external service or credential is needed.

D3. Prove effectiveness with the locked four-part scripted proof on temporary copies. Missing anchors must fail the test setup, not become a new prose requirement in `verify-spec-contracts.ts`. This repair still reads both anchors, so neither anchor is released from protection by this leaf.

## Read first

- Authoritative leaf `brief.md` and `design.md`.
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/README.md`.
- `learnings/LESSONS.md`: the explicit `./` Bun test path lesson and the missing guard evidence lesson are relevant mechanisms.
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- `.claude/skills/test-verify/test/spec-contracts.test.ts`.
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts`.
- `.claude/skills/test-verify/subroutines/verify/report-coverage.md` and `invariant-adherence.md`.
- `package.json` for existing test entry points.

## Live evidence

F1. Each anchor occurs once: `both sections 3 and 4 carry` in report-coverage and `must hard-fail` in invariant-adherence. Neither phrase is consulted by its checker. The report checker reads fixed references, while the invariant checker reads recipe kinds and fixed references.

F2. An in-memory `bun -` probe replaced the report phrase with `sections 3 and 4 each carry` and the invariant phrase with `must stop with failure`. For both, the existing test's subsequent replacement changed nothing and its actual checker still returned `[]`. This reproduces the false-pass mechanism without editing either real spec.

F3. `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` passed with 17 tests and 19 executed assertions. Source counts also show 17 `test(` calls and 19 `expect(` calls. The worktree was clean during inspection. `test:meta-content-coverage` already runs the entire test-verify test directory, so no wiring change is needed.

## Concrete change

Each affected test binds typed `original` and `anchor` strings. Assert `original.split(anchor).length - 1` equals `1`, with a diagnostic naming the anchor and the expected count. Keep literal string replacement, bind the resulting `reworded: string`, and assert `reworded` is not equal to `original`. Retain the existing final `toEqual([])` assertion against the real checker and real hook source where applicable.

The count assertion precedes replacement. The changed-text assertion precedes the checker. Counting literal occurrences avoids regex escaping and makes duplicate anchors fail instead of silently mutating only the first occurrence. Two additional assertions per test yield 23 executed assertions across the existing 17 tests on valid text.

## Acceptance evidence

Use a disposable proof script and scratch directory, then remove both. Record its exact command and output in the implementation report. Run actual old and candidate test source, rather than a separately implemented imitation of the guard.

1. Old false pass: save the original test source before editing. Copy the two real specs into scratch and reword each anchor independently with the F2 counterexample. Execute the corresponding old wording test against that copied spec. Require zero exit status, and separately prove its old replacement was a no-op. Both cases must be demonstrated.
2. New rejection: run each candidate wording test against the same counterexample. Require nonzero exit status and a diagnostic identifying its missing anchor. Also run a copied spec with the anchor duplicated and require the exact-count assertion to reject it. Do not pin the entire Bun diagnostic wording.
3. Valid text: run `bun test ./.claude/skills/test-verify/test/` against today's untouched specs. Both wording mutations must reach their checker assertions and pass. Rerun whenever either test, its helper if chosen, its checker or its source spec changes.
4. Counts preserved: compare old and candidate source test/assertion counts and the valid run's executed counts. Require at least 17 tests and 19 assertions in this file, with the proposed inline implementation expected to execute 23 assertions. Confirm both original checker assertions remain present.

Temporary test copies can use absolute module imports back to the worktree and redirect only `readSpec` to scratch. Keep cwd at the worktree so the checker corpus, emitter and hook reads use their real resources. Never rewrite the real specs to produce a counterexample. The proof should assert setup changed its scratch spec before relying on a negative exit, so import or fixture setup failures cannot masquerade as missing-anchor evidence.

Run configured blocking checks after implementation: `bun run hooks:parity` and `bun run contracts:verify`. Each proof/check should take seconds. No additional full-suite or merge-check requirement is proposed.

## Risks and simpler alternative

The main risk is counting a setup/import error as the new rejection. Require the named anchor-count failure from the actual candidate test and a successful valid-text run using the same scratch execution setup.

The remaining limitation is deliberate: these tests still depend on two prose anchors and will fail when those anchors are rewritten. This leaf makes that dependency visible. Releasing an anchor requires a later change that stops reading it.

A shared typed `replaceAnchor(text, anchor, replacement, expectedCount): string` helper is allowed by the design and would centralize both assertions. Inline assertions are simpler for two tests and keep failure context beside each mutation. Do not add a helper export, a new module, checks for other mutations or permanent proof tooling.

No agent or human documentation is affected. One implementation unit owns the single test file, with no shared live test resource or execution dependency. The repair must land before the rewrite of the skills containing its anchors, as the locked design requires.
