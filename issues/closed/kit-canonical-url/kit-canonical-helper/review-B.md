# Review B: kit-canonical-helper

- Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`
- Reviewed head: `49512dfae3830fa64af492f4f2bf0d68931a8739`
- Verdict: `fix` (one wrong-claim Fix, two Nits)
- Blind review: peer review not read. Debate off, so missing debate artifacts are expected.

## What was checked

- Full diff base-to-head (11 files), plan D1-D12 plus note N1, design exclusions, implementation report, live contracts.
- No `AREA.md` in the diff, so no area path-list check applies.
- Tests vs criteria: helper tests are hand-written literals with red-before-green evidence; the runner asserts hand-written literals; no mocks of the unit under test.
- Exclusions untouched (verified by diff-file grep): `verify-sitemap.js`, `verify-404.js`, `verification-gates.json`, `verification-gates.md`, `migrate-to-baseline.js`, `package.json`, `bun.lock`, `issues/`.
- Ponytail: helper and runner are dependency-free with no new packages; diff is minimal for the scope.

## Findings

### F1 (Fix): stale suppression contract in page-assembly-finalize.md

Three lines describe the `noIndex` suppression behavior this leaf changed and are now wrong:

- `:122`: "suppresses the canonical link and `og:url`"
- `:185`: "suppresses the canonical link and `og:url`, which is the indexability contract"
- `:300`: "suppresses canonical and `og:url`"

The leaf's locked contract (brief C3, plan D8/AC3) is that `noIndex` suppresses all three tags: canonical, `og:url`, and `twitter:url`. Built evidence agrees: `dist/404.html` carries robots noindex and zero of the three. The sibling sentence in `seo-structured-data.md:256` was already updated to all three; these three were missed. A repo-wide grep confirms these are the only remaining stale occurrences.

Repair: update all three lines to name all three suppressed tags, mirroring the `:256` wording. No test change needed; verify with the same repo-wide grep returning only the fixed lines.

### N1 (Nit): font-delivery.json is extra-plan; flag for merge

The fixture note is outside the plan checklist but justified: check 21 fails hard on a missing note at clean base, and the fixture is system-font-only so the canonical system note is truthful. No action in repair. Reason for the Nit: sibling `canonical-gates` runs the same suite and must reuse this file rather than add a conflicting copy at merge.

### N2 (Nit): 8 info-level useTemplate suggestions in the new helper

`biome lint` on the two `page-url.ts` copies reports 8 `useTemplate` infos (string concat vs template literal), exit 0. No gate impact. Optional polish only; converting must keep both copies byte-equal.

## Verification evidence

- Review-time rerun: `bun test ./.../pattern-page-url.test.ts` 16 pass / 0 fail; `cmp` kit vs fixture copy byte-equal.
- `bun run skills:typecheck`: 26 errors, all in untouched `dev-render-satellite/scripts/render-page.ts`; zero in this leaf's files (pre-existing by construction).
- `bun run lint` exit 1 is pre-existing in untouched `.claude/hooks/infrastructure/*`; touched TS files exit 0. The report documents this correctly.
- Implementation evidence accepted without rerun (same head): `test:mpa-navigation` exit 0 with all 15 gates pass and traces, `test:site-url` and `test:sitemap-finalizer` pass, parity 17/17, contracts ok, built-head grep evidence for index/about/404.

## Uncertainty

None material. No open questions; F1 is concrete and reproducible.
