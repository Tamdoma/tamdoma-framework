# Review A: hsts-baseline

- Base: `43537173f` (origin/main)
- Reviewed head: `aee2701bf`
- Diff: `0bd8454e9` (tests) + `aee2701bf` (product+docs), 7 files, +59/−8

## Verdict: ready

## Findings

No Fixes. One observation below, no Nit worth carrying.

## Evidence

- D1 verified: `BASELINE_HEADERS` gains `['Strict-Transport-Security', 'max-age=31536000']` last with the binding note; header comment + constant comment say four; `mergeSecurityHeaders`/`renderHeaders`/`RESERVED_HEADERS` byte-unchanged.
- D2/D3 verified: `write-profile.ts` untouched; committed kit fixture gained the default-value HSTS pair (its `X-Frame-Options: SAMEORIGIN`/`Permissions-Policy` entries preserved).
- D4 verified: new `pre-HSTS` drift case beside the existing non-CSP drift case; filter strips by name so it survives future HSTS value changes.
- D5 verified: `setup.md`, `csp-security-guide.md` (contribution model + HSTS section), and the `write-policy.ts` header comment all name the four baselines and `max-age=31536000`; the only `includeSubDomains` text left in the guide is the negation plus the client opt-in sentence.
- Criteria 1–5 each have a green proof on the reviewed head (`check-c1…-422306`, `check-c2…-422308`, `check-c3…-422930`, `check-c4…-422928`, `check-c5…-426599`); red-first evidence on base recorded in plan.md.
- `akrogon verify` on `aee2701bf` → `verify cheap: 0`, `verify leaf …: green` (`check-cheap-1792586938602-427372.log`). This covers the derived suites the design asked about (`csp-spine`, `csp-build-materialization`, `emdash-kit/*`, `deploy-core`) — all green.
- Test commit carries `Test-Change:` trailers for all four changed test-matched files, citing brief criteria.
- Exclusions hold: media/upload/Lens workers, `/_emdash` handling, `pattern-middleware.template.ts`, audit files untouched. No `issues/` artifacts on the branch.
- No AREA.md in the diff; the doc pages describing the changed behavior are exactly the two pages updated. Other Netlify/SSR header examples in the guide are platform snippets, not the framework baseline list, and claim no completeness.
- Process note (not a finding): config is `implement: subagents` and the plan's single wave held three disjoint units, but A implemented inline; recorded in report.md. No artifact consequence.

## Commands run for review

- `git diff origin/main...HEAD` (full diff read)
- `grep includeSubDomains` on the three doc/code surfaces — only negation/opt-in mentions remain
- Verify receipt read from `akrogon verify` output cited above (run by implement pass on this head)
