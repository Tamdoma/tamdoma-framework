# Implementer review B

Head: `d5f0d61912`. Draft paths below are relative to the named leaf.

**Client-skill-verify — No objection.**

**Verify-lane-limit**

- **R1 · brief.md:13,15.** “Non-zero” accepts a runner that replaces a lane’s exit 7 with 1. Cheap also does not execute either edited runner-test suite: `package.json:8,181–182` puts hook tests in core via hooks:selftest. Rewrite: one failing fixture lane exits 7, its peers finish, the runner names the lane and returns 7. For criterion 3 run the two affected suites against the alternate scheduling form, and check a loss of *previously covered work* against the pre-change base (`verify-aliases.test.ts:409–425,435–447`). Dropping an empty grouping alias is not by itself a loss.

**Hook-tests-typecheck**

- **R2 · design.md:21–22.** The base-preservation check does **not** automatically follow the removed script. `package.json:192` uses `tsc --noEmit -p tsconfig.hooks-tests-fixtures.json`. `verify-aliases.test.ts:275–282,294–318,439–443` recognizes deleted Bun/Node/Python entry files or explicit source arguments taken over by skills:typecheck, neither of which covers that command. Rewrite: own this part of verify-aliases and demonstrate, with AKROGON_BASE set to the pre-change revision, that replacing the focused project preserves compiler coverage of its five surviving roots without exempting a genuine loss.
- **R3 · brief.md:13–14.** The first glob includes deliberately excluded fixture data; the second is a subset of the first. Also the actual fixture call at `orchestrator-wrapper.test.ts:27–39` supplies a valid working_title, not an unknown key; line 93 exercises a different typed object. Rewrite: require discovery of hook tests and executable fixture scripts, absence of the named negative/data inputs, and a passing strict run. For the helper criterion, temporarily plant an undeclared site key in the real helper call and observe a diagnostic there, then restore the valid call. Do not infer rejection from a green compile.

**Blind-capture-consumer**

- **R4 · brief.md:16; design.md:10,24.** “Extracts nothing” can pass after deleting the caller's pre-existing file. The acceptance builder's error path currently empties the destination (`context-acceptance-consumer.ts:383–386`). Rewrite: a nonempty destination is refused by either builder before modifying its contents; the marker retains its original bytes and the acceptance lock is released. Keep partial-build cleanup limited to a destination the builder took ownership of.
- **R5 · brief.md:17; design.md:20,25.** The existing replay does not exercise the backlink capture helper: `backlink-audit-spine.test.ts:52–57,601` calls `fixtures/backlink-audit-spine/replay.ts:213`; the capture has a separate private `seedTechPack` at `scripts/capture-audit.ts:194–198,629`. A broken capture could still pass replay. Rewrite: demonstrate real pre-launch preparation on a filtered synthetic consumer, with its required staged inputs readable, and stop before model launch. Use existing replay for replay compatibility, not as evidence an unrelated capture function ran. Own the smallest offline preparation seam if none exists.

**Bun-test-exit-cleanup**

- **R6 · design.md:11,17.** Two owned paths do not exist. `git ls-files '*composition-page-map.test.ts' '*css-layer-imports.test.ts'` returns both under `.claude/skills/dev-build-astro/test/`, not hooks/tests. Correct both paths. The unchanged fixture-install module is under `.claude/skills/_shared/libraries/fixture-install/index.mjs`; not all callers run under plain Bun: `hooks/tests/csp-spine.test.ts:65–66` uses it with explicit afterAll disposal. Keep the module excluded for that reason.
- **R7 · brief.md:13–15.** “Every bun test file under .claude” is neither owned nor established by cheap. A source-order reading does not show teardown survived a setup exception. Rewrite: in a private TMPDIR verify that the three named suites release their own roots; in a disposable checkout inject a setup failure after the first route-fixture write and verify the owned fixture is gone when the failed process exits. Existing route cleanup is at `validate-handoff-schema.test.ts:2905–2907,3356,5447–5449`. Do not make suite-wide lifetime claims.

**Bun-test-path-args**

- **R8 · brief.md:13–14; design.md:7,11.** With no dependency on client-skill-verify, the leaf can land while `dev-cf-pages-deploy/kit/quickref.md:83` still has the exact bad command. Exempt that upstream-owned line in the criterion as well as the design. Correct surviving runnable instructions, including “Run:” examples in source comments (`check-unit-outcome-proof.test.ts:22`), without treating all other matches as recordings. Use the verify-aliases suite for the mixed-manifest proof; cheap alone does not run it (`package.json:8,181–182`).

**Declared-argv-refusal**

- **R9 · brief.md:14.** The existing all-case walk checks pins, not that every case replays (`recording-replay.test.ts:24–36`); cheap does not run test:recording-replay (`package.json:54,181–182`). Rewrite: use a one-off offline iteration over each committed pair, replay by name with its recorded argv and isolated output destinations, and compare against the recorded result, including recorded failures. `recording-replay.ts:143–173` writes file targets, so never direct this probe to a recorded host path. Use the focused suite for the synthetic drift and unrelated-case proofs. No new permanent declaration scanner.
