# Plan: redirect-region (#675)

Seat: A, plan.synthesis. Brief and design read 2026-11-18 at worktree `9ed11cb185`. No `grounding.index` exists in this repo (gap: the configured read-first index is absent; `akrogon.yaml` holds only `issues_repo`). `learnings/LESSONS.md` read; no lesson matches this leaf's mechanism. Brief/design conflict: none found. Design "Open for the plan:" questions: none present. Credentials: `akrogon status redirect-region` shows `env_names: []` and no `Missing:` lines; readiness `grants: []`, so no paid or live operation exists in this leaf and no grant count lines are needed.

Baseline proof carried from readiness: `bun run test:redirect-continuity:fixtures` exit 0, 62 passed, at `c80cc28166` (read-only run).

## Decisions

- D1 Marker contract. Region ownership is defined by two marker lines, matched by trimmed whole-line equality: `# tamdoma:redirects:begin` and `# tamdoma:redirects:end`. The strings are locked by the brief. `emit-map.ts` exports `REGION_BEGIN` and `REGION_END`; `verify-redirect-continuity.ts` exports the same two constants as a kept second copy (the verifier imports nothing from `dev-build-redirects`, per `dev-build-redirects/kit/quickref.md`). A fixture agreement test asserts both modules export these exact strings.
- D2 Emission merge. `emitRedirects(approvedPath, outputPath, pagesRoot)` keeps its signature and its `RenderedRedirects` return. Steps: read the file (missing file reads as empty); scan markers (D7 wording); conflict-check foreign three-field lines against the new region lines; splice; write `${outputPath}.tmp` then rename (atomic, same pattern as `writeJsonAtomic`). Region content is `REGION_BEGIN` + rendered map rules + `REGION_END`, LF-newlines, always produced even when the map emits zero rules.
  - D2a Marker scan. Lines whose trimmed text equals either marker. Violations: a marker appearing while a region is already open or after one closed (repeated), an `end` with no open `begin` (stray, counts as the repeated-marker violation class), and a `begin` never closed (unclosed). Each throws before any write, naming `line <N>` and the marker string. A structurally valid region is replaced in place; its position is not moved.
  - D2b Same-source conflict. For each foreign line outside the region with exactly three whitespace-separated fields, compare field one literally (no normalization) to each new region line's source. Literal source equality plus identical full trimmed line means allowed (criterion 4). Literal source equality with any different target or status throws before any write, naming both lines, the foreign line number, and `redirect-map-review`. Foreign lines with other field counts are foreign text and never conflict.
  - D2c Placement without markers. Insert the region block immediately before the first line that is neither blank nor `#`-comment (leading comments and blank lines stay above it). With no such line, append at end; if the file is non-empty and does not end in `\n`, prepend one `\n` before the block. Every other byte of the file is untouched; foreign lines keep their original line endings because merge operates on `split("\n")` segments rejoined with `\n` (CR `\r` stays attached to its line).
- D3 Verifier file model. `verify-redirect-continuity.ts` scans the file once: marker violations produce the same `line <N>` errors as the emitter (D2a). Lines between a valid marker pair are region lines; every other line is foreign. Region lines parse under the existing strict rule (three fields + canonical source; `Malformed redirect rule` and `not canonical path-only syntax` unchanged). Foreign lines split into: three-field lines -> rules keyed by literal source (no canonical check, no status check); anything else -> foreign text, one budget line, never a parse error, never a chain node.
- D4 First-match chain graph. Built over all rules (region + foreign three-field): `staticBySource` maps each literal source to its top-most rule in file order (later same-source lines are dead, per Cloudflare top-most-wins); `dynamicRules` are three-field foreign rules whose source contains `*` or `:` in file order. Lookup of a normalized pathname: exact static hit first, else first matching dynamic rule (static-before-dynamic, per Cloudflare). Splat match: a trailing `*` matches when the pathname starts with the source's literal prefix. Placeholder match: a `:name` segment matches exactly one non-empty segment. Hop statuses are `301, 302, 303, 307, 308`; `200` and every other status end the path (a `200` rewrite is not a hop; B correction). Hop targets normalize via the existing `normalizePath`; `http(s):` targets end the path (external). Walks start from every static source; dynamic sources start no walk. A path "contains a region line" when any hop's winning rule came from region lines (the rule, not the source string, carries region membership). Report `Redirect chain detected: <n0> -> ... -> <nk>` for a region-involving path with 2+ hops, `Redirect loop detected: <n0> -> ... -> <n0>` on revisit. Splat/placeholder substitution in dynamic targets is not performed; the dynamic target is an opaque terminal unless it literally equals a static source (D, recorded as a limitation).
- D5 Check scoping (existing errors keep their wording):
  - Region rules only: `Malformed redirect rule`, `not canonical path-only syntax`, `is not 301`, `Duplicate redirect rule source` (also fires when a foreign three-field rule shares a region rule's exact source with different content), `Unexpected emitted rule source`, `Emitted rule source shadows a built page`, missing/emitted-target parity (`Missing emitted rule`, `Emitted target mismatch`, `Redirect target is not terminal`).
  - Whole file: budget — `Redirect rule budget exceeded: <n> static rules > 2000` and `... <n> dynamic rules > 100`. Static count = region rules + foreign three-field rules + foreign text lines; dynamic count = foreign three-field rules whose source contains `*` or `:`. Comments, blanks, and marker lines count zero.
  - Unchanged: public/dist byte-equality, inventory coverage and parity, live-route and external-target checks, origin match, Wrangler shape.
  - `emitted_rule_count` now counts region rules (schema field unchanged).
  - A file with no markers has an empty region: map parity reports `Missing emitted rule` per expected form, no marker error (design's phase-order reading).
- D6 Test placement. All new cases land in `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (the existing `bun run test:redirect-continuity:fixtures` runner). New helpers: `REGION_BEGIN`/`REGION_END` literals, `regionBlock`, `emitTo`, `writeApproved`, `regionMapEntries`, `REGION_LINES`; reuses `scratchSite`, `scratchMap`, `verifyReport`, `renderRedirects`.
- D7 Error wording pins (asserted by the new tests): chain/loop messages per D4; budget messages per D5; marker errors contain `line <N>`; the emission conflict error contains the foreign line, the region line, and `redirect-map-review`.

## Read-first paths

- `.claude/skills/dev-build-redirects/scripts/emit-map.ts` — `emitRedirects`, `renderRedirects`, `RenderedRedirects`
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `normalizeTarget`, `assertUniqueSources`, `collectAstroRoutes`, `writeJsonAtomic` pattern
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` — `parseRules`, `validateRules`, `detectChains`, `buildApprovedContext`, `expectedForms`, `validateEmittedSources`, `validateRedirectEntry`
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — `createFixture`, `scratchSite`, `scratchContinuity`, `verifyReport`, `runEmit`, `EMIT_SCRIPT`
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` `readRedirectRules` — skips `#` and `*`/`:` sources; no change needed
- `.claude/extensions/redirect-continuity/extension.yaml` — emission runs before verify; `public_redirects_path`, `dist_root` unchanged
- Design: `issues/chart/installed-site-recovery/forks/recovery-shape.md` (Q1 outcome, first-match semantics, 200-rewrite non-hop, foreign-text rule)

## Waves

Wave 1 (2 units, disjoint paths, no shared test resource, no inter-unit dependency beyond the pinned interfaces above):

- U1 — emit region. Paths: `.claude/skills/dev-build-redirects/scripts/emit-map.ts`, `.claude/skills/dev-build-redirects/subroutines/phases/emit-map.md`. Implements D1 (exports), D2. Depends on: none.
- U2 — verifier region scoping. Paths: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`, `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`, `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (rescope existing tests to region-wrapped files: `createFixture` and every test that writes `_redirects` content must wrap emitted lines via `regionBlock(rendered)` or equivalent; emission tests asserting exact file bytes must expect the region-wrapped output; tests that assert on hand-written rule files now write them as foreign lines inside the same file). Implements D1, D3–D5. Depends on: none (D7 pins make U1's output deterministic).

Not serial-solo: wave 1 holds two units.

## Criterion proofs

Runner: `bun run test:redirect-continuity:fixtures` (one direct `bun` invocation of the existing suite, per `package.json`). Boundary: the fixture runner exercises the real `emit-map.ts` CLI via `spawnSync(process.execPath, …)` and calls `verifyRedirectContinuity` in-process on real files in `os.tmpdir()` — the same entry points the extension runs. Size: minutes (62+ tests with subprocess spawns). Rerun trigger: any change under `emit-map.ts`, `redirect-contract.ts`, `verify-redirect-continuity.ts`, or the fixtures file.

| # | Criterion | Proof (test name) | What it catches | Red evidence |
|---|-----------|-------------------|-----------------|--------------|
| 1 | Foreign lines byte-identical, region above first non-comment rule | `region emission keeps foreign lines byte-exact above the first rule` | Whole-file overwrite, wrong placement, line-ending rewrite | FAIL at head: emit output is map-rules only, `!==` expected marked file |
| 2 | Second emission changes no byte | `a second emission of the same map changes no byte` | Non-idempotent splice, marker drift | FAIL at head: emitted file has no `REGION_BEGIN` |
| 3 | Missing/empty file ends with region only | `a missing or empty _redirects ends up holding the region only` | Missing-file crash, content-less write | FAIL at head: output lacks markers |
| 4 | Identical foreign 301 rule passes, no duplicate | `a foreign line identical to a region rule stands and is no duplicate` | Whole-file duplicate check, foreign wipe | FAIL at head: emit wipes the foreign line |
| 5 | Same-source differing foreign rule refuses before write, names both lines + `redirect-map-review`, file unchanged | `a same-source foreign rule with different content refuses emission before writing` | Silent overwrite, post-write refusal, missing review pointer | FAIL at head: emit exits 0 |
| 6 | Verifier passes 302/200-rewrite/malformed/non-canonical foreign lines and foreign-only chain+dup | `foreign lines join no checks` | Whole-file 301-only, malformed, duplicate and chain checks | FAIL at head: `not 301`, `Malformed`, `Duplicate`, `Unexpected emitted rule source` |
| 7 | Chains/loops through a region line both directions, splat+placeholder match, 200-rewrite not a hop | `chains and loops through a region line are reported` | Exact-match-only graph, foreign hops ignored, 200 treated as hop | FAIL at head: no splat hop (`/legacy` chain unreported); `not 301` on `/news/today` |
| 8 | Whole-file budget: >2000 static or >100 dynamic fails | `the budget counts the whole file` | Region-only budget, missing dynamic count | FAIL at head: no `static`/`dynamic` budget wording; boundary file rejected |
| 9 | Unclosed/repeated markers refuse emitter + verifier, naming the line | `unclosed and repeated region markers refuse emission and fail verification naming the line` | Silent marker ignore, write over broken region | FAIL at head: emit exits 0, verify sees only comments |
| — | Marker agreement (design standing line) | `emitter and verifier region markers stay identical` | Marker-string drift between the two kept copies | FAIL at head: exports undefined |

## Decision-condition trace

- D2a markers → C9 refusal before write: T9 three shapes (unclosed L1, repeated-begin L5, stray-end L1) for emit and verify. At head all refuse nothing → red by missing behavior; no reachable edit shows C9 red on old code because the old code has no region concept — traced reason: condition unobservable at base.
- D2b conflict → C5 "before writing"/"file unchanged"/"names both lines": T5 asserts non-zero exit, stderr contents, byte-unchanged file. Head-red via successful overwrite.
- D2c placement → C1 "above the first non-comment rule" and byte-identity: T1 asserts exact full-file equality for three layouts (leading comments, rule-first, comments-only). Head-red via whole-file overwrite.
- D3 foreign leniency → C6 "stays foreign text, joins no chain": T6 PASS assertion. Head-red via strict-parse errors.
- D4 graph → C7 "either direction", "splat or placeholder", "200 not a hop": T7 asserts `/into-region` (foreign→region), `/moved` loop (region→foreign 301), `/legacy` (splat), `/vid` (placeholder), and negative `/news/today`+`/page` (200 rewrite). Head-green risk for `/into-region`+`/moved` (old `detectChains` reports them) — teeth shown by temp-edit run TE-2 below.
- D5 budget → C8 "exceed 2,000 or 100 fails even when the region alone is within bounds": T8 overflows via foreign lines only. Static-overflow assert is head-green in substance (old code fails 2001 rules) — teeth shown by temp-edit run TE-1; the dynamic and boundary-accept asserts are head-red.
- D5 scoping → C4/C6 not-flagging: T4 `!uplicate`, T6 `errors === []`. Head-red via whole-file checks.
- D1 agreement → design's kept-second-copy: T10 equality of both modules' exports. Head-red (undefined).

Temp-edit red demonstrations (each reverted before the test commit):

- TE-1: `validateRules` budget guard `rules.length > 2_000` → `> 2_001`, run `bun run test:redirect-continuity:fixtures`: T8 fails `2001 whole-file static rules should fail the budget` (no `2001 static` error reported) — the assertion observes the whole-file budget. Log: `check redirect-region-te1-budget-break: 1 .../check-redirect-region-te1-budget-break-1794994038073-3746202.log`. Reverted.
- TE-2: `detectChains` early `return`, same run: T7 fails `foreign-to-region chain should be reported` (and every chain/loop assert) and existing `chains and loops fail independently` fails `expected chain error` — chain reporting is observed, not vacuous. Log: `check redirect-region-te2-chain-break: 1 .../check-redirect-region-te2-chain-break-1794994053033-3755873.log`. Reverted.

A count over cases where the condition holds is not used anywhere as proof.

## Limitations (preserved, named for review)

- A region inserted by hand below foreign rules is not relocated; the verifier checks no region position (emission is the only writer in practice).
- Dynamic `_redirects` targets with `*`/`:` substitution are opaque terminals; a splat chain deeper than one hop through another dynamic rule is not traced.
- Foreign non-3-field lines count toward the static budget as one line each (design E: "counts one line toward the budget").
- `verify-href-gate.js` and `post-build-gate.md` need no change: it already skips `#` and `*`/`:` sources in `dist/_redirects`.

## Docs affected (one line each)

- `.claude/skills/dev-build-redirects/subroutines/phases/emit-map.md` — state the region block, placement rule, same-source refusal with `redirect-map-review`, atomic write (U1).
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — state the region-scoped checks, first-match chain graph, foreign-line treatment, whole-file budget (U2).
- No other doc changes: `dev-build-redirects/SKILL.md`, `kit/quickref.md`, `test-verify/SKILL.md`, `extension.yaml`, `post-build-gate.md` all stay literally true.

## Existing-test rescaping (U2)

Known existing fixture tests that must be re-scoped, all inside the same file: `createFixture` (wrap `rendered.content` in `regionBlock`), `missing and stale dist redirects fail`, `non-301 rules and slash omissions fail`, `rules outside the approved map fail`, `noncanonical emitted sources fail closed`, `chains and loops fail independently`, `emitted rule sources never shadow built pages`, `emit and verify agree`, `external rows retain both forms`, `list inventory runs the real propose freeze emit verify chain`, `runEmit` byte assertions. Their criterion intent is preserved: emitted-map rules now live inside the region; hand-written negative cases become region lines or foreign lines as their defect class dictates.

## Commit order

1. This commit: `plan.md` additions only are outside the branch; the fixture test additions commit on `redirect-region` first, with `Test-Change` trailer naming the file and the added cases.
2. U1 + U2 implementation land after.

## Check evidence

- `akrogon run-check --name redirect-region-criteria-2 -- bun run test:redirect-continuity:fixtures` → `check redirect-region-criteria-2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-redirect-region-criteria-2-1794994025655-3734844.log`. 62 existing tests pass; all 10 new tests fail at head for the missing region behavior (emission prints unmarked whole-file output and exits 0; verifier reports whole-file `Malformed`/`not 301`/`Duplicate`/`Unexpected emitted rule source`; no `line N` marker error; marker exports undefined). The first run `check redirect-region-criteria: 1 .../check-redirect-region-criteria-1794993986455-3709839.log` showed the same reds plus a fixture-data flaw in T7 (dir-built exact URLs need the trailing slash; fixed in-place before the evidence run).
- `akrogon run-check --name redirect-region-typecheck2 -- bun run skills:typecheck` → `check redirect-region-typecheck2: 0`.
- Tests committed on `redirect-region`: `1282842b5` (`Test-Change` trailer).

## Implementation notes

- 2026-11-18, check.repair B: Apply brief criterion 4 field equality regardless of whitespace (D2b/D5); honor criterion 7 and recovery-shape both directions by counting terminal external hops, matching suffix splats and starting walks through foreign dynamic sources (D4); preserve recovery-shape foreign-only graph leniency for fragment destinations; count static and dynamic budgets independently under criterion 8 and recovery-shape 2,000 static / 100 dynamic limits (D5). These required steps were missing or narrowed in the original plan.
