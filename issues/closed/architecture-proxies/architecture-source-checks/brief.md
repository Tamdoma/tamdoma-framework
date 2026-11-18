# Brief: architecture-source-checks

## What

`verify-astro-architecture.js` keeps only checks with a named source. Removed: check 10 (`.slice(0,` and `blocks[0]` patterns) and its rule text, check 12's class-name rule, check 13 (component-map markdownFields must render through md()/mdInline(); a leak on built pages is caught by `markdown-leak-dist`), and check 7's 80% component threshold (the ratio prints). The "< 50% HALT" on extraction section coverage in `whole-skill-default.md` goes; that ratio prints for the extraction model. The framework's prescribed 404 template follows the page contract checks 2 and 3 enforce. P3 checks 9, 11, 17, 24 and P4 checks 1, 4 and the 200 KB cap each get a verdict with its source or no-source reason; the no-source ones are removed.

## Why

A correct korvat build failed checks 8, 10, 12 and 13 (#647) and the framework's own 404 template failed checks 2 and 3 (#656). Check 8 is fixed at HEAD (fc2581f596). Checks 10, 12, 13 and the 80% ratio have no source; checks 2 and 3 enforce the framework's own page contract, which its template breaks.

Blocked-by: extraction-coverage-evidence, section-field-authority (outputs consumed are named in the design).

## Done-criteria

1. A component using `.slice(0,` or `blocks[0]`, a prose class not on a name list, or a markdownField rendered without md() whose built page shows no leaked markdown, passes the architecture gate; a built page with leaked markdown still fails `markdown-leak-dist`. Proof: own test at the script boundary per removed check (D H1).
2. A project under 80% mockup component coverage exits 0 in strict and non-strict runs with the ratio printed; the build model records its component choice in the phase log it already writes. Proof: own test for the exit. Proof: the record takes function checks only (present, keys valid, reason not blank); the reviewing seat reads the recorded choice on a run the leaf makes anyway or an existing recording, and where neither exists the report states the choice is unproven. No paid call.
3. An extraction pass under 50% section coverage no longer halts; the ratio prints and the extraction model decides whether sections are missing, recording choice, reason and evidence in the extraction log it already writes (D H3). Proof: the halt text is gone (reviewing seat reads); Proof: the record takes function checks only (present, keys valid, reason not blank); the reviewing seat reads the recorded choice on a run the leaf makes anyway or an existing recording, and where neither exists the report states the choice is unproven. No paid call.
4. A page assembled from the prescribed 404 template passes checks 2 and 3, and a page breaking the page contract still fails them. Proof: own test with a fail-first case from #656.
5. The report gives each of checks 9, 11, 17, 24, 1, 4 and the 200 KB cap a verdict: kept with its named source, or removed as having none, each removal showing one formerly failing case passing. Proof: reviewing seat reads the verdicts against the code; own test per removal.
6. The design names what still catches truncated content on built pages, or states that nothing does (operator rule 2026-11-11, writer-checker-rule-source/forks/check-reduction.md). Proof: reviewing seat reads the report.
