# review-A — headers-cache-region

Base `e5f8edf389`, reviewed head `8f4d68aa0e`. Evidence read: `plan.md` + `## Deviations` in `implementation/report.md`, full `git diff e5f8edf389...HEAD` (9 files), live doc text at the edited lines, worker reports. `akrogon verify` green receipt on `8f4d68aa0e` (report.md). No AREA.md in the diff. `csp-build-materialization.test.ts` doc greps green per `u4-materialization: 0`.

## Fixes

- **F1 — Unmarked adoption refuses foreign blocks the locked design keeps.** `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` `mergeHeaders`/`starBlockIsSignature`/`seenPaths`: an unmarked `/*` block holding no `Content-Security-Policy` line is refused ("not a legacy writer signature") even when none of its headers is a region header (e.g. `/*\n  X-Permitted-Cross-Origin-Policies: require-corp`), and a second rule on *any* path (`/images/*` repeated) is refused although the design names only "a second `/*` or workers.dev rule". Source: a real client `public/_headers` carrying a hand-added `/*` security rule the operator legitimately wrote and wants kept — the exact #681-style file this leaf exists to adopt. Consequence today: the writer exits 1 on file shapes the design keeps byte-exact, so adoption — the leaf's core promise — is blocked for legitimate files; the named fix ("move the rule to a narrower path") forces users to change header scope they never intended to change. Criterion hit: brief criterion 2(E)/design "every other path block ... is kept byte-exact outside the region and is subject to the refusals below" — the `/*`-region-header refusal covers colliding foreign `/*` rules; a non-colliding one is a kept foreign rule. The asymmetry is real but the design resolved it the other way: ambiguity refusals were enumerated (partial signature, second `/*`/workers.dev, CSP-only `/*`), not widened to all non-signature `/*` rules or all duplicate paths.
- **F2 — The docs' reserved-`security.headers` enumeration omits `Cache-Control`.** `setup.md:88` and `csp-security-guide.md:76` both say "the names `Content-Security-Policy`, `Content-Security-Policy-Report-Only`, and `X-Robots-Tag` are refused" — stale enumeration: `cache-control` joined `RESERVED_HEADERS` this leaf (renderHeaders refusal). Source: a real operator setting `security.headers` Cache-Control after reading the doc; consequence today: the doc teaches a wrong contract for a refusal the code now performs (the run fails with a message the doc said was legal to write). Gap hit: doc-update requirement for changed behavior (criterion 3's `security.headers` refusal).

## Nits

- **N1 — Verifier collision errors name `public/_headers` although the offending lines sit in `dist/_headers`.** `checkHeadersRegion` derives the named path from `publicDir`; the build owner does edit `public/`, so the fix pointer is correct, but the line numbers refer to the shipped file's foreign text — mildly confusing diagnostics. Deferred: no misbehavior; evidence to promote would be a reported misread in a real repair.
- **N2 — `public/_assets/` refusal fires on an empty directory.** Conservative read (recorded in report.md); an operator-created empty `public/_assets/` blocks the build. Deferred: rare and self-explaining.
- **N3 — A foreign `workers.dev`-pattern `X-Robots-Tag` rule in a marked file silently overrides the region's noindex.** Documented limitation in plan.md/report.md (design letter only refuses foreign `/*` region headers). Deferred per the recorded limitation; promote if a real site carries that pattern.

## Verification evidence used

- `check proof-criteria-1234: 0`, `check proof-criterion-5: 0`, `verify leaf 8f4d68aa0e: green` (receipt in report.md). Criteria 1-5 all carry green own proofs on the reviewed head.
- Trailers: `Test-Change:` trailers present on test-touching commits (B judges them); A's two expectation corrections recorded with citations in report.md.

## Verdict

`fix` — F1 departs from the locked adoption contract; F2 is a stale enumeration on a changed refusal.
