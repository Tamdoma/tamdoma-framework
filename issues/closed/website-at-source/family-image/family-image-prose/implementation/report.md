# Implementation report: family-image-prose

Serial-solo (plan: one unit, no workers). Prose-only leaf; no tests added or changed.

## Changes

- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — deleted Step 3B item 3 "Filename-conflict rejection" (HALT block + `shared/` exception) and the keyword-table row mapping "service slug in path" to `HALT: FILENAME_CONFLICT`; item retitled "Filename-based provenance detection", `generic|stock|placeholder` WARN row kept; deleted the Validation checkbox "No filename conflicts across services and pages". (D1)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — deleted the Phase 4D Step 2B bullet "Filename-conflict rejection: same image path assigned to multiple services -> HALT". (D2)
- `.claude/skills/_shared/schemas/media-manifest.md` — deleted "Cross-Reference Validation Rules" section 3 "Filename-Conflict Rejection"; renumbered 4→3. (D3)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — step 3b TEMPLATE bullet tail reworded: "no single photo can fan out to every entity" -> "A `by_page` entry may name one path for every member; a scalar template `media_path` is inert and never fans out." (D4)

One commit `8cb0f14ee` on `family-image-prose` over base `71f1780d1` (origin/main); 4 files, +3/−22.

## Refresh

- Fetched `origin`, rebased `family-image-prose` onto `origin/main` `71f1780d17a22b044d465f29335e90ed345ec21a` (was `f51388f168`); clean, no conflicts. `AKROGON_BASE` refreshed: `71f1780d17a22b044d465f29335e90ed345ec21a`.

## Proofs

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 P1 (literal gone) | `akrogon run-check --name family-image-literal -- bash -c '! grep -rn "FILENAME_CONFLICT" .claude/skills/'` | `8cb0f14ee` | `check family-image-literal: 0` — kept log `implementation/check-family-image-literal-1795494972766-2227212.log` |
| 1 P2 (ban sentence gone) | `akrogon run-check --name family-image-fanout -- bash -c '! grep -rn "no single photo can fan out" .claude/skills/'` | `8cb0f14ee` | `check family-image-fanout: 0` — kept log `implementation/check-family-image-fanout-1795494974698-2229644.log` |
| checks | `akrogon verify` (runs `bun run framework:verify:cheap` on fresh checkout) | `8cb0f14ee` | `verify leaf 8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a: green` |

Criterion 1's choice part — whether the surviving prose permits one reviewed image across members/pages and the reword states the scalar rule — is the reviewing seat's read of the four diffs per the plan; not proven mechanically. Both P1/P2 were shown red on the pre-change head at planning (kept logs `check-family-image-literal-1795494887902-1954924.log`, `check-family-image-fanout-1795494889617-2093707.log`).

## Notes

- No `Test-Change` trailers needed: no `src/test-files.ts`-matched path changed.
- No worker worktrees, no paid calls, no credentials used (`Missing:` empty at plan and implement).
- Known limitation: recorded transcript fixtures under `.claude/hooks/tests/fixtures/` still quote the deleted wording — recorded replay input, not live text (design B R2).
- `template-composition.md` untouched: the `by_page` permission line landed at base via 3f3dd8779c (composer-picks-photos), matching the design's leaf correction.
- No doc outside the four became stale: grep found no inbound references to `FILENAME_CONFLICT`, the deleted checkbox, or media-manifest.md "section 4".
