# Implementation report: research-pools

Base: 409eb0264bed608b81e73869399b78ee3724aa9e
Head: 898d86b8b (worktree clean, 323 files, only under `.claude/`)

Five sequential workers plus one B-run live subscription session. Briefs 1 to 5 name each unit.

## Changed files and reasons

Unit 1, explicit per-site region (plan note 1):
- `schemas/satellite-network-config.schema.json`: optional site `region` (`^[A-Z]{2}$`).
- `test/fixture-network/control/satellite-network-config.json`: region AZ, AZ, NM, NM on site-1 to 4. Nothing else changed.
- `lib/pool-paths.ts`: new `siteRegion(site, networkRegion)` plus `siteGeography(network, site)` exports.
- `test/run-fixture-network.ts`: `SITES` regions from control config through the helper.
- `test/fixture-network/phases/phase-lib.ts`: `configSites` through the helper, `REGION_BY_CITY` deleted.

Unit 2, schemas plus build script (D1, D3, D4, D8):
- `arch-discover-providers/schemas/pool-observations.schema.json`: new, seven arrays, every entry sourced.
- `arch-discover-providers/schemas/citations.schema.json`: new, `1.0.0`.
- `arch-discover-providers/schemas/frozen-pools.schema.json`: new, `$defs` per frozen file at existing versions.
- `arch-discover-providers/scripts/build-pools.ts`: new. Pool-free needs via `assignPersonaCell` plus `requiredPoolCounts` on bogus paths, union of expected files through `networkPoolPaths`, D4 checks before any write, temp-then-rename writes, `--check` trio (0 pass, 1 `FROZEN_POOLS_INVALID`, 3 `EMPTY`), usage exit 2.

Unit 3, docs (D5, D6, D7):
- `subroutines/discovery/search-pools-citations.md` plus `subroutines/finalize/build-pools-file.md`: new.
- `SKILL.md`: four-subroutine route, one-session rule, no-Anthropic rule, `produces` gains pool outputs (unit 5).
- `kit/quickref.md`: flow, search templates, halt table.
- `.claude/skills/AREA.md`: one-line bullet update, still 34 lines and four sections.
- `.claude/workflow/skill-dependencies.yaml`: regen, only this skill's three entries plus `last_updated`.

Unit 4, tests:
- `arch-discover-providers/test/build-pools.test.ts` plus two fixtures: nine C7 cases by mutation, C9 `--check` trio with tree-hash byte proof, one positive 18-file layout build.
- `test/fixture-network/phases/pools-test.ts` plus `phases.ts` registration: C4 structural name check (B-revised: partner templates have no `{topic}` slot, so per-name topic presence is asserted for non-partner sites only), C3 sha256 sensitivity, C8 legacy readability.

Unit 5, live swap plus runner step (D9, C5):
- `test/fixture-network/00-network/pool-observations.json`: new, live bytes, sha256 below.
- `test/fixture-network/00-network/pools/`: deleted, 109 files.
- `run-fixture-network.ts`: new `network-pool-build` real step after provider discovery (build plus `--check` validation).
- `test/fixture-network/README.md`: step table plus recording note.
- `phases/negative-suite.ts`: two identifier-driven fixes (dist target path, inject after pool build).
- `sites/*/{02-schema,04-content,07-build}`: 191 files, identifier-only remap (slug, url_path, business name, body hashes) authorized by B after worker 5's mismatch proved recorded downstream embeds the old synthetic slugs. No prose or content change; verifier confirmed changed lines are identifier-only and no old identifier remains.

## Live session (C5, C6)

- Session id: b2f4ecc2-1762-44ef-a926-5e1810b48ae7, 28 turns, 28 WebSearch requests, stop end_turn, no error.
- Command ran as `env -u ANTHROPIC_API_KEY claude -p --allowedTools WebSearch ...`, subscription auth, key unset.
- Transcript: `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework-issues-worktrees-research-pools/b2f4ecc2-1762-44ef-a926-5e1810b48ae7.jsonl`
- Envelope artifact: `implementation/live-research-session.json`. Prompt: `implementation/research-prompt.md`.
- Observations: 12 name topics, 139 slug entries covering all 12 needed kind plus route groups, 42 questions in 9 groups matching qa topics, 24 neighborhoods (12 per city), 14 geo scopes (7 per city), 15 citations.
- Observations sha256: `47ee098cbbeedef66dff4cdd2535d05e3411fc5c67daa2501b50c6ce105665fe` (live bytes, checked-in bytes, and post-commit bytes all match).
- First build attempt halted only because B passed a non-`00-network` output dir; rerun with `<root>/00-network` wrote 20 files, exit 0.

## Commands run with results

- `bun test ./arch-discover-providers/test/build-pools.test.ts ./arch-discover-providers/test/build-providers.test.ts`: 33 pass, 0 fail.
- Red proof (worker 4): count, vocab, duplicate tests fail on valid input (`7 pass, 3 fail`), pass on broken fixtures.
- `env -u ANTHROPIC_API_KEY bun run test:satellite-fixture-network`: 18 steps pass both runs, determinism 244 files 0 mismatches, CONTRACT_TEST, BOUNDARY_TEST (needs_checked=23), NEGATIVE_SUITE (7 negatives), POOLS_TEST (names_with_frozen_topic=3, legacy_paths=6) all PASS.
- `bun run hooks:typecheck`: clean. `bun run skills:scan`: 82 compliant. `bun run sections:scan`: COMPLIANT.
- `bun run framework:verify`: red only on `lint` (biome errors, none in touched files) and `test:legacy-scoped-style` (astro binary missing). Both reproduced identical on a detached clean-base worktree of 409eb0264, so both are pre-existing and unrelated. Every other step in the chain passed, including skills:typecheck, contracts:verify, schema-version-bumps, satellite-network-blueprint, satellite-network-paths, and satellite-vocabulary-enums (67 enums PASS).
- C6 grep over `build-pools.ts` plus both pools subroutine docs: no `anthropic`, `@anthropic`, or `ANTHROPIC` match.

## Known limitations

- Recorded prose keeps old derived strings where they read as content, not identifiers (for example page `<title>` casing such as "About Default Pick 02" in dist). All checks pass; content-batch and satellite-build regenerate these artifacts when their real steps land.
- `lint` and `test:legacy-scoped-style` fail identically at base (biome errors repo-wide; astro binary missing in this environment). Not caused here, not fixed here.
- Brief-5 scope note: the identifier-only remap touched sibling-owned recorded files (plan-script, content-batch, satellite-build inputs) because the live pool swap changed every generated slug. Only identifiers and recomputed hashes changed; siblings still own the next re-record. The full plan-hash wiring stays plan-script work per D10.

## Unverified criteria

None. C1 to C10 are covered: C3 as file-sha256 sensitivity with the full input hash owned by plan-script per D10.
