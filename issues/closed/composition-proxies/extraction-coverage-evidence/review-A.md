# Review A: extraction-coverage-evidence

Base: `e93f59dded1a2524ff48eeaf6857165e8da64ad7`. Reviewed head: `4525e845778b82568d02cea165d7e64c60399568` (3 commits: criterion tests, Test-Change trailer commit, product+docs).

## Evidence

- `akrogon verify` printed by the implement pass: `verify leaf 4525e845…: green` (receipt, runs `checks` on the committed head).
- Proof logs under `implementation/` match the plan's named commands: `check-spine-impl3` (110 pass / 0 fail), `check-regressions-impl2` (9/0), `check-extracted-fixtures-impl2` (all [PASS]), `check-action-fixtures-impl2` (all [PASS]), `check-action-regressions-impl`, `check-cheap` (verify:cheap green — the baseline `satellite-fixture-network` flake resolved on this head).
- Diff read in full: `candidate-binding.js` (D1 literal loop, D3 suffix-arm removal, D4 `outside`), both CLI print/exit partitions (D2), `check-extracted-entries.js` (`ACTION_LEAF` removal, `synthesize` copies `outside`), runners (`expectEvidence`), 4 docs, all fixture/test diffs.

## Criteria

- C1: `pass-action-literal`/`fail-action-link` extraction fixtures + `action-literal-nonlink`/`action-literal-link` action cases + spine cases exercise both directions at the real script boundary. `shopify-cart-add` clean; `/cart/add` still `unresolved-ref` + `UNVERIFIED delivery-unverified`. Held.
- C2: both CLIs partition `unbound-unit` → `EVIDENCE` and exit on non-evidence only; `coverage.md` pins the `EVIDENCE-CHOICE` grammar. Report records the choice as unproven on a real run — the criterion's own escape clause. Held.
- C3: suffix-pairing arms removed (`suffixOf`, `propsClaiming`, price pairing, unnumbered-step ban, `suffixedSteps`, `pairedImageUnits`); unclaimed-end + in-prop `docIndex` + single-image-prop caption-of kept and still asserted (`reversed ordered steps`, `fail-detached-price`, `fail-reordered-steps`, `fail-crossed-caption`). Held.
- C4: `binding.outside` validated (malformed → `binding-invalid`), exempts `blank-shown` in both the shown loop and the form action/submit loop; `synthesize` copies it; composer instruction + contract written. Held.
- C5: kept-rule fixtures unchanged in kind; demotions only move `unbound-unit` lines to `expectEvidence`. `marker-missing-submit` still fails `blank-shown submitLabel`. Held.

## Design exclusions

`whole-skill-default.md`, `section-contract.js`, `verify-composition-coverage.js`, `content-extraction.md` untouched per design. `action-check.js` untouched — verified: it never literal-checks action values (plan's "twin copy" assumption was wrong; UNVERIFIED/provenance is the kept arm). Report records this.

## Doc-page sweep

- `coverage.md` Step 4, `composition-validator.md` Gate 12, `contracts.md` binding block, `page-composition.md` binding emission — all updated in step with the new behavior; no stale "zero findings"/`unbound-unit`-halts claims found (grep of docs + headers).
- AREA.md sweep: only `.claude/hooks/AREA.md` and `.claude/skills/AREA.md` cover the diff's paths; neither names a path this leaf moved or deleted. No dead pointers.
- `check-candidate-bindings.js` header: usage/flags only, no finding semantics — no stale claim.

## Nits

- N1 — `candidate-binding.js` ~:791: the comment `The deferred-marker shape is binding-side: a bound action plus a bound, non-blank submit prop marks a form CTA.` now sits above the literal loop and describes the removed `submitBound` mechanism; `isForm` (:789) is name-key presence, not a bound-non-blank test. Deferred: comments don't execute and the code one line up is unambiguous. Promotion evidence: a future edit gating `isForm` on this description.

## Verdict

`nits` — all criteria held, kept rules proven, no blocking findings.
