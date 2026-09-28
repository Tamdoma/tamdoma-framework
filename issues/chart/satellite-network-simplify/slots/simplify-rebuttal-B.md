# Disagreements with the merged simplification

## D1 — G3 changes my recommendation, but the existing dispatcher is not a production content phase

I withdraw the default requirement for an outer writing agent per site. A scripted API-writing phase is preferable **once its missing production boundary is implemented**. The merge overstates the evidence as “already calls the API” and “deterministic.”

`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:116` always calls `generateReplay`. `scripts/llm/replay.ts:28–36` reads a test-fixture cache and calls the API only on a miss with `LLM_CAPTURE=1`. The default production provider described in `subroutines/phases/per-site.md:49` is not selected by that dispatcher. Capture writes back to the selected cache (`replay.ts:51–56`), which defaults inside framework machinery.

The dispatcher also expects fully assembled `generation_requests_by_slug` (`per-site-dispatch.ts:35`), whereas the phase's prompt assembly, page-kind selection and reroll procedure remain instructions (`subroutines/phases/per-site.md:60–69`). Its preflight “execution” at `per-site-dispatch.ts:51–53` is only a substring assertion.

**Correction:** give the content script explicit live/replay modes, executable request assembly and the actual pre/post checks. Store production responses in consumer-owned per-run artifacts. Require explicit API credentials/model and capture model identity in the cache key: `replay.ts:16–24` omits the model, while `anthropic.ts:23` selects it independently. `anthropic.ts:15` proves an adapter exists, not generation determinism or an operational end-to-end writer. Keep a labelled live generation test alongside replay fixtures.

## D2 — “One agent run” hides LLM cost and unfinished domain automation

API writing still performs model inference per page (`per-site-dispatch.ts:115–116`). `.claude/skills/write-satellite-content/scripts/llm/anthropic.ts:40–45` records neither token usage nor cost. Thin Skill wrappers also require agent dispatches if G6 uses Fable's proposed mechanism.

Domain purchasing is not proven to be a drop-in network script: `.claude/skills/dev-cf-domain-purchase/SKILL.md:59–61,75–80` retains purchase approval, dashboard-only setup and readiness work. A library of API helpers does not remove those steps.

**Correction:** report outer Skill calls, page-level API calls and human/account work separately. Keep the existing domain route until an executable network entrypoint preserves every boundary. Treat new API billing/access as a prerequisite if the current consumer was using interactive generation. Savings must include API usage, context, retries and repairs, not only counted sessions.

## D3 — T1 invents duplication where a shared contract already exists

`.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:2–11` and `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:13` already import `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`. Moving these definitions into a satellite vocabulary module would make generic consumers depend on a satellite namespace or create another copy. A site-ID type also cannot establish which runtime site record is authoritative.

**Correction:** consolidate only actual duplicates into their appropriate existing shared owner. Use the config/ledger's concrete site identity. #59 is still an old-token compatibility choice: new generated tokens do not repair retained consumer artifacts rejected by `contrast-core.ts:102–112`.

## D4 — T2 assumes G2 is settled and orders image generation incorrectly under B

`.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs:23` requires design tokens, and `run-bootstrap.mjs:13–14` generates assets as well as slot metadata. The merged “agreed” network-plan step runs this before the proposed agent design/build alternative has produced tokens.

**Correction:** separate token-independent slot planning from token-dependent image generation, or run the existing bootstrap after design tokens exist. Do not attribute the current T2 ordering to all reviewers while G2 remains open.

## D5 — #48 and #51 do not become obsolete with one dispatch per phase

`.claude/hooks/posttool/posttool-core.ts:385–392` identifies the completed phase but advances the current snapshot. A stale completion after retry/state movement can still advance the wrong phase. `.claude/hooks/tests/fixtures/window-caller-identity/main-interactive.json:5` and `worker-interactive.json:5` show shared scratch; serialization within one network does not isolate two sessions.

**Correction:** retain completion correlation and invocation-private scratch as required invariants. A network loop removes repeated per-site completion pressure, not these defects. Do not require a broad hook redesign, but do not claim them solved without stale-completion and simultaneous-session tests.

## D6 — Removing the anonymizer requires an evidence-contract migration, not just hashing renderer output

`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:488,572` hashes and requires `anonymizer-summary.json`. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:42–44` requires its deployable status. Existing operator mechanism M2 explicitly binds deploy to the anonymizer's baseline.

**Correction:** G1 may preserve the abstract hash guarantee, but must name the changed producer/summary contract, update all consumers and preserve old-network interpretation. A fake “already_anonymized” summary is not a migration. “No Astro fingerprints” also does not establish that a shared seeded renderer has no detectable common structure.

## D7 — Seeded templates and valid tokens cannot replace rendered quality judgment

The remaining structural metric compares sets of exact tag-sequence hashes (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1299–1302`). Different seeds need not produce meaningfully distinct designs. Token contrast validates configured pairs, not every rendered background, image overlay or interaction.

**Correction:** keep independent rendered review as a required proof during rollout, covering peer-site differentiation and representative pages. Make permanent removal a separate operator choice after comparative evidence. #63 remains unresolved until rendered outcomes demonstrate improvement; choosing several templates is an implementation decision, not its acceptance test. The merge also must not label #50.1 resolved by merely pinning an intake field: `arch-discover-page-schema/process.md:57` promises identity-hash re-derivation, which still needs executable verification or an explicit withdrawal of that guarantee.
