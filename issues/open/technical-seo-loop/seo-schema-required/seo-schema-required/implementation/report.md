# Implementation report: seo-schema-required

Serial-solo run (every wave holds one unit), A implementing per plan. Base at pass start `7197f08c06`; refreshed twice — first rebase onto `3349fa3e73` (fast-forward, test commit replayed), final rebase onto `d568b9e2e0` after `seo-audit-paths` landed mid-pass. Committed head `c386bd3f0a`. The incoming `d568b9e2e0` touches none of the leaf's surfaces (diff-name check against meta-slice, file-route, verify-schema, extract-schema, remediation: zero overlap). No conflicts at either rebase.

## Changed files and reasons

Commit `78e693a7ec` (test side, from planning — unchanged):

- `.claude/skills/test-verify/kit/fixtures/schema-required/` — 12 fixture cases (dist trees + case.json) proving criterion 1.
- `.claude/skills/test-verify/scripts/verify-schema-required-fixtures.ts` — the subprocess fixture runner.
- `package.json` — `test:schema-required` + rest-d lane membership.

Commit `2fe439c6d6` (wave 1, library moves and exports):

- `.claude/skills/_shared/libraries/meta-slice/jsonld-walker.js` — new; `jsonLdNodes`, `parseJsonLd`, `arrayFromType`, `collectObjects` moved byte-verbatim from the conformance script (byte comparison verified against HEAD before editing).
- `.claude/skills/_shared/libraries/file-route/index.js` + `index.d.ts` — `canonicalRouteKey`/`emittedRouteKey` moved here (the route-key authority); verbatim bodies, typed exports.
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` — moved definitions deleted, imported back; `fileUrl` dropped from the import because `emittedRouteKey` was its only use site (behavior unchanged).
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` — walker module paragraph in the meta-mapping contract style.
- `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` — `export` on `readRules`; `propertyListKey` in the type-list form `(entityTypes, rules)` deriving `businessTypeSets` internally; its one internal call site updated. Nothing else touched; yaml untouched.

Commit `c386bd3f0a` (wave 2, script + subroutine):

- `.claude/skills/test-verify/scripts/verify-schema-required.ts` — the script per plan D3-D11: positional `<dist> <route>...`, policy-projected route join through the moved `file-route` functions, same-page `@id` merge, per-node checking with empty-counts-as-missing, `SCHEMA_INCOMPLETE_ENTITY`/`SCHEMA_JSONLD_PARSE`/`SCHEMA_REQUIRED_ROUTE_MISSING` lines on stderr, exit 1 on findings.
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — INTEGRITY CHECK step after form-delivery plus the FAIL threshold clause (criterion 2).

One deviation from the reference implementation validated at planning: the unused `export { verifyRouteSchemaRequired }` line was dropped (minimal diff; the fixture runner uses the CLI only). All mutation-pinned behavior identical.

## Proof results (all on committed head `c386bd3f0a` after the final refresh)

| Proof | Command | Result |
|---|---|---|
| criterion 1 (12 fixture cases) | `akrogon run-check --name impl-schema-required -- bun .claude/skills/test-verify/scripts/verify-schema-required-fixtures.ts` | `check impl-schema-required: 0` — 12 passed, 0 failed. Seconds. |
| criterion 3 first half | `akrogon run-check --name impl-conformance -- bun run test:schema-conformance` | `check impl-conformance: 0` — `[PASS] schema conformance fixtures verified`, unchanged expectations. Seconds. |
| criterion 3 second half | `akrogon run-check --name impl-hooks-tests -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/gate-route-binding-replay.test.ts ./.claude/hooks/tests/schema-spine.test.ts` | `check impl-hooks-tests: 0` — 43 pass, 0 fail. Seconds (~3.5 s). |
| D12 support (exports-only) | `akrogon run-check --name impl-schema-values -- bun test --isolate ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` | `check impl-schema-values: 0` — 17 pass, 0 fail incl. the yaml sha256 pin. Seconds. |
| D2 support (file-route move) | `akrogon run-check --name impl-file-route -- bun run test:file-route` | `check impl-file-route: 0` — 22 pass, 0 fail. Seconds. |
| leaf check `cheap` | `akrogon verify` | `verify leaf c386bd3f0af227a7d74a6f99c47c4808b6647f06: green` — covers `skills:typecheck` over the new TS and `lint` over the new files. |

Earlier in-pass runs (pre-final-commit states): `check impl-w1-conformance: 0`, `check impl-w1-schema-values: 0`, `check impl-w1-file-route: 0` on the wave-1 tree; `check impl-w2-fixtures: 0` (12/12) on the wave-2 pre-commit tree. All proofs rerun on the committed head per the implement-end rule; the earlier greens are superseded, not carried.

Criterion 2 has no mechanical proof by its own terms: the reviewing seat reads the subroutine step. The step text is `remediation-coverage.md` INTEGRITY CHECK: `Run `bun .claude/skills/test-verify/scripts/verify-schema-required.ts <dist> <affected-route>...` over the affected routes; a non-zero exit FAILs with the script's output.` and the FAIL threshold now includes `or the schema-required check exits non-zero`.

## Docs updated

`meta-slice.md` (walker module) and `remediation-coverage.md` (the step itself) — exactly the plan's docs checklist; no AREA.md files name the changed surfaces (checked); no other doc went stale (`verification-gates.json` descriptions remain true).

## Limitations and unverified criteria

- None unverified. Known limitation carried from plan.md: the conformance self-test never observes object-value recursion in `collectObjects` (planning evidence `plan-red-w2-nonrecursive` green); the new script's own fixtures cover that recursion for the consumer that depends on it.
- Parse-error message tails are Bun-version-dependent; fixtures match the `SCHEMA_JSONLD_PARSE:/` prefix only, per plan.

## Notes for review

- The deliberate-break evidence for every criterion-1 condition (merge, scoping, recursion, parse, empties, array types, missing route, slash normalization) and for walker-move sensitivity (W1/W3/W4) is in `plan.md` with run-check ids; all mutations were reverted before the test commit and never landed on the branch.
- No paid operations, no live actions, no credentials touched. No test files were written or edited during implement (tests locked at planning); no `Test-Change:` trailers are due because every test-side path is an addition committed at planning.

## Check.fix repair (2026-11-28, handed F1/F2)

B's initial review proved two defects in the route-to-file join: non-root `base` deployments key emitted URLs with the base prefix while remediation names routes without it (F1, also flat HTML under `trailingSlash: ignore`), and existing projects whose copied build-origin writer predates the `format`/`trailing_slash` record fields failed closed on the record before any page was read (F2). The repair replaces the record-mediated URL-policy join with direct built-file candidacy: a named route resolves to the first existing candidate in shape order (`/x/` tries `x/index.html` then `x.html`; `/x` the reverse order; `/` is `index.html`). The file layout depends on neither the base prefix nor the slash policy nor the record writer version, so both defect classes dissolve in one mechanism and no policy defaults need inventing for legacy records. Finding lines now report the route exactly as the operator named it, since no canonical URL form exists without the policy. A plan correction was recorded in `plan.md` implementation notes before implementation. The script no longer consumes `readUrlPolicy`/`canonicalRouteKey`/`emittedRouteKey` or the meta-slice file enumeration; `DIST_DIR_MISSING` fail-closed behavior for an unreadable dist is kept.

F3 (the distinct-entity finding collapse) was not handed to A and is untouched; it stays with B.

### Reproduction (pre-fix, red on the pre-fix head)

`fix-red` — new fixture cases fail exactly as reviewed: `base-subdirectory` and `ignore-flat-html` report `SCHEMA_REQUIRED_ROUTE_MISSING` for pages that exist, `legacy-record` reports `SITEMAP_ORIGIN_MALFORMED: missing format`, `slash-normalization` reports the canonical key instead of the input. Kept in implementation/check-fix-red-1795887157438-2345933.log.

### Proof on the fix commit

- `fix-schema-required` — 15/15 fixture cases green including the three new contract cases (each pairs a complete page that must pass with an incomplete one that must fail, so resolution is non-vacuous) and the updated slash-normalization expectation.
- `fix-typecheck` — `bunx tsc --noEmit -p tsconfig.skills.json` clean.
- `fix-conformance` — the conformance self-test passes (its join is untouched).
- `fix-hooks-tests` — `gate-route-binding-replay` + `schema-spine` green.
- `fix-file-route` — 22 pass, unchanged library.
- `fix-schema-values` — 17 pass including the yaml sha256 pin.
- `fix-cheap` — the configured leaf check green.
- `akrogon verify` — `verify leaf 4d3df6312ec03354e3f8ce4a7f507b7fc956397f: green`.

Commits: `test(test-verify): schema-required fixtures for the route-contract repairs` (tests first, red proven) then `4d3df6312e fix(test-verify): resolve schema-required routes by built-file shape instead of record policy`.

## Check.fix repair round 2 (2026-11-28, handed F4/F5)

B's re-check proved two defects in the round-1 resolver: shape-ordered file preference can read a complete `public/` copy instead of the incomplete source page when flat and nested files coexist (F4), and explicit public targets in base-prefixed or percent-encoded form never matched raw filenames (F5). The repair rewrites the resolver: the input percent-decodes (raw inputs decode to themselves, malformed sequences stay raw), the build record's `base` strips exactly when the input carries it — the base field exists in every writer era including the historical one, so no blind segment dropping, which keeps genuinely missing deep routes failing — and every existing file the stem can mean is checked (`x.html` and `x/index.html` alike). Union checking is fail-closed for collisions: a violation in any coexisting file fails the route, so the wrong-file escape cannot exist and no format or policy fact is needed. The resolver mechanism and evidence are recorded in the plan's implementation notes; the round-1 red-run reference B flagged is corrected to the completed log.

F3 remains unhanded and untouched.

### Reproduction (pre-fix, red on the pre-fix head)

`fix2-red` — the three new cases fail exactly as reviewed: `coexisting-shapes` exits 0 reading only the complete nested copy, `public-base-path` and `public-encoded-path` report `SCHEMA_REQUIRED_ROUTE_MISSING` for pages that exist. Kept in implementation/check-fix2-red-1795890305270-3916066.log.

### Proof on the fix commits

- `fix2-schema-required` — 18/18 fixture cases green including coexisting-shapes (the incomplete flat page now fails the route even with the complete copy beside it), public-base-path (`/docs/team` resolves and fails, `/docs/about` passes) and public-encoded-path (`/men%C3%BC` decodes, resolves and fails). All round-1 cases stay green.
- `fix2-typecheck` — `bunx tsc --noEmit -p tsconfig.skills.json` clean.
- `fix2-conformance`, `fix2-hooks-tests` — unchanged suites green.
- After the rebase onto main (the `package.json` lane conflict was resolved as main's list plus the appended `test:schema-required` entry): `fix2-schema-required-rebased` 18/18 green, then `akrogon verify` — `verify leaf f35e1d62b6aa31a890b6c84ca92719b26461f594: green`.

Commits: round-2 test commit first with full `Test-Change` citations (red proven), then the resolver fix commit.

## Check.fix repair round 3 (2026-11-28, handed F6/F7)

B's round-2 re-check proved union checking collapsed distinct pages: an incomplete unlisted nested copy failed a complete named flat page, `/docs/team` bled into `docs/team.html` because both stems were checked, and the unslashed base root `/docs` never reached the homepage. The repair rewrites resolution around the contract inputs actually carry: inputs read as public paths — the record `base` strips exactly when the input is the base or carries it as a prefix, with no literal fallback, so based routes resolve independently and the exact base strips to the root homepage. Where flat and nested files coexist, the build format discriminates: source pages emit flat under `format: file` and nested under `format: directory`, so the other shape can only be a `public/` copy the input never names; a legacy record without format selects the flat shape kit projects build with. Empirically verified against Astro before the design: `src/pages/about/index.astro` emits flat `about.html` under `format: file`, so emission depends only on the route, never the source-file shape. The round-2 union machinery (multi-file returns) simplifies to at most one file per route. The contract is recorded in the plan's implementation notes with red and green evidence, replacing the round-2 note's stale leading-segment description.

### Reproduction (pre-fix, red on the pre-fix head)

`fix3-red` — the three new cases fail exactly as reviewed: `base-collision` reports the incomplete page under both routes, `base-root-index` reports `SCHEMA_REQUIRED_ROUTE_MISSING:/docs`, `collision-flat-wins` fails the complete flat page through the nested copy's finding. Kept in implementation/check-fix3-red-1795892198992-835001.log.

### Proof on the fix commits

- `fix3-schema-required` — 21/21 fixture cases green: `collision-flat-wins` passes the complete flat page despite the incomplete nested copy, `base-collision` checks `/docs/team` and `/docs/docs/team` independently, `base-root-index` resolves `/docs` to the homepage and reads it; all round-1/2 cases stay green including the F4 inverse collision.
- `fix3-typecheck`, `fix3-conformance`, `fix3-hooks-tests` — clean/green.
- After rebase onto moved main: `fix3-schema-required-rebased` 21/21 green, then `akrogon verify` — `verify leaf 82c7deef43489fa5a95d8b8e504c7666128ce842: green`.

Commits: round-3 test commit first with full `Test-Change` citations (red proven), then the resolver fix commit.

## Check.fix repair round 4 (2026-11-28, handed F8/F9)

B's round-3 re-check proved the string-level contract itself was broken: the same spelling (`/docs/team/` under base `/docs`) legitimately names two different pages depending on whether it was derived from an affected source file or given as an explicit public target, so no resolver reading only the string can disambiguate (F8); and preserve-format builds emit index-shaped sources nested, so flat-first collision selection read the wrong page (F9). The repair changes the boundary contract instead of adding resolver guesswork: the remediation subroutine now passes affected page files as their source paths (`src/pages/x.astro`) while explicit plan targets stay public URL paths, and the CLI distinguishes the two forms. Source-form inputs resolve through Astro's emission rule — verified empirically on Astro 7.3.3 before the design: `format: file` emits every page flat regardless of source shape, `directory` emits every page nested, `preserve` mirrors the source shape — so a source path never depends on the base or on colliding public spellings. Public inputs keep round-3 strict stripping; collision selection gains preserve nested-wins. Contract recorded in the plan's implementation notes.

### Reproduction (pre-fix, red on the pre-fix head)

`fix4-red` — the three new cases fail exactly as reviewed: `preserve-index-incomplete` exits 0 reading the complete flat copy, `preserve-index-complete` exits 1 reading the incomplete flat copy, `source-derive-collide` reports the source-form input missing. Kept in implementation/check-fix4-red-1795893101061-1079387.log.

### Proof on the fix commits

- `fix4-schema-required` — 24/24 fixture cases green: `source-derive-collide` checks `docs/team.html` for the source input while `/docs/team` still checks only `team.html`; both preserve collisions select the nested emission; all prior cases stay green.
- `fix4-typecheck`, `fix4-conformance`, `fix4-hooks-tests` — clean/green.
- `akrogon verify` — `verify leaf d35cd9be565aa814978b57e514e8ff4158859a5b: green`.

Commits: round-4 test commit first with full `Test-Change` citations (red proven), then the resolver + subroutine commit.

## Check.fix repair round 5 (2026-11-28, handed F10/F12; F11 repaired by B)

B repaired F11 itself in `300be48e16` (the subroutine now passes only statically routed page files as source paths and requires plan-supplied public URLs for dynamic `[...param]` sources). Handed to A: F10 — format-based collision selection read the nested file for an explicit public target, passing the incomplete flat emission it actually names — and F12 — `src/pages/index.astro` stripped into a nested index route and read a copied `public/index/index.html` instead of the homepage emission. The repair corrects both mechanics: public-input collision selection discriminates on the input's slash rather than the format alone, because the unslashed canonical URL form is only ever served by the flat emission while a nested file canonically answers the trailing-slash route — unslashed inputs select flat in every format, slashed inputs keep the format discrimination. Source-form resolution treats the bare filename `index` as the root homepage in every format and only strips `/index` from a real directory path. Contract recorded in the plan's implementation notes.

### Reproduction (pre-fix, red on the pre-fix head)

`fix5-red` — both new cases fail exactly as reviewed: `preserve-flat-public` and `homepage-source-directory` exit 0 reading the wrong file. Kept in implementation/check-fix5-red-1795893946238-1350429.log.

### Proof on the fix commits

- `fix5-schema-required` — 26/26 fixture cases green: `/docs/guide` under preserve checks the flat emission and fails on its missing address, `src/pages/index.astro` resolves to `dist/index.html` and fails; all prior cases stay green including both slashed preserve collisions.
- `fix5-typecheck`, `fix5-conformance`, `fix5-hooks-tests` — clean/green.
- `akrogon verify` — `verify leaf 06b17ecb79968e87b1a45b045bbd4f6fa94f8552: green`.

Commits: round-5 test commit first with full `Test-Change` citations (red proven), then the resolver commit `06b17ecb79`.
