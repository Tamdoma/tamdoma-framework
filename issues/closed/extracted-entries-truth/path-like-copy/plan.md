# Plan: path-like-copy

#749 item 5, port under signpost 2a. Two classifiers keep two different regexes because their roles differ (final-check-D K1): `looksLikeRef` keeps `/`, `...` and `#` among its ref shapes; `checkLeafTargets` narrows each branch on its own boundary — the asset branch drops `#` (asset values never mean anchors) and the route branch keeps it.

## Decisions

- D1. `looksLikeRef` in `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` takes Buffalo's exact hunk: replace the three `startsWith` prefixes with `/^(\/|\.\.?\/|#)/.test(text)`; `EXTERNAL_SCHEME` and `ASSET_EXT` clauses unchanged. `/^(\/|\.\.?\/|#)/` requires `./` or `../` for dot-lead, so `...prose` and `.foo` stop reading as references while `/`, `./`, `../` and `#` still do.
- D2. `checkLeafTargets` asset branch in `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`: `pathLike` becomes `/^\.?\.?\//.test(value.trim())` (Buffalo's hunk). No `#` alternative, so `slot = '#gallery'` stays unchecked exactly as today — old `pathLike` was already false for `#`; both old and new code leave the verdict "no finding". Dotted prose (`...`, `.foo`) stops triggering the media check; `/`, `./`, `../` still do.
- D3. `checkLeafTargets` route branch for non-copy leaves: `/^[/.#]/` becomes `/^(\/|\.\.?\/|#)/` (Buffalo's hunk, main already carries the inline media-extension test Buffalo names `MEDIA_EXT`). Undeclared array leaves such as `cards[].quote` with an empty role map reach this branch via `roles.get(vocabPath) !== 'copy'` (undefined), so `...` prose stops route-checking while `#anchor`, `./x`, `/x` still do.
- D4. Buffalo's `leafRoleOf` `value` parameter and `MEDIA_VALUE` classification are not ported: they belong to the media-value-assets leaf (design exclusions). Buffalo's unrelated `candidate-binding.js` hunks (#742, #748) belong to composition-contracts. Only the three path-like hunks land.
- D5. No new proof machinery: `bun run test:check-extracted-entries` (existing fixture runner, proven on main per readiness.yaml) and `bun test --isolate ./.claude/skills/design-create-compositions/test/` (existing suite, proven on main) cover every criterion.
- D6. No credential needed: design names no variables and `akrogon status path-like-copy` prints no `Missing:` lines.
- D7. Serial-solo run: the file/criterion checklist collapses to one unit; A implements with no workers.

## Read-first

- `docs/reference-index.md` (grounding index) → `.claude/skills/AREA.md` entry points.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`looksLikeRef` ~line 509; literal-prop check ~line 812).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (`checkLeafTargets` ~line 687; `leafRoleOf`/`MEDIA_LEAF`/`TARGET_LEAF` ~line 280; `fieldRolesOf` → `declaredSectionRoles` reads `section.content_atoms[].role` else `section.shape`).
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (`client-gallery` field_roles give `images[].slot`/`images[].media_path` role `asset`).
- `.claude/skills/dev-build-astro/test/check-extracted-entries/` (fixture case layout; `pass-literal-heading` is the template).
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` (runner contract: `runs[]`, `expectIncludes`, `expectCount` defaults to `expectIncludes` length).
- `.claude/skills/design-create-compositions/test/` (bun:test files importing lib modules via `createRequire`).
- `learnings/LESSONS.md` line: Test-Change trailers cite each touched test/fixture path, one per line (history/2026-10-24).
- Buffalo read-only source: `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show 61909e327 -- "**/candidate-binding.js" "**/check-extracted-entries.js"` (the two regex hunks ported verbatim).

## Needed interfaces

No new interfaces. `checkBinding` is already exported from `candidate-binding.js` (`module.exports`); `checkLeafTargets` is internal and exercised through the checker's CLI via the fixture runner.

## File/criterion checklist

Single wave, one unit — serial-solo.

### U1: path-like literal narrowing (owns all changed + test paths)

- Owns: `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (D1), `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (D2, D3), `.claude/skills/design-create-compositions/test/path-like-copy.test.ts`, `.claude/skills/dev-build-astro/test/check-extracted-entries/path-like-copy/` (all fixture files).
- Shared test resource: none (fixture runner uses mkdtemp copies; bun:test uses pure calls).
- Depends on: nothing (tests committed first, shown red).
- Docs affected: none — the change is internal to two scripts; no SKILL.md, contracts.md or agent doc describes the regex shape. `check-extracted-entries.js` header comment needs no update (it describes producer labeling, unchanged).

### Criterion 1 (#749 Done when, item 5) → tests

| Behavior | Proof test | Command | Observation |
|---|---|---|---|
| Quote `"...the porch beam took three days"` passes the candidate-binding classifier (no `unresolved-ref`) | `path-like-copy.test.ts` case 1: `checkBinding` on literal `quote` returns `[]` | `akrogon run-check --name cb-test -- bun test --isolate ./.claude/skills/design-create-compositions/test/` | Findings array empty; red on main (old `startsWith('.')` emits `unresolved-ref quote=...the porch beam took three days`) |
| `...` value on asset-role leaf `images[0].slot` (client-gallery) passes | fixture `path-like-copy`, run `data/pass.json` expectStatus pass | `akrogon run-check --name cee-fixture -- bun run test:check-extracted-entries` | Exit 0, no findings; red on main (`unresolved-ref images[0].slot=...a porch beam we rebuilt`) |
| `...` value on undeclared `cards[0].quote` (empty role map) passes | same pass run | same | Red on main (`unresolved-ref cards[0].quote=...the porch beam took three days`) |
| Bad relative target still fails candidate-binding | `path-like-copy.test.ts` case 2: literal `quote='./missing'` → `unresolved-ref quote=./missing` | same cb-test command | `unresolved-ref` finding emitted (green on main too — regression guard) |
| Bad relative target still fails asset branch | run `data/fail-asset.json` (`slot='./missing.png'`) expectIncludes `unresolved-ref images[0].slot=./missing.png` | same cee-fixture command | Exactly 1 finding (green on main too — regression guard) |
| Bad relative target still fails route branch | run `data/fail-route.json` (`quote='./missing'`) expectIncludes `unresolved-ref cards[0].quote=./missing` | same | Exactly 1 finding (green on main too — regression guard) |
| `#` value on asset-role leaf keeps its verdict (no finding, before and after) | same pass run: `images[1].slot='#gallery'` with expectCount-implied 0 findings | same | Green on main and after — locks that no `#` alternative is added to the asset branch (K1) |

Condition trace: the only condition each done-criterion states is "a quote starting `...` passes" and "bad relative targets still fail". D1–D3 are three independent regex substitutions on independent branches; each gets a red case (`...` literal, `...` asset leaf, `...` route leaf) plus a green-on-main regression case (`./` bad target on each surface). No cross-iteration or freshness conditions exist — these are pure functions of one string value. The `...` cases were shown red against live main code in the recorded runs below; no temporary edits needed since main itself is the pre-change state.

## Red evidence recorded (pre-change, on this branch before product code)

- `check cee-fixture: 1` — `[FAIL] path-like-copy: data/pass.json expected exit 0, got 1: plumbing gallery unresolved-ref images[0].slot=...a porch beam we rebuilt / plumbing cards unresolved-ref cards[0].quote=...the porch beam took three days` (log: implementation/check-cee-fixture-1795246161825-1337389.log). The `#gallery` slot emitted nothing, matching its kept verdict.
- `check cb-test: 1` — `(fail) literal starting with "..." is not a reference`: expected `[]`, received `unresolved-ref quote=...the porch beam took three days`; the bad-relative case passed (log: implementation/check-cb-test-1795246174977-1351245.log). First cb-test run hit missing node_modules in the fresh worktree; resolved by the configured `bun install --frozen-lockfile --backend=copyfile` (log kept: check-cb-test-1795246163849-1342343.log).

## Verification

After implementation: rerun the two `akrogon run-check` commands above; both must be green with `path-like-copy` cases passing.

## Restart boundaries

None — no slow runs; two deterministic unit-scale proofs.

## Notes for review

- Design wins over brief on the asset-branch regex shape: brief and design agree (`/^\.?\.?\//`, no `#`); no conflict found.
- `#anchor` on a route-branch leaf still route-checks (`^#` kept in the route regex, `leafTargetVerdict` resolves fragment-only values `ok`) — unchanged by this leaf.
