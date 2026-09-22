# Plan: provider-dossier (synthesis, debate: no)

Direct synthesis from brief.md + design.md. No positions or rebuttals exist. Design wins on any conflict; none found.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/guides/creating-skills.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/schemas/skill.schema.yaml`
- `.claude/skills/arch-discover-page-schema/SKILL.md` (model handoff skill)
- `.claude/skills/write-network-link-plan/SKILL.md` (WebSearch + routes precedent)
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/hooks/tests/orchestrator-wrapper.test.ts`
- `.claude/hooks/infrastructure/hash-canonical.ts` (`stableJsonForHash`)
- `learnings/LESSONS.md` (2026-09-13 satellite-skill-enumeration-drift, 2026-09-13 bun-test-path-needs-dot-slash, 2026-09-18 plan-named-fixture-sibling-file, 2026-09-13 leaf-artifacts-authoritative-checkout)

## Decisions

- D1 Skill shape: `argument-kind: handoff`, fork lane (field absent), `allowed-tools: [Read, Write, Bash, WebSearch]`, subroutines `discovery/search-providers` and `finalize/build-providers-file`, `routes.default` lists both in order. SKILL.md carries the Subroutines catalog and the mandatory exact-route dispatch block.
- D2 Handoff contract: required `network_config_path` (path), `output_path` (path, the `00-network` directory); optional `min_providers` (integer, default 12), `operator_ranking` (object `{criterion, direction, evidence}`). `produces` keys `providers_path` and `observations_path` with patterns `/seo/satellite-network/[network_id]/00-network/providers.json` and `/seo/satellite-network/[network_id]/00-network/provider-observations.json`; no `consumers` (planner-provider-file and review-page-contracts declare them later).
- D3 Ranking: default `google_rating` desc with `google_review_count` desc tiebreak; null sorts last; client must be strictly first or halt. With `operator_ranking`, order derives from its evidence under `direction`; a tie with the client, a missing entry, or a null client value halts. Override presence alone never passes.
- D4 `build-providers.ts` is the deterministic boundary: it exports pure `buildProviders()` plus CLI `main(argv, stdout, stderr)` with injectable writers; file writes use `stableJsonForHash` (key-sorted, 2-space, trailing newline); every halt prints `HALT: <CODE>: <detail>` to stderr and exits 1; `CLIENT_NOT_RANKABLE` additionally prints the comparison table to stdout. Tests assert on the code string, not the exit number.
- D5 Halt placement: all three halts (`CLIENT_NOT_RANKABLE`, `PROVIDER_SEARCH_INSUFFICIENT`, `PROVIDERS_SCHEMA_INVALID`) fire in the script; the skill passes `min_providers`/`operator_ranking` through and does no ranking math. Inactive path: the skill skips search when no `review_or_comparison` site exists and the script writes `active: false` with `geographies: []`.
- D6 Blueprint wiring: phase `network-provider-discovery` (`skill: arch-discover-providers`, `checkpoint: false`, no parallel flags) inserted between `foundation-init` and `per-site-persona`. One blocking Phase Contracts row `satellite-foundation-provider-config` (`foundation-init` to `network-provider-discovery`, `handoff-schema`/`hook`, `PCC-SAT-028`). `phase-input-map.json` entry `["satellite-network-config.json"]`. Runbook Phase Reference row #2 with later rows renumbered, plus one Failure Modes row for the provider halts.
- D7 Enumeration test updates: `expectedPhases`, the handoff fixture `phases` list, all five `phaseIndex: 14` to `15`, and the `eighteen-phase-walk` assertion to nineteen phases.
- D8 Wrapper: extract exported pure `resolvePhaseInputPath(networkId, siteRoot, input)` mapping `satellite-network-config.json` to `networkConfigPath`, `ledger.json` to `networkLedgerPath`, `00-network/*` to `join(networkArtifactRoot(networkId), input)`, else `join(siteRoot, input)`; `phaseInputPaths` delegates. The `00-network/providers.json` two-site-roots test targets this helper directly (no map I/O).
- D9 Skill tests: one `bun:test` file plus one named fixture per case; each case reads only its named fixture. One real `arch-discover-providers` invocation on a fixture config is recorded in the implementation report with its observations file kept under `test/evidence/`.
- D10 Schemas mirror design.md verbatim with `_schema_version` `"1.0.0"`; the script validates both input schemas with Ajv 2020-12 plus `ajv-formats` (precedent: blueprint test) and raises `PROVIDERS_SCHEMA_INVALID` on failure.

## Needed interfaces

- Handoff inputs per D2; outputs `log_path` (canonical) plus the D2 `produces` paths.
- `buildProviders(observations, config, opts)` where `opts = { minProviders: number; operatorRanking?: { criterion: string; direction: "desc" | "asc"; evidence: Evidence[] } }`; throws `HaltError(code, detail, table?)`.
- CLI: `bun scripts/build-providers.ts --network-config <path> --observations <path> --output-dir <path> [--min-providers N] [--operator-ranking <path>]`.
- `resolvePhaseInputPath(networkId: string, siteRoot: string, input: string): string` exported from `orchestrator-wrapper.ts`.
- `providers.json` and `provider-observations.json` shapes exactly as in design.md (Sourced, Fact, Provider, Geography, Ranking, Evidence, Observation).

## Acceptance criteria

- C1 Skill validates against `skill.schema.yaml`, appears in AREA.md; blueprint lists the phase with Phase Contracts row, runbook row, and phase-input-map entry; enumeration test covers the new skill.
- C2 Schema matches design.md; script rejects each listed violation (missing `source_url`, `order[0]` not client, dangling order name, duplicates, non-permutation order, missing evidence, active file with zero geographies).
- C3 Skill `bun test`: two-city fixture asserts byte-identical repeat, one Geography per city, client first; trailing-client fixture halts with table on stdout; valid `operator_ranking` writes; losing one halts; null client value halts; report records one real invocation with observations evidence citing result URLs.
- C4 No-review-site config writes the inactive file with no search call.
- C5 Under-`min_providers` geography halts `PROVIDER_SEARCH_INSUFFICIENT` naming city and count.
- C6 Wrapper resolves `00-network/` entries to the network artifact root; test resolves `00-network/providers.json` from two site roots to the same path.
- C7 `bun run hooks:parity && bun run contracts:verify` and the skill `bun test` pass.

## Checklist (ordered file / criterion)

1. `.claude/skills/arch-discover-providers/schemas/providers.schema.json` (new, design.md verbatim, C2).
2. `.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json` (new, design.md verbatim, C2).
3. `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (new, D3/D4/D5/D10, C2/C3/C4/C5).
4. `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (new: config scan, distinct review cities, `<industry> in <city>` WebSearch, `min_providers` count incl. client, observations write, C3/C4/C5).
5. `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md` (new: run CLI with handoff inputs, halt surfacing, output check, C3).
6. `.claude/skills/arch-discover-providers/kit/quickref.md` (new, required kit file, C1).
7. `.claude/skills/arch-discover-providers/SKILL.md` (new, D1/D2 frontmatter, Process, Output, Validation Checklist, C1).
8. `.claude/skills/arch-discover-providers/test/build-providers.test.ts` (new, `bun:test`, imports script library + CLI main with string writers, C2/C3/C5).
9. `.claude/skills/arch-discover-providers/test/fixtures/observations-two-cities.json` (new, read only by the happy-path case, C3).
10. `.claude/skills/arch-discover-providers/test/fixtures/observations-client-trails.json` (new, read only by the halt-with-table case, C3).
11. `.claude/skills/arch-discover-providers/test/fixtures/operator-ranking-valid.json` (new, read only by the valid-override case, C3).
12. `.claude/skills/arch-discover-providers/test/fixtures/operator-ranking-losing.json` (new, read only by the losing-override case, C3).
13. `.claude/skills/arch-discover-providers/test/fixtures/observations-null-client.json` (new, read only by the null-client halt case, C3).
14. `.claude/skills/arch-discover-providers/test/fixtures/config-two-review-cities.json` (new, minimal network config feeding happy-path + override cases, C3).
15. `.claude/skills/arch-discover-providers/test/fixtures/config-no-review.json` (new, read only by the inactive case, C4).
16. `.claude/skills/arch-discover-providers/test/fixtures/observations-under-min.json` (new, read only by the insufficient case, C5).
17. `.claude/workspaces/seo/blueprints/satellite-network.md` (add phase + `satellite-foundation-provider-config` row, D6, C1).
18. `.claude/workspaces/seo/satellite-network/runbook.md` (Phase Reference row #2 + renumber + Failure Modes row, D6, C1).
19. `.claude/workspaces/seo/satellite-network/phase-input-map.json` (add `network-provider-discovery` entry, D6, C1).
20. `.claude/workspaces/seo/satellite-network/test/fixtures/satellite-network-blueprint-handoff.json` (add phase to `phases`, D7, C1).
21. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`expectedPhases` + five `phaseIndex` + nineteen-phase walk, D7, C1).
22. `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (`resolvePhaseInputPath` + delegate, D8, C6).
23. `.claude/hooks/tests/orchestrator-wrapper.test.ts` (two-site-roots same-path test, D8, C6).
24. `.claude/skills/AREA.md` (one Key-files bullet naming the new skill, C1).
25. Implementation report + `test/evidence/provider-observations.<date>.json` (real invocation record with cited result URLs, C3).

## Agent and human docs

- Agent doc `.claude/skills/arch-discover-providers/SKILL.md`: new skill entrypoint.
- Agent docs `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` and `subroutines/finalize/build-providers-file.md`: new execution procedures.
- Agent doc `.claude/skills/arch-discover-providers/kit/quickref.md`: new required kit file.
- Agent doc `.claude/skills/AREA.md`: one bullet for the new skill.
- Agent doc `.claude/workspaces/seo/blueprints/satellite-network.md`: new phase plus one Phase Contracts row.
- Human doc `.claude/workspaces/seo/satellite-network/runbook.md`: operator Phase Reference row plus one Failure Modes row.
- No other agent or human doc is affected.

## Verification (in the worktree)

- `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` (note the `./` prefix).
- `bun run test:satellite-network-blueprint`.
- `bun run skills:scan`.
- `bun run hooks:parity && bun run contracts:verify`.
- `bun run test:satellite-network-paths` (wrapper-adjacent, must stay green).

## Open limitation

- The script checks `operator_ranking` evidence shape and presence only; it never fetches `source_url` values, so a well-formed but bogus URL passes. Liveness checking is out of scope for this leaf.
- Agent search output is not byte-deterministic; only the `build-providers.ts` boundary carries the byte-identical guarantee.

## Dependencies and merge notes

- Dependencies: none. Execution needs no ordering.
- Merge notes (not dependencies): content-weave-ban-inputs also edits `phaseInputPaths` (prefix-disjoint `.claude/` rule; second merger rebases); layout-plan-retirement also edits `.claude/skills/AREA.md` (rebase).

## Implementation notes (2026-09-22)

- CLI arg parsing in `build-providers.ts` is stdlib-only manual parsing; no new dependency. Refines D4.
- Bun discovers `*.test.ts` under the skill `test/` dir; the suite file is named `build-providers.test.ts` so the skill `bun test` run picks it up. Refines D9.
- `.claude/skills/AREA.md` is 33 lines at base; the one added bullet lands at 34, inside the 40-line cap with the four required sections unchanged. Refines item 24.
- No worker writes under the worktree `issues/` tree; all code lands on the leaf branch, all issue artifacts stay in the registered checkout.

## Repair notes (check.fix round 1, 2026-09-22)

- R-B/F1 (runbook:107 stale "phase 17"): fix to 18. Tiny doc defect, no decision touched.
- R-B/F3 + R-A/N1 (unvalidated `--operator-ranking` file crashes TypeError): add a shape guard raising `PROVIDERS_SCHEMA_INVALID` plus one malformed-fixture test. Refines D4; no criterion weakened.
- R-B/F2 + R-A/F1 (C3 live-search evidence missing): repairable. R-A's Bing-curl probe misread Microsoft filler blocks (all 164 hrefs on the page are Bing-internal; zero external result URLs), so Bing is not an avenue. Brave Search HTML over plain curl returns real provider result URLs and is the repair avenue; the evidence run executes `discovery/search-providers` manually, keeps observations under `test/evidence/`, and records the exact tool used. No criterion weakened.

## Credentials

- None. The design names no variable; no `.env` check applies. Web search uses the harness search tool. `operator_ranking` after `CLIENT_NOT_RANKABLE` is a runtime operator step on a consumer, not a handoff prerequisite.
