# Implementation report: family-membership-resolver

Base: `09f8b8047` → head `3d15e2a55` (branch `family-membership-resolver`), 12 commits, 118 files, +15337/-154.

## What landed

- **U1 (69f7fecde)** — `.claude/skills/_shared/scripts/family-membership.ts`: `resolveFamilies` + `check` CLI (`--compositions --writer-manifest --secondary`), 8 named errors routed to producers; `family-resolver.test.ts` (14 tests); `fixtures/composition-spine/` pack (happy, 8 negatives, moved, oversized).
- **U2 (9ed185145)** — planner handoff: `page-planner.md` manifest template units gain `members` (all members; `content_files` stays 2-3 samples); `design-compose-batch` `reads.create` gains `members`; `template-composition.md` + `contracts.md` make `pages[]` the authoritative membership (writer `unit_id` join); `composition-validator.md` Gate 0 = resolver `check`; SKILL.md Step 5 names the check + consumed-revision rerun.
- **U3 (42f10db94)** — dev-build-astro instruction readers rewired: `compute-content-batch-assignments.md` (Step 1 classification from resolver, `script_families` = resolved members, extractor `--members` contract), `compute-batch-assignments.md`, `coverage.md`, `page-assembly.md`, `whole-skill-default.md`, one stale SKILL.md claim.
- **U4 (22c24b315)** — code readers: `extract-template-family.ts` requires `--members` + `--writer-manifest`, `page_type` walk deleted; `verify-composition-coverage.js` scopes family data-file validation to `pages[]` with strict stale-member violation; `verify-composition-rules-fixtures.js` gains `PAGES_REQUIRED` + negative fixture; runner + fixtures updated (Test-Change trailers).
- **U5 (7 commits → bab7f3f6b..63c54fce9)** — real recorded runs via `launchSkillSession` (`skipPermissions: false`, consumer `.temp/proof-34b/consumer`): stage-1 planner produced manifest `members` = all 5 service members (`fit batch=1 pages=2 size=52270` exit 0); stage-2 composer wrote `templates/service.json` with `pages[]` = all 5 members; `checkChildTier` pass on every dispatch (`claude-opus-5-5`/medium). `composition-spine.test.ts` (15 tests): stage 1 replay + stage 4 real resolver; `record-composition-spine.ts` committed with `--resume`/foreign-wipe retry; `checksums.json` regenerated.
- **3d15e2a55** — trailer-only commit adding the `Test-Change:` trailer for `batch-size-fit.test.ts` (fixture repair for the new `members` required-key).

## Done-criteria evidence

1. Handoff + `pages[]`: `composition-spine.test.ts` stage 1 asserts recorded manifest `members` == fixture census and recorded composition `pages[]` == member set — green.
2. Real planner→composer pipeline: recordings committed under `fixtures/composition-spine/recordings/` (meta + capture command + revision); `pages[]`/census diff empty; hand-written member list excluded by construction (composer input was the planner's batch handoff).
3. Oversized refusal: `family-resolver.test.ts` drives `batch-lane.ts fit` on the oversized fixture → `reason=unit-over-limit unit=service size=397610` exit 1.
4. Decoy: `decoy/` extractor fixture (writer `page_type: service`, not in `pages[]`) → `about.json` absent; resolver `custom` fixture green.
5. 8 named errors: one negative fixture each, CLI exit 1 with `{error, unit, producer}` — green.
6. SECONDARY list passes; missing composition without listing → `UNASSIGNED_PAGE` — green.
7. `moved/` fixture: member in new family only; coverage checker rejects stale file under old family — green.
8. Single resolver module consumed by extractor (via `--members`), validator, batching docs and checkers (`pages[]` is the resolver's own input) — consistency test asserts resolver output == composition `pages[]`.
9. `generated:` units excluded; writer-authored 404 without marker → `UNASSIGNED_PAGE` — green.
10. `bun run hooks:selftest`: 2235 pass / 0 fail, includes `composition-spine.test.ts` stages 1+4.

## Commands run

- `bun install` — 599 pkgs.
- `AKROGON_BASE=09f8b8047… bun run hooks:parity` — 17 pass.
- `bun run contracts:verify` — ok (pre-existing warnings in test-audit-backlink-portfolio only).
- `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` — 14 pass.
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` — 15 pass.
- `bun run hooks:selftest` — 2235 pass, 0 fail [~117s].
- `bun run hooks:typecheck` — clean.
- `verify-extract-template-family-fixtures.ts` — 6/6 PASS; `verify-composition-rules-fixtures.js` — all PASS.
- Live runs (minutes): stage-1 planner session ce00f568, stage-2 composer dispatch a10c94a2; both recorded with capture argv in meta.json.

## check.fix repairs (B findings, repair head e2e6e802c)

B's initial review recorded four Fixes; B repaired F1 (`7a1d33c8c` test / `3f2d8aa8f` fix — `UNIT_NO_ARTIFACT` for assigned census units with missing writer files) and F2 (`a7f1e950a` test / `9cc3ca874` fix — `SECONDARY_AND_COMPOSITION` conflict error) in check.repair, and handed F3/F4 to A.

- **F3 (reader consistency, criterion 8)**: `reader-consistency.test.ts` (9 tests) + `fixtures/reader-consistency/` prove the shared member set across every named reader at its real boundary: resolver `families.service` = 5 members (decoy stays custom); batching's produced `script_families` work list feeds `extract-template-family.ts --members` writing exactly those files; the fixture `_registry.ts` (`listServiceSlugs` per the documented MEMBERS pattern) enumerates exactly the resolver set for assembly `getStaticPaths`; `checkCompositionParity`/`checkCustomPageFileStrategy` pass on the emitted page set and fail when the route moves; strict coverage rejects stale `moved-away.json` then passes on exactly the members; `validateCompositionRules` (now exported from the rules runner) consumes this fixture's `pages[]` and ignores undeclared slugs. Deliberate divergence proven red: a folder-scan registry adds `moved-away` and splits from the resolver set; dropping a member from `pages[]` yields `UNASSIGNED_PAGE` + stale-file violation. Commits `016e1443c`, `40ef3cb49` (+ checksums `e8c8e6004`).
- **F4 (stage-2 writer recording, criterion 2)**: `record-composition-spine.ts` gained a stage-0 `write-content` launch; the recorded writer run produced `manifest.yaml` units + all 7 content pages, and the planner/composer were re-recorded consuming that real writer output (commits `8965cd76e`, `9a351bca2`; writer + batch children tier-checked `claude-sonnet-5-5`/high, composer `claude-opus-5-5`/medium). Stage-2 stand-in in `composition-spine.test.ts` replaced by real replay on the writer recording.
- `checksums.json` regenerated after the test additions (`e2e6e802c`).

## Post-repair verification

- `bun run hooks:selftest` — 2250 pass, 0 fail (151 files).
- `AKROGON_BASE=09f8b8047… bun run hooks:parity` — 17 pass; `bun run contracts:verify` — ok; `bun run hooks:typecheck` — clean.
- `bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts` — 6 pass.
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` — 16 pass.

## Known limitations

- Recording meta carries `source_revision c78ac5a7`/`9cc3ca87`-era heads; the write-content recording meta carries the writer-run revision.
- `batch-lane sync` does not flip statuses on the emitted manifest's indent convention, so recorded writer units stay `pending`; completion is asserted on the recorded page files (upstream quirk, untouched).
- `composition-checks.js` cited regions enumerate dynamic routes, not members — verified no membership-sensitive lines, unchanged.
- `--members` and `composition.pages[]` are not cross-checked inside the extractor (both trace to the resolver); divergence surfaces at Gate 0/dispatch.
- Sibling contention on `.temp/proof-34b/consumer` required flock + retry logic; recordings are complete and committed.

## Unverified criteria

None.

## check.fix F4 addendum (worker U6)

- **F4 (d5cadd1fe + b9587fac5)** — real write-content run recorded via `launchSkillSession` (`skipPermissions: false`, consumer `.temp/proof-34b/consumer`): prep child emitted 7 unit specs, `manifest.yaml` census and published `_batch-assignments.yaml`; `batch-lane create` produced 1 write-batch handoff; write-batch child wrote all 7 member pages. Planner + composer re-recorded consuming the writer output: planner `service` unit carries 5 members with writer `source_ref`/`route`, composer `templates/service.json` `pages[]` = all 5 service unit_ids. `checkChildTier` passes on write-content + write-batch (`claude-sonnet-5-5`/high) and design-compose-batch (`claude-opus-5-5`/medium). Stage-2 and stage-4 stand-ins replaced with real replay; `live/content` deleted (16 tests).

## Merge-failure repair (F5)

- B's merge check `bun run framework:verify` failed at lint: `extract-template-family.ts:539` `let manifest;` implicit any. Fixed by typing the binding `WriterManifest` (`cc4579f58`).
- Post-repair: `biome lint .` error-level clean (1188 files, 0 errors); `hooks:parity` 23 pass; `contracts:verify` ok; `hooks:selftest` 2268 pass / 0 fail; `verify-extract-template-family-fixtures.ts` 6/6 pass.
- Rebased lane head: `cc4579f58` on resolved head `b6b88a900`.

## Merge-failure repair (F6/F7, attempt 2)

- B's second merge rebase (`c8b7f7954` → base `23a062d5`) preserved upstream `composition-authority-spine.test.ts`; two checks went red on the combined tree.
- **F6**: upstream stage-6 extraction parity invoked the extractor without `--members`/`--writer-manifest`. The test now derives `members.json` from the recorded composition's `pages[]` and generates a `manifest.yaml` census (unit_id + path + route per member); recorded page-data parity assertions unchanged.
- **F7**: upstream `validateSourceMarkers` now requires every slug in `writtenSections` to carry all declared writer sources; `clean` fixture entries now list `hero+body` per template member and `hero+cta` for about. Member-scope and orphan assertions unchanged.
- Commit `7df6d377d`. Selftest 2372 pass / 0 fail; reader-consistency 9/9; authority-spine 20/20.

## Merge-failure repair (F8, attempt 3)

- 18 upstream content-authority extractor fixtures lacked `pages[]`. Added `"pages": ["plumbing"]` to each composition (19 files, 19 one-line insertions), matching each fixture's writer census. Commit `15c45fb3a`.
- `verify-extract-template-family-fixtures.ts`: 25 PASS / 0 FAIL including all 18 previously failing cases.
- Full `bun run framework:verify` on this head: exit 0 (framework:verify:fast + core, core 1990.54s). Log: `implementation/merge-verify-a.log`.
