# Review — shape-batch-retire — slot A

## Verdict

ready

## Reviewed

- Base: `e715b9961b4aeefc8082370757541afa453219b7`
- Head: `9e09986a4` (17 commits, +1754/−523 over 35 files)
- Debate: none (`debate: "no"` — expected)

## Findings

None blocking. All evidence below is fresh verification against head `9e09986a4`.

### Verified against criteria

1. **Five samples on the L04 fixture** — committed receipt `fixtures/shape-inline-trace/trace-receipt.json` records `sampled_unit_ids = [homepage, about, service-a, location-a, product-a]`; replay green.
2. **No `prep` route/`unit_execution`/parallel declarations** — `git grep` on `design-create-components/SKILL.md` returns nothing for `parallelizable`, `unit_execution`, `allowed_prep`, `route: prep`, `compute-batch-assignments`.
3. **No `design-shape-extraction-batch`/`compute-batch-assignments` refs outside `issues/`** — remaining hits are template/generic text (`_template`, `meta-create-skill`), `dev-build-astro`'s own untouched subroutine, blueprint-boundary pin tables that cite `dev-build-astro`'s `compute-batch-assignments`, and the retired-skill constant used as a negative control in `check-shape-inline-trace.ts`.
4. **`hooks:parity` + `contracts:verify` + `skills:scan` green** — 17/17, ok, compliant=91.
5. **One recorded `default`-route run replayed in `hooks:selftest`** — `bun test --isolate ./.claude/hooks/tests` → 2223 pass, 0 fail; `check-shape-inline-trace.test.ts` covers the committed receipt plus five synthetic failure modes.

### Diff walk

- SKILL.md removal is surgical: frontmatter block gone, route map keeps `default` + `targeted`, catalog row removed, `context_loading` prep target dropped. Surviving `prep/content-shape-extraction` is now described as inline logic, matching the code.
- Three blueprint `route: prep` → `route: default` flips verified; `local-business-website.md` already default.
- Deleted subroutine and skill folder are complete removals.
- Test repoints are consistent: `write-content` replaces `design-create-components` where a parallelizable skill is still needed; `design-create-mockup` replaces it where `parallelizable: true` + `batching` is exercised. New post-retire assertion (`allowed: true` with `work.items`) captures the now-admissible-but-unrouted state.
- `verify-stem-sampling.ts` synthetic case adds `unstemmed-empty`/`unstemmed-absent` (empty and absent `unit_type`) without touching the committed fixture.
- Trace pair mirrors `run-batch-lane-trace`/`check-batch-lane-trace`; receipt paths are relative so the committed fixture is replay-portable; `source_revision` ancestor check is the only workable rule for a committed receipt.

## Test-Change trailers

All commits touching `src/test-files.ts` paths carry `Test-Change:` trailers; the trailer-only empty commit `9e09986a4` cites the regenerated `context-loading-coverage.md`.

## Notes / Nits (not blocking)

- N1. `prep/content-shape-extraction` remains in the subroutines catalog. It is now documented as inline logic, which is intentional and consistent with Step 4b's wording. Not a defect.
- N2. `deliverable_dir` in `whole-skill-default.md:97` keeps the `(batch/multi-file output)` parenthetical — schema permits `work.items`, so the wording is honest. Deferred.
- N3. The trace runner took three seed-contract iterations before one run produced artifacts (missing `deliverable_dir`, missing root workspace sentinel, wrong `deliverables/` path shape). Reusable lesson recorded at `learnings/history/2026-10-07-recorded-consumer-seed-contract.md` + `LESSONS.md` line.

## Commands run

| Command | Result |
|---|---|
| `bun run test:stem-sampling` | pass |
| `bun run hooks:parity` | 17/17 |
| `bun run contracts:verify` | ok (2 pre-existing warnings) |
| `bun run skills:scan` | compliant=91, failures=0 |
| `bun run hooks:verify-libraries` | PASS, 95 skills |
| `bun run hooks:typecheck` | exit 0 |
| `bun test --isolate ./.claude/hooks/tests` | 2223 pass, 0 fail |
| `check-shape-inline-trace.ts --receipt <committed>` | `{"pass":true}` |

## 2026-10-07 — re-check after check.fix

Reviewed range: `cd27a7430..a8d21bbd4` (2 commits: fixture re-record + checksum refresh).

F2's repair replaces the fixture with a receipt recorded at `cd27a7430`, which is an ancestor of reviewed head `a8d21bbd4`. The repair diff touches only `fixtures/shape-inline-trace/` and `checksums.json`; no production or test-logic files changed, so the recording cannot be invalidated by the commits that contain it.

Verified at `a8d21bbd4`:
- `check-shape-inline-trace.ts --receipt <committed>` → `{"pass":true}`
- Receipt: `source_revision = cd27a7430` (ancestor of HEAD), five expected samples, one dispatch `design-create-components`, `opus-5-5/medium` pin, one section-inventory write, 10 hashed artifacts.
- `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 308 pass, 0 fail. The previously failing committed-receipt replay and B's F1 `phase-route-unknown` test both pass.
- `bun test --isolate ./.claude/hooks/tests` → 2188 pass, 0 fail.

Prior verdict stands; no new findings.

## 2026-10-07 — re-check after second check.fix

Reviewed range: `dc55d2d2..c5b349eac` (2 commits: fixture re-record + checksum refresh).

F2's second repair replaces the fixture with a receipt recorded at `dc55d2d2`, an ancestor of reviewed head `c5b349eac`. Repair diff is again fixture+checksums only; no production or test-logic files changed.

Verified at `c5b349eac`:
- `check-shape-inline-trace.ts --receipt <committed>` → `{"pass":true}`
- Receipt: `source_revision = dc55d2d2` (ancestor of HEAD), five expected samples, one `design-create-components` dispatch, `opus-5-5/medium` pin, one section-inventory write.
- `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 315 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests` → 2311 pass, 0 fail.

Prior verdict stands; no new findings.

## 2026-10-08 — re-check after third check.fix (durable source-binding repair)

Reviewed range: `744be0ad5..470f36ee6` (2 commits on top of the third rebased head: checker fix + checksum refresh).

The repair replaces commit-ancestry with subtree-hash binding: a recorded `source_revision` is valid when `git ls-tree <rev> -- .claude/skills/design-create-components` equals HEAD's tree for the same path. This survives rebase rewrites because tree hashes track content, not commit identity. The live-run self-check path and literal-HEAD equality are unchanged; a stale receipt on genuinely different skill source still fails.

Verified at `470f36ee6`:
- `check-shape-inline-trace.ts --receipt <committed>` → `{"pass":true}`. The committed receipt's `source_revision` (`dc55d2d2`) is not an ancestor of HEAD but shares HEAD's skill subtree hash.
- Deliberate-break proof: receipt with `source_revision` swapped to `792ee1fd6` (valid non-ancestor commit, different skill tree) still exits 1 `revision-mismatch`.
- `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 315 pass, 0 fail.
- Full selftest: 2350 pass, 0 fail.

Prior verdict stands; no new findings. The F2 source-binding fragility is resolved at the contract level rather than by another re-record.
