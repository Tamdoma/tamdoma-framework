# review-A — page-data-derivation

Base: `5351fc6f3f` (origin/main). Reviewed head: `556fdbb77`.
Verify receipt on record: `verify leaf 6d2367b8f…: green` (implementation report); final commits after it are the trailer-only `556fdbb77`.
Seat: slot A, initial review, blind of B.

## Findings

### F1 (Fix) — `assertItemStable` imported but never invoked: criterion 11's halt is dead code

`scripts/lib/page-data/derive.ts:17` imports `assertItemStable` from `item-grammar.ts`; no call site exists in `derive.ts`, `item-grammar.ts` or `extract-template-family.ts` (grep across `.claude/skills/` finds only the definition, the import and the unit test file). Every produced item flows out of `produceItems`/`produceGroups` unchecked.

- Realistic source: a grammar path writes an item the reader's `normalizeItem` would rewrite (e.g. a link-led string item) — writer content is the input.
- Consequence today: the leaf's central D5 guarantee — "the derivation halts `ITEM_NOT_NORMALIZED` when normalizeItem would change an item it wrote" — never executes in production; any future grammar bug that produces an unstable item ships silently instead of halting.
- Hits: brief criterion 11 / plan D5 (the gate must run on every item the derivation writes). `item-stability.test.ts` proves the function in isolation; nothing proves it runs in the pipeline. A failing call path is untested end-to-end.
- Evidence: `grep -rn assertItemStable .claude/skills/dev-build-astro/scripts/` → import + definition only.

### F2 (Fix) — `PROP_DUAL_SOURCE` reports the same defect twice with different line numbers

`deriveBoundEntry` (derive.ts ~L380) reports `PROP_DUAL_SOURCE` with line `inventoryUnits[0].line`; the per-section loop in `extract-template-family.ts` (`dualSourceProps`/`ctxReport` ~L536) reports it again at `markerLine`. Dedup keys differ only by line, so both emit.

Reproduction on the leaf fixture:

```
$ extract-template-family.ts --family services --composition fail-prop-dual-source/compositions/service.json --members … --check
PAGE_DATA_MISFIT PROP_DUAL_SOURCE plumbing service-pages/plumbing.md:8 hero ctaText
PAGE_DATA_MISFIT PROP_DUAL_SOURCE plumbing service-pages/plumbing.md:7 hero ctaText
```

- Realistic source: any composition binding `ctaText`/`formTitle`/`submitLabel` both literal and ref — the exact D8 case.
- Consequence today: `check-review-edit` (criterion 9) emits two `REVIEW_EDIT_FINDING` lines for one defect; the misfit list lies about the count and both lines disagree on the offending line.
- Hits: criterion 9 finding quality; D6 "one list" intent. Fix is one-line (drop the duplicate emission; report once at the writer line the binding names, or pass the already-reported set through).

### F3 (Fix) — regex typo `/^[-—–]s*/` in quote attribution split

`derive.ts:610`: `lines[lines.length - 1].replace(/^[-—–]s*/, '')` — the `s` lost its backslash; intended `DASH_LEAD` (`/^[-—–]\s*/`). An attribution line written `—sarah` (lowercase s, no space) loses the `s`; `—s` alone becomes empty.

- Realistic source: writer content `—s…` in a quote block — lowercase surnames/handles appear in testimonial-style quotes; reachable writer input.
- Consequence today: wrong copy (`arah`) written to `attribution` — silent text corruption.
- Hits: criterion 4 (K1 attribution form), criterion 3 verbatim copy.

### F4 (Fix) — `stripOrdinal` applied globally, contract is `process-steps` only

`writer-units.ts` strips `^\d+[.)]\s+` from **every** heading's `text` (line ~147) and every list-line's text (~172). D4/K1 grants that strip only to "an H3 unit in `process-steps`". A writer page `## 2. Our second office` inside a non-process section derives `heading: 'Our second office'` — the `2.` is copy, not markdown syntax. Ordered-list item text (`- 1. …`) is also rewritten.

- Realistic source: writer page with a numbered heading or numbered item text in a non-process-steps section — the grammar's own `pass-grammar-forms` fixture class.
- Consequence today: silent copy edit violating criterion 3 (writer text lands verbatim, exactly once). The snapshot oracle masks it: `unitLine` strips `^\d+[.)]\s+` identically, so the test counts no difference either way.
- Hits: criterion 3, criterion 4 (scope of the ordinal rule), D4 vs D11.

### Nits

- N1 — `shownErrors` runs on the in-progress `entry` before `applyPropsPassthrough` writes `section.props` literals. A literal-only prop named in `shown` would false-positive `SECTION_FIELD_EMPTY`. No fixture or snapshot composition names a literal-only shown field today (checked all `binding.shown` sets), so unreachable now; promote if a composition ever binds `shown` to a props-only field.
- N2 — `officeItem` writes unrecognized `Label:` keys to a synthetic `other` field the role's `item_fields` never declares. Components ignore it; the leaf-parity oracle counts it. Defer to the office-row contract decision (drop vs misfit) when a writer uses an unlisted label.
- N3 — dead code: `derive.ts` `dbg` no-op, `itemUnitsClaimed` (`void`), `quoteItem`'s computed-but-unused `dash`. Cosmetic; the leaf's lint config doesn't flag them.
- N4 — `main()` warns `META_PLAN_OVERRIDE` once per meta field (two lines per page) — noise, not wrong.
- N5 — report.md does not record wall time for the ~130s `test:emdash-kit` run (`The report records wall time for every command sized minutes…`); the kept check log carries the duration, so evidence exists.

## Verification evidence read

- `implementation/report.md` + kept logs: `final-fixtures` 56/56, `final-snapshot` 19/19, `final-reviewedit` 11/11, `final-emdash` 145/145, `final-remaining` 26/26, readers, block-map, typecheck all `check …: 0`; `verify` receipt green on `6d2367b8f`.
- Spot-ran `fail-prop-dual-source --check` on head → duplicated misfit (F2).
- Docs: `extract-template-family.ts` header documents the new flags/mode; `buffalo-snapshot/README.md` covers provenance; no AREA.md in the diff; no documented behavior left stale for this leaf's surface (spine recordings untouched — only expected-output goldens under `composition-spine/extract-script/` were regenerated, which criterion 10 requires).
- No AREA.md files in diff → no dead-pointer pass needed.
- Test changes have `Test-Change:` trailers; the planning-record coverage holds after `556fdbb77`.

## Verdict

`fix` — F1 alone blocks (a named criterion's gate is unwired); F2/F3/F4 are reachable wrong output.
