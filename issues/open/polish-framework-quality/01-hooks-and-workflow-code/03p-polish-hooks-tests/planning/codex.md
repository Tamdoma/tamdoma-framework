# Position

This leaf should be planned as a preservation-first test polish, not as a broad test-suite redesign. The planning brief's intent is sound: improve the shape of `.claude/hooks/tests/` while proving that every assertion, expected value, fixture expectation, and matched hook token remains byte-identical. That preservation rule is directly supported by the behavior-preserving protocol, which freezes test assertions and machine-parsed text during polish work. `.claude/docs/quality-standards.md`

The first implementation deliverable should be a generated baseline, not helper extraction. The live script surface is path-explicit: `hooks:selftest` currently chains 68 test file entries and `hooks:parity` runs one additional test file, so the implementation must derive its runnable inventory from `package.json` before touching tests. `package.json`

The brief's "87 test files" wording should be treated as an approximate scope label, not as the executable inventory. A live count found 86 direct `.ts` files under `.claude/hooks/tests/`, including helper, scan, and support files, while the runnable package scripts cover a smaller explicit set. The implementation plan should therefore define two inventories: package-script runnable tests and in-directory support files. `.claude/hooks/tests/`

The safest planning decision is to keep filenames stable by default. A file rename is allowed only when it materially improves clarity and is paired with the exact `package.json` script edit in the same implementation step, because the test runner does not discover files automatically. `package.json`

# Recommended Direction

Use a three-stage plan:

1. Build a baseline inventory before edits.
   - Generate a file-by-file assertion and expected-value inventory from the live tests.
   - Generate the package-script runnable inventory from `hooks:selftest` and `hooks:parity`.
   - Record support-only files separately from runnable files.
   - Treat the baseline as the parity oracle for the rest of the leaf.

2. Extract helpers only around proven duplication clusters.
   - Start with repeated local assertion helpers such as `assertEqual`, `assertTrue`, `assertFalse`, and `assertContains`.
   - Then handle repeated temporary-repo setup patterns, especially `fs.mkdtempSync`, `.spec` scaffolding, workspace state writers, and fixture file writers.
   - Prefer a small set of test-local helper modules under `.claude/hooks/tests/helpers/` over one giant utility module, because the current suite spans independent hook domains.
   - Keep helper APIs strict and boring: exported functions with explicit return types, no mode flags, no generic catch-all fixture builder. `.claude/docs/quality-standards.md`

3. Convert call sites mechanically and verify after each cluster.
   - Preserve every assertion call's expected value exactly.
   - Preserve every string that the tests match from hook output, validation messages, halt codes, schema keys, paths, and fixture expectations.
   - Rename test descriptions only when the existing name is opaque; do not rename files unless the value clearly beats the script churn.
   - Attach a short parity note per changed file naming the helper extraction and why the assertion set is unchanged.

# Risks

- Assertion drift is the primary risk. Even a prettier expected string, a changed message substring, or an extracted helper that normalizes values differently would violate the leaf's contract. `.claude/docs/quality-standards.md`
- Inventory drift is already visible. The brief says 87 test files, the live direct `.ts` file count is 86, and package scripts run 69 explicit entries across `hooks:selftest` and `hooks:parity`; implementation must baseline the current repo instead of trusting the prose count. `.claude/hooks/tests/`
- Over-centralizing helpers could make unrelated hook domains harder to read. The representative tests include small schema-validation files and much larger workspace-scoping fixtures, so helper boundaries should follow actual duplication clusters instead of one global "test utils" abstraction. `.claude/hooks/tests/test-blueprint-extension-points.ts`; `.claude/hooks/tests/test-workspace-state-scoping.ts`
- File renames are higher churn than ordinary test-name edits because the runner paths are explicit in `package.json`. `package.json`

# Simpler Alternative

Do a no-rename, no-new-directory polish pass that only normalizes repeated local assertion helpers inside each file family and improves opaque test names. This would reduce some copy-paste with less risk, but it would leave the larger temporary-workspace setup duplication in place.

# Checklist

- [ ] Before implementation, generate the package-script runnable inventory from `package.json`.
- [ ] Before implementation, generate the direct `.claude/hooks/tests/*.ts` support inventory and reconcile it with the runnable inventory.
- [ ] Before implementation, generate a file-by-file assertion and expected-value baseline.
- [ ] Identify duplication clusters by count, not taste: assertion helpers, temp-root setup, state/frontmatter writers, fixture tree builders, spawn helpers, and schema validation harnesses.
- [ ] Extract only cluster-backed helpers under `.claude/hooks/tests/helpers/`, with explicit types and single-purpose APIs.
- [ ] Convert call sites in small batches and keep diffs mechanical.
- [ ] Leave fixture corpora untouched.
- [ ] Keep filenames stable unless a rename has clear review value; if a file is renamed, update the package script path in the same change.
- [ ] After each batch, compare the assertion baseline and expected values against the pre-edit inventory.
- [ ] Run `bun run hooks:selftest`, `bun run hooks:parity`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- [ ] Record per-file parity notes and any deferred code-quality findings that would require changing behavior.

## Rebuttal Addendum

Claude's strongest contribution is the `harness/` observation: `.claude/hooks/tests/harness/` already exists, and extending that folder is a better host-codebase fit than introducing a parallel `.claude/hooks/tests/helpers/` root. The implementation synthesis should adopt that placement, with the important caveat that `harness/run-hook.ts` is currently parity-runner machinery, not a general-purpose unit-test harness, so any new modules should be narrow siblings such as assertion helpers, local test runner helpers, and state-fixture helpers rather than a broad shared utility layer. `.claude/hooks/tests/harness/run-hook.ts`

I would not adopt Claude's live inventory numbers as written. The current `package.json` script surface has 68 `hooks:selftest` entries, one `hooks:parity` entry, and four `hooks:test-git` entries outside the selftest chain; the tests folder currently has 125 files total, 87 recursive `.ts` files, and 86 direct `.ts` files. The synthesis should keep the plan's existing instruction to generate the live runnable/support/assertion inventories before editing instead of locking either consultant's prose count into the execution contract. `package.json`; `.claude/hooks/tests/`

I agree with Claude that the duplicated mini-harness pattern is a real cluster, but I would make output preservation the default. A shared `test()` helper should be written so call sites can preserve their current pass/fail text where practical, and any intentional stdout unification should require the negative grep Claude recommends plus an explicit parity note. This is a small extra constraint, and it fits the behavior-preserving protocol better than treating stdout churn as automatically harmless. `.claude/docs/quality-standards.md`

Claude's staged sequencing is better than my original broad three-stage wording. The synthesis should preserve the baseline-first requirement, then convert in small batches: assertion helpers first, mini-harness second, state/fixture scaffolds only after the lower-risk clusters prove green, and structural outliers last or deferred with a reason. That path captures Claude's concrete duplication evidence without letting the largest helper extraction become the first source of risk. `.claude/hooks/tests/test-handoff-schema-delta.ts`; `.claude/hooks/tests/test-phase-actor.ts`

Net recommendation for synthesis: update the plan to use `.claude/hooks/tests/harness/` as the helper home, correct the live inventory wording to "generated at implementation start," require stdout-output preservation or explicitly justified parity notes, and keep filename renames as opt-in churn only.

### Rebuttal Of Claude's Rebuttal

Claude's second addendum mostly narrows the debate rather than reopening it. The runnable inventory count is now settled: the implementation contract should generate package-script, support-file, and assertion inventories from the live repo before editing, with no static prose count treated as authoritative. `package.json`; `.claude/hooks/tests/`

The helper-location dispute is also settled from my side. My original `helpers/` placement should not survive synthesis because `.claude/hooks/tests/harness/` is the existing shared-helper primitive and `.claude/hooks/tests/helpers/` does not exist. The guardrail is not "avoid `harness/`"; it is "avoid turning `harness/` into a catch-all." The synthesis should name focused modules under `harness/`, keep `run-hook.ts` and parity machinery minimally touched, and reject generic fixture builders. `.claude/hooks/tests/harness/run-hook.ts`

Claude's mini-harness critique is fair against my independent position but stale against my first rebuttal. I already accepted the mini-harness as the second conversion cluster after assertion helpers, with state and fixture scaffolds later. The deeper point worth keeping is sequencing: assertion helpers first, mini-harness second, state fixtures third, and risk files last or deferred. `.claude/hooks/tests/test-handoff-schema-delta.ts`; `.claude/hooks/tests/test-phase-actor.ts`

I still would not phrase a shared `test()` as necessarily requiring stdout unification. The conservative synthesis should require one of two explicit outcomes: either preserve each file family's current pass/fail output while adopting shared mechanics, or prove with a repo-wide negative grep that nothing consumes test stdout and record any unification as an intentional parity note. That keeps observable output churn visible instead of incidental. `.claude/docs/quality-standards.md`; `package.json`

I agree with risk-file sequencing, but not with a blanket requirement for new constraint comments in the test files. The plan should list module-scope `process.chdir`, `require.cache` deletion, live-tree writes, and parity-lane machinery as last-touch surfaces with parity notes and deferred findings. Add code comments only where the local code would otherwise be misleading after extraction. `.claude/hooks/tests/harness/run-hook.ts`

Net deeper-debate position: Claude has the better host-placement argument, Codex has the stricter stdout-preservation framing, and both sides now converge on baseline-first staged conversion. I see no remaining planning fork that needs another rebuttal loop before synthesis.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Codex independent planning position written from `planning/plan.md`, configured grounding docs, `package.json`, and representative live hook tests; peer consultant file was not read.
- Codex rebuttal addendum written against Claude's independent planning position only; Claude rebuttal addendum was not read.
- Codex deeper planning rebuttal written against Claude's rebuttal addendum by explicit operator request.
