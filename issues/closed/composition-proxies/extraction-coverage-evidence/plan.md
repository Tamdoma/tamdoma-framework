# Plan: extraction-coverage-evidence

Slot A synthesis. Worktree: `/home/ivan/.akrogon/worktrees/framework/extraction-coverage-evidence` (`.claude/` lives there; `skills/` inside test files means `.claude/skills/`).

## Read-first

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — shared checker: `PROVIDER_MARKERS`, `ACTION_PROP`, `always`/`looksLikeRef` literal loop (~:790-830), `broken-relation`/`suffixOf`/`pairedImageUnits` (~:690-800), `unbound-unit` emit (~:1032-1055).
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — prints every finding, exits 1 on any.
- `.claude/skills/design-create-compositions/scripts/lib/action-check.js` — twin literal copy; `UNVERIFIED delivery-unverified`; provenance on `(route, action)`.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `synthesize` builds a synthetic `binding` per data entry (~:318-334, :544-555), `leafRoleOf`/`ACTION_LEAF` (~:269, :596), `report()` (:743, :1032), `checkBinding` calls (:964, :1017).
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — Step 4 runs the check, saves `_approved/` "after the final files pass with zero findings".
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 12/13 rule lists, "Any finding -> HALT".
- `.claude/skills/design-create-compositions/kit/contracts.md` and `subroutines/build/page-composition.md` — binding record contract and composer instructions (B F1).
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` + `test/check-extracted-entries/*/fixture.json` — extraction fixture suite.
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` + `action-check-fixtures/cases/*/case.json` — action fixture suite.
- `.claude/hooks/tests/composition-spine.test.ts` — direct `checkBinding` tests + CLI replays; `extracted-entries-regressions.test.ts`, `joint-step-order.test.ts`, `landing-label-coverage.test.ts`.
- `learnings/LESSONS.md` applied: leaf artifacts live in the registered checkout's `issues/` tree, never the worktree (2026-09-13); a criterion names no repo-wide check that is red at baseline (2026-09-13), so proofs name file/suite commands.

## Decisions

- **D1 — literals are checked by value shape, never by prop name.** In `candidate-binding.js`'s literal loop drop `ACTION_PROP.test(prop)` from `always`; an action/submit literal checks only when `looksLikeRef(value)` — a `/`, `#`, scheme or asset filename — so `shopify-cart-add` stays silent. A `placeholder` verdict fires on any literal regardless of shape (`todo`, `tbd` keep failing on `action` — `action-function-regressions.test.ts` pins this), keeping the protected blank/placeholder class. The `submitBound`/`PROVIDER_MARKERS` exemption inside the literal loop is now unreachable dead code and is removed (provider markers no longer match `looksLikeRef`); delivery proof stays with `action-check.js`'s `form-provenance`/`delivery-unverified` on the real `(route, action)` pair. `check-extracted-entries.js`'s `ACTION_LEAF`/`leafRoleOf` name-to-role map is removed: `action` values take the same value-shape path. `action-check.js` gets the same literal-shape rule for its own copy. Rejected: expanding `PROVIDER_MARKERS` with `shopify-cart-add` etc. (map-merged: "marker expansion restocks the class per provider").
- **D2 — `unbound-unit` demotes to `EVIDENCE` at both CLIs.** `checkBinding` keeps emitting the rule (library consumers can still read it); each caller partitions: findings with `rule === 'unbound-unit'` print as `EVIDENCE <page> <consumerId> unbound-unit <target> <producer>` and never count toward the exit code. Same line format as findings so one parser reads both. In `check-extracted-entries.js` this applies at `report()` — every `unbound-unit` site (:743 gap report, :1032 synthesized report, findings relayed from `checkBinding` at :964/:1017). Rejected: deleting the rule (the model needs the printed evidence to decide); thresholding it (no source for any number).
- **D3 — `broken-relation` keeps only what a contract requires: the unclaimed-end arm (`fromBound !== toBound`) and in-prop document order (`docIndex` walk).** Removed arms: the `price-of` numeric-suffix pairing, the unnumbered-step-props ban, the `suffixedSteps` cross-prop order walk, and the `pairedImageUnits`/caption suffix pairing (multi-image-prop case). `suffixOf` is deleted once its last caller goes; `CAPTION_PROP` stays only if it still gates `captionProps` after the pairing removal — otherwise it goes too. Rejected (V11 P18): keeping suffix pairing (no source) and demoting `broken-relation` itself (unclaimed ends protect references).
- **D4 — outside-source declaration: `binding.outside`, object map `{ <prop>: "<producer-name>" }`.** Lives on the section's `binding` record beside `shown`; the composer writes it for props a step outside the writer file fills (B F1, instruction in `page-composition.md`; contract in `kit/contracts.md`). `checkBinding` validates the shape: non-object, array, or non-string/blank producer value → `binding-invalid` ("checked to exist", 4a). `blank-shown` skips a prop declared in `outside` when it is unbound or resolves blank. `check-extracted-entries.js`'s `synthesize` copies `section.binding.outside` onto the synthesized binding so the extraction gate reads the same record. Rejected: a boolean `outside: true` (no checkable target, and section-field-authority needs per-prop granularity for its empty-list case); a `source` name on `sources[]` (breaks source=writer-unit resolution). The name `outside` is this leaf's output consumed by section-field-authority (blocked-by).
- **D5 — finalize choice record: one line per page in the log the finalize phase already writes.** `coverage.md` Step 4 gains: after the check, the agent reads `EVIDENCE` lines (unmatched writer units are evidence, not failures), decides per page whether content is missing, and records one `EVIDENCE-CHOICE <page> choice=<kept|missing> reason=<text> evidence=<target-list>` line per page with evidence in `log_path`. `composition-validator.md` Gate 12 is reworded: `unbound-unit` leaves the finding rule list, `EVIDENCE` lines never HALT, report carries them. Open question answered: the artifact is `log_path` — free-prose body lines, outside log-facts frontmatter (no new contract file). Rejected: frontmatter `units[].findings` (log-facts is a fixed schema; choice text does not belong in machine facts).
- **D6 — `marker-unknown-provider` expectation change.** `netlify` is not a `PROVIDER_MARKERS` entry; under D1 it is a plain non-link literal → no `unresolved-ref`, and `action-check` still reports it as a wired unknown provider → `UNVERIFIED delivery-unverified`, exit 0.
- **D7 — `whole-skill-default.md` (final-check P4): no edit.** Its 50% halt is the legacy key-census step, scoped to architecture-source-checks (blocked-by this leaf) in the design's exclusions; this leaf adds no dependency on it.

## Removed or demoted checks and their readers (W2 ledger)

1. `unbound-unit` → `EVIDENCE` (no source: text presence is the model's call). Readers: `check-candidate-bindings.js` exit path, `check-extracted-entries.js` exit path, `coverage.md` "zero findings" save gate, `composition-validator.md` Gate 12 list, `contracts.md`, `page-composition.md`.
2. `broken-relation` suffix arms (price pairing, unnumbered-step ban, suffixed-step order, image/caption pairing). No source; unclaimed-end and in-prop order stay.
3. `action`/`leafRoleOf` prop-name inference (`ACTION_PROP` in `always`, `ACTION_LEAF`). No source: a prop named `action` is not a declared link.
4. `submitBound`+`PROVIDER_MARKERS` literal exemption — unreachable after D1, deleted as dead code.

`blank-shown`, `missing-unit`, `unresolved-ref` (declared links only), `placeholder-target`, `binding-missing`, `props-misfit`, `n1-unresolved`, `props-unavailable`, `binding-invalid` unchanged.

## Done-criteria → observations

| C | Boundary | Before → after | Product failure caught | Proof command | Size | Rerun trigger |
|---|----------|----------------|------------------------|---------------|------|---------------|
| 1 | `checkBinding` via `composition-spine.test.ts` + `check-candidate-bindings.js`/`check-extracted-entries.js` CLIs | `action='shopify-cart-add'` → `unresolved-ref`, exit 1 → exit 0 clean; `action='/cart/add'` → `unresolved-ref` still exit 1 | prop-name treated as a declared role | `bun test ./.claude/hooks/tests/composition-spine.test.ts`; `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`; `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` | seconds | the literal-check loop, `leafRoleOf`, `ACTION_PROP`, fixture cases |
| 2 | both CLIs | `#644` shape (writer table-row/paragraph unclaimed) → exit 1 → exit 0 + `EVIDENCE` line | silent content loss decided by a threshold; evidence line keeps it visible | fixture suites above; choice record: `coverage.md` grammar + reviewer reads a real run log; **no recording exists → record choice unproven, stated in report** (allowed by criterion) | seconds | `report()`, exit partition, `coverage.md` |
| 3 | `checkBinding` | crossed `svc1→price2` props and `stepN` props → `broken-relation` → clean; unclaimed end and in-prop reorder still fail | writer pairing guessed by names | `bun test ./.claude/hooks/tests/composition-spine.test.ts` | seconds | the `broken-relation` block |
| 4 | `checkBinding` + `synthesize` | `outside: {items: 'shopify'}` + empty list → pass; same without → `blank-shown` fail | outside-fed data forced into writer-shape validation | `bun test ./.claude/hooks/tests/composition-spine.test.ts`; reviewer reads `page-composition.md` instruction text (B F1) | seconds | `blank-shown`, `synthesize`, composer docs |
| 5 | fixture suites | #645 shapes (bracketed CTA, literal-bound headings, split link items, colon prose) pass as evidence; `blank-shown`, `missing-unit`, `placeholder-target`, `binding-missing` fixtures still exit 1 | kept checks regress | both fixture suites + `bun test ./.claude/hooks/tests/action-function-regressions.test.ts` — see fixture table | seconds | any kept rule |

Existing cases proving kept rules (named for criterion 5): `fail-blank-shown`, `fail-missing-unit`, `fail-props-misfit`, `fail-n1-ambiguous`, `fail-n1-overlap`, `fail-lost-link-target` (blank arm), `landing-full` runs 3-7, `colon-prose` pass, `pass-*` fixtures; `placeholder-target` via `marker-unknown-provider`-family and `action-function-regressions`; `binding-missing` via spine `checkPage` (:300-340) and the `binding-missing` report path.

## Fixture/test changes under the new contract

- `verify-check-extracted-entries-fixtures.ts`: add `expectEvidence` to run spec; `pass` now allows `EVIDENCE` lines (match each `expectEvidence` needle, zero blocking lines); `fail` counts blocking lines only.
- `verify-action-check-fixtures.js`: add `expectEvidence` the same way (lines starting `EVIDENCE `).
- `test/check-extracted-entries/` fixture.json demotions (unbound-only runs → `pass` + `expectEvidence`): `165-anchor-comment`, `165-h1-subheadline`, `165-h2-kept`, `165-hero-role`, `fail-dropped-block`, `fail-n1-missing`, `fail-link-paragraph` (4 runs), `fail-link-paragraph-symbol` (run 1), `fail-link-paragraph-words`, `landing-full` run `data-drop-note`; `fail-blank-shown` keeps `blank-shown` failing with the unbound line moved to `expectEvidence`; `fail-lost-link-target` same split.
- `fail-crossed-caption` (caption pairing removed): becomes `pass` with `expectEvidence` for the caption units the `images` prop leaves unclaimed — worker reruns the case at implementation and pins the real output.
- `action-check-fixtures/cases/`: new `action-literal-nonlink` (`action` literal `shopify-cart-add`: `expectFindings []`, `expectUnverified []`, `expectExit 0`); new `action-literal-link` (`action` literal `/cart/add`: `expectFindings [unresolved-ref action=/cart/add …]`, exit 1); `marker-unknown-provider` → `expectFindings []`, keep `UNVERIFIED delivery-unverified netlify`, `expectExit 0`.
- `test/check-extracted-entries/` new `pass-action-literal` and `fail-action-link` fixture dirs (form section, `action` literal `shopify-cart-add` vs `/cart/add`) so the extraction-side `synthesize`+`leafRoleOf` path proves both directions.
- `composition-spine.test.ts` edits: `checkBinding` action-literal cases; outside-declaration pass/fail/malformed cases; `unbound-only CLI exits 0 with EVIDENCE` case (composition-side of criterion 2); suffix-pair negatives flip to `toEqual([])` (`reversedProps` at :826); existing `unbound-unit`/`broken-relation` unclaimed-end and `docIndex` assertions kept.
- `extracted-entries-regressions.test.ts` (:185-186 truncation test): `status 1` + `unbound-unit` → `status 0` + `EVIDENCE … unbound-unit`.
- `joint-step-order.test.ts` (:42-43): keep `status 1` (docIndex `broken-relation` stays); needle → `EVIDENCE plumbing steps unbound-unit steps#ordered-step-1`.
- `landing-label-coverage.test.ts`: first arm detects `unbound-unit` → `status 0` + `EVIDENCE` line; second arm same.
- `action-function-regressions.test.ts`: unchanged (placeholder literals still fire — D1 keeps the placeholder verdict).

## Waves (one wave, serial-solo)

All code changes share `candidate-binding.js`/`check-extracted-entries.js`/`check-candidate-bindings.js` and the fixture semantics; tests and product edits interleave per the fail-first rule, so a single serial run under implement-issue A is planned — no worker split.

1. Docs for consumers first is not required; order inside the wave:
   a. `candidate-binding.js` D1/D3/D4 edits + `check-candidate-bindings.js` D2 partition + `action-check.js` D1 copy.
   b. `check-extracted-entries.js` D1 (`ACTION_LEAF`), D2 (`report`/`EVIDENCE`), D4 (`synthesize` copies `outside`).
   c. Runner + fixture updates (both suites), new fixture dirs.
   d. Spine/regression test updates.
   e. Docs: `coverage.md` (evidence read + `EVIDENCE-CHOICE` record), `composition-validator.md` (rule list, `EVIDENCE` never HALT), `kit/contracts.md` (binding `outside` key + `unbound-unit`→evidence lines), `page-composition.md` (composer instruction to write `binding.outside` + rule list), file headers in `candidate-binding.js`/`check-extracted-entries.js`.
   f. `akrogon guard own-modules` + the planned proof commands.

## Criterion tests committed (intended-red at AKROGON_BASE)

Test-only commit on the leaf branch before product code:

- `.claude/hooks/tests/composition-spine.test.ts` — new tests `literal values are judged by shape, not prop name (#643)` (C1), `an outside-source declaration covers an empty shown prop (criterion 4)` (C4), `CLI prints an unmatched writer unit as EVIDENCE and exits clean (criterion 2)` (C2); suffix-arm flips for C3 (`crossed suffixed caption/image props`, `crossed service/price claims`, `crossed full-row claims`, `separate unnumbered price destinations`, `separate step props`, `crossed bindings over code-priced rows`, `reversedProps` arm inside `reversed ordered steps`); `Binding.outside` added to the test interface.
- `.claude/hooks/tests/extracted-entries-regressions.test.ts` — truncation test → status 0 + `EVIDENCE` (C2).
- `.claude/hooks/tests/joint-step-order.test.ts` — keeps exit 1 via `broken-relation`, adds `EVIDENCE` needle (C2/C3).
- `.claude/hooks/tests/landing-label-coverage.test.ts` — both arms → status 0 + `EVIDENCE` (C2).
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` — `expectEvidence` support; EVIDENCE lines never count as blocking.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/` — demoted fixture.json runs (list above), new `pass-action-literal` (C1, red) and `fail-action-link` (C1 second arm, green at base).
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` — `expectEvidence` support.
- `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/` — new `action-literal-nonlink` (C1, red), `action-literal-link` (C1, green at base), `marker-unknown-provider` flipped to `UNVERIFIED`-only + exit 0 (red).

Red records (run through `akrogon run-check`, logs under `implementation/`):

- `check spine-red: 1` — 10 intended fails: the 3 new cases + 7 suffix-arm flips; everything else green.
- `check regressions-red: 1` — 3 intended fails (truncation EVIDENCE, joint-step-order EVIDENCE needle, landing-label 4/4 detections).
- `check extracted-fixtures-red: 1` — 15 intended fails: all demoted runs emit blocking `unbound-unit` today, plus `pass-action-literal` (`unresolved-ref action=shopify-cart-add`) and `fail-crossed-caption` (`broken-relation` still fires). Kept-rule fixtures green.
- `check action-fixtures-red: 1` — 2 intended fails: `action-literal-nonlink` and `marker-unknown-provider` still emit `unresolved-ref action=…` today; `action-literal-link` passes at base (proves the kept arm before product code).
- `check action-regressions: 0` — placeholder literals on `action` still fire at base; product must keep them via the placeholder-verdict widening (D1).
- `check own-modules: 0`.

## Verification

Planned checks (each through `akrogon run-check --name <label> -- <cmd>`):

1. `bun test ./.claude/hooks/tests/composition-spine.test.ts` — spine lib + CLI (all criteria, seconds).
2. `bun test ./.claude/hooks/tests/extracted-entries-regressions.test.ts ./.claude/hooks/tests/joint-step-order.test.ts ./.claude/hooks/tests/landing-label-coverage.test.ts` — demotion assertions (seconds).
3. `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` — extraction fixture suite (seconds-minutes).
4. `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js && bun test --isolate ./.claude/skills/design-create-compositions/test/action-function-regressions.test.ts` — action suite (seconds).
5. `akrogon guard own-modules`.

Baseline note: `bun run framework:verify:cheap` is red at `AKROGON_BASE` on `test:satellite-fixture-network` (`MODULE_NOT_FOUND`, unrelated); no criterion names a whole-suite command. If a planned check is red with no cause in the leaf diff, the red-check rule (`akrogon verify --known-red` + two-log judgment) applies.

## Notes for review

- Criterion 2's recorded choice: the log artifact only exists after a real finalize run; no recording in-repo shows it. The report will state the choice record as unproven on a real run and pin only its grammar in `coverage.md` — the criterion's own escape ("where neither exists the report states the choice is unproven").
- `fail-crossed-caption`: the caption-pairing arm removal makes a cross-bound caption invisible to `broken-relation`; whether the caption units stay claimed depends on how `synthesize` treats them. The fixture's expected output is pinned by rerun, not guessed.
- `unbound-unit` keeps its rule name inside `EVIDENCE` lines so a consumer can filter on one token.
- `design-compose-batch` and `dev-extract-batch` workers read the changed gate docs; the model-facing inputs this leaf changes are `coverage.md` Step 4, Gate 12's rule list and the `binding.outside` contract lines — named here for the report's recorded-output line (no re-recording under this leaf).

## Implementation notes

- 2026-11-17 check.repair B, F1: add the composition-finalize per-page coverage decision, reason and evidence to its existing validation report, as brief criterion 2 requires for both finalize phases.
- 2026-11-17 check.repair B, F2: validate coverage-choice record presence, valid keys/state, evidence references and nonblank reason at both finalize boundaries, as brief criterion 2 requires; keep the model choice untested and the record in the existing artifact.
- 2026-11-17 check.fix A, F3: add the #645 seed-shape cases (bracketed CTA, composition-literal heading, split link-description items) and a binding-missing CLI case on the existing extraction fixture runner, per brief criterion 5.
