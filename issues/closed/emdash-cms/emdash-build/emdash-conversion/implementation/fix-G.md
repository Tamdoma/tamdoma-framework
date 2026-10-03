# Brief fix-G: simple_banner consent preservation (F4 remainder)

## 1. Goal

Repair review-B recheck finding F4-remainder: `write-profile` preserves only `script`/`noscript` from the
approved static build, dropping the supported `simple_banner` visible accept/reject controls and their wiring,
so a deny-first banner build loses its grant/reject flow. Preserve the complete supported consent behavior.
Plan check.fix notes round 2; design verification 2a (consent gate), seo-surfaces unaffected.

## 2. Numbered acceptance criteria

1. Converting a `simple_banner` static build preserves its full consent behavior on the EmDash side: visible
   accept/reject controls, consent defaults, grant/reject update path, loader/init snippets. Read the supported
   contract first (`dev-build-astro/subroutines/analytics/consent-lifecycle.md`, esp. the simple_banner build
   shape) plus what `verify-consent-lifecycle.js` asserts, and preserve exactly that contract — no fixture
   invention, no hardcoded values from the fixture.
2. New committed fixture `test/fixture-simple-banner/` (minimal static project: one page, one family entry,
   banner build; reuse helpers/patterns from the main fixture, do not fork the whole fixture): real chain
   `write-profile` → `build-seed` → `fill-local` → `crawl-compare` exits 0 with zero issues, and `run-gates`
   passes consent/analytics-id/script-execution on it.
3. The existing `external_cmp` fixture chain stays green with zero compare issues and 16/16 gates (no regression).
4. `bun test` on owned/touched paths + full skill dir green; kit suite green (layout touched); section 7 green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `review-B.md` recheck F4-remainder + `plan.md` check.fix notes round 2
- `scripts/write-profile.ts` `extractLayoutMarkup` (~208-243) and layout injection (`ANALYTICS_HEAD/BODY`)
- `dev-build-astro/subroutines/analytics/consent-lifecycle.md` simple_banner contract + `verify-consent-lifecycle.js`
- Kit `pattern-emdash-layout.astro` analytics slots; main fixture analytics files (pattern to mirror, smaller)

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-ufix-g` (fresh, detached
at lane HEAD; already in it). Owned paths: `scripts/write-profile.ts` (extraction/injection only),
kit `pattern-emdash-layout.astro` (banner slot only), new `test/fixture-simple-banner/**`,
`test/write-profile.test.ts` + new banner tests. Landed prerequisites: full lane HEAD incl. fix-A–D + A lint fix.

## 5. Do-not, reasons and exceptions

- Do not change registry, rerun, step-record, receipt, seed, fill, compare, or gate-runner behavior.
  Exception: none.
- Do not touch `build-seed.ts`, `fill-local.ts`, `export.ts`, `import.ts`, `adapters.ts`, normalizer, compare,
  routes/docs, or e2e spec. Exception: none.
- Do not weaken the compare, any gate fixture, or the external_cmp chain; banner parity must be genuine.
  Exception: none.
- Do not fork the whole main fixture; the banner fixture is minimal per C2. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief
  from A authorizing that change.
- Restated: extraction + banner slot + minimal fixture only, everything else frozen; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read the simple_banner contract + verifier; reproduce the drop (banner DOM
   absent after conversion) (all criteria).
2. Extraction fix (+ banner slot if the markup needs a region beyond head/body) with banner tests first (C1).
3. Minimal banner fixture + real chain + gates to green (C2); external_cmp regression proof (C3).
4. Owned tests + skill dir + kit suite + section 7 (C4).
Advisory size: about 10 files, under 35 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun test` on owned test paths for red/green evidence (per plan IN7).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted results (wall time), both-fixture chain + gate outputs, and suites +
section 7. Commit only owned paths with message "emdash-conversion fix-G: simple_banner consent"; return the
commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
