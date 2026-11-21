# Final-shape check D: extraction-lane contracts round 1

Slot D, 2026-11-20, main ba779b2228. Only lines where a fact makes the shape wrong, unbuildable or in conflict with a signpost. Paths are under `.claude/`. Everything not listed checked out.

## Picks

### K1. Pick 3 `path-like-copy`: one regex for both classifiers adds a finding neither repo emits

- Fact: the two classifiers do not share a rule today, and Buffalo did not give them one.
  - `skills/design-create-compositions/scripts/lib/candidate-binding.js` `looksLikeRef`: main tests `startsWith('/')`, `'.'`, `'#'`. Buffalo uses `/^(\/|\.\.?\/|#)/`.
  - `skills/dev-build-astro/scripts/check-extracted-entries.js` `checkLeafTargets`: main sets `pathLike` from `/^\//` or `/^\./`. Buffalo uses `/^\.?\.?\//`. No `#` in either.
- In `checkLeafTargets`, `pathLike` sends an asset-role leaf (slot, source) to `leafMediaResolves`, which returns false for any value not under `/.spec/` or `/public/`.
- Consequence if built as written: a `#`-leading value on an asset-role leaf becomes `unresolved-ref`. Main and Buffalo both pass it. The leaf would add a false finding while removing one.
- Buildable form: `looksLikeRef` takes `/^(\/|\.\.?\/|#)/`, `checkLeafTargets` takes `/^\.?\.?\//`.

### K2. Pick 2: the H1/H2 obligation must be worded as a condition of the exemption

- Fact: in Buffalo the heading test exists only inside the post-filter on `blank-shown` findings in `check-extracted-entries.js` `main()`. A failed heading test surfaces as the unexempted `blank-shown items` finding (fixture `ref-prose-member`, run `page-blank-heading.json`).
- The shape says the entry checker "keeps #749.1's obligation that the writer's H1/H2 text appears in an entry prop". Read alone, that is a standing check on every section.
- Consequence if built as a standing check: a new finding class on sections with no blank shown prop (4a: no new gate). The live-check replays on recorded output expect exit 0 and empty stdout (`hooks/tests/writer-proof.test.ts`, `hooks/tests/composition-spine.test.ts`), so they are the first thing at risk.

### K3. Pick 5: the fixture list lost "layout with an extra section import"

- Fact: the merged map had it. The shape's list does not. Main has `break: extra section component imported in a page is a named finding` in `skills/dev-build-astro/test/composition-page-map.test.ts`.
- Consequence if built as written: an extra map-section import inside a section-owning layout has no stated right answer. The same import fails in a page and can pass in a layout, which is where the ecommerce shape keeps its imports.

### K4. Pick 6 `checker-command`: one of the two open options is not buildable beside pick 7

- Fact: `hooks/validation/validate-spec-path.ts` allows only `_content-batch-assignments[.candidate].yaml` and `manifest.yaml` in `.spec/workspaces/[workspace]/context/[category]/[project]/`. `workflow/scripts/advance-phase.ts` `checkManifestRule` admits one `inputs.manifest_path`.
- Consequence: "one invocation per cohort over a cohort manifest prep publishes" needs a second manifest file name in the context dir, a path-hook change and more than one admitted manifest. That is new mechanism, and it edits what pick 7's leaf produces.
- The other option stays inside the checker. Leaving both open in one leaf contract means two different outcomes in one leaf (5a).

### K5. Pick 7: the offer-scoping fixture is not in the list of files to align

- Fact: `skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` `runChain` plants the extraction manifest itself: `plant(scoped ? ctxDir : projectRoot, 'manifest.yaml', ...)`. Its plain-run file list asserts `manifest.yaml` at the project root.
- Consequence if built as written: the fixture does not run prep, so it stays green while asserting a location the framework no longer writes. The planted manifest also has no top-level `output_dir`, on both branches.

## Recordings table

### R1. gate-route-binding build-verify: `loader-props-forms` is a wrong edge, and the row fails the table's own rule

- Prompt: the transcript's subroutine headings are `phases/build-verify` and `phases/post-build-gate` only. `phases/component-build` is absent, so pick 3's Step 2 text never reaches this session.
- Code: only `check-extracted-entries.js`, `check-candidate-bindings.js` and `candidate-binding.js` import `component-loader`. `check-extracted-entries` has 0 matches in this transcript, so the session ran no loader-backed command.
- Replay: `hooks/tests/gate-route-binding-replay.test.ts` asserts which gate scripts the child ran and in what order, against `verification-gates.json` and the route list. `kit/contracts.md` names no `verify-*.js` or `check-*.js` script (grep, 0 matches).
- Consequence: by the stated rule (replay asserts model output that a changed text instructs) this row is "no" for this chart's texts, the same class as context-delivery. As written, the held draft waits on three leaves whose output it does not consume (5a). `loader-props-forms` is wrong under either reading.

### R2. Grant line: the bound does not fit recorders that capture one stage per invocation

- composition-spine: `hooks/tests/fixtures/composition-spine/scripts/capture.ts` takes `--stage 6` or `--stage 10`, one session each. Stage 10 refuses without stage-6 output (`fail('stage-6 output missing; run --stage 6 first')`). A clean pass is already 2 invocations.
- schema-spine: `capture.ts --stage worker` is 1 session. `--stage all` is 4 and re-captures the producers.
- writer-proof: `capture-writer-proof.ts --extract`, 1 session. gate-route-binding: `record-build-verify.ts`, no flags, 1 session.
- Consequence: "at most 2 recorder invocations" gives composition-spine no retry. One failed session returns the leaf to the operator. For schema-spine the grant must name `--stage worker`, or one invocation spends 4 sessions.
- Buildable form: state the bound per family as stages times 2 attempts, in sessions, and name the exact command.

### R3. composition-spine re-record: two more tests read the recorded data

- Fact: `hooks/tests/extracted-entries-regressions.test.ts` mutates copies of the stage-6 output. `hooks/tests/conditional-consumer-ts-binding.test.ts` reads stage-10 input page-data. `composition-spine.test.ts` requires stage-10 `inputs/page-data` to deep-equal the stage-6 output.
- Consequence: "commit only a verified set" must cover those three files. A new stage-6 capture can break the mutation tests with no recorder error.

## Checked and found consistent

- Pick 3 `loader-props-forms`: no component under `hooks/tests/fixtures` or `skills/dev-build-astro/test` uses an unreadable Props form (grep on single-line forms). The live-check replays on old recordings stay green, so the leaf is not deadlocked with the re-record it blocks.
- Pick 6 `--asset-root <output_path>`: `leafMediaResolves` maps `/media/x` to `/public/media/x` under the asset root, which is the public root.
- Pick 6 `producer-defect-stop`: `skills/_shared/common-boilerplate.md` HALT Protocol covers both branches (repair when four conditions hold, HALT naming the producer when the repair would void a closed phase).
- Rows internal-gate-function, writer-proof, composition-spine, schema-spine, context-delivery, unit-outcome and the design families match their replay tests.

## Summary

1. K1: split the two regexes, or `#` values on asset leaves start failing.
2. K4: pick the checker-resolves option now. The cohort-manifest option collides with the path hook and pick 7.
3. R1: drop `loader-props-forms` from gate-route-binding. By the table's rule the whole row is "no".
4. R2: state grant bounds per family in sessions. Two invocations is zero retries for composition-spine.
5. K2, K3, K5, R3: wording and file-list gaps with a concrete failure each.
