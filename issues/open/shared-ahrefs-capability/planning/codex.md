# Position

Codex agrees with the planning brief's direction: promote the Ahrefs REST machinery into a shared framework library, keep backlink-specific query policy in `test-audit-backlink-portfolio`, and give `test-audit-journey-strategy` its own executable Ahrefs leaf that writes reusable R0 source artifacts. The current backlink client already contains the reusable mechanics - `resolveSecret("AHREFS_API_KEY", ".env")`, bearer auth, redaction, retry on 429/5xx, quota-cost capture, full response-body errors, scalar-row parsing, and a global `fetch` test seam - but it is physically owned by the backlink skill and imports backlink query profiles from a sibling cost module, so moving it as-is would leak backlink policy into a shared primitive. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`; `.claude/skills/_shared/libraries/secret-env/index.ts`

The shared primitive should be a general Ahrefs client folder at `.claude/skills/_shared/libraries/ahrefs-client/`, following the existing executable shared-library precedent rather than inventing a parallel integration layer. The reference index already describes `_shared/libraries/secret-env/` as a shared Bun/process-env library consumed by credentialed skills, and framework docs say integrations are for external app bridges under `integrations/`, not for skill-local API clients that run inside framework skills. `.claude/docs/reference-index.md`; `.claude/docs/framework-overview.md`; `.claude/skills/_shared/libraries/secret-env/index.ts`; `integrations/docs/integration-contract.md`

The Journey Strategy side should not bolt Ahrefs logic directly into `r0/extract-keywords` or `r0/sweep-signals`. `test-audit-journey-strategy` dispatches scope tokens through advertised leaf subroutines, and the skill-shape contract says selected or locally planned subroutines execute inline as leaf procedures, so the Ahrefs pull needs to be an advertised executable leaf with its own script/output contract, then R0 producer leaves consume those output artifacts. `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/extract-keywords.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/sweep-signals.md`; `.claude/workflow/skill-shape-contract.md`

The largest planning risk is the source gate. The blueprint's R0 producer phases are all `checkpoint: false`, while the requested behavior asks the operator once before the first R0 data-touching producer. That can still fit the repo if the gate is implemented as a pre-spawn/source-choice artifact created by orchestration before R0 producer handoffs are issued, then carried by handoff inputs or resolved from the run path by each producer. It should not add a new blueprint phase, because the brief explicitly excludes blueprint phase-list changes and the current blueprint treats R0 as an autonomous sequence until `r0-substrate-verify`. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/skills/test-audit-journey-strategy/SKILL.md`

The provenance decision should follow the existing R0 methodology vocabulary, not the seed's friendlier shorthand. `intel-sources.md` already defines `## Capabilities` plus per-row `kind`, `source`, and `date`; the implementation should extend that with an operator-selected mode recorded in the capabilities line and continue using `source: ahrefs` or `source: web-estimate` at row level. `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`

The plan should treat "measured zero" as a first-class direct result. The existing Journey Strategy keyword leaf currently has only prose instructions and no executable data pull, while the methodology says real demand data should drive downstream fork-seeds. Empty Ahrefs rows after a successful call are therefore not missing evidence; they are a direct source result that should be written with `kind: direct`, `source: ahrefs`, and the pull date. `.claude/skills/test-audit-journey-strategy/subroutines/r0/extract-keywords.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`; `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`

# Recommended Direction

Use a three-layer implementation plan.

1. Shared Ahrefs client layer:
   - Create `.claude/skills/_shared/libraries/ahrefs-client/index.ts` as the general client entrypoint.
   - Move transport concerns from backlink `ahrefs-rest.ts`: auth through `secret-env`, redaction, retry, response parsing, quota header parsing, `AhrefsHalt`, `AhrefsResult`, and the fetch-based offline test seam.
   - Remove the backlink dependency from the shared client by replacing `PullEndpoint`, `PullScope`, `QueryProfile`, and `queryProfilesFor` with generic request helpers plus endpoint-specific methods.
   - Add shared methods for `limitsAndUsage`, `siteExplorerOrganicKeywords`, `siteExplorerOrganicCompetitors`, `siteExplorerAuthoritySnapshot`, `keywordsExplorerMatchingTerms`, and `keywordsExplorerOverview`.
   - Add one-level flattening for nested scalar objects on `limitsAndUsage`; keep normal row parsing strict for other endpoints unless an endpoint requires a dedicated parser.

2. Backlink skill migration layer:
   - Keep `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts` in the backlink skill as the owner of query profiles, cost projection, caps, and backlink policy.
   - Update `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` and local tests to import shared client types/methods from `_shared/libraries/ahrefs-client`.
   - Preserve existing operation names, manifest shape, CSV headers, cost reconciliation, competitor-discovery behavior, and `test:ahrefs-env-runner` expectations.

3. Journey Strategy R0 capability layer:
   - Add an advertised Ahrefs-only leaf, preferably `r0/pull-ahrefs-data`, plus a small Bun runner under the Journey Strategy skill.
   - Write two run-path artifacts: one source-choice artifact and one or more Ahrefs pull artifacts for authority and keyword surfaces.
   - Call the leaf for authority before the sweep needs marketing-health indicators, then call it again for keyword surfaces at the keyword phase after harvest/VOC vocabulary exists.
   - Make `r0/sweep-signals`, `r0/extract-keywords`, and `r0/synthesize-substrate` consume the source-choice and pull artifacts rather than embedding API calls themselves.
   - In web-search mode, skip the Ahrefs leaf entirely and require the producers to stamp estimate provenance from the recorded mode.

The source-choice artifact should be intentionally small and durable. I would make it a JSON file under the run path, for example `source-choice.json`, with `selected_source`, `selected_at`, `ahrefs_key_status`, `reason`, and `capabilities_line` fields. This keeps the operator decision outside method prose, gives every R0 producer the same stable input, and avoids adding a new blueprint phase.

For HALTs, use explicit codes that match the failure posture:

- `MISSING_ENV` from `secret-env` when Ahrefs mode is chosen but the key cannot resolve.
- `AHREFS_QUOTA_BELOW_PROJECTED_NEED` when limits preflight cannot cover the planned pull.
- `AHREFS_API_ERROR`, `AHREFS_INVALID_API_KEY`, or existing `AhrefsHalt` codes for transport/API failures.
- `SOURCE_CHOICE_MISSING` if a producer that needs the gate cannot find the source-choice artifact.

# Risks

- **Gate placement risk:** if the operator source question is implemented inside a non-checkpoint R0 producer, it can create a mid-spawn interaction shape the blueprint does not currently model. Keep the question before R0 producer handoffs and store the result as an input artifact. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/workflow/skill-shape-contract.md`
- **Shared-client overreach risk:** moving backlink query profiles into `_shared` would make the shared client a policy layer instead of a transport/capability primitive. Keep backlink cost/profile code skill-local. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`
- **Parser drift risk:** the existing scalar-only parser drops nested objects, so `limits-and-usage` needs a specific flattening path; changing all endpoint parsing to deep flattening would risk surprising backlink CSV output. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`
- **Provenance split risk:** adding new `measured (...)` labels alongside `kind/source/date` would duplicate vocabulary and make downstream verification harder. Extend the existing columns and capability line instead. `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`
- **Test coverage risk:** `framework:verify` already includes the backlink Ahrefs runner test and secret-env index verifier, so the migration must preserve those while adding Journey Strategy tests for the new output contract. `package.json`; `.env.example`
- **Cost risk:** matching-terms and overview pulls can become expensive if implementation runs overview before dedupe or uses unbounded seeds. Keep overview shortlist-only, keep rival counts bounded, and log projected versus actual units. `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`

# Simpler Alternative

The smallest viable version is to promote only the existing `ahrefs-rest.ts` mechanics into `_shared/libraries/ahrefs-client/`, migrate backlink imports, and add just the Journey Strategy keyword/authority methods needed by R0. Defer any broader Ahrefs command abstraction, integration registry entry, or multi-tool capability taxonomy. This still satisfies the issue because the broken contract is "methodology names Ahrefs data that no consuming skill can execute," not "the framework needs a complete Ahrefs platform."

I would not choose a temporary copy into `test-audit-journey-strategy`. That would unblock one skill but preserve the systemic problem: credentialed Ahrefs capability would remain duplicated or skill-owned instead of shared.

# Checklist

## Planning decisions to preserve

- [ ] Shared client folder name: `.claude/skills/_shared/libraries/ahrefs-client/`.
- [ ] Shared client owns transport, auth, redaction, retries, quota header capture, strict parsing, endpoint methods, and generic Ahrefs types.
- [ ] Backlink skill owns backlink profiles, backlink cost projection, CSV shaping, competitor discovery policy, and existing operation names.
- [ ] Journey Strategy owns the Ahrefs R0 leaf, run-path source-choice contract, pull output contract, and R0 producer consumption.
- [ ] Provenance uses `kind`, `source`, `date`, plus `## Capabilities`; no parallel measured/estimate label syntax.
- [ ] Web-search mode is a deliberate source choice; it does not call the Ahrefs leaf.
- [ ] Ahrefs mode never silently downgrades after the operator chooses it.

## Implementation surfaces

- [ ] Add `.claude/skills/_shared/libraries/ahrefs-client/index.ts`.
- [ ] Add shared-client offline tests, either under the shared library or by moving the relevant REST tests out of the backlink skill.
- [ ] Update `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` by deleting or shrinking it to a compatibility wrapper only if needed.
- [ ] Update `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts` imports only where shared types are needed.
- [ ] Update `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` imports without changing operation behavior.
- [ ] Add `.claude/skills/test-audit-journey-strategy/subroutines/r0/pull-ahrefs-data.md`.
- [ ] Add a Journey Strategy Ahrefs runner script and mocked tests.
- [ ] Update `.claude/skills/test-audit-journey-strategy/SKILL.md` subroutine table and dispatch map if the new leaf can be directly targeted.
- [ ] Update `r0/sweep-signals.md`, `r0/extract-keywords.md`, and `r0/synthesize-substrate.md` to read source-choice and pull artifacts.
- [ ] Update `intel-sources.md` and `keyword-opportunity.md` exactly as the planning brief states.
- [ ] Update `.claude/docs/reference-index.md` rows for the shared client, Journey Strategy leaf, and moved backlink ownership.

## Output contracts

- [ ] `source-choice.json` records source mode, key status, timestamp, and the exact capabilities line producers should mirror.
- [ ] Authority output records Domain Rating, referring domains, organic-keyword count, traffic value, raw endpoint metadata, provenance, cost, and measured-zero status.
- [ ] Keyword output records matching terms, optional overview enrichment, organic competitors, organic keywords/gap inputs, provenance, cost, and measured-zero status.
- [ ] Budget/preflight output records projected units, available units, actual units, and every skipped overview reason.
- [ ] Logs and artifacts contain env var names and redacted API bodies only, never secret values.

## Verification

- [ ] `bun run test:ahrefs-env-runner` passes after backlink import migration.
- [ ] `bun run validators:verify-secret-env-index` passes with `AHREFS_API_KEY` still indexed.
- [ ] Shared-client tests cover auth redaction, retry behavior, full error body surfacing, quota header parsing, malformed JSON, missing key, every new endpoint method, and limits flattening.
- [ ] Journey Strategy tests cover Ahrefs mode, web-search mode, missing source choice, missing key after Ahrefs choice, quota-below-projection HALT, mid-pull Ahrefs HALT, and measured-zero direct signal.
- [ ] A fixture verifies `r0/sweep-signals` and `r0/extract-keywords` preserve `kind/source/date` provenance when reading pull outputs.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run skills:scan` passes after the new subroutine is advertised.
- [ ] `bun run docs:audit-drift` or the relevant index drift check passes after reference-index updates.

## Rebuttal Addendum

Claude's position is broadly aligned with the planning brief and with Codex's independent position: promote the shared Ahrefs mechanism, keep backlink policy local, add a Journey Strategy-owned executable leaf, and make the source-choice artifact the durable contract. I agree with Claude's strongest correction: one Journey Strategy runner with named operations such as `authority-snapshot` and `keyword-surfaces` fits the repo better than separate runner surfaces, because the existing backlink runner already dispatches stable operation names behind one Bun entrypoint while preserving operation-specific behavior. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/workflow/skill-shape-contract.md`

The point I would tighten before synthesis is Claude's "free doctor probe" wording. Credential availability should be resolved through the same secret-env boundary and redaction contract as every other Ahrefs use; the current `credentials-doctor` does more than key-presence detection because it calls `limitsAndUsage()` and enforces a quota threshold, and today's scalar parser cannot reliably expose nested remaining-unit fields. The source gate may offer Ahrefs first when the key resolves, but budget adequacy belongs to the pull leaf's limits preflight, not to a gate-time doctor probe that might accidentally mix "key present" with "quota sufficient." `.claude/skills/_shared/libraries/secret-env/index.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/docs/secret-env-operator-setup.md`

I also partially disagree with putting KD normalization directly in the shared client as the default answer. The client should expose typed endpoint methods and may document normalized convenience fields, but the Journey Strategy output contract is the better place to collapse `keyword_difficulty` and `difficulty` into one domain-level `kd` value with raw fields preserved. That keeps `_shared/libraries/ahrefs-client/` a reusable API client instead of a methodology adapter, while still solving the drift that Claude is worried about. `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`

Claude is right that the source-choice artifact is more important than the question UI. I would make synthesis explicit that R0 producers must fail closed when the artifact is missing, and that resumed runs reuse the existing artifact rather than re-asking unless the operator deliberately re-gates. That matches the skill contract: spawned skills load blocking handoffs, halt on missing required inputs, and do not invent source material. `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

Finally, Claude's policy/mechanism split should be carried forward as the synthesis spine. Shared code owns transport, auth, retry, redaction, quota-cost capture, error surfacing, fetch-swap tests, and endpoint calls; consuming skills own source selection, seed choice, cost discipline, keyword-gap computation, CSV/artifact shape, and provenance wording. That split is the smallest path that fixes the systemic contract without turning Ahrefs into a new integration taxonomy or a backlink-shaped shared abstraction. `.claude/docs/framework-overview.md`; `.claude/docs/reference-index.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`

## Addendum Log

- 2026-07-07: Placeholder file created at issue import.
- 2026-07-07: Codex independent planning position written from the planning brief and grounded live framework surfaces.
- 2026-07-07: Codex rebuttal addendum written against Claude's independent planning position.
