# Brief: architecture-source-checks

## What

`verify-astro-architecture.js` keeps only checks with a named source. Removed: check 10 (`.slice(0,` and `blocks[0]` patterns), check 12's class-name rule, check 13 (raw markdown in source, covered on built pages by `markdown-leak-dist`), check 7's 80% component threshold and the "< 50% HALT" text with its table rows in `whole-skill-default.md` (the ratio prints). The framework's prescribed 404 template follows the page contract that checks 2 and 3 enforce. P3 checks 9, 11, 17, 24 and P4 checks 1, 4 and the 200 KB cap each get a verdict with its source or no-source reason, and the no-source ones are removed.

## Why

A correct korvat build failed checks 8, 10, 12 and 13 (#647) and the framework's own 404 template failed checks 2 and 3 (#656). Check 8 is fixed at HEAD (fc2581f596). Checks 10, 12, 13 and the 80% ratio have no source; checks 2 and 3 enforce the framework's own page contract, which its template breaks.

Blocked-by: extraction-coverage-evidence, fidelity-state-specimens (outputs consumed are named in the design).

## Done-criteria

1. A build using `.slice(0,` or `blocks[0]` in a component, a prose class not on a name list, or raw markdown only in source passes the architecture gate; a built page with leaked markdown still fails `markdown-leak-dist`. Proof: own test at the script boundary per removed check.
2. A project under 80% mockup component coverage exits 0 in strict and non-strict runs with the ratio printed, and the halt text is gone from `whole-skill-default.md`; the build model records its component choice in the phase log it already writes. Proof: own test for the exit; reviewing seat reads the text.
3. A page assembled from the prescribed 404 template passes checks 2 and 3, and a page breaking the page contract still fails them. Proof: own test with a fail-first case from #656.
4. The report gives each of checks 9, 11, 17, 24, 1, 4 and the 200 KB cap a verdict: kept with its named source, or removed as having none, and each removal shows one case that used to fail now passing. Proof: the reviewing seat reads the verdicts against the code; own test per removal.
5. The design names what still catches truncated content on built pages, or states that nothing does (operator rule 2026-11-11, writer-checker-rule-source/forks/check-reduction.md). Proof: reviewing seat reads the report.
