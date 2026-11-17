# Brief: extraction-coverage-evidence

## What

`check-extracted-entries.js` and `candidate-binding.js` stop deciding by prop-name inference, whole-line matching and trailing-number suffix pairing. A writer line with no binding becomes printed evidence; the data-extraction finalize model decides per page whether content is missing and records that. A section declared as fed from outside the file (one declared form, read here) is accepted by `blank-shown`. Blank, missing-unit, unresolved declared references, placeholder targets and binding-missing still fail.

## Why

A correct e-commerce build (korvat, 2026-11-16) could not close data-extraction finalize: 150 `unresolved-ref` on correct `shopify-cart-add` literals (#643), 315 `unbound-unit` where the text was present (#644) and 42 findings on correct data (#645). The checks guess roles from prop names (`action` read as a link) and demand whole writer lines in single values, which no source requires.

## Done-criteria

1. A product page whose composition declares a non-link `action` literal such as `shopify-cart-add` gets no `unresolved-ref`, and a declared link value that resolves nowhere still fails. Proof: own test at the script boundary with a fail-first case from #643.
2. A writer line whose text appears in the data split across values, or not at all, produces no blocking `unbound-unit` finding; the line prints as evidence, and the data-extraction finalize model decides per page whether content is missing and records choice, reason and evidence in the log or record that phase already writes. Proof: own test for the non-blocking print (a #644-shaped fixture exits clean); the choice record takes function checks only (present, page key valid, reason not blank); the reviewing seat reads the instruction text. No paid call.
3. Two props whose names differ only by a trailing number, bound to one source, produce no `broken-relation`; an unclaimed relation end and out-of-order steps inside one prop still fail. Proof: own test, one fail-first case.
4. A section declared as fed from outside the file (the form S2 section-field-authority uses) with an empty list passes `blank-shown`; the same empty list without the declaration still fails. Proof: own test, both cases.
5. The #645 fixture shapes (from the seed) pass, and blank, missing-unit, placeholder-target and binding-missing fixtures still fail. Proof: own test or existing cases named in the report.
