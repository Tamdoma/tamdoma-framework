# Brief 1 — cadence-ideation U1: engine + contracts (wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/cadence-ideation-u1`

## 1. Goal

Turn `run-drip-cadence.ts` from canned/deterministic ideation into a validation-and-commit engine that consumes one recorded producer proposal, `drip-proposal.json`, at the canonical network path. Plan decisions D2–D7, D9, D11 plus the 2026-10-18 Implementation notes in `plan.md` (read it: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/plan.md`).

## 2. Acceptance criteria

1. `bun test ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` — all 12 cases pass. If a case looks *wrong* (not just hard), return a mismatch; never edit it.
2. `bun test ./.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts` — both cases pass.
3. Configs without `approved_*_pool_path` validate under `satellite-network-config.schema.json`; configs carrying the keys fail `additionalProperties`.
4. `scripts/proposal-context.ts --network-id <id>` prints JSON with `config_hash`, `ledger_updated_at`, per-site classification, per-class recency keys, citation URLs, banned/sibling domains. Shared classification/recency logic lives in one module the engine and this helper both import.
5. Committed `--apply` run: cycle `suggestions_sha256` = `sha256(stableJsonForHash(proposal site entry))`; `dilutor_refresh` ideas carry `candidate_urls`; handed-off full sites get a `drip_history` item in the same ledger update; audit log has `proposal_sha256`, `citation_sources`, `producer`, no `last_curated_at`; `drip-suggestions.json`/`drip-history.json` site bundles are never written; refusal leaves every file byte-unchanged.

## 3. Read-first

- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (whole file; your primary edit)
- `cycle-commit.ts`, `fixture-inputs.ts`, `validate-schemas.ts`, `verify-canned-prompts.ts`, `verify-shape.ts`, `verify-prompts.ts`
- `.claude/skills/write-satellite-publish-cadence/data/drip-suggestions.schema.json`, `approved-*-pool.schema.json`
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`, `lib/update-cycle.ts`, `schemas/ledger.schema.json` (`drip_history_item` ~:628, `update_idea` ~:848), `schemas/satellite-network-config.schema.json` (`drip_cadence` ~:330)
- `.claude/hooks/tests/harness/satellite-config-fixture.ts`
- `.claude/workspaces/seo/satellite-network/examples/*.json`, `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json`
- The two new test files above; the recorded proposal fixture `.claude/workflow/scripts/fixtures/satellite-update-replay/proposals/cycle-1/drip-proposal.json` shows the exact shape.
- Copy the module pattern of `proposal-context.ts` from any existing single-purpose script (`run-drip-cadence.ts` arg parsing, `stableJsonForHash` usage in `network-plan.ts`).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns (edit/create/delete):

- `scripts/run-drip-cadence.ts` — delete `llmIdeate`, `CannedIdeationOutput`, `liveDrafts`, canned-dir reads, `fullBundle`'s draft machinery, `AuthorityPool`/`DilutorPool` types and the pool `readRequiredJson`/preflight block, `emptyBundle`'s LLM path, `titles_dropped_duplicate` silent-drop semantics (keep the log field, always 0). Add `networkProposalPath` read + full D5 refusal pipeline (order: schema → binding → site-set → membership/domain → recency → caps → title/slug uniqueness → fit). Map `validatePostSuggest` checks onto proposal entries; `target_domain` derived via `domainOf`. `cycleIdeas` consumes proposal: `dilutor_refresh` gets `candidate_urls` from `candidates`; `new_article` unchanged shape. Handed-off full sites append `drip_history` (`published_at`=run start, `artifact_path`=proposal path, `suggested_at`, `suggestions` identities for refresh/internal/dilutor, `notes`=run id) inside `applyCadenceCommit`'s ledger update. `suggestions_sha256` = `sha256(stableJsonForHash(site entry))`. Audit log: add `proposal_sha256` (whole-file bytes), `citation_sources` (url→source_url), `producer`; remove `last_curated_at`, `prompt_template_version`. No site `09-maintenance` writes at all.
- `scripts/cycle-commit.ts` — extend `applyCadenceCommit`/`updateNetworkLedger` to write `drip_history` items for handed-off full sites in the same update.
- `scripts/proposal-inputs.ts` (new, name may differ) — shared module: site classification, eligibility, recency-key derivation from `update_cycles` + `drip_history`, domain sets, proposal loading. Engine and `proposal-context.ts` import from it; no duplicated rules.
- `scripts/proposal-context.ts` (new) — `--network-id <id>` prints the D11 context JSON.
- `data/drip-proposal.schema.json` (new) — the shape in the recorded fixture, with `minItems: 1` on `dilutor_fit` and `candidates`.
- Delete `data/approved-authority-pool.schema.json`, `data/approved-dilutor-pool.schema.json`, `scripts/fixture-inputs.ts`, `scripts/verify-canned-prompts.ts`, `scripts/verify-prompts.ts`, `kit/prompt-templates/` (whole dir). Keep `data/drip-suggestions.schema.json` (frozen artifact, harness compiles it).
- `scripts/validate-schemas.ts` — drop pool schema paths, add `drip-proposal.schema.json` validation.
- `scripts/verify-shape.ts` — update expected subroutine list to the post-rewrite set (phases/per-network, per-site, dry-run; prep minus load-approved-pools plus proposal-context load; mapping five suggest-*; validation/preflight; finalize/atomic-write-proposal; analytics if present). Do not guess the final names — U2's docs are landing in parallel; use the list in section 6 as the contract.
- `lib/network-paths.ts` — add `networkProposalPath(networkId)` → `.spec/workspaces/seo/satellite-network/<id>/drip-proposal.json` via `networkControlRoot`.
- `schemas/ledger.schema.json` — `drip_history_item` gains optional `suggested_at` (date-time) and `suggestions` object (`refresh_page_ids`, `internal_link_pairs`, `dilutor_replace_urls`, arrays of strings).
- `schemas/satellite-network-config.schema.json` — remove `approved_authority_pool_path`, `approved_dilutor_pool_path` from `required` and `properties`.
- `harness/satellite-config-fixture.ts`, `examples/*.json`, `fixture-network/control/satellite-network-config.json`, `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` config block — drop the two pool keys.
- `package.json` — remove `test:cadence-canned`.

Interface contract (consumers in later waves rely on this verbatim):

- Proposal: `input_binding.config_hash` = `sha256(stableJsonForHash(config))`; `input_binding.ledger_updated_at` = `ledger.updated_at` at read time.
- Recency keys: refresh → `page_id`; internal_link → `(source_page_id,target_page_id)`; dilutor_refresh → `replace_url`; all compared against `update_cycles[].opened_at` for every committed cycle plus `drip_history[].suggested_at`/`suggestions` for handed-off sites; windows = `refresh_cap_per_page_days`, `internal_link_recency_window_days`, `dilutor_refresh_quarter_days`. Within-window proposal entry → `RECENCY_VIOLATION`.
- Refusal codes exactly: `MISSING_INPUT`, `PROPOSAL_INVALID`, `PROPOSAL_BINDING_MISMATCH`, `PROPOSAL_SITE_MISMATCH`, `PROPOSAL_PAGE_UNKNOWN`, `PROPOSAL_PERSONA_MISMATCH`, `UNKNOWN_CANDIDATE`, `BANNED_DOMAIN_TARGET`, `SATELLITE_SIBLING_TARGET`, `SELF_TARGET_INTERNAL_LINK`, `SELF_REPLACEMENT_DILUTOR`, `CAP_OVERFLOW`, `TITLE_COLLISION`, `RECENCY_VIOLATION`, `NETWORK_ID_MISMATCH`, `CONFIG_HASH_MISMATCH`, `UPDATE_CYCLE_OPEN`, `UPDATE_BASELINE_*`, `DRIP_APPLY_FROZEN_LEDGER`. `assert`/`DripCadenceError` pattern already in the file.

## 5. Do-not

- No edits to any file under `test/` except harness-free paths you own: `proposal-boundary.test.ts`, `recorded-cadence-chain.test.ts`, `appended-page-records-e2e.test.ts`, `run-satellite-cadence-capture.test.ts`, `test-satellite-network-paths.ts`, `run-fixture.ts`, `run-real-inputs.ts` are A's or U4's. A red planned test returns as mismatch.
- No `drip-suggestions.json`/`drip-history.json` site writes anywhere. No canned-llm-output code path.
- No new fallback: absent proposal must fail, not fabricate.
- Do not touch `runbook.md`, `README.md`, `SKILL.md` files, `subroutines/` — those are U2's.
- Do not edit `network-plan.ts`, `link-allocator.ts`, `site-draws.ts`, `gather-network-state.ts`, replay/capture scripts — U3/U4's.
- Do not write or edit tests; a wrong planned test is a mismatch to A.
- Restating: scope to the list above; anything outside it returns to A as mismatch, not a silent extension.

## 6. Ordered steps

1. Read `plan.md` D2–D11 + Implementation notes. Read the engine whole, the two test files, the recorded proposal fixture.
2. `lib/network-paths.ts`: add `networkProposalPath`. Verify against `networkControlRoot`.
3. `schemas/`: ledger `drip_history_item` extension; config schema key removal. Update the three config fixture/example files.
4. `data/drip-proposal.schema.json` authored to match the recorded fixture exactly.
5. `scripts/proposal-inputs.ts` extracted: classification, eligibility, recency, domains, proposal load.
6. `scripts/run-drip-cadence.ts` rewrite per section 4. Keep `main`'s arg/env/dry-run structure; replace ideation with proposal validation; keep `applyCadenceCommit` signature and ledger lock discipline.
7. `scripts/cycle-commit.ts`: `drip_history` append for handed-off full sites inside the same ledger update.
8. `scripts/proposal-context.ts`.
9. `scripts/validate-schemas.ts`, `verify-shape.ts` updates; deletions listed in section 4; `package.json` script removal.
10. `harness/satellite-config-fixture.ts` pool keys dropped.
11. Run the two criterion test files; iterate until green or a mismatch.
12. `bun run hooks:typecheck` (or `tsc --noEmit` if that script is absent) on the touched paths.
13. Commit. Message: `feat(cadence-ideation): proposal-boundary engine and contracts`. No Test-Change trailer needed unless a test-matched file was touched — it must not be.

Advisory size: ~10 files, under 40 turns.

## 7. Commands

```
bun test ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts
bun test ./.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts
bun run hooks:typecheck   # or: bunx tsc --noEmit -p .claude/tsconfig.json
```

Run all three. Report each exit.

## 8. Done-when

- Both test files fully green (0 failures).
- Typecheck clean on owned paths.
- Commit landed; every file in section 4 accounted for in `git show --stat`.
- Report names any planned test that stayed red and why.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
