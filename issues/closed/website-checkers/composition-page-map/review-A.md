# Review A — composition-page-map

- Base: `5b8293dcfc` (origin/main at rebase)
- Reviewed head: `c3a748882`
- Evidence: report claims verified in code — deleted machinery absent (`compIdToPascalVariants`, `relPage === slug`, `typeLower`, `src/data/pages`/`src/data/<type>(s)` derivations); `unit_id` enforced identically in writer `assertEntryShape`, schema `required`, `verify-page-map.js validateEntries`, `_shared/libraries/page-map` `checkEntry`; contract docs carry `unit_id` and `pre-page-gate.md` drops `--composition-maps-path` with reason; test file `composition-page-map.test.ts` covers criteria 1–2 (11 cases), writer-proof covers criterion 3. A's recorded sweep: 81/81 across 10 suites, fixture runners green, `akrogon verify` green on this head. Not re-run (green receipts on the reviewed head; no code change since).

## Verdict: fix

### Fix 1 — `verify-composition-coverage.js` does not use the shared resolver; duplicates it with a stale comment

- Source: U2 landed its own inline `normalizeRoute` (lines ~84–93), inline `readFileSync`/`JSON.parse` of `.page-map.json`, and `entryForRoute`/`entryForUnitId` lambdas instead of requiring `scripts/lib/architecture/composition-page-map-resolver.js`, which exists on this head and is already required by `composition-checks.js` and `verify-page-map.js` (same require pattern, `./lib/architecture/composition-page-map-resolver.js`). The comment at line 86 still says the shared resolver "lands in a follow-up" — it landed in U1, same leaf.
- Consequence today: three copies of `normalizeRoute` in `dev-build-astro` (resolver, coverage, plus the removed-from-gate one), two entry-matching implementations, and a comment asserting a module that exists does not. Any normalization change must be hand-kept in sync across copies; the comment actively misleads.
- Criterion hit: design Q1's core decision — "one shared resolver module replaces the inference code in all three checks and coverage" — and plan D1 ("the single consumer-side reader of `.page-map.json` for checks 16, 17, 18 and coverage"). Behavior is equivalent today; the violation is the duplicated machinery and false comment.

### Nits

- N1 — Check 16 emits `missing import for <component>` and also `import source not resolvable — <specifier>` in the same run when an import specifier points nowhere. One break, two findings. Deferred: both findings are true and named; dedup would only compress output.
- N2 — Check 16 silently skips a template member whose page-map entry has zero/several `src/pages` sources (`routeFamilies` `continue`s on `routeFile.finding`); check 17 reports the same member as a finding. Asymmetric but not silent — the defect surfaces via check 17. Deferred: coverage is maintained; making check 16 also name it is cosmetic.
- N3 — `PAGE_MAP_MISSING` also reports a present-but-unparseable `.page-map.json` (`readPageMap` catch-all and the coverage `catch`). Deferred: still a named, blocking finding at the right path; design's "absent or unreadable" text permits the collapse.
- N4 — Check 16's multi-unit `[WARN]` text says "multiple template families" but also fires when two custom pages share one route file. Deferred: rare shape; the order-skip behavior is still correct.
