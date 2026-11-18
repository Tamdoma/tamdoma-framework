# Implementation report — headers-cache-region

Base `e5f8edf389` (rebased this pass from planning base `e092b7f3a5`); head `8f4d68aa0e` on `headers-cache-region`. Delegated run, 4 units in 3 waves; one provider relaunch (sa-4 stream error → sa-5, clean restart, no prior work).

## Changed files and reasons

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (U1): owns a marked `# tamdoma:headers:begin`/`end` region holding the `/*` security block, workers.dev `X-Robots-Tag: noindex` and `/_assets/*` `Cache-Control: public, max-age=31536000, immutable`. Exports `REGION_BEGIN/END`, `readHeadersRegion`, `checkHeadersRegion`; `renderHeaders` returns the marked region; `cache-control` joined `RESERVED_HEADERS` (checked in `renderHeaders`, `mergeSecurityHeaders` unchanged → EmDash unaffected); legacy signature adoption (3/4-name baselines from b5fc2dc47c/aee2701bf6, workers.dev and `/_assets/*` signature rules) with refusal-before-write for partial signatures, CSP-only `/*`, second `/*`/workers.dev rule and header-before-path; `run()` computes → merges → collision-checks → writes.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` (U2): compares only the shipped region with `renderHeaders`; `HEADERS_STALE` gains `no_region`, `malformed_markers`, `drift` naming the first differing header; foreign lines run `checkHeadersRegion` with `publicDir=<project>/public`; no adoption, no writes.
- `.claude/hooks/tests/csp-headers-region.test.ts` (planning + 2 A fixes): 18 cases, all green.
- `.claude/hooks/tests/csp-headers-freshness.test.ts` (planning): drift cases rewritten to region semantics.
- `.claude/hooks/tests/csp-spine.test.ts` (U3): `startsWith('/*\n')` pin → region property.
- `.claude/hooks/tests/csp-compiler.test.ts` (U4): 3 whole-file pins → region property.
- `dev-build-astro/subroutines/phases/setup.md`, `post-build-gate.md`, `libraries/csp-security-guide.md` (U4): region contract + stale reasons.

## Test-change corrections (A, exception: wrong planned expectation)

- `18ee438dbb`: adoption test `split('/*\n')` → line-equality filter (substring counted `/*`, `workers.dev/*`, `/_assets/*`, `/images/*` line endings — impossible under the region contract).
- `7d11c40b9f`: `no_region` verifier case seeds `csp-policy.json` via `renderRegion` before `ship()` (ship reads it for `.build-origin.json`).
- Both carried `Test-Change:` trailers, own commits.

## Commands run (kept output)

- `check a-region-after-fix: 1` — post-fix run, 14 pass/4 fail (all verifier describe, U2 scope at that point).
- `check a-region-after-u2: 0` — 18/18 green on `68818f2474`.
- `check proof-criteria-1234: 0` on `8f4d68aa0e` — `bun test csp-headers-region.test.ts csp-headers-freshness.test.ts` → 22 pass.
- `check proof-criterion-5: 0` on `8f4d68aa0e` — `bun test csp-spine.test.ts csp-compiler.test.ts csp-headers-freshness.test.ts` → 51 pass.
- `akrogon verify` on `8f4d68aa0e` → `verify leaf 8f4d68aa0ead85eb8fcdb52c58af702f9c1fb5d9: green` (cheap configured check).
- Worker checks: `u1-typecheck: 0`, `u1-emdash-profile: 0` (55 pass), `u3-spine: 0` (20 pass incl. fixture astro build), `u4-compiler: 0` (27), `u4-materialization: 0` (15).

## Criteria

1. Region write + byte-identical second write — `csp-headers-region.test.ts` write describe, green (`proof-criteria-1234`).
2. Unmarked adoption, head insertion, CSP-only refusal — adoption describe, green.
3. Writer exits before both outputs on the five refusal shapes; verifier shares collision/`public/_assets/`/`security.headers` refusals and fails `no_region`/`malformed_markers` — refusals + verifier describes, green.
4. Region-internal change fails freshness, noncolliding `/images/*` change passes — `csp-headers-freshness.test.ts`, green.
5. csp-spine stage-5 past the finalizer check; tests assert the region property — `proof-criterion-5`, 51 green. Fixture `sitemap-finalizer.cjs` verified byte-identical to the kit at base (D10): no diff needed.

## Deviations recorded for review

- Design collateral "csp-spine fixture finalizer refreshed from kit" was already satisfied at planning base (byte-identical); no edit landed.
- `build-verify.md:140` is the dropped-source restore rule, not whole-file wording; untouched.
- Kept limitation: a foreign workers.dev-pattern rule setting `X-Robots-Tag` in a marked file survives (design letter limits the `/*` collision rule to `/*` paths).
- `public/_assets/` refusal fires on any existing entry including an empty directory (conservative framework-owned-folder read).

## Launch/count lines

No grants; no paid or live operations. Worker seats: sa-1 (U1, Pippin), sa-2 (U2, Merry), sa-3 (U3, Merry), sa-4 (U4, provider stream error, relaunched once per protocol), sa-5 (U4, Aragorn).

## Commits on the branch

`db920023c3` criterion tests → `5db8863f09` writer region → `18ee438dbb`/`7d11c40b9f` test fixes → `f9ed6202e1` verifier → `b0d9393ffd` spine asserts → `8f4d68aa0e` compiler asserts + docs.

## check.fix pass 1 (2026-11-18)

Review findings: A's F1 (over-refusal in unmarked adoption) + F2 (stale reserved-names enumeration), B's F1-F4. B repaired all code/docs fixes (`5341129c13`+`b2ad53ccf8`, `fd1ded652a`+`7c69039591`, `7b035b256a`+`677d8b4979`, `1d07140ce7`+`8f1b49c3f1`, `56f97f3d64` docs); handed to A only **B-F4** — missing marked-file collision cases on the existing harness.

A's check.fix: added 4 cases to `csp-headers-region.test.ts` (`marked-file foreign-rule collisions` describe): foreign `/*` set/detach of a region header, `! Cache-Control` on a colliding path, noncolliding foreign rules kept — both CLIs, writer outputs preserved. Deliberate-break reds recorded: `check a-f4-star-break: 1` (`/*` refusal neutered → 3 fails incl. both new `/*` cases), `check a-f4-detach-break: 1` (detach refusal neutered → the detach case fails). Breaks reverted before commit; commit `4ea5c2c353` with `Test-Change:` trailer.

Refresh: rebased onto `origin/main`; base unchanged at `e5f8edf389` (no upstream move).

Proof on `4ea5c2c353`: `check proof-criteria-1234: 0` (30 pass), `check proof-criterion-5: 0` (51 pass), `akrogon verify` → `verify leaf 4ea5c2c3538c86260a66821af869371515b58018: green`.
