# Review A: research-pools

Base: 409eb0264bed608b81e73869399b78ee3724aa9e
Head: 898d86b8b (worktree clean at review)
Slot: A, phase check.review, debate: no (no positions/rebuttal artifacts, expected)

## Verification evidence (rerun in worktree)

- `bun test build-pools.test.ts build-providers.test.ts`: 33 pass, 0 fail.
- `env -u ANTHROPIC_API_KEY bun run test:satellite-fixture-network`: 18 steps pass both runs, determinism 244 files 0 mismatches; CONTRACT_TEST, BOUNDARY_TEST (needs_checked=23), NEGATIVE_SUITE (7 negatives), POOLS_TEST (names_with_frozen_topic=3, legacy_paths=6) all PASS. `network-pool-build` runs real after `network-provider-discovery`.
- `AKROGON_BASE=409eb0264 bun run hooks:parity`: 17 pass. `bun run contracts:verify`: ok (warnings only, all in test-audit-backlink-portfolio, pre-existing).
- `bun run hooks:typecheck`: clean. `bun run skills:scan`: compliant=82 failures=0. `bun run sections:scan`: COMPLIANT.
- `bun run framework:verify` fails only on `lint` (8 errors, all in `.claude/hooks/` and `write-satellite-content/content-weaver-contract.ts` — zero errors in any touched file) and `test:legacy-scoped-style` (missing astro binary, environment). Confirmed errors sit outside this diff; pre-existing as report claims.
- C6 grep over `build-pools.ts` plus both new subroutine docs plus SKILL.md plus quickref.md: no `anthropic`/`@anthropic`/`ANTHROPIC_API_KEY` match.
- Observations file sha256 `47ee098c…105665fe` matches the report. Seven arrays populated; geo keys `tucson-az` + `albuquerque-nm`; slug groups cover needed kind/route pairs; 0 entries without https `source_url`.
- Live transcript exists at `~/.claude/projects/…/b2f4ecc2-1762-44ef-a926-5e1810b48ae7.jsonl` (112 lines, 36 assistant turns, stop end_turn, 0 tool errors). Session id matches `implementation/live-research-session.json`.
- AREA.md: every path it names verified to exist from repo root (14/14). File is 34 lines with 4 second-level sections, matching note 5. Changed line describes the skill's new surface accurately.
- README.md step table and description match the live surface (`network-pool-build` script/real, pools tree deleted, `seedRun` copies only observations since `pools/` no longer exists in the fixture tree).

## Criterion coverage judgment

- C1: D1 schema enforced (strict, `additionalProperties: false`, https+date formats); D3 layout written exactly under `networkPoolPaths` plus `citations.json`; item_sources per value for neighborhoods/geo-scopes/citations. Route keys derive from `assignPersonaCell` on `network_id:site_id` seeds and `target_city + siteRegion` geography strings identical to the runner's, so cell archetypes match the persona step's cells.
- C2: checks before writes verified in code (all `checkPoolFile` + count loop precede `mkdirSync`/temp-rename writes) and by the `--check` zero-write tests. Three halt codes as designed.
- C3: sha256 sensitivity test flips one byte and proves hash change; `stableJsonForHash` output written verbatim.
- C4: fixture persona reads `name_topics.kind === 'network'` pool; pools-test asserts frozen-topic words present for the three non-partner sites and no skill topic words anywhere. Partner exemption is correct: partner templates carry no `{topic}` slot (verified against the report's stated reason and the assertion logic itself).
- C5/C6: live session, transcript, hash, real build step, fixture end-to-end pass with `ANTHROPIC_API_KEY` unset — all verified above.
- C7: nine negative cases present; every required case exists (citation without source_url, slug below need naming kind+have+need, pool-free fresh network, duplicate slug, out-of-vocab kind, missing question slug/group, empty observations, two-city missing neighborhoods naming geo key, split route keys).
- C8: `skillPoolPaths` untouched; hvac/phoenix-az skill data unread by the new route; six legacy paths asserted.
- C9: `--check` trio implemented (0 OK, 1 FROZEN_POOLS_INVALID, 3 EMPTY); missing-file and count-failure branches test the byte-unchanged tree; docs surface the trio correctly.
- C10: all checks pass except the two documented pre-existing failures unrelated to this diff.

## Findings

### Nits

- N1. C9 coverage gap: no test exercises the `--check` EMPTY branch (exit 3 on a fresh `00-network/`). The branch is implemented and documented; only untested. Minor because the code path is short and the subroutine treats any non-0/1 output as covered by the documented trio.
- N2. C7 test mutation for "question record missing `slug`" actually sets an invalid slug (`"Bad Slug!"`) rather than deleting the field. Both halt `POOLS_SCHEMA_INVALID` (pattern check vs required check) so the criterion intent is covered, but the stated case is not the one exercised.
- N3. Report says "28 WebSearch requests"; the transcript contains 26 `WebSearch` tool_use blocks plus 1 `ToolSearch`. Count discrepancy is immaterial to C5 (session, transcript, and hash verified) but the number is off.
- N4. `build-pools.ts` `validateConfig` reimplements a subset of `satellite-network-config.schema.json` and skips the `^[A-Z]{2}$` site-region pattern. Harmless today (region only feeds `geoKey` lowercase and the persona geography string; schema validation is an upstream boundary), but a second config shape now exists to maintain.

No Fix findings: no wrong behavior, broken contract, or concrete maintainability defect against the plan's criteria.

## Verdict

nits

## Merge phase (slot A)

- Rebase target: `origin/main` at `5202335b888f64b2f481ba7cead9dfc56327d0aa` (design-tokens + phase-advance landed).
- Prior reviewed head: `898d86b8b768636197b8c3ea3728cede899e683a`; old base `409eb0264bed608b81e73869399b78ee3724aa9e`.
- Resolved head: `bded79384` (rebased cleanly; one conflict).
- Conflict: `test/fixture-network/README.md` prose paragraph. Both sides true — resolution lists provider build, pool build and design tokens as real producers and drops pools + design-tokens from the recorded list; the step table merged cleanly with `network-pool-build` real and `per-site-design-system` real.
- `git range-diff 409eb0264..898d86b8b 5202335b8..bded79384`: single conflict marker on the README paragraph only; no other changes.

### Post-rebase checks (AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa)

- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: ok (same pre-existing test-audit-backlink-portfolio warnings).
- `bun run hooks:selftest`: 1848 pass, 0 fail.
- `env -u ANTHROPIC_API_KEY bun run test:satellite-fixture-network`: pass both runs, determinism 248 files 0 mismatches; CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST all PASS. Run because the rebase touched the fixture integration surface (design-tokens step now real alongside network-pool-build).
- `bun run test` and `bun run test_changed` reduce to the parity + contracts commands above, both green.

### Merge result

- Pushed `bded79384` to `origin/main` fast-forward (`5202335b8..bded79384`); `git merge-base --is-ancestor bded79384 origin/main` confirms ancestry.
- `akrogon phase research-pools merged --slot A` printed `moved merged` — leaf merged; parent issue not complete, so no broadcast this pass.
- No reusable Nit promoted to learnings: the four nits are leaf-specific (one untested exit branch, one mutation-vs-deletion test wording, one count discrepancy in the report, one config-validation subset).
