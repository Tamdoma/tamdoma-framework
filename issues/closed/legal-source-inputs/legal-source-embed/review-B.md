# Review B: legal-source-embed

Base: `2eb1853642f01131b633efaa1c8d46a9b0d9360c`
Reviewed head: `3576ca852` on `legal-source-embed`
Verdict: **ready**

## Criteria check

1. `business-data-discovery.md` — `Legal text | <business_data_path>/legal/<unit_id>.md | Read` row present; zero-hit note added. Met.
2. `extract-unit-specs.md` — Step 2.8 covers absent/blank/present with verbatim literal-scalar chomping rules and repo-rooted path; Step 3 note covers all scope templates; Step 7 `PREP-FAILED UNITS` line added. Met.
3. `legal-page.md` — optional inputs listed, `legal_source_path` marked provenance-only/never read; Step 1 honors pre-failed spec; Step 1.5 exempts verbatim body; Step 2a/2b split correct; Step 3a scoped to 2b. `contracts.md` carries the `legal-page` block with both fields and the `LEGAL_SOURCE_EMPTY` note. Met.
4. `write-batch/SKILL.md` absent from diff (`batch.reads` unchanged); edited `legal-page.md` names no readable file other than the spec — remaining path mentions are injected libraries/contracts, not reads. Met.
5. Dry-run artifacts present: `privacy.yaml` `legal_source` byte-identical (`byte-identical` in evidence.txt), `terms.yaml` `status: failed` + `LEGAL_SOURCE_EMPTY` + zero legal_source keys. `hooks:parity` 17/17, `contracts:verify` ok, `hooks:selftest` 1538/1538 at reviewed head. Met.

## Design conformance

- D1–D8 all implemented as planned; exclusions held (no frontmatter, scripts, init-manifest, SKILL.md catalog, or non-legal unit changes).
- Failure propagation via spec `status`/`reason` is coherent end-to-end: `make-batch-handoffs.sh` strips manifest status but the spec file carries it; the worker's new Step 1 logs the failure and writes nothing.
- No AREA.md files in the diff; area-index check not applicable.
- Debate was off (`debate: no`); missing positions/rebuttals expected.

## Findings

None. No Fixes, no Nits.

- Dry-run `legal_source_path` is an absolute scratch path, not repo-rooted — artifact detail only; the documented rule is correct and a scratch folder outside the repo has no repo-rooted form.
- `contracts.md` heading "(All scopes)" extends the per-scope block convention appropriately for a unit type that exists in every scope.
