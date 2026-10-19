# Plan: cadence-ideation

Synthesis for a `debate: no` leaf; written directly from brief.md and design.md against the live checkout. Both prerequisites are merged (cadence-inputs, cadence-capture `phase: merged`); this worktree sits on their commits.

## Decisions

- **D1 Producer/consumer split.** `admin-satellite-publish-cadence` gains `Skill` in `tools`/`allowed-tools` and dispatches `write-satellite-publish-cadence` (Sonnet 5.5 high) through the canonical lane: draft the handoff with `handoff-resolver.ts --mode direct`, invoke `Skill` with the handoff path. The skill writes one structured proposal file; admin then runs the engine over Bash with `--network-id <id> --apply`. A missing or mismatched proposal fails by name with no template fallback.
- **D2 Proposal file (answers design's open question).** `<networkControlRoot>/drip-proposal.json`, resolved only through a new `networkProposalPath(networkId)` in `lib/network-paths.ts`, matching the drip-inputs rule that every cadence path derives from the network id. One file per network. The producer must not overwrite it while the ledger holds an open cycle; the engine's `UPDATE_CYCLE_OPEN` check runs before proposal reads, and network-plan's hash check catches rogue overwrite.
- **D3 Proposal schema** `data/drip-proposal.schema.json` `_schema_version: "1.0.0"`: run header `{network_id, generated_at, producer:{skill, skill_version, model_used}, input_binding:{config_hash, ledger_updated_at}}` and `sites[]` covering exactly the engine-processed sites: `{site_id, output_mode(full|typed_empty), persona_id, persona_schema_version, paused_reason?, halt_evidence?, new_articles, refresh_without_rewrite, internal_links, outbound_authority_links, dilutor_refreshes}`. Every emitted-URL entry carries `source_url` plus `rationale`/`authority_rationale`; `new_article` gains `dilutor_fit[{url,title,source_url,rationale}]`; `dilutor_refresh.candidates` becomes `[{url,title,source_url,rationale}]` minItems 1 (verified/`target_domain` fields drop; the engine derives domains). Per-idea `provenance` collapses into the run-level `producer` block.
- **D4 Retire the canned/deterministic ideation path.** `llmIdeate`, `CannedIdeationOutput`, canned-dir reads, deterministic `liveDrafts`, `kit/prompt-templates/`, prompt-template versions, `AuthorityPool`/`DilutorPool` types, the approved-pool preflight block, `fixture-inputs.ts` and the two approved-pool data schemas all leave the production path. "Canned ideas remain for existing test modes" is satisfied by recorded `drip-proposal.json` fixtures (the recorded producer output is the canned input); flagged for review.
- **D5 Engine validation boundary, refusal order:** schema → binding (`config_hash`, `ledger_updated_at`) → site-set/output-mode equality → membership and domain rules (`domainOf` on `00-network/citations.json` URLs; banned domains; ledger sibling domains; self-target; self-replacement; page identity against sitemap∩manifest+body) → recency windows → caps/ranges → title/slug uniqueness (refuse `TITLE_COLLISION`; no silent drops) → appended `dilutor_fit` membership, `dilutor_count_range` count, uniqueness per site. Failure codes: `MISSING_INPUT` (absent file by path), `PROPOSAL_INVALID`, `PROPOSAL_BINDING_MISMATCH`, `PROPOSAL_SITE_MISMATCH`, `PROPOSAL_PAGE_UNKNOWN`, `UNKNOWN_CANDIDATE`, `BANNED_DOMAIN_TARGET`, `SATELLITE_SIBLING_TARGET`, `SELF_TARGET_INTERNAL_LINK`, `SELF_REPLACEMENT_DILUTOR`, `CAP_OVERFLOW`, `TITLE_COLLISION`, `RECENCY_VIOLATION`, plus kept `NETWORK_ID_MISMATCH`, `CONFIG_HASH_MISMATCH`, `UPDATE_CYCLE_OPEN`, `UPDATE_BASELINE_*`, `DRIP_APPLY_FROZEN_LEDGER`. Refusals leave every file byte-unchanged.
- **D6 Commit.** `--apply` validates, then inside `applyCadenceCommit`/`updateNetworkLedger` opens the cycle and stamps live full sites. Cycle ideas: `refresh`/`internal_link`/`outbound_authority` with engine-computed `source_body_sha256`; `dilutor_refresh` with `candidate_urls` = proposal candidates; `new_article` unchanged in `UpdateIdea` (the fit stays in the proposal file). `suggestions_sha256` = `sha256(stableJsonForHash(site proposal entry))`. Handed-off full sites get a `drip_history` item written in the same ledger update (`published_at` = run start, `artifact_path` = the proposal path, `suggested_at`, `suggestions` identities for refresh/internal/dilutor classes, `notes` = run id). Audit log appends `proposal_sha256` (whole file), `citation_sources` ({url→source_url} for every consumed URL), `producer` (declared model + skill version); `last_curated_at` is gone. The proposal file stays in place after commit; bundles `drip-suggestions.json` and `drip-history.json` are no longer written.
- **D7 Recency.** Live sites: union over every committed `update_cycles` entry — `opened_at` keyed to `refresh.slug`, `internal_link.(slug,target_slug)`, `dilutor_refresh.replace_url` (discarded cycles still count: recency is last-suggested, not applied). Handed-off sites: that union plus `drip_history` entries. Dry runs and non-`--apply` runs write neither, so recency never advances; the audit log is not a recency source.
- **D8 network-plan consumes recorded fit for appended pages.** It resolves the proposal via `networkProposalPath(config.network_id)`, verifies `sha256(stableJsonForHash(proposal.sites[siteId]))` equals the open cycle entry's `suggestions_sha256` (fail `PROPOSAL_BINDING_MISMATCH`), and writes each appended page's `dilutors.json` entries from that page `new_article` idea's `dilutor_fit` (resolved `planned_slug`/idea → proposal entry), order preserved, `verified_at` = run `now`. `allocateDilutors` stays for drawn pages and existing flows; `applyDilutorSwaps` and the current-body `dilutor_choice` stay unchanged — `candidate_urls` in the committed idea is already the recorded swap fit. `site-draws.ts` preview mirrors recorded counts.
- **D9 Config schema.** `drip_cadence` drops `approved_authority_pool_path` and `approved_dilutor_pool_path` from `required` and `properties`; every fixture/example config and `satelliteConfigFixture` drops the keys.
- **D10 Producer rewrite (docs only).** `write-satellite-publish-cadence` subroutines become proposal-only: prep loads config/ledger/persona/site pages/citations/recency/existing dilutors via the shared context helper; mapping judges all five classes plus `dilutor_fit` for appended pages with rationale and source; finalize atomic-writes `drip-proposal.json` and refuses while a cycle is open; SKILL.md contract, description, routes and `outputs_written` updated. No engine invocation inside the skill.
- **D11 Shared context helper.** `scripts/proposal-context.ts --network-id <id>` prints the engine-derived binding and recency maps (config_hash, ledger_updated_at, site classification, per-class recency keys, citations, banned/sibling domains) so the producer cites authoritative inputs without duplicating rules; engine and helper share one `drip-inputs` module for classification, eligibility and recency.
- **D12 Replay/capture/STATUS.** Update-replay drops `seedCannedCycle`, canned helpers and the approved-pool preflight (admin now launches the real producer end-to-end). The capture drops approved-pool seeding, adds the two pool files to `assertNoReplaySeams`, copies `drip-proposal.json` into cycle evidence. `gather-network-state.ts` reads `drip-proposal.json` for the drip summary. `test-satellite-network-blueprint.ts`'s probe string changes to `drip-proposal.json`.

## Read-first paths

- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (whole file; engine)
- `.claude/skills/write-satellite-publish-cadence/scripts/cycle-commit.ts`, `fixture-inputs.ts`, `regenerate-fixture.ts`, `validate-schemas.ts`, `verify-canned-prompts.ts`, `verify-shape.ts`, `verify-prompts.ts`
- `.claude/skills/write-satellite-publish-cadence/SKILL.md`, `kit/quickref.md`, all `subroutines/`, `data/drip-suggestions.schema.json`
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`:754` appended build, `:826-855` dilutor draw/swap), `link-allocator.ts` (`:176-215` allocateDilutors, `:292-312` applyDilutorSwaps), `.claude/skills/_shared/scripts/site-draws.ts` (`:235-287` appendedPages/emittedIdeas, `:711-744` dilutor_counts)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`, `lib/update-cycle.ts`, `schemas/ledger.schema.json` (`drip_history_item` `:628`, `update_idea` `:848`), `schemas/satellite-network-config.schema.json` (`:330-390`), `runbook.md`, `README.md`
- `.claude/workflow/scripts/run-satellite-update-replay.ts` (`:1578-1700` canned seeding/preflight), `run-satellite-cadence-capture.ts` (`:145-160` seams, `:773-830` live-equivalent, `:890-925` cadence stage), `fixtures/satellite-update-replay/`, `test-satellite-network-blueprint.ts:462`
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`, `run-real-inputs.ts` (fixture-builder pattern to reuse)
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` (`:217` drip artifact)
- `.claude/hooks/tests/harness/satellite-config-fixture.ts`
- `docs/reference-index.md`, `learnings/LESSONS.md` (2026-10-18 outcome-store lesson for replay resume hazards)

## Interfaces

- `networkProposalPath(networkId)` → `.spec/workspaces/seo/satellite-network/<id>/drip-proposal.json` (via `networkControlRoot`).
- Proposal file `data/drip-proposal.schema.json` v1.0.0 (D3 shape).
- `drip_history_item` gains optional `suggested_at: date-time` and `suggestions: {refresh_page_ids?, internal_link_pairs?, dilutor_replace_urls?}`; `update_idea` unchanged.
- `scripts/proposal-context.ts --network-id <id>` → JSON binding/recency context for the producer (D11).
- Engine errors carry the D5 code set; `drip-cadence.log.jsonl` entry gains `proposal_sha256`, `citation_sources`, `producer`, drops `last_curated_at`.

## Units and waves

Shared test resource: none (each unit's fixtures are disjoint). W2 units all consume U1's shipped interfaces.

- **W1-U1 Engine + contracts.** Owns: `run-drip-cadence.ts`, `cycle-commit.ts`, `scripts/proposal-context.ts` (new), `lib/network-paths.ts`, `schemas/ledger.schema.json`, `schemas/satellite-network-config.schema.json`, `data/drip-proposal.schema.json` (new), `data/drip-suggestions.schema.json` (retire/replace), `data/approved-*-pool.schema.json` (delete), `fixture-inputs.ts` (delete), `scripts/validate-schemas.ts`, `verify-canned-prompts.ts`, `verify-shape.ts`, `verify-prompts.ts`, `kit/prompt-templates/` (delete), config fixtures/examples (`satellite-network-config.*`, `satelliteConfigFixture`, example configs).
- **W1-U2 Producer + admin docs.** Owns: `write-satellite-publish-cadence/SKILL.md`, all `subroutines/`, `kit/quickref.md`, `admin-satellite-publish-cadence/SKILL.md`, `runbook.md`, `workspaces/seo/satellite-network/README.md`.
- **W2-U3 network-plan.** Owns: `network-plan.ts`, `link-allocator.ts` (only if needed by consumption path), `site-draws.ts`, `test/network-plan.test.ts`, `test/appended-page-records-e2e.test.ts`. Requires U1 (path helper, schema).
- **W2-U4 Fixture regeneration + replay/capture + STATUS.** Owns: `regenerate-fixture.ts`, `test/run-fixture.ts`, `test/run-real-inputs.ts`, `fixtures/satellite-update-replay/` (canned→recorded proposals), `run-satellite-update-replay.ts` + its `.test.ts`, `run-satellite-cadence-capture.ts` + `.test.ts`, `pilot-trials` snapshot config, `gather-network-state.ts`, `test-satellite-network-blueprint.ts`, `package.json` (`test:drip-cadence` chain). Requires U1 (schema, engine behavior).
- **W2-U5** — folded into U4 above (same files); W2 = [U3, U4].

Wave 1: U1, U2. Wave 2: U3, U4.

## Criterion → proof map

| # | Proof | Command | Size | Rerun trigger |
|---|-------|---------|------|---------------|
| 1 | Live capture run at HEAD records the admin→producer→engine→update chain (`cadence-outcome.kind=committed`, proposal artifact, sessions by role, fit consumed in `update-run`); merge-time replay asserts the recorded chain in `recorded-cadence-chain.test.ts` | `bun run replay:satellite-cadence` (live), `bun test .claude/skills/write-satellite-publish-cadence/test/` (merge) | hours live; minutes merge | admin dispatch, proposal path, fit consumption |
| 2 | Boundary test: suitable citation in `dilutor_fit` and `dilutor_refresh.candidates` commits; non-citation URL refuses `UNKNOWN_CANDIDATE` in both | `bun test .claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` | minutes | membership/boundary code |
| 3 | Boundary test: absent file fails `MISSING_INPUT` naming the path; stale `config_hash`/`ledger_updated_at` fails `PROPOSAL_BINDING_MISMATCH`; schema failure `PROPOSAL_INVALID`; capture seam test fails planted pool files by name | same test file + `bun test ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | minutes | proposal requirement, seam list |
| 4 | Boundary matrix: `BANNED_DOMAIN_TARGET`, `SATELLITE_SIBLING_TARGET`, `SELF_TARGET_INTERNAL_LINK`, `SELF_REPLACEMENT_DILUTOR`, `PROPOSAL_PAGE_UNKNOWN`, `RECENCY_VIOLATION`, `CAP_OVERFLOW`, `TITLE_COLLISION`, `NETWORK_ID_MISMATCH` | same test file | minutes | validation code |
| 5 | Boundary test: committed refresh re-suggested within cap → `RECENCY_VIOLATION` (live via discarded cycle; handed-off via `drip_history`); `--dry-run` and non-apply runs leave ledger/`drip_history` unchanged and the identical proposal still validates | same test file | minutes | recency derivation |
| 6 | Audit assertion in boundary test: log entry has `proposal_sha256`, `citation_sources`, `producer`; no `last_curated_at`; proposal keeps `source_url`+rationale per URL | same test file | seconds | audit/log code |
| 7 | Replay test restores the pilot-trials snapshot, runs the real network-plan producer + real engine + `drip_history`/cycle consumers with the committed recorded proposal; binding/consistency failures named; no live model | `bun run test:drip-cadence` inside `framework:verify` (rest-a) | minutes | replay or consumer drift |

Plus the live-run criterion proof (C1): `bun run replay:satellite-cadence` at the leaf head commits a cycle with recorded fit and its verdict/evidence is retained as the criterion artifact; a `--plant alias`/`--plant canned`/`--plant pool` run names the banned input pre-launch.

## Planned tests written in this pass (all shown red)

1. `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` (new) — C2,C3,C4,C5,C6 matrix over a regenerated drip fixture upgraded to the canonical surface. Red: 0 pass / 12 fail; the old engine dies at its approved-pool read (`readJson` EISDIR on the retired config keys) and never sees the proposal, so every post-preflight expectation fails. `check proposal-boundary: 1 implementation/check-proposal-boundary-1792342586151-3988514.log`
2. `.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts` (new) — C1-commit/C7 replay of the recorded proposal (committed under `.claude/workflow/scripts/fixtures/satellite-update-replay/proposals/cycle-1/drip-proposal.json`) through engine + ledger consumers. Red: 0 pass / 2 fail, same pool-preflight boundary. `check recorded-chain: 1 implementation/check-recorded-chain-1792342588133-3989980.log`
3. `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` — new case + `pushCycle` `siteSha256` param: appended page dilutors come from the bound proposal fit (fit URLs absent from citations so the digest draw cannot coincide). Red: `toEqual` received the digest draw. `check appended-fit: 1 implementation/check-appended-fit-1792342590158-3990645.log`
4. `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` — new seam case: planted approved-pool files fail by name (C3). Red: `assertNoReplaySeams` does not throw. `check pool-seam: 1 implementation/check-pool-seam-1792342590350-3990833.log`

`package.json` `test:drip-cadence` gains `bun test ./.claude/skills/write-satellite-publish-cadence/test/` so both new files run inside `framework:verify`.

## Affected docs (one line each)

- `.claude/skills/admin-satellite-publish-cadence/SKILL.md` — dispatch producer via Skill, drop the Skill prohibition, receipt unchanged.
- `.claude/skills/write-satellite-publish-cadence/SKILL.md`, `kit/quickref.md`, all `subroutines/*.md` — proposal contract rewrite.
- `.claude/skills/write-satellite-publish-cadence/kit/prompt-templates/*` — deleted.
- `.claude/workspaces/seo/satellite-network/runbook.md`, `README.md` — canonical input/artifact names (`drip-proposal.json`, no pool files).
- `.claude/workspaces/seo/satellite-network/examples/*.json` — drop pool path keys.
- `test-satellite-network-blueprint.ts` probe literal — `drip-suggestions.json`→`drip-proposal.json`.
- No other agent or human doc is affected; `prepare-briefs.ts`'s dilutor-choice unit and its doc stay verbatim.

## Implementation notes

- 2026-10-18 — Proposal consumption in network-plan (refines D8): `drip-proposal.json` is consumed only when present at the canonical path. Present + bound (site-entry `suggestions_sha256` match) → appended pages take `dilutor_fit` verbatim. Present + mismatched → `PROPOSAL_BINDING_MISMATCH`. Absent → legacy `allocateDilutors` digest draw, so cycles opened by tooling outside the cadence engine (the plan test harness, update-replay seeding) keep their recorded behavior. The new engine always writes a bound proposal, so the leaf's path is never the absent case.
- 2026-10-18 — Count ranges (refines D5): the engine enforces the existing max-side caps exactly as `validatePostSuggest` does (`<= max` per class, `CAP_OVERFLOW`). The min side of `*_count_per_quarter` ranges is producer guidance, not a validation boundary; under-production is valid.
- 2026-10-18 — `data/drip-suggestions.schema.json` stays in the tree: `appended-page-records-e2e.test.ts`'s `cycleIdeas` harness compiles it. It is a frozen artifact, not an engine input; `data/drip-proposal.schema.json` is the canonical contract.
- 2026-10-18 — `PROPOSAL_PERSONA_MISMATCH` added to the D5 code set for `persona_id`/`persona_schema_version` disagreement between proposal and disk.
- 2026-10-18 — `drip_cadence.approved_*_pool_path` stays in the config schema as optional deprecated keys (refines D9): the frozen pilot-trials config and the `plumbing-plan-baseline` byte-identical recording are hashed against configs carrying the keys, so `additionalProperties: false` would invalidate recorded evidence rather than just reject new files. The engine ignores the keys and requires nothing; configs still may drop them. Frozen bytes (`frozen-0-5-0.network-config.json`, pilot-trials snapshot) keep their keys.
- 2026-10-18 — Existing-test edits are A's, not any worker's: `.claude/hooks/tests/test-satellite-network-paths.ts` (`drip-derived-root` scenario must author a proposal and stop asserting `drip-suggestions.json`) and any expectation-bearing `.test.ts` updates the retirement forces. Workers keep harness/builder files (`run-fixture.ts`, `run-real-inputs.ts`, `regenerate-fixture.ts`, `cast-.../test/run-fixtures.ts`) as owned implementation surfaces.
- 2026-10-18 — `fixture-inputs.ts` is deleted only after its remaining consumers (regenerate, run-real-inputs, capture, hooks test) stop calling it; its pool builders retire with the path.

## Notes for review

- Design "the proposal file (consumers: engine, network-plan)" is honored literally: the file persists at the canonical path bound by `suggestions_sha256`; cycle ideas stay unchanged in shape (no `dilutor_urls` field).
- "Canned ideas remain for existing test modes" is implemented as recorded `drip-proposal.json` fixtures rather than the retired per-template envelopes; if check disagrees, the envelope path can be kept behind the same canonical file.
- Silent duplicate-title drops become `TITLE_COLLISION` refusals (D5); this changes `titles_dropped_duplicate` semantics in the audit log.
- `env_names` is empty; no credentials are required; `akrogon status` shows no `Missing:` lines.
