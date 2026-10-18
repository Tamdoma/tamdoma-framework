# Review A — shown-prop-coverage (check.review)

Base reviewed: `10aa51d88` (origin/main). Head reviewed: `6a0260ddd`.
Diff surface: shared binding-resolution lib + candidate-binding rewire + section-contract shown resolution + extraction parity + 3 docs + 7 test fixtures + fresh spine recordings.

## Evidence

- `akrogon run-check` suite on head `d289ab785` (same tree as `6a0260ddd`): `check-repair-landed-suite` 7/7 exit 0 — `test:section-required-fields`, `test:composition-rules`, `test:check-extracted-entries`, `test:extract-template-family`, `test:internal-gate-function`, `test:image-prop-wiring`, `test:approved-page-data`.
- Red proof at pre-fix head: `check-section-required-fields-criterion-red` — pass-* fixtures fail `SECTION_FIELD_EMPTY:…:shown:*`.
- Coverage on fresh stage-2/6/10 recording (`check-coverage-head-final-2`): 0 shown-prop violations; all 4 sections' `shown` ⊆ `binding.props` (verified in recording head `composition-maps/templates/service.json`).
- Same coverage command on base `10aa51d88` (`check-coverage-base-head`): identical 4 image-wiring violations — baseline red, not leaf-caused.
- `akrogon verify` (`checks`=`cheap`): green receipt `fa6696d0` for the reviewed tree `70c6685`.
- Frozen test-path citation: commit `6a0260ddd` trailers name all 7 test paths frozen in `state.yaml`; recording trailers carried on `46d392cd5`.
- Doc sweep: `contracts.md`/`composition-validator.md`/`page-planner.md` `shown` statements remain true; U2 edits to `page-composition.md`, `template-composition.md`, `content-extraction.md` match implemented behavior (shown must be bound in `binding.props` and resolve non-blank; halt text `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>`).
- No AREA.md in diff.

## Behavior check against done criteria

- **C1**: literal, ref, and block-held shown props resolve — `pass-custom-shown-literal`, `pass-custom-shown-ref-blocks`, `pass-template-shown-ref-entry` green post-fix and red pre-fix. Met.
- **C2**: blank literal / unbound shown props still fail naming section+field — `fail-custom-shown-blank-literal` (`contact/cta:shown:heading`), `fail-custom-shown-unbound` (`…:shown:subheadline`), `shown-unbound-negative` props-only halt. Met.
- **C3**: fresh real composition via `capture.ts` stages 2/6/10 (real `claude -p`, 2026-10-18 UTC), shown ⊆ binding.props, zero duplicates, coverage shown-path clean. Met; see N2 for the unrelated residual.

## Findings

### N1 — `propTargetedProps` divergence from writer-side ref semantics
`entryInventory`/`propTargetedProps` rewrite a bare `{ref:"<source>"}` on a non-structural prop to `source#field-<prop>` whenever that source carries any copy-field unit. A real composition binding where prop `body` refs a source that has copy fields (but not a `body` field) and whose copy lives in blocks now fails `SECTION_FIELD_EMPTY` even though writer-side `checkBinding` (union of all source units) would pass. Deferred: this per-prop targeting is required to keep the locked `fail-custom-hero-*`/`fail-custom-cta-*` fixtures' verdicts (entry-level truth is field presence, not source-wide union), it is stricter never laxer, and the fresh recording's mixed cta entry (fields + 1 block) resolves cleanly. Promotion evidence: a real extracted entry with copy fields where a shown prop legitimately resolves through block units of the same source — no such entry exists in the recorded data.

### N2 — coverage STRICT stays red on 4 baseline image-wiring violations
`verify-composition-coverage` on the fresh recording reports `plumbing.json→service-extras` `image alias`/`images[0].slot`/`images[0].source`/`IMAGE_PROP_ASSET_MISSING /public/heater.png`. Identical output on base `10aa51d88`; `image-prop-wiring.js` untouched. Deferred: caused by a producer-side images-shape gap predating this leaf; fixing the recorded entry shape or the producer doc is another leaf's surface. Criterion 3's shown-prop coverage intent is proven; strict-green coverage is not.

### N3 — recording `meta.json` `revision_hint` names mid-pass lane head `a6af759a1`
Head after rebase + repair is `6a0260ddd`. Deferred: the hint is provenance metadata ("lane commit present at capture"), not a contract assertion; renaming would misstate capture-time state. Repair `d289ab785` touched the checker, not the recorded bytes.

## Verdict

`nits` — all three done criteria proven on the reviewed head; open items are baseline-red coverage residual and documented approximation semantics, none introduced or gated by this leaf's change.
