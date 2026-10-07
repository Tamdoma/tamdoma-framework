# Sub-brief 4 — Fixture suite rewrite + contract assertions + generated deps (Unit U4)

## 1. Goal

Implement plan.md decisions D9 (manual `privacy_context_path` producer entry + `generate:deps`),
D10 (consent-jurisdiction fixture suite rewritten to the record-based contract), D11 (blueprint
wiring assertions in `analytics-config-contracts.test.ts`).
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-setup/privacy-context-record/plan.md`.

Wave 1 has landed. The semantics to mirror are live in these files (read them — the brief's
interface section below is a summary, not a substitute):
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` (Steps 4-5)
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` (Step 0c
  merge, Step 1b providers, Step 2 consent)
- `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md`
- `.claude/skills/arch-create-analytics-config/kit/contracts.md`

## 2. Acceptance criteria

1. `bun run test:consent-jurisdiction` passes and mirrors the record-based contract: record file
   input, presence overlay, record-owned-key conflicts, no prompt/signals path.
2. All eleven fixture cases exist and pass: `record-us-opt-out`, `record-eu-opt-in`,
   `record-global-empty-regions`, `record-clarity-on-us`, `record-clarity-on-ga4-direct`,
   `record-clarity-off-credentials`, `missing-record`, `missing-consent-scope`,
   `goals-input-retired`, `overlay-conflict-record-wins`, `overlay-false-kept`.
3. Doc-marker guard asserts `analyze-requirements.md` contains `privacy-context`,
   `consent_scope`, `HANDOFF_CONFLICT`, `RETIRED_INPUT` and does NOT contain `AskUserQuestion`;
   `clarity-decision.md` does NOT contain `AskUserQuestion`.
4. `analytics-config-contracts.test.ts` gains assertions: each of the four blueprints'
   `analytics-config` phase declares `inputs.privacy_context_path` equal to
   `/.spec/shared/business/legal/privacy-context.yaml`; the `targeted` route resolves only to
   `targeted/apply-change`.
5. `skill-dependencies.yaml` carries a `privacy_context_path` entry with `producer_skill: null`,
   `shared_business_mode: exact`, `canonical_paths: [/.spec/shared/business/legal/privacy-context.yaml]`;
   `bun run generate:deps` produces a clean file and `bun run contracts:verify` is green.
6. Old prompt-era fixture files (`signals/`, `attended`, `prompt_answer`) are gone; the
   fixture dir still lives at `test/fixtures/consent-jurisdiction/`.

## 3. Read-first list

- `plan.md` — D9, D10, D11 and the verification table.
- `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts` — full file; its shape
  (loader + step2 mirror + canonical compare + doc-marker guard) is the pattern to rewrite.
- `.claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/` — old cases
  to delete/replace.
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — :60-200 for `parseBlueprintPhases`,
  `findPhase`, `WEBSITE_ANALYTICS_BLUEPRINTS`, `LANDING_BLUEPRINT`, `resolveRouteEntries`.
- `.claude/workflow/scripts/generate-skill-deps.ts` — manual `input_producers` preservation at
  :91-95; add the manual entry BEFORE regenerating.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts`
- `.claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/**`
- `.claude/hooks/tests/analytics-config-contracts.test.ts`
- `.claude/workflow/skill-dependencies.yaml`
- `package.json` (NOT expected to change — the `test:consent-jurisdiction` script name stays)

Fixture layout per case dir (new contract):
- `record.yaml` — the privacy-context record (absent file = missing record). Fields:
  `territories.{operating,targeted}`, `legal_jurisdiction` (optional),
  `consent_scope.regions`, `governing_law`, `clarity` (`on`|`off`), `source`, `confirmed_by`,
  `confirmed_at`.
- `requirements.json` — the `analytics_requirements` overlay (absent = none supplied).
- `handoff-goals.json` — optional; presence means the handoff carried `inputs.goals` and the run
  must halt `RETIRED_INPUT` before record processing.
- `expected.json` — `{ "halt": "<NAME>" }` or
  `{ "consent": { "mode", "default", "regions", "required" }, "clarity": <bool>,
    "conflicts": [<string>] }` (conflicts list compared canonically; use `[]` when none).

Runner mirror (minimal logic mirror of the landed docs):
- Halt order: `goals` key → `RETIRED_INPUT`; missing record file → `MISSING_INPUT`; record missing
  `consent_scope.regions` (or `clarity` not `on|off`) → `MISSING_INPUT`.
- Base: `providers = {ga4: true, gtm: true, clarity: record.clarity == "on"}`;
  `consent.regions = record.consent_scope.regions`; `spa_mode = false`.
- Overlay on recognized keys `providers.{ga4,gtm,clarity}`, `clarity.project_id`,
  `consent.{required,regions,mode}`, `container.type`, `events` — key presence applies;
  `consent.regions`/`providers.clarity` diffs vs the record base produce a `HANDOFF_CONFLICT`
  string and are NOT applied.
- Consent: same risk conditions as the doc (`[]` apply-to-all, opt-in regions eu/uk/br,
  clarity risk, ad_tags/truthy foreign provider key) and the `INVALID_CONFIG` halt for
  `mode: none` when required; `mode == "none"` → `default: granted` else `denied`.
- Clarity GTM rule: `clarity == true` AND `container.type == "ga4-direct"` → `INVALID_CONFIG`.
- `GA4 required`: `providers.ga4 == false` → `INVALID_CONFIG` (keep this check in the mirror).

`analytics-config-contracts.test.ts` additions (extend, don't restructure):
- In `assertApplyDefaultWiring` (or a new assertion inside the same loop over
  `WEBSITE_ANALYTICS_BLUEPRINTS`): `plan.inputs.privacy_context_path ===
  '/.spec/shared/business/legal/privacy-context.yaml'`.
- In `assertLandingOfferImportWiring`: same assertion for `LANDING_BLUEPRINT`'s
  `analytics-config` phase.
- One assertion that `resolveRouteEntries('arch-create-analytics-config', { route: 'targeted' })`
  resolves to exactly `['targeted/apply-change']` (criterion 8 evidence: targeted edits never
  reach derivation).

`skill-dependencies.yaml`: add the manual `input_producers.privacy_context_path` entry first,
then run `bun run generate:deps` (it preserves manual entries; regenerate as the last write —
checksums-after-edits lesson).

## 5. Do-not, reasons and exceptions

- Do NOT touch files outside the owned list — Waves 1's docs and SKILL.md are landed; if the landed
  doc semantics contradict this brief's mirror, mirror the LANDED docs and report the drift.
- Do NOT rename `test:consent-jurisdiction` or the fixture dir — the script is registered in
  `framework:verify:core`; renaming orphans the suite from verification.
- Do NOT keep any `signals/`/`attended`/`prompt_answer` fixture support in the runner — the prompt
  machinery is deleted; mirroring it again would re-hide it.
- Do NOT weaken an existing contract-test assertion; add new ones.
- If `generate:deps` drops the manual entry, that is a mismatch — report it instead of hacking the
  generator.
- Restated: exclusions protect landed work and verification wiring; the exception is a revised
  brief from A.

## 6. Ordered steps

1. Write the manual `privacy_context_path` entry into `.claude/workflow/skill-dependencies.yaml`
   (criterion 5).
2. Delete old fixture dirs under `test/fixtures/consent-jurisdiction/`; create the eleven new case
   dirs with `record.yaml`/`requirements.json`/`expected.json` (criterion 2).
3. Rewrite `run-fixtures.ts` (criteria 1-3): loader for the new layout, mirror of the landed
   contract, canonical compare, doc-marker guard.
4. Extend `analytics-config-contracts.test.ts` (criterion 4).
5. Run `bun run test:consent-jurisdiction` and `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`.
6. Run `bun run generate:deps` LAST, then `bun run contracts:verify` (criteria 5).
7. Commit everything in one commit.

Advisory size: ~15 files (runner + 11 fixture dirs + contract test + deps yaml), under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`
with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062` exported — plus
`bun run test:consent-jurisdiction` and `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`
as the unit's own proof.

## 8. Done-when, evidence and report

- All files committed in one commit on your worktree branch; return the commit ID.
- Paste `bun run test:consent-jurisdiction` output, the contract-test result, `generate:deps` output
  and the final `contracts:verify` result.
- The commit changes existing test files (`run-fixtures.ts`, `analytics-config-contracts.test.ts`,
  fixture deletions): end the commit message with `Test-Change: <path> <source and reason>` trailer
  lines — source = plan.md D10/D11, reason = record-based contract replaced the prompt-era suite;
  existing assertions extended, none weakened.
- Report the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
