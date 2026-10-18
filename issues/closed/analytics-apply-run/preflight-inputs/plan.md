# Plan: preflight-inputs

Synthesis for the `preflight` route of `arch-create-analytics-config`: the election travels in the preflight handoff, greenfield creation retires, and info-gathering becomes the single home for the public IDs. Debate is off (`debate: no`); decisions below answer every `Open for the plan:` item in `design.md`.

## Decisions

- **D1 — Election input lives on `api/check-credentials.md`.** Frontmatter `inputs.required` gains `analytics_election` (type `enum`, values `[apply, decline]`, description "Operator election collected by the orchestrator before dispatch; authority for this run only"). The `preflight` route resolves to `[api/check-credentials]`, so `resolveEffectiveInputManifest` makes it required on exactly that route and the PreToolUse handoff validator refuses a missing or non-enum value before dispatch. No skill-level `variants:` entry is needed. `check-credentials` Step 4 independently re-checks presence and enum membership (`MISSING_ELECTION` / `INVALID_ELECTION`) so the procedure stays sound under a validator bypass. Mapping: `apply` → `decision: "apply-elected"` gated on credentials; `decline` → `decision: "declined"` unconditionally.
- **D2 — `check-credentials` rewrite.** Step 4 becomes election-driven with no `AskUserQuestion`, no `analytics_apply.decision` read, and no credential-presence election. Branch checks: `decline` records unconditionally and never halts (`MISSING_ANALYTICS_ID`/`MISSING_IMPORT_INPUT` downstream own missing-ID failures); `apply` halts `MISSING_CREDENTIALS` naming missing `GOOGLE_OAUTH_*` variable names and missing integration keys (`gtm.container_public_id`, `ga4.property_id`) before any step's real change. `api_mode` stays capability-only (`enabled` = OAuth + integrations, independent of election). Artifact loses `target_mode` and parent-account vocabulary; `missing_integrations` only ever names `gtm.container_public_id` / `ga4.property_id`; `existing_targets` (incl. `ga4_property_id`) stays — `declined-import.md` consumes it. `target_mode` output, `integrations.gtm_parent_account`/`ga4_parent_account` outputs, and the greenfield/greenfield-vs-existing config block go away.
- **D3 — Greenfield retirement in `api/resolve-target.md`.** Branch B (container/property/stream POSTs) is deleted with its `gtm_parent_account`, `ga4_parent_account`, `client_name`, `website_url` inputs and `target_mode` input; the file is a single existing-target resolution keeping `TARGET_NOT_FOUND`, `TARGET_AMBIGUOUS`, `ALREADY_CONFIGURED`. `target_resolution_mode` output drops to `existing-resolved` (single value kept; execute-entry's desired-state comparison may still read it).
- **D4 — Empty env counts as missing** (answers design question): Step 1 already treats an empty `GOOGLE_OAUTH_*` value as missing; the live proof passes `""` for each variable in the apply case's `env`, which `runSession` merges over `process.env`, so no ambient credential reaches a session.
- **D5 — Orchestrator ask, per blueprint body.** Each website blueprint's Phase 6a section gains the step: before dispatching `analytics-apply-preflight`, the orchestrator asks the operator *"Apply analytics changes to the client's Google account now?"* with options `apply` / `decline`, and sets `inputs.analytics_election` on the preflight handoff to the answer (merge order in `handoff-resolver.ts:749` admits it). The YAML phase block keeps only `mode: apply`. Preconditions stop naming `analytics_apply.decision`; the integrations-file line now names `gtm.container_public_id`, `ga4.measurement_id`, `ga4.property_id`; the national purpose line drops "resolves workspace IDs".
- **D6 — Info-gathering writes the IDs in all four blueprints.** Phase 1 in each of the three website blueprints plus `advertising-landing-page.md` (its Phase 6a runs `prepare-offer-import.js --integrations` against the same file — landing gets the question because the file is a real reader, per the design's landing question) gains the action: ask whether the client already has a GTM container and a GA4 property; when any is missing the operator creates only the missing ones in the client's Google account — a web GTM container **left unpublished**, a GA4 property, a web stream for the intended production domain — then write `gtm.container_public_id`, `ga4.measurement_id`, `ga4.property_id` to `/.spec/shared/business/integrations/google-analytics.yaml` before the build. `business-write-gate.ts:256-260` allows business writes only in `info-gathering`/`project-init`; the phase name `info-gathering` is the gate-checked constant.
- **D7 — Retired-vocabulary cleanup.** `kit/contracts.md` (artifact JSON, decision matrix, target-modes table), `_shared/subroutines/connectors/setup/google-oauth.md` (Account Configuration block → public IDs), `.claude/docs/analytics-tracking.md` (Step 6 config sample → three public IDs; drop `analytics_apply` and parent accounts), `SKILL.md` (subroutine-table wording for check-credentials/resolve-target, Phase 3/5 commentary), and all fixtures carrying `target_mode` or parent names (`scripts/fixtures/analytics-apply/{configured-pass,existing-incomplete-pass,offer-import-pass,plan-only-pass,declined-gtm-missing-import-fail}` and `test/fixtures/declined-import/{clarity-disabled,clarity-enabled,missing-measurement}`) drop the retired terms. `declined-pass`, `empty-fail`, `declined-gtm-import-pass` fixtures have no retired vocabulary and stay byte-identical. `Test-Change:` trailer on the commit(s) editing `analytics-config-contracts.test.ts` (drop the `analytics_apply.decision` key assertion; the new test file owns the replacement assertions).

## Interfaces

- Handoff `inputs.analytics_election` ∈ {apply, decline} — new, required on `route: preflight` via the subroutine manifest.
- `analytics-apply-branch.json` fields kept: `$schema`, `decision` (`apply-elected`|`declined`|`offer-import`), `mode`, `api_mode`, `oauth_present`, `integrations_present`, `missing_env`, `missing_integrations` (public-ID names only), `existing_targets`, `plan_only_continue`. Fields removed: `target_mode` (and parent-account names may never appear in values). `verify-analytics-apply.js` reads only `decision`; execute-entry reads none of the removed fields (confirmed in its design exclusions).
- `google-analytics.yaml` shape: `gtm.container_public_id`, `ga4.measurement_id`, `ga4.property_id`, optional `gsc.default_site_url`. No `analytics_apply`, no `parent_account_id`.
- Error names: `MISSING_ELECTION` (absent/blank), `INVALID_ELECTION` (non-enum), `MISSING_CREDENTIALS` (apply + missing names).

## Read-first

- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md`
- `.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md`
- `.claude/skills/arch-create-analytics-config/SKILL.md`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`
- `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` + `scripts/fixtures/analytics-apply/`
- `.claude/skills/arch-create-analytics-config/test/declined-import.test.ts` + `test/fixtures/declined-import/`
- `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`
- `.claude/docs/analytics-tracking.md`
- `.claude/workspaces/website/blueprints/{local-business-website,ecommerce-website,national-brand-website}.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/hooks/tests/analytics-config-contracts.test.ts`, `.claude/hooks/tests/analytics-preflight-election.test.ts` (new)
- `.claude/hooks/validation/validate-handoff-schema.ts` (`resolveEffectiveInputManifest`, enum/missing-input checks), `.claude/hooks/validation/business-write-gate.ts` (allowed phases), `.claude/hooks/tests/harness/state-fixtures.ts` (`resolvedEffectivePhases`)
- `.claude/workflow/scripts/run-analytics-preflight-inputs-proof.ts` (new), `run-analytics-docs-proof.ts` (seeding precedent), `lib/session-trace.ts`, `lib/satellite-replay-consumer.ts`

## Waves

Every wave holds exactly one unit (route/subroutine output shapes, blueprint text, and fixture+contract changes interlock across paths even though no two units share a file): **serial-solo** — slot A implements the plan itself with no workers.

### Wave 1 — Analytics skill leaf files (retire greenfield, election input)

- `subroutines/api/check-credentials.md` — D1/D2 rewrite.
- `subroutines/api/resolve-target.md` — D3.
- `subroutines/prep/load-handoff.md` — extract `analytics_election` (Step 6 optional-inputs block + frontmatter outputs + INPUTS dump).
- `SKILL.md` — subroutine-table wording, Phase 3 commentary (`check-credentials` now consumes the handoff election; halt text unchanged), Phase 5 `resolve-target` commentary.
- `kit/contracts.md` — artifact schema, decision matrix, target-modes table removal.

### Wave 2 — Blueprints (election ask + info-gathering + preconditions)

- `local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md` — Phase 6a ask step (D5), Phase 1 action (D6), precondition/purpose-line edits.
- `advertising-landing-page.md` — Phase 1 action only (D6; no election ask — its preflight route is `offer-import-preflight`).

### Wave 3 — Fixtures, docs, contract test update

- `scripts/fixtures/analytics-apply/*` + `test/fixtures/declined-import/*` — D7 artifact vocabulary.
- `_shared/subroutines/connectors/setup/google-oauth.md`, `.claude/docs/analytics-tracking.md` — D7 doc rewrites.
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — drop `analytics_apply.decision` from the integrations-line key list (commit carries `Test-Change:` trailer).

## Tests written at synthesis (committed before product code)

- `.claude/workflow/scripts/run-analytics-preflight-inputs-proof.ts` — live decline + apply runs (criteria 1, 2).
- `.claude/hooks/tests/analytics-preflight-election.test.ts` — validator boundary, blueprint text, retired-vocabulary scan (criteria 3, 4, 5, 6).

## Done-criteria proof map

| # | Criterion | Boundary / observation | Proof command | Size | Rerun trigger | Red at synthesis |
|---|-----------|------------------------|---------------|------|---------------|------------------|
| 1 | Decline election writes `decision: declined`, no Google call, no question, under placeholder OAuth and a stored `apply` | Consumer `claude -p` dispatch of the real `preflight` route; read `{deliverable}/analytics-apply-branch.json`, scan `SkillDispatchRecord.child_transcript_path` tool_use inputs for `*googleapis.com*`, `AskUserQuestion`, `gtm.export*`; byte-compare the seeded `google-analytics.yaml` and require absent `target_mode` | `bun .claude/workflow/scripts/run-analytics-preflight-inputs-proof.ts --case decline` | minutes | check-credentials or artifact-shape change | Yes — old code writes `decision: declined` from `analytics_apply.decision` **with `target_mode`** or validator refuses missing `analytics_election` |
| 2 | Apply election with empty OAuth stops `MISSING_CREDENTIALS` naming the vars, no Google call, no business-file write | Same machinery; transcript scan for `MISSING_CREDENTIALS` + the three var names; assert no artifact written; byte-compare `google-analytics.yaml` | `bun .claude/workflow/scripts/run-analytics-preflight-inputs-proof.ts --case apply` | minutes | election/MISSING_CREDENTIALS logic change | Yes — old code reads `analytics_apply.decision: declined` and writes `decision: declined` instead of halting |
| 3 | Missing/invalid election refused with a named error before any step | `validateHandoffSchema` at blueprint-mode preflight handoff + text assert `MISSING_ELECTION`/`INVALID_ELECTION` exist in `check-credentials.md` | `bun test --timeout=30000 .claude/hooks/tests/analytics-preflight-election.test.ts` | seconds | manifest or procedure change | Yes — manifest lacks `analytics_election` |
| 4 | Three blueprints ask + pass election; validator accepts with / refuses without | Parse each `analytics-apply-preflight` phase from real blueprint frontmatter (`resolvedEffectivePhases` injection); blueprint body text assert; validator accept/refuse pair | same bun test | seconds | blueprint or manifest change | Yes — no ask step; validator does not yet require the input |
| 5 | Every `google-analytics.yaml`-reading blueprint writes the file in `info-gathering` with the 3 IDs + unpublished-container instruction | Text assert per blueprint; `info-gathering` phase named; hard-coded gate-allowed phase names `info-gathering`/`project-init` asserted by locating the `business-write-gate.ts` literals | same bun test | seconds | blueprint or gate change | Yes — no write instruction today |
| 6 | No skill/blueprint/kit doc reads or documents `analytics_apply.decision`, `target_mode`, `parent_account*`; `resolve-target.md` has no creation branch | Literal scan over `.claude/skills/arch-create-analytics-config/**` (excl. `test/`, `fixtures/`), the 4 blueprint paths, `google-oauth.md`, `analytics-tracking.md`, `dev-build-astro/**`; + POST/`parent_account`/`greenfield` absence in `resolve-target.md` | same bun test | seconds | vocabulary drift | Yes — literals present today |
| 7 | `verify-analytics-apply.js --self-test` and landing offer-import gate pass with unchanged vocabulary | Real gate self-tests over the updated fixtures | `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test && node .claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js --self-test` | seconds | artifact shape change | Already green pre-change; kept as the regression proof |

No `merge_checks` or whole-suite requirement added — the brief names none. A wrong-but-well-formed ID passing build/decline is the accepted cost recorded in the design, not a defect this plan closes.

## Synthesis-run evidence

- `check c3-6 election validator+scan: 1` — `issues/.../preflight-inputs/implementation/check-c3-6%20election%20validator%2Bscan-1792251786091-1133370.log`. 0 pass / 7 fail on pre-change code: the manifest lacks `analytics_election` (validator accepts without it), no blueprint ask or info-gathering write text, retired literals present, `resolve-target.md` still has the greenfield branch.
- `check c1-2 preflight live: 1` — `issues/.../preflight-inputs/implementation/check-c1-2%20preflight%20live-1792252003696-1146535.log`. Two real `claude -p` sessions ran. **Decline red as designed**: artifact read `decision: "apply-elected", target_mode: "existing"` — credentials elected apply, overriding both the handoff election and the stored `analytics_apply.decision: apply`. **Apply passed pre-change**: with `analytics_election: apply` present as a new input and OAuth vars `''`, the child read the election name from the handoff, ignored `analytics_apply.decision: declined`, and halted `MISSING_CREDENTIALS` naming all three vars. The criterion's desired halt semantics coincidentally emerge on pre-change code because the agent interprets the named input; the proof still binds the observable contract (halt named, artifact absent, no Google call, no business write, no question).
- `check c3-6 ...: 1` (first run, `check-c3-6%20election%20validator%2Bscan-1792251783925-1133123.log`) failed for an unrelated reason — `bun test` needed the `./` prefix; command corrected.

## Notes / risks

- The handoff validator is the enforcement for criterion 3's "refused"; `check-credentials` re-checks as belt for the live path.
- Live runs use `createReplayConsumer` (per-case fresh consumer under `.temp/preflight-inputs-proof/<case>/`), `launchSkillSession` with `skipPermissions:false`, model/effort pinned from `SKILL.md` frontmatter (`claude-sonnet-5-5`/`high`). `Object.assign(process.env, consumer.env)` before launch so `ANTHROPIC_API_KEY` never reaches the session (run-analytics-docs-proof precedent); each case sets every `GOOGLE_OAUTH_*` var explicitly (`""` or placeholder).
- A Google call whose URL is assembled at run time and never appears in a tool call's text is unproven by the transcript scan — recorded standing-design limitation.
- Brief vs design: none conflict.
