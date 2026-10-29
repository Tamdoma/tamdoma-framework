# Leaf draft review C: checker-false-reports

Disagreements only, reviewed as implementer. Evidence checked 2026-10-28 on HEAD `867f672f9`; tiers as in map-C (T1 ran code, T2 read code, T3 field report in INTAKE, 2026-10-27). No criterion in any brief names a test file, assertion, or count.

## forks/checker-rules.md (Taken)

None. Every pick matches the evidence and the B/C final positions, including Q5 extending the stage gate to scalar `tsType` (same mechanism: a ref resolves to a string, so a ref bound to a number or boolean prop misfits today under the `tsType` branch of `propsMisfit`; T2, candidate-binding.js).

## binding-checks

### brief.md

One taken sub-decision has no criterion. Taken Q5 gates three shape judgments to literal bindings: object shape, array `itemFields`, and scalar `tsType`. The brief's What and criteria 4-5 cover only object shape and `itemFields`; nothing proves a ref bound to a `number`/`boolean` prop passes, or that a literal of the wrong scalar type still misfits at composition. An implementer can pass all five criteria while leaving ref-to-number misfitting, against Taken. Add that case to criteria 4 and 5 (or drop `tsType` from Taken explicitly; keeping it is the consistent pick).

### design.md

None.

### readiness.yaml

None.

## link-paragraph-coverage

### brief.md

None.

### design.md

None. The two open-for-plan items (placement, pair-to-unit tying) are sanctioned by Taken Q2 and bounded by the stated rule: same source, label, and href, leftover text holding no letters or digits.

### readiness.yaml

None.

## architecture-gate

### brief.md

One reported consumer form has no criterion, and one term is left to guess. Criteria 3-4 cover only the map-prose branch ("The same passes when the classes sit in `class:list`"). The reporter's blocked components also included the legacy form: a `contentAreaClasses*` identifier inside `class:list`, which they had to move into a template `class={...}` (T3, INTAKE #453), and `class:list={[contentAreaClasses]}` fails check 12 today (T1, map-C probe). Taken Q4 says class strings in `class:list` count like `class=`; the reporter's legacy form carries an identifier in `class:list`, not a string literal. If the implementation only collects string literals from `class:list`, every criterion can pass while the reporter's original components still fail in the legacy branch. The brief needs a criterion for the legacy branch in `class:list`, and the design needs to say whether identifiers in `class:list` count the same as in `class=` (for map-prose variable binding as well as legacy `contentAreaClasses*`).

### design.md

Two small items:

1. The standing-design bullet says criteria 1, 3, and 4 are shown red on the base. Half of criterion 4 is already green on the base: with prose classes before the `>` class (`class="prose prose-lg [&>p]:mt-2"`), check 12 passes today in map-parity mode (T1, map-C probe round). That sub-case is a keep-green case; the red half is prose classes after a `>` class. The implementer should not be sent to make the before-form red.
2. Owned surfaces omit `scan-helpers.js`, where `normalizeComponentPath` lives. The `src/components/` prefix strip naturally lands there or in `findComponentMapEntryForFile`. Its only consumer is rendering-checks.js:290-292 (T2 grep today), so either place is safe, but the leaf boundary should name one instead of leaving the implementer to guess whether scan-helpers.js is owned.

### readiness.yaml

None.

## analytics-sink-skip

### brief.md

None.

### design.md

The named proof home cannot prove two criterion clauses as written, and the alternative is left as a guess. The render-coverage fixture runner's `ExpectedFixture` asserts `skipped_files` as a count and a halt as `halt_code` only (verify-fixtures.ts, `ExpectedFixture` and `expectedMismatch`; T2 today). It cannot prove criterion 1's "skipped with an analytics reason" or criterion 2's "halts ... naming that file", and criterion 4's home is given as "a bun test ... or the same runner", which the runner also cannot do alone. The implementer is left choosing between extending the runner's expected-matching (machinery under the standing design, which the design's "No new script" line does not settle) and moving the reason and halt-message assertions into the direct bun test. Pin it in the design: runner fixtures carry status, halt code, and skipped count; the direct `extractDataFiles`/`pairDataFilesToRoutes` test already allowed for criterion 4 carries the reason, the named file, and the schema agreement.

### readiness.yaml

None.
