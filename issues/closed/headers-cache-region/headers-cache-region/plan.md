# Plan: headers-cache-region

Slot A plan.synthesis. Brief and design under this folder; worktree `/home/ivan/.akrogon/worktrees/framework/headers-cache-region` at base `e092b7f3a5`.

## Baseline observed at planning

`check csp-baseline: 0` — `bun test ./.claude/hooks/tests/csp-spine.test.ts ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-headers-freshness.test.ts` → 51 pass 0 fail at base, including both stage-5 `runPrep` tests. The readiness `SITEMAP_FINALIZER_STALE` proof is stale: the fixture `site/sitemap-finalizer.cjs` is already byte-identical to the kit (md5 `b4ccefd4...`). The design's fixture-refresh collateral is a no-op; recorded as an open note for review, not work.

Env: `akrogon status` shows no `Missing:` lines; the design names no credentials. Grants: none needed (no paid or live launch).

## Read-first

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — writer; exports to extend.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` — imports the writer's `collectContributions`, `toPolicyFile`, `parseSecurityHeadersFromYaml`, `renderHeaders`.
- `.claude/skills/dev-build-redirects/scripts/emit-map.ts:22-72` — region precedent (`REGION_BEGIN/END`, `findRegionSpan`, `mergeRegion`).
- `.claude/hooks/tests/csp-headers-freshness.test.ts` — verifier CLI harness to extend (drift cases rewritten).
- `.claude/hooks/tests/csp-compiler.test.ts:275-300,500-570` — `headerBlocks` helper + whole-file shape assertions.
- `.claude/hooks/tests/csp-spine.test.ts:149-186,433-445,522-540` — `runWritePolicy`, `assertPolicySurface`, `startsWith('/*\n')` pin, stage-4/5 byte-equals.
- `dev-build-astro/kit/pattern-astro-config-template.mjs:112` — `build.assets: '_assets'` (folder the immutable rule protects).
- `dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js:128-178` — the check stage-5 runs (fixture already conforms).
- `.claude/skills/_shared/libraries/csp/effective-policy.ts:464-490` — `_headers` reader already skips `#` lines (markers inert).
- History: `git show b5fc2dc47c` (3-name baseline), `aee2701bf6` (HSTS added → 4-name), `d24e28dff4` (pre-region CSP-only emission) — pins the legacy signatures.
- Docs touched: `dev-build-astro/subroutines/phases/setup.md:88`, `post-build-gate.md:131-136,179,335`, `libraries/csp-security-guide.md:76,80`, `subroutines/phases/build-verify.md:140`.

## Decisions

- **D1** Markers `# tamdoma:headers:begin` / `# tamdoma:headers:end` exported once from `write-policy.ts` as `REGION_BEGIN`/`REGION_END` (emit-map precedent). `renderHeaders` keeps its signature but returns the region *including markers*: begin line, `/*` block, workers.dev block, `/_assets/*` `Cache-Control: public, max-age=31536000, immutable` block, end line. Callers unchanged in shape; `verify-csp-freshness` compares the shipped region to `renderHeaders` output.
- **D2** `readHeadersRegion(fileText)` exported: `null` when no marker lines; `{ region, before, after }` on a well-formed pair (region = text between markers exclusive of the marker lines); throws naming the file and line on repeated/unclosed/stray markers (emit-map rules).
- **D3** `checkHeadersRegion(foreignText, publicDir)` exported, throwing `<file>: <line and fix>` on: any indented header line before a path line; any foreign rule setting `X:` or detaching `! X:` where `X` is `cache-control` (case-insensitive) and the rule's path is not provably disjoint from `/_assets/`; a foreign `/*` rule setting/detaching any region header name; any existing entry inside `publicDir/_assets/` (fs stat). Region header names are derived from the rendered region passed in, so security.headers additions are covered. Provably disjoint per design: exact `/`, or first segment matches `^[A-Za-z0-9._~-]+$`, is not `_assets` lower-cased, not `.`/`..`, no `..` segment anywhere, no absolute URL.
- **D4** Legacy adoption (unmarked files only): blocks keyed by their path line. Signature blocks — one `/*` holding an exact-name `Content-Security-Policy` line plus only names in (3-name baseline {X-Content-Type-Options, Referrer-Policy, X-Frame-Options} or 4-name baseline + Strict-Transport-Security, case-insensitive) ∪ (current `security.headers` names); the exact `https://:version.:subdomain.workers.dev/*` rule holding only `X-Robots-Tag: noindex`; the exact `/_assets/*` rule holding only the exact Cache-Control value. Signature blocks are dropped and the region replaces the earliest signature block's span (blank separators outside spans preserved). No signature block → region inserted at head, file bytes preserved. Refusals before writing either output, naming line + fix: a CSP-only `/*` block (pre-b5fc2dc47c writer shape — ambiguous); a `/*` block with a CSP line plus any name outside baseline ∪ security.headers, or missing CSP; any partial signature; a second `/*` or workers.dev rule; an indented header line before any path line.
- **D5** Writer `run()`: compute `regionText = renderHeaders(...)` first (throws on reserved `security.headers` keys, now including `cache-control`, checked in `renderHeaders` not `mergeSecurityHeaders` — EmDash unchanged), then merge with the existing `--out-headers` file (markers → region replaced; unmarked → adopt/insert per D4; absent → region text alone), then `checkHeadersRegion` on the merged foreign text with `publicDir = dirname(resolved --out-headers)`, then write `_headers` and `csp-policy.json` last. Any throw exits before either write.
- **D6** `verify-csp-freshness.ts` never adopts. `dist/_headers` without markers → `HEADERS_STALE reason=no_region`; malformed markers → `HEADERS_STALE reason=malformed_markers`; region content ≠ `renderHeaders` → `HEADERS_STALE reason=drift` naming the first differing line's header name; absent file stays `reason=missing`. Same foreign lines run `checkHeadersRegion` with `publicDir = <project>/public`; a throw exits 1 naming line and fix. `renderHeaders` runs before the region compare so `security.headers` `Cache-Control` refusal is shared.
- **D7** New test file `.claude/hooks/tests/csp-headers-region.test.ts`: writer CLI region/adoption/refusal cases plus verifier region/refusal cases (smallest real boundary: both CLIs over mkdtemp projects, mirroring csp-headers-freshness's harness).
- **D8** `csp-headers-freshness.test.ts` drift cases rewritten to region semantics: shipped `dist/_headers` carries a region; changed line inside region → `HEADERS_STALE`; `/images/*` foreign value changed → pass; unmarked shipped file → `reason=no_region`; malformed markers → `reason=malformed_markers`. Missing-file case stays.
- **D9** `csp-spine.test.ts:445` `startsWith('/*\n')` → region property (`startsWith(REGION_BEGIN + '\n/*\n')`-equivalent via exported marker or literal); `csp-compiler.test.ts` shape tests gain the `/_assets/*` block and marker framing; `csp-headers-freshness.test.ts` whole-file drift fixtures become region-based (D8). The `headers-single-writer criterion` comment strings are updated, not the test names.
- **D10** The csp-spine `site/sitemap-finalizer.cjs` needs no diff (already kit-identical at base, verified). Unit still owns the file as a checked item.

### Open note for review (design vs live surface)

Design/criterion-5 collateral claims the fixture finalizer is stale since `6fe12d76b2`; at this base it is already identical and stage-5 passes (51/51). No repair lands; criterion-5's proof command is already green.

### Real open limitation (kept)

A foreign `workers.dev`-pattern rule setting `X-Robots-Tag` in a *marked* file is kept under the design letter (only `/*` rules collide with region headers, and only non-signature rules are collision-checked). It silently overrides the region's noindex for matching hosts. Documented here; not a stopper.

## Criteria → proof

| # | Observable result | Proof (boundary, before/after, failure caught, command) | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Fresh write = region with `/*` security block, workers.dev noindex, `/_assets/*` immutable; second write byte-identical | `public/_headers` before (absent) vs after (region bytes); catches whole-file overwrite erasing/duplicating rules | `bun test ./.claude/hooks/tests/csp-headers-region.test.ts` (region section) | seconds; rerun on writer edit |
| 2 | Unmarked seed-shaped file adopted (drifted CSP `/*`, workers.dev, `/_assets/*`, `/images/*`, comments): legacy → region, `/images/*`+comments byte-exact; foreign-only file gets head insertion; CSP-only `/*` refused | file before/after at `--out-headers`; catches line-equality matching, byte loss, silent ambiguity | same file (adoption section) | seconds; rerun on writer edit |
| 3 | Writer exits before both outputs naming line+fix: colliding Cache-Control set/detach, foreign `/*` region-header, `public/_assets/` file, partial signature, `security.headers` Cache-Control. Verifier shares collision, `public/_assets/`, security.headers refusals; no-region/malformed shipped → stale | exit code, stderr line-name, absence of both outputs; catches silent overwrite and silent staleness | same file (refusals section) | seconds; rerun on writer/verifier edit |
| 4 | Region-internal change fails freshness; noncolliding `/images/*` change passes | shipped `dist/_headers` before/after a one-line edit inside vs outside the region | `bun test ./.claude/hooks/tests/csp-headers-freshness.test.ts` (rewritten drift cases) | seconds; rerun on verifier edit |
| 5 | csp-spine stage-5 prep runs past the finalizer check; csp tests assert region properties | the three suites green end-to-end | `bun test ./.claude/hooks/tests/csp-spine.test.ts ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-headers-freshness.test.ts` | ~2s; rerun on any leaf file |

No model-choice criteria. Proof commands use existing runner (`bun test`) and the two product CLIs directly — no new proof machinery.

## Kept-condition trace (per criterion)

| Criterion | Decision | Condition | Case / reason |
|---|---|---|---|
| 1 second write identical | D1, D5 | Region is replaced in place, not appended; foreign bytes untouched between writes | Second-write test reruns the CLI on its own output and compares bytes — would catch duplication (today red: no markers) |
| 2 foreign bytes kept | D4 | Lines outside signature blocks survive byte-exact incl. comments and blank separators | `/images/*` + comment lines asserted `toBe` the seeded lines (today red: whole file overwritten) |
| 2 head insertion | D4 | Region lands before existing foreign rules; file bytes otherwise identical | Foreign-only file asserted equal to `region + original bytes` (red today) |
| 3 exits before both outputs | D5 | Neither `public/_headers` nor `csp-policy.json` is written/touched on refusal | Each refusal case asserts both paths absent/unchanged, not just exit 1 (red today: writer writes before refusing) |
| 3 verifier shares refusals | D3, D6 | Colliding shipped foreign rule exits 1 naming the line — cannot just report `drift` | Cases assert stderr names the foreign line and never prints `reason=drift` for a collision (drift word asserted absent where a named refusal applies, via distinct refusal text) |
| 4 region-internal fails | D6 | A changed line inside the region is flagged | Mutate the `/_assets/*` Cache-Control value inside a marked shipped file → `HEADERS_STALE` (today passes for wrong reason via whole-file compare; paired with the foreign-change pass case so the pair only makes sense under region semantics) |
| 4 noncolliding foreign passes | D6 | A `/images/*` value change outside the region is accepted | Pass case in same describe — today red (whole-file compare fails it) |

Deliberate-break note: all new cases run red at planning against the unmodified writer/verifier (the marker/region surface does not exist); the region-internal case additionally pairs with the foreign-pass case so the pair cannot both pass under the old whole-file compare and new region compare simultaneously. No temporary violating edits needed: every case's red output is recorded below after the test run.

## Waves

- **W1 U1 — writer region core.** Owns `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`. Markers, `readHeadersRegion`, `checkHeadersRegion`, adoption/merge, `security.headers` Cache-Control reservation in `renderHeaders`, run-order (compute → check → write). Depends on: nothing.
- **W2 U2 — verifier region compare.** Owns `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts`. Needs U1's exports (`REGION_*`, `readHeadersRegion`, `checkHeadersRegion`).
- **W3 U3 — test-suite rewrites + fixture check.** Owns `.claude/hooks/tests/csp-spine.test.ts`, `.claude/hooks/tests/csp-headers-freshness.test.ts`, `.claude/hooks/tests/fixtures/csp-spine/site/sitemap-finalizer.cjs` (verify-only, expect no diff). Needs U2 (freshness tests assert verifier behavior).
- **W3 U4 — compiler test rewrite + docs.** Owns `.claude/hooks/tests/csp-compiler.test.ts`, `dev-build-astro/subroutines/phases/setup.md`, `dev-build-astro/subroutines/phases/post-build-gate.md`, `dev-build-astro/subroutines/phases/build-verify.md`, `dev-build-astro/libraries/csp-security-guide.md`. Needs U1 (new output shape). Disjoint from U3 → shares W3.

Criterion tests written at planning: `.claude/hooks/tests/csp-headers-region.test.ts` (new) and the `csp-headers-freshness.test.ts` drift-case rewrite (existing file → `Test-Change` trailer on the test commit citing brief criteria 3-4 region semantics). U3/U4's remaining edits land in implementation.

## Agent and human docs affected

- `dev-build-astro/subroutines/phases/setup.md:88` — "writes the whole `public/_headers`" wording → region contract (U4).
- `dev-build-astro/subroutines/phases/post-build-gate.md:131-136,179,335` — `csp-freshness` paragraph + `HEADERS_STALE`/`CSP_STALE` rows → region compare, `no_region`/`malformed_markers` reasons (U4).
- `dev-build-astro/subroutines/phases/build-verify.md:140` — same `HEADERS_STALE` remediation row (U4).
- `dev-build-astro/libraries/csp-security-guide.md:76,80` — writer output + freshness paragraphs (U4).
- No agent docs (`SKILL.md`, `.claude/agents/`) affected; `dev-cf-workers-deploy/SKILL.md` byte-equal prep description unchanged by design (deploy-core compare untouched).

## Implementation notes

- 2026-11-18 check.repair: preserve noncolliding foreign `/*` blocks and repeated foreign paths during unmarked adoption, as design Q3 requires by keeping every other path block and limiting duplicate refusals to a second `/*` or workers.dev rule; D4's blanket missing-CSP refusal must not reject a wholly foreign block.
