# Report: assembly-brief-recorded

Serial-solo implement (every plan wave held one unit). Base `7a69026d410270486a2a74c3088196b0b509f1fd` (refreshed from `e01fc9d3f14f8101930502c1ecd30c6a9b6837e1` mid-pass; all proofs reran on the new head). Committed head `04c0884212b45ccecfb529ba6a46be2a6dda034e`.

## Changed files

- `.claude/skills/write-satellite-content/scripts/assembly-brief.ts` (new): `assemblyBriefPath(contentDir, slug)` returns `join(contentDir, evidence.generation.brief)` when stamped, else `join(contentDir, 'briefs', slug + '.json')`; CLI prints it for the prose lane.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`: stamps `generation.brief = relative(contentDir, resolve(briefPath))` into final evidence; manifest row inherits it verbatim; `ManifestPageRow.generation` gains `brief?`.
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`, `weave-manifest.schema.json`: optional `generation.brief` (`minLength: 1`) so `additionalProperties: false` accepts it; pre-change evidence stays valid.
- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts`: `pageUpdate` reads the resolved brief so the binding replays the same `update` block assemble used.
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`: EVIDENCE_UNSTAMPED `specPath` resolves through `assemblyBriefPath`, so the printed assemble command names the repair brief on a swap-repaired page.
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`: Process step 3 resolves `<brief_path>` through the new CLI.
- `.claude/skills/write-satellite-batch/SKILL.md`: generation-stamp parenthetical names `brief`.
- Tests (planning commits `a6db1c540d`, `7269e10237`): criterion proofs in `body-binding.test.ts` and `finalize-network.test.ts`, plus a `Test-Change:` correction that preserves `generation` in the reviewer's draft — a real review edit keeps the stamp; wiping it dropped the recorded brief.

## Proofs (all on head 04c0884212)

- Criterion 1 + 2: `bun test ./.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` — 10 pass, 0 fail, seconds. `check criterion-test-binding: 0 issues/.../implementation/check-criterion-test-binding-1795560504008-267056.log`. The swap-repaired page records `briefs/repairs/frozen-pipes.json`, the page brief prints `ASSEMBLY_FINDING ... no_natural_host` on the post-edit body while the recorded brief prints `ASSEMBLY_OK`, `assertBodyBindings` resolves, fieldless evidence resolves to the page brief, and the sentinel leg proves the binding replays the recorded brief.
- Finalize printed command (design R7 caller): `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` — 20 pass, 0 fail, seconds. `check criterion-test-finalize: 0 .../check-criterion-test-finalize-1795560504784-267181.log`.
- Adjacent suites (assemble/verify/prep/review-edit/schemas): `bun test assemble-page.test.ts verify-network.test.ts prepare-briefs.test.ts review-copy-edit.test.ts content-batch-schemas.test.ts` — 424 pass, 0 fail, 7.25s. `check related-satellite-tests: 0 .../check-related-satellite-tests-1795560472091-259485.log` (ran pre-refresh; inputs unchanged by the rebase, and the same files sit inside the green `akrogon verify` below).
- `akrogon verify` on head `04c0884212`: green (`verify leaf 04c0884212b45ccecfb529ba6a46be2a6dda034e: green`). Wall time ~5 minutes including install and the suite set.

## Known limitations

- A page swap-repaired before this change has no `generation.brief` and falls back to the page brief (design-known refusal until reassembled); a repair brief overwritten by a later verify run keeps its `dilutor_swap_pending` refusal. Both are design-named, unchanged.
- `repair-page-procedure.md` references a `## Work` section that does not exist; pre-existing gap, left untouched (out of leaf scope).

No missing credentials, no paid runs, no worker delegation.

## check.fix round 1 (2026-11-24)

Review B (`review-B.md`) recorded `fix` with three findings; B repaired F2 (real `check-review-edit.ts record`/`check` around the swap fixture, commit `593fa9b2d1`) and F3 (finalize.md recovery text, commit `e894bd4d6d`), and handed F1 to A.

F1 repair, before `04c0884212` → after `1d019a39d`:

- Bug: the lane CLI printed `assemblyBriefPath`'s join verbatim, so a repo-relative `<site>/04-content` argument (real handoff input) echoed a relative path the printed assemble command could not resolve outside the repo root.
- Reproduction: `body-binding.test.ts` "the CLI prints the resolved brief as an absolute path" in commit `8a88555618`, shown red first — printed `../../../../../../var/tmp/.../briefs/repairs/frozen-pipes.json` instead of the absolute path.
- Fix: `assembly-brief.ts` `main` wraps the result in `resolve()` (commit `1d019a39dc`); the exported resolver contract is unchanged.
- Rerun proofs on head `1d019a39d`: `check criterion-test-binding: 0` (11 pass) `check-criterion-test-binding-1795561009209-326782.log`; `check criterion-test-finalize: 0` (20 pass) `check-criterion-test-finalize-1795561010016-326927.log`; `akrogon verify` green (`verify leaf 1d019a39dc002b15d1e7fa823624f59ccce8fea7: green`).
