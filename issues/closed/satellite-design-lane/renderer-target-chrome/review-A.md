# Review A: renderer-target-chrome

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c` · Reviewed head: `2a9f0880b` (commits `3576c2029` tests-red, `0453dfb37` U1, `2a9f0880b` U2).

## Evidence

- `akrogon verify` green on `2a9f0880b` (report, verified receipt exists).
- `check impl-design-prep: 0` — 17/17 design-prep tests; `check impl-chrome-gate: 0` — 17/17 chrome-gate tests.
- `check c5-halt-break: 1` — deliberate break emitted `CHROME_MIGRATION_REFUSED: site=site-1 field=nav_routes:/bogus-route`, exit 1; reverted.
- Diff inspected in full: `design-prep.ts` (+63/-14), `check-chrome-set.ts` (+14/-4), three doc lines, two test files.

## Verdict: nits

Every done-criterion has a green proof on this head; no criterion scenario fails; no blocked check; no doc claim found stale (SKILL.md :51, runbook.md :65, prep.md :56 updated; no other page names `site_ids` coverage or the refusal-line format).

### Criteria trace

1. Listed at `RENDERER_VERSION`, migrated, gates accept, no content rerun — e2e test green (real prep + real gate).
2. Never-built admitted site migrated, unlisted — green.
3. ≥floor unadmitted unlisted, bytes + resolution unchanged — green.
4. Plan-only leaves file byte-identical / absent — green.
5. Refusal halts naming site+field — unreachable under roots-parse eligibility (traced and confirmed by the invariant test); halt proven firing by the recorded break.
6. `renderer=`/`source=` on all three sources — green.

### Nits

- **N1** `design-prep.test.ts` T6 carries `expect(sha256File(p)).toBe(sha256File(p))` — a tautological self-comparison beside the real byte assertion that follows. Dead line, no consequence; deferred: cosmetic, the real assertion still catches the regression. Promoted if it confuses a reader into editing the wrong line.
- **N2** `design-prep.ts` `designedSiteIds` is now a Set of this run's `designUnits` but its name still reads "every designed site" — mildly misleading under the new intent rule. Deferred: renamed meaning is documented in the adjacent comment; a rename is a one-word diff any later pass can fold in. Promoted if a future reader misapplies it.

### No findings on

- Source derivation in `checkSite` mirrors `resolveRendererVersion` precedence exactly (checked line by line; the resolver's only other outcomes throw before a row is produced).
- Migration writes `chrome.json` only for `designUnits` members; unadmitted bytes untouched (criterion 3 green).
- Malformed build record propagates `BUILD_RECORD_INVALID` — intended halt per plan D1, not a swallowed error.
- `Test-Change:` trailers on `3576c2029` present and cite the replaced expectation's source.
- `chrome-copy-instruction.md` untouched — writer contract unchanged by design.
