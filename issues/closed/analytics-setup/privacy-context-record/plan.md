# Plan: privacy-context-record

Debate off (`debate: "no"`); synthesized directly from brief and locked design.
Design: one confirmed privacy-context record at `<business_data_path>/legal/privacy-context.yaml`
produced by info-gathering in four blueprints; `arch-create-analytics-config` reads it as a
declared phase input and never prompts; goals always derive from `conversion.md`;
`inputs.goals` retired. #149 (cta-click-tracking) is held; this leaf carries #148 and #150 only.

Brief/design consistency: aligned. One pointer correction: the design cites `OR true` at
"SKILL.md:299-300"; the actual bug lives at `subroutines/prep/analyze-requirements.md:299-300`
(`providers.ga4 OR true` / `providers.gtm OR true`), verified live. Fix lands there.

## Decisions

- **D1 — Record shape and canonical location.** `privacy-context.yaml` at
  `<business_data_path>/legal/privacy-context.yaml`; canonical shared-business path
  `/.spec/shared/business/legal/privacy-context.yaml`. YAML fields:
  ```yaml
  territories:
    operating: [ ... ]   # regions/countries the business operates in
    targeted: [ ... ]    # regions/countries the site targets
  legal_jurisdiction: "..."   # optional; jurisdiction named for legal pages
  consent_scope:
    regions: [us|us_ca|eu|uk|br, ...]  # confirmed consent regions; [] = global/unknown, deny-first
  governing_law: "..."  # separate field; governing law for terms
  clarity: on | off     # client's explicit choice
  source: "..."         # where the answers came from
  confirmed_by: "..."   # who confirmed
  confirmed_at: "YYYY-MM-DD"
  ```
  It may reference existing business/audience files (`business/info.md`, `goals/audience.md`,
  `customers/segments.md`) rather than duplicating them. `_shared/business-data-discovery.md`
  gains a discovery-table row (`<business_data_path>/legal/privacy-context.yaml`) and names it
  the authority for consent regions and Clarity; the existing "Legal text" row is unchanged.

- **D2 — Info-gathering produces the record in all four blueprints.** Each blueprint's Phase 1
  `info-gathering` section gains the record as a collected item:
  - `local-business-website.md` (:627-637): add "privacy-context record
    (`/.spec/shared/business/legal/privacy-context.yaml` — territories, consent regions,
    governing law, Clarity on/off, source/confirmation)" to required info.
  - `national-brand-website.md` (:614-623): same.
  - `ecommerce-website.md` (:607-628): same, added to the "Required information" list.
  - `advertising-landing-page.md` (:411-432): add the file to "Required Files"; Phase 0
    `project-init` folder listing (:383-398) gains `legal/privacy-context.yaml` so the skeleton
    exists. `technical-seo-fix.md` untouched (no analytics or info-gathering).

- **D3 — Declared phase input.** The `analytics-config` phase (`route: plan`) in all four
  blueprints declares:
  ```yaml
  inputs:
    privacy_context_path: /.spec/shared/business/legal/privacy-context.yaml
  ```
  local-business-website.md:124-128, national-brand-website.md:122-126,
  ecommerce-website.md:122-126, advertising-landing-page.md:94-98. Blueprint prose updated:
  local-business :932 drops "User preferences via interactive prompts (consent regions,
  heatmaps)" and names the record; national-brand (:939-943) and the landing analytics phase
  section (:698-714) name the record as the consent/Clarity source. Apply-side phases keep
  their existing inputs (they consume the written `analytics-config.yaml`, not the record).

- **D4 — Skill contract.** `arch-create-analytics-config/SKILL.md`:
  - `inputs.optional.goals` removed; `inputs.goals` is retired. A handoff carrying a `goals`
    key stops with `HALT: RETIRED_INPUT: [goals] — goals always derive from conversion.md`.
  - `inputs.required` gains `privacy_context_path` (type: path, the confirmed record).
  - Version bump 3.2.0 → 3.3.0. Derivation-behavior prose (:255-267) rewritten: no prompts,
    record is the authority for regions and Clarity, `inputs-derived.json` always written.
  - Kit `contracts.md`: required-fields table gains `inputs.privacy_context_path`; `inputs.goals`
    row replaced by the retirement note; "must prompt user" removed from the Derivation Contract;
    `prompt_answers` in the inputs-derived example removed, `privacy_context_path` and a
    `conflicts` list added; Clarity Decision Rules table simplified (true/false only — undefined
    no longer occurs); the absent-`regions` text at :385-388 replaced with record authority;
    the typed requirements overlay shape is defined (recognized keys: `providers.{ga4,gtm,clarity}`,
    `clarity.project_id`, `consent.{required,regions,mode}`, `container.type`, `events`;
    unrecognized keys are logged and dropped; presence semantics keep explicit `false`/`[]`).
    Failure modes gain `RETIRED_INPUT` and `HANDOFF_CONFLICT`.
  - Kit `quickref.md`: :182 reworded — regions come from the record, `[us]` = record-confirmed
    US-only, `[]` = fail-closed.
  - `config-schema.yaml` `privacy.consent.regions` (:117-123): replace `default: [us]` with
    `required: true`; description names the record as source and keeps `[]` fail-closed.

- **D5 — load-handoff.md.** Version 1.0.0 → 1.1.0. Removes `goals` extraction/output; a present
  `inputs.goals` halts `RETIRED_INPUT`. Loads and parses `privacy_context_path` YAML at the
  boundary (typed record shape, D1); missing file, unparseable YAML, or missing required keys
  (`territories`, `consent_scope.regions`, `governing_law`, `clarity`, `source`,
  `confirmed_by`, `confirmed_at`) → `HALT: MISSING_INPUT: [privacy_context_path]` naming the
  cause. `clarity` must be `on|off`. Outputs include the parsed `privacy_context` record.

- **D6 — analyze-requirements.md.** Version 1.1.0 → 1.2.0.
  - Step 0c (consent jurisdiction prompt, :128-160) deleted. Step 0d builds the effective
    `analytics_requirements`: record-derived base (`consent.regions` ← `consent_scope.regions`,
    `providers.clarity` ← `clarity`) overlaid by any supplied `analytics_requirements` on
    recognized keys only, using presence (`??`-style) semantics so explicit `false` and `[]`
    survive; this replaces the `OR true` bug at :299-300. `inputs-derived.json` always written
    (both supplied and derived paths), carrying `privacy_context_path` and `conflicts`.
  - Step 2 (:213-225) loses the signals/`[us]` inference and the AskUserQuestion fallback;
    `consent.regions` is always resolved (record or record-equivalent). `jurisdiction_source`
    becomes `record|overlay`. `providers` and `providers.clarity` resolve before the consent
    computation (clarity feeds `clarity_risk`); the `consent_required` risk conditions and the
    INVALID_CONFIG `mode: none` halt are unchanged. Explicit `regions: []` keeps deny-first.
  - Record-owned keys (`consent.regions`, `providers.clarity`) cannot be overridden: a supplied
    requirement value that differs from the record is logged as
    `HANDOFF_CONFLICT: <key>: handoff=<v> record=<v> (record wins)` and collected into
    `conflicts` before any generation (criterion 5); an intentional change amends the record.
  - No `AskUserQuestion`, no signal-reading block, remains in the file.

- **D7 — clarity-decision.md.** Version 1.0.0 → 1.1.0. Step 2 (AskUserQuestion, :46-68) deleted;
    the subroutine consumes the always-defined `providers.clarity` (`clarity_source` becomes
    `record`), keeps the GTM-incompatibility HALT (INVALID_CONFIG) and Step 4 return. SKILL.md
    Phase 2 note (:294-305) updated: Clarity is decided by the record, not "may prompt user".

- **D8 — write-content legal injection.** `extract-unit-specs.md` (version 1.0.0 → 1.1.0):
  Step 2.8 extension — for `legal-page` units, also read
  `<business_data_path>/legal/privacy-context.yaml`; when present emit `inputs.privacy_context`
  carrying `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, and `territories`;
  absent file → omit the field (same zero-hit convention as `legal_source`). `legal-page.md`
  (version 1.0.0 → 1.1.0): `inputs.privacy_context` documented as optional; Step 3's
  "State/jurisdiction" insertion uses `privacy_context.governing_law`/`legal_jurisdiction` when
  present. Spec emission note at :593 updated.

- **D9 — skill-dependencies.yaml.** Add a manual `input_producers.privacy_context_path` entry:
  `producer_skill: null`, `shared_business_mode: exact`,
  `canonical_paths: [/.spec/shared/business/legal/privacy-context.yaml]`. Then run
  `bun run generate:deps` — manual entries are preserved across regeneration
  (generate-skill-deps.ts:91-95) and `contracts:verify` regenerates for drift detection, so the
  generated file must be refreshed after SKILL.md lands and after any later edits
  (checksums-after-post-generation-edits lesson).

- **D10 — Fixture suite rewrite.** `test/run-fixtures.ts` mirrors the new contract over
  `test/fixtures/consent-jurisdiction/<case>/`: layout becomes `record.yaml` (absent = missing
  record), `requirements.json` (absent = no overlay), `expected.json`
  (`{halt: "<name>"}` or `{consent: {...}, clarity: <bool>, conflicts: [...]}`). `signals/`,
  `attended`, `prompt_answer` fixture files are deleted — the removed prompt machinery no
  longer exists. Cases (replace the eight prompt-era cases):
  `record-us-opt-out` (regions `[us]`, clarity off → mode none/default granted/required false),
  `record-eu-opt-in` (`[eu]` → simple_banner/denied),
  `record-global-empty-regions` (`[]` → denied, required true),
  `record-clarity-on-us` (clarity on + `[us]` → denied via clarity risk; providers.clarity true),
  `record-clarity-on-ga4-direct` (→ `INVALID_CONFIG` halt, GTM incompatibility preserved),
  `record-clarity-off-credentials` (clarity off stays off),
  `missing-record` (→ `MISSING_INPUT`),
  `missing-consent-scope` (record without `consent_scope.regions` → `MISSING_INPUT`),
  `goals-input-retired` (handoff `goals` key → `RETIRED_INPUT`),
  `overlay-conflict-record-wins` (requirements `consent.regions: [eu]` vs record `[us]` →
  `[us]` kept, conflict reported),
  `overlay-false-kept` (`providers.gtm: false`, `events: []` survive presence overlay).
  Doc-marker guard rewritten: asserts `analyze-requirements.md` contains `privacy-context`,
  `consent_scope`, `HANDOFF_CONFLICT`, `RETIRED_INPUT` and does NOT contain `AskUserQuestion`
  or the removed signals-inference block; same for `clarity-decision.md`. Suite name
  `test:consent-jurisdiction` stays (registered in `framework:verify:core`).

- **D11 — Blueprint contract assertions.** `analytics-config-contracts.test.ts` gains: all four
  blueprints' `analytics-config` phase declares `inputs.privacy_context_path` equal to the
  canonical record path; `preflight`/`execute`/`verify` phases stay on current inputs; the
  targeted route still resolves to `targeted/apply-change` only (criterion 8 evidence). Same
  test file, same unit as D10.

- **D12 — Version bumps.** SKILL.md 3.2.0 → 3.3.0; analyze-requirements.md 1.1.0 → 1.2.0;
  load-handoff.md 1.0.0 → 1.1.0; clarity-decision.md 1.0.0 → 1.1.0; extract-unit-specs.md
  1.0.0 → 1.1.0; legal-page.md 1.0.0 → 1.1.0.

- **D13 — Changed-surface claim sweep.** Per the doc-gate lesson: after edits, grep the
  `arch-create-analytics-config` skill tree and the four blueprints for stale claims about the
  removed behavior (`AskUserQuestion`, `prompt`, `jurisdiction`, `signals`, `inputs.goals`,
  `[us]` default/inference) and fix every hit, not just the named lines.

## Read-first

- `issues/open/analytics-setup/privacy-context-record/brief.md`, `design.md`
- `issues/closed/consent-jurisdiction-path/us-jurisdiction-default/plan.md` — prior consent
  machinery this leaf replaces
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — full file
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` — full file
- `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md` — full file
- `.claude/skills/arch-create-analytics-config/SKILL.md` — inputs :101-130, routes :159-184,
  subroutine table :215, derivation prose :255-284
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` — :15-40, :95-185, :370-400
- `.claude/skills/arch-create-analytics-config/kit/quickref.md`, `kit/config-schema.yaml` :100-125
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — :60-140, :255-300, :580-600
- `.claude/skills/write-content/subroutines/units/legal-page.md` — :80-140
- Blueprints: `local-business-website.md` (:15-18, :124-128, :627-637, :925-940),
  `national-brand-website.md` (:14-16, :122-126, :614-623, :930-945),
  `ecommerce-website.md` (:14-16, :122-126, :607-628),
  `advertising-landing-page.md` (:18-21, :94-98, :379-432, :698-714)
- `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts` + `test/fixtures/consent-jurisdiction/`
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — :60-200
- `.claude/workflow/skill-dependencies.yaml` + `.claude/workflow/scripts/generate-skill-deps.ts`
- `learnings/LESSONS.md` — doc-gate-misses-second-changed-claim, input-removal-stale-kit-docs,
  checksums-after-post-generation-edits

## Waves

### Wave 1 (3 units, disjoint paths, no shared resources)

- **U1 — Blueprints + shared discovery doc.** Owns:
  `.claude/workspaces/website/blueprints/{local-business-website.md,national-brand-website.md,ecommerce-website.md}`,
  `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`,
  `.claude/skills/_shared/business-data-discovery.md`.
  Implements D1 (shape written into discovery doc), D2 (info-gathering sections + landing
  Phase 0 skeleton), D3 (phase `inputs.privacy_context_path` + prose updates).

- **U2 — arch-create-analytics-config contract and subroutines.** Owns:
  `.claude/skills/arch-create-analytics-config/{SKILL.md, kit/contracts.md, kit/quickref.md,
  kit/config-schema.yaml, subroutines/prep/analyze-requirements.md,
  subroutines/prep/load-handoff.md, subroutines/decisions/clarity-decision.md}`.
  Implements D4-D7, D12 (analytics files), D13 sweep inside this skill tree.

- **U3 — write-content injection.** Owns:
  `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`,
  `.claude/skills/write-content/subroutines/units/legal-page.md`.
  Implements D8, D12 (write-content files).

### Wave 2 (1 unit; needs U1/U2 landed)

- **U4 — Tests and generated deps.** Owns:
  `.claude/skills/arch-create-analytics-config/test/**`,
  `.claude/hooks/tests/analytics-config-contracts.test.ts`,
  `.claude/workflow/skill-dependencies.yaml`, `package.json` (only if a script needs touching —
  none expected). Implements D9-D11. Runs `bun run generate:deps` as the last write
  (post-generation edit lesson). Asserts the new behavior against the docs U2 wrote, so it must
  run after Wave 1.

## Verification

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 — record produced by 4 blueprints, read by analytics + writer | `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` (D11 assertions) + `grep -l 'privacy-context.yaml' .claude/workspaces/*/blueprints/*.md` shows all four | A blueprint missing the phase input or the record collection step | seconds | Any blueprint or SKILL inputs edit |
| 2 — never prompts, named missing input | `bun run test:consent-jurisdiction` (`missing-record`, `missing-consent-scope` cases + `AskUserQuestion` absence markers) | A prompt surviving or an unnamed/generic halt | seconds | analyze-requirements.md, clarity-decision.md edits |
| 3 — `[]` deny-first, no `[us]` inference | `bun run test:consent-jurisdiction` (`record-global-empty-regions`, no signals branch) | A signals→`[us]` path or truthiness default sneaking back | seconds | Same |
| 4 — Clarity record-authority, before consent, GTM check | `bun run test:consent-jurisdiction` (`record-clarity-on-us`, `record-clarity-on-ga4-direct`, `record-clarity-off-credentials`) + `bun run test:sb-consent-lifecycle` | Credential-derived Clarity, clarity resolved after consent, dropped INVALID_CONFIG halt, lifecycle regression | seconds–minutes (lifecycle selftest) | Same plus consent-lifecycle.js edits |
| 5 — conflict reported before generation | `bun run test:consent-jurisdiction` (`overlay-conflict-record-wins`) | Silent override or silent record-wins without report | seconds | Same |
| 6 — goals from conversion.md; `inputs.goals` named stop | `bun run test:consent-jurisdiction` (`goals-input-retired`) + `bun run contracts:verify` (manifest/deps fresh) | A goals shortcut surviving or an unnamed error | seconds | SKILL.md inputs, load-handoff.md edits |
| 7 — overlay keeps explicit false/`[]`; inputs-derived always written | `bun run test:consent-jurisdiction` (`overlay-false-kept`) | `OR true`-style truthiness replacement returning | seconds | analyze-requirements.md edits |
| 8 — targeted edits don't regenerate goals | `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` (targeted route assertion) | Targeted route pulling in prep/derive subroutines | seconds | routes: or apply-change.md edits |
| Cross-cutting — contract freshness | `bun run contracts:verify` | Stale skill-dependencies.yaml after manifest edits | seconds | Any SKILL.md frontmatter edit |
| Regression — hooks parity | `bun run hooks:parity` | Enforcement drift from doc edits | seconds | Any hook/schema-facing edit |

No `Missing:` lines in `akrogon status privacy-context-record`; no credentials needed (no
auth, secrets, or outside calls — design standing section).

## Docs affected (agent + human)

- `.claude/workspaces/website/blueprints/local-business-website.md` — info-gathering + analytics input
- `.claude/workspaces/website/blueprints/national-brand-website.md` — same
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — same
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — Phase 0 skeleton, info-gathering required files, analytics input
- `.claude/skills/_shared/business-data-discovery.md` — record row + authority note
- `.claude/skills/arch-create-analytics-config/SKILL.md` — inputs, derivation prose, Phase 2 note
- `.claude/skills/arch-create-analytics-config/kit/{contracts.md,quickref.md,config-schema.yaml}` — contract + reference updates
- `.claude/skills/arch-create-analytics-config/subroutines/{prep/analyze-requirements.md,prep/load-handoff.md,decisions/clarity-decision.md}` — behavior rewrite
- `.claude/skills/write-content/subroutines/{prep/extract-unit-specs.md,units/legal-page.md}` — injection
- `.claude/workflow/skill-dependencies.yaml` — generated, manual entry added

## Open limitation

`technical-seo-fix.md` stays untouched (no analytics or info-gathering). A write-content run
outside the four blueprints sees no `privacy-context.yaml`; legal specs then omit
`inputs.privacy_context` (zero-hit convention), consistent with today's absent-`legal_source`
behavior.
