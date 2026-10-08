# Implementation report — selection-active-set

Base: `d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b` (rebased onto origin/main during B's merge attempt)
Head: `4f0aaba14` (worktree `issues/worktrees/selection-active-set`, branch `selection-active-set`)
Mode: delegated, 3 waves (U1-U3, U4-U6, U7). All 7 units landed; all worker worktrees removed.

## check.review + check.repair

A reviewed `5706d077f`: verdict **nits**, 4 deferred items (`review-A.md`). B's blind review returned **fix** with F1-F8 (`review-B.md`); B repaired F1-F7 in `check.repair` (final head `deb37c7e7`, selftest 2228/0, connector 59/59, rendered-review 16/16 incl. real-browser imported-design cases). B handed **F8 (pre-refine freshness)** to A.

A repaired F8 in `deca67296`: new `check-refine-freshness.ts` in `design-create-mockup/scripts` gates `mockups-refine` Step 1 — re-hashes the chosen artifact + full local dependency closure (shared `mockup-dependencies.ts`) against accepted `_variant-review/summary.json`; `final.html` keeps the refine-round exemption; explicit `chosen_variant_path` overrides are covered the same way. Wired into `whole-skill-mockup-refine.md` Step 1, the blueprint checkpoint contract, and `test:variant-review`. Self-test: 8/8 (clean, edited-html, edited-dep, deleted-dep, final-exempt, not-accepted, missing summary, fresh-review-permits).

## Re-verification at `deca67296`

- `hooks:parity` 17/0, `contracts:verify` ok, `hooks:typecheck` clean, `test:variant-plan` ok.
- `hooks:selftest`: 2228 pass, 0 fail, 148 files (~117s).
- `verify-connector-fixtures.ts` 59/59; `check-review-summary --self-test` all pass; coverage fixtures 30/30.
- `check-refine-freshness.ts --self-test`: 8/8.
- `review-variants.mjs --self-test`: slow (~503s per B's completed merge-check run); all 16 cases pass — `merge-framework-verify.log`.

## check.fix round 3 — interrupted merge gate

B's solo-merge attempt `06de5927` had `framework:verify` SIGTERMed mid-browser-group (tested head `4ea5e876` rebased onto `a1805af10`; all ordinary checks green). A re-ran the full gate head-to-tail: `AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8 bun run framework:verify` completed in 1989.75s core / 164.59s fast, every child Done, zero real failures — `merge2-verify/framework-verify-A.log` in the leaf. The variant-review browser group completed in 503.24s (incl. all 16 rendered cases, 8 refine-freshness cases, 3 canonical-path CLI tests); schema gate reports zero unbumped paths (F10 held). The SIGTERM correlates with concurrent `framework:verify`/`test:changed` suites running in the `log-facts-reader` worktree — resource contention, not a defect; no code change needed.

## check.fix round 2 — F9, F10

- **F9** (B, check.repair): `check-refine-freshness` canonical `/.spec`/repo-relative path resolution via `resolveRepoPathField`; commits `35c2272da` (test) + `b59ff27ef` (fix).
- Rebase `607844830 -> 85f6f9711` onto `d47a80ab8`: `pretool-bash-astro-init.ts` deleted on main; forked-writer refusal moved to `pretool-bash-lease.ts`.
- **F10** (A, `4f0aaba14`): `state-workspace.schema.yaml` version 1.1.1 -> 1.1.2 for the added selection fields; `test:schema-version-bumps` green. `hooks:parity` 17/0, `contracts:verify` ok.

## What changed

| Commit | Unit | Change |
|---|---|---|
| `8a1b50816` | U1 | `active-set.ts` reader (`readActiveSet`, `selectedArtifactDeps`, CLI). `pairMockups` accepts `artifacts?`; regex widened to `variant-\d+-` (fixes the variant-100 match bug at HEAD). `coverage-core` resolves the active set via `inputs.assignments_path`/`state_path`. `review-variants.mjs` uses the reader, gains `--state`, `missing_output`, `PLAN_REQUIREMENTS_MISSING`. |
| `b75cd4ebc` | U2 | `select-mockup.ts` writer (`select` real, `import` stub), `validate-selection-fields.ts` guard wired before `validateOrchestratorWork`, Bash pretool fork block, schema + template fields (`selected_artifact_path`, `selected_artifact_hash`, `selection_log`). |
| `dd24d4fdd` | U3 | `verify-variant-plan.ts` count gates → `>=1` + cardinality agreement. `check-review-summary.ts` `p2: 'not_applicable'` (mandatory for single-artifact, forbidden for multi). Pass fixtures `pass-count-1`/`pass-count-12`; doc de-threeing. |
| `eb9e386a3` | U4 | Real `import` subcommand via `lib/mockup-import.ts` (dep-closure BFS over src/href/poster/action, srcset, `url()`, static imports; mkdtemp staging → atomic rename into `imported/<slug>-<hash8>/`). Refusals ESCAPE/UNRESOLVED/ALREADY_INSIDE/SOURCE_ROOT/ARTIFACT_MISSING. Shared `admitSelected`, `source:'imported'`. |
| `08585ab79` | U5 | `check-review-evidence.ts` freshness vs `selected_artifact_hash` + dep hashes vs summary `files[]` (`REVIEW_EVIDENCE_STALE`). Finalize/repair consumers route through the active set. |
| `6a7afd751` | U6 | `stage-publish-set.ts`, `generate-gallery.ts`, `handoff-resolver.ts` `resolveChosenVariant` selection-aware; `--state` flags; connector fixture cases. |
| `2312eac53` | lane | Nested imported paths stage correctly (`artifact.path` not `basename`; `htmlDir` = artifact dirname). `check-review-evidence` accepts non-`variant-*` staged HTML when selected. Declared `assignments_path`/`state_path` in `design-create-mockup`, `test-verify` SKILL.md, `mockup-content-coverage.md` manifests; `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` +3 (subroutine-required/skill-optional mode-variant inputs, same class as `chosen_variant_path`). |
| `c175f7bd1` | lane | `verify-connector-fixtures.ts`: renamed U5's `writeSelectionState` to `writeHashedSelectionState` — the hoisted duplicate shadowed U6's writer, so publish cases ran against an unwritten state file. |
| `e3d3463c1` | U7 | `hook-state-checkpoint.ts` managedFields clear selection fields on blueprint re-entry; replay test; blueprint `local-business-website.md` selection-machine prose. |
| `ef180b571`, `8d602c195` | lane | checksums.json regenerated (last hook-tree write each time). |

Stray-file removal: `test-bsf-scripts-batch/SKILL.md` (foreign-leaf test fixture left in the worktree from a different slot's work) was excluded from the lane commit.

## Commands run (lane head `8d602c195`)

- `bun run hooks:parity` — 17 pass, 0 fail (≈1s).
- `bun run contracts:verify` — ok (two pre-existing warnings in `test-audit-backlink-portfolio` outputs_written, unrelated).
- `bun run hooks:typecheck` — clean.
- `bun run hooks:selftest` — 2224 pass, 0 fail across 148 files, incl. `selection-fields.test.ts`, `selection-import.test.ts`, `phase-advance-replays.test.ts` clearing test (≈113s).
- `bun .claude/skills/design-create-mockup/scripts/verify-variant-plan.ts --self-test` — all 18 cases incl. `pass-count-1`, `pass-count-12`.
- `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` — 30 pass, 0 fail, incl. `active-set/variant-100`, `selected-only`, `declared-missing-stray`, `selected-missing`.
- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — 59/59 pass.
- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test` — all cases pass incl. single-variant not_applicable accepted/rejected.

## Known limitations / unverified

- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` hangs (>60s) on both HEAD and `8a1b50816^` — pre-existing environment issue, not introduced by this leaf. `test:variant-review`'s second half (`check-review-summary --self-test`) passes.
- Bash writes to `state.md` bypass Write/Edit guards by design (recorded in plan limitations); the forked-caller refusal covers the writer script's CLI path.
- Cleared selection keys stay in frontmatter as `null`/`[]` after blueprint re-entry (checkpoint mechanism), not removed.
- `review-variants.mjs` imports the `.ts` reader; works under bun runtime (repo runs `.ts` directly).

## Worker returns

U1-U7 all returned DONE (U6 flagged the cross-unit basename/vocabulary gaps, repaired in lane commits `2312eac53`/`c175f7bd1`). Worker reports live in the removed worktrees' transcripts; condensed results are folded above.
