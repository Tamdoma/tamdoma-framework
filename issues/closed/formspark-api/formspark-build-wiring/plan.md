# Plan: formspark-build-wiring

Synthesis, slot A, `debate: no` — derived from brief.md and design.md, verified against the merged `formspark-integration` implementation at this worktree HEAD.

## Decisions

- D1 One new subroutine `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`, inserted in the `page-assembly-prep` route after `analytics/apply-config` and before `phases/pre-page-gate`, plus a row in the route's subroutine table. `page-assembly-prep` gains optional input `offer_slug`. No other prep step changes; offer pages flow through the same `page-assembly-prep` dispatch (`offer_slug` bound).
- D2 `forms-provision` behavior:
  - Purpose inventory: forms rendered in `composition_maps_path` (skip alternate providers `botpoison`/`turnstile`) joined to purpose + recipient intents read from `conversion.md`, `campaigns/brief.md`, and `info.md` under `business_data_path`.
  - Keys `site/<purpose>` or `offer/<offer_slug>/<purpose>`, owner `site`/`offer/<slug>` matching the key's scope, `<client> - <where> - <what>` name from intents; recipients only from explicit briefs.
  - Every malformed key, missing/unclear purpose, or missing recipients is collected and reported in one halt BEFORE the provision call (`FORMSPARK_INPUT_PROBLEMS`); the provision run's own problem types (drift, workspace, creating-recovery) reach the operator the same way on `action-needed` (`FORMSPARK_PROVISION_ACTION_NEEDED`, prints `problems[]`+`actions[]`, one stop). Thrown/non-JSON provision failure → `FORMSPARK_PROVISION_FAILED` carrying the artifact path.
  - Runs `bun run integration formspark provision --input <artifact-path>/provision-input.json --agent-acknowledged-write true` at the consumer repo root (profile `prod` reads repo-root `.env`, ambient env overrides — `integrations/_internal/profiles.ts`).
  - `ok: true` → publishes `form-keys.yaml` `{schema: form-keys-v1, forms: [{key, owner, routes[]}]}` under `unit-specs/` (allowlisted family). No rendered forms → writes nothing, makes zero network calls.
- D3 `compute-batch-assignments` joins `form-keys.yaml` by `route` onto manifest `units[]` rows as `form_keys: [...]`; `batch-lane.ts createBatchItems` already carries `units[]` rows verbatim into `work.items` — no script edit; batch workers get the key without reading the map.
- D4 `forms/formspark` v3.0: input `form_key` replaces `form_id`/`source_ref`/Botpoison opt-in. Resolves `/.spec/shared/business/integrations/formspark.yaml`; entry must exist, `owner` must equal the key's scope, `protection` must be `ready` → else HALT `FORMSPARK_FORM_NOT_READY:<key>:<protection-or-missing>`. Emits `action=https://submit-form.com/<form_id>`, `_botpoison` + Botpoison script always (no question), `_redirect` with `?form=<encodeURIComponent(form_key)>` + `form_name` + `form_location`; returns entry `{form_id, form_key, source_ref: "/.spec/shared/business/integrations/formspark.yaml"}`. `spamProtection BOTPOISON` stays a trace/verify fact (FS-2).
- D5 `forms-config-v1` schema + `form-integration` validation: `form_key` required on formspark entries; `source_ref` = provision receipt path (must resolve); provenance matched by normalized route + action; trace reads the receipt entry and reports `form_id`/`owner`/`workspace_id`/`protection` (ready) with `botpoison: yes` on the entry. `csp write-policy.ts` `FORM_FIELDS` gains `form_key`; csp-compiler/spine fixtures updated.
- D6 `check-candidate-bindings.js`/`action-check.js`: `form-provenance` flags 0 or ≥2 matches on **route + action** (same `form_id` reused across routes no longer multi-flags); `source_ref` must still resolve. `composition-validator.md` vocabulary + `provenance-*` fixtures updated.
- D7 Key transport end-to-end: `finalize/forms-declaration` writes `form_entries` = `form_key` verbatim (slashes included); `generate-status-pages.mjs` uses `entry.form_key` verbatim as the `?form=` key (name stays the human label); `unchanged-output.ts` `formKeysFromHtml` applies `decodeURIComponent` to the captured value so encoded `site/contact` keys compare correctly. `status-lead.js` unchanged (`URLSearchParams` decodes).
- D8 `reserve-offer.ts`: `form_intake_path`/`--intake` removed; `forms_source_ref` = `/.spec/shared/business/integrations/formspark.yaml` written only when form actions are declared (offer without forms keeps no `forms_*` fields). `prep/offer-reservation.md` + `dev-build-astro` route docs, `validate-handoff-schema.test.ts` (`OFFER_RESERVATION_INPUTS`), offer-forms/offer-reservation/offer-scoping/offer-privacy fixtures, `run-offer-reservation-proof.ts`, `check-offer-reservation-proof.test.ts` updated.
- D9 `deploy-core.ts` join gate: intake existence check replaced by receipt readiness — `forms_source_ref` absent → `FORM_RECEIPT_MISSING:<slug>`; entry missing or `protection ≠ ready` → `FORM_RECEIPT_NOT_READY:<slug>:<key>:<protection-or-missing>` (design's "unready receipt entry" halt). Deploy join tests + `09-undeclared-form-entry`-class fixtures updated (`forms_source_ref` → receipt path).
- D10 Blueprints: `advertising-landing-page.md` — Phase 1 required-files drops `form-access-key.txt`; Phase 4c prep prose lists `prep/forms-provision` (inputs conversion.md + campaigns/brief.md, output form-keys.yaml); Phase 6-prep action 3 checks the offer's receipt entries are `ready` instead of the intake file; Handoff-2 criterion drops the form-access-key mention; offer-reservation rows updated. `global/blueprints/_template.md` — typical-subroutines guidance gains `prep/forms-provision` under `page-assembly-prep`. Website blueprints (local-business/national-brand/ecommerce) need no text edits: the wiring lives in the `page-assembly-prep` route doc they all dispatch.
- D11 Proof runner `run-formspark-build-wiring-proof.ts` + checker `check-formspark-build-wiring-proof.test.ts` (artifact/receipt/call-log/transcript assertions, no network), modeled on `run-offer-reservation-proof.ts`:
  - Dedicated consumer root; `createAcceptanceConsumer` materializes HEAD; env via `bun --env-file=<holder>/.env` ambient (no `.env` write; `produces: []`).
  - Call-log shim: `bun --preload <shim>` wraps `globalThis.fetch`, appends `{method, path}` JSONL under `.temp/formspark-build-wiring/` — proves zero-call halts and GET-only ready-path reruns without touching the integration.
  - Seeded inputs per blueprint path: minimal `conversion.md`/`campaigns/brief.md`/`info.md`, composition maps naming one Formspark form, bound `offer_slug` fixtures; receipt seeded with the two retained `ready` fixtures (`xN7wB0yVqLmKpJdT2sRfAeZu`, `wZ8rQ3vN1xYjKmT5bFhL4pG9`).
  - Dispatch via `enter-blueprint.ts <blueprint> [--bind offer_slug=<slug>] --at development-page-assembly-prep` + `launchSkillSession` (claude -p, hook capture).
  - API spend inside grant bounds: ≤1 create (pending-path case, deleted same run), ≤1 labeled submission, reads on the two retained fixtures only.

## Read-first

- `integrations/formspark/{config.yaml,input.ts,provision-run.ts,receipt.ts,settings.ts,commands/provision.ts}` + `integrations/README.md`, `_runner.ts`, `_internal/profiles.ts` — real contract (result JSON `outcomes/actions/problems`, artifact in `.temp/integrations/formspark/`, env merge, `--agent-acknowledged-write`)
- `.claude/skills/_shared/subroutines/forms/formspark.md`, `_shared/schemas/forms-config.md`, `_shared/subroutines/validation/form-integration.md`, `_shared/subroutines/README.md`
- `.claude/skills/dev-build-astro/SKILL.md` (`page-assembly-prep` + `offer-reservation` routes), `subroutines/prep/{offer-reservation.md,compute-batch-assignments.md}`, `subroutines/phases/page-assembly.md` (step 6, inputs, checklists), `subroutines/finalize/{forms-declaration.md,page-assembly-finalize.md}`, `scripts/{reserve-offer.ts,generate-status-pages.mjs}`, `kit/status-lead.js`
- `.claude/skills/dev-build-astro/test/{offer-forms,offer-reservation,offer-scoping,offer-privacy}` fixtures + `offer-forms/run-fixtures.ts` (`wireOfferForms`, DOC_CONTRACTS)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (~line 1575 join-prep intake check, `OfferEntry` schema), `scripts/libraries/unchanged-output.ts` (`formKeysFromHtml`), join tests ~L5792-6760, `test/fixtures/unchanged-output/09-undeclared-form-entry/`
- `.claude/skills/design-create-compositions/scripts/lib/{check-candidate-bindings.js,action-check.js}` (form-provenance), `subroutines/composition-validator.md`, `test/fixtures/action-check/provenance-*`
- `.claude/skills/dev-build-astro/csp/scripts/write-policy.ts` (`FORM_FIELDS`), `csp-compiler.test.ts:225`, `test/csp-spine/` fixtures
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (Phase 1 files, offer-reservation row ~L434/457, Phase 4c prep ~L910/925-930, Handoff 2 ~L1121, ~L1463/1510-1512), `.claude/workspaces/global/blueprints/_template.md` (~L99-133)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (`OFFER_RESERVATION_INPUTS`), `.claude/workflow/scripts/{run-offer-reservation-proof.ts,check-offer-reservation-proof.test.ts,enter-blueprint.ts}`, `scripts/lib/{context-acceptance-consumer.ts,session-trace.ts}`, `.claude/workflow/leafs/context-acceptance/global/blueprints/fixture-extension-proof.md` (minimal blueprint precedent)
- `.claude/skills/_shared/scripts/{batch-lane.ts,batch-size-fit.ts}` (`createBatchItems` pass-through), `.claude/skills/dev-assemble-batch/SKILL.md` (worker input shape), `admin-design-mini-blueprint/SKILL.md` (template-derived case), `verify-astro-architecture.js` (route-doc parse for regression checks)

## Interfaces (new/changed)

- `prep/forms-provision` subroutine contract: inputs from `page-assembly-prep`; output `form-keys.yaml` `{schema: form-keys-v1, forms: [{key, owner, routes[]}]}`; halt codes `FORMSPARK_INPUT_PROBLEMS`, `FORMSPARK_PROVISION_ACTION_NEEDED`, `FORMSPARK_PROVISION_FAILED`.
- `forms/formspark` entry output: `{form_id, form_key, source_ref}` (source_ref = receipt).
- `offers.yaml` per-entry: `form_entries` = form_key list; `forms_source_ref` = receipt path; `form_intake_path` gone.
- Manifest `units[]`: optional `form_keys: string[]` carried to `work.items`.
- Deploy join codes: `FORM_RECEIPT_MISSING`, `FORM_RECEIPT_NOT_READY` (replace `FORM_INTAKE_MISSING`).

## Checklist by wave

Docs touched are listed per unit; affected-doc updates ride the unit that owns the surface.

### Wave 1 (independent)

- **U1** Shared form contract: rewrite `forms/formspark.md` (v3.0, form_key input, receipt resolution, always-Botpoison, encoded `?form=`), `forms-config.md` (`form_key` field, `source_ref` = receipt), `validation/form-integration.md` (route+action match, receipt trace), `_shared/subroutines/README.md` row, `csp/scripts/write-policy.ts` `FORM_FIELDS` + `form_key`, `csp-compiler.test.ts` + `csp-spine` fixtures.
- **U2** Reserve-offer de-intake: `reserve-offer.ts`, `prep/offer-reservation.md`, `dev-build-astro` SKILL route docs, `validate-handoff-schema.test.ts`, offer-forms (`missing-intake`, `two-offer-actions`, DOC_CONTRACTS, `wireOfferForms`), offer-reservation (4 fixtures + `run-fixtures.ts` intakePath), offer-scoping (2), offer-privacy (1), `run-offer-reservation-proof.ts`, `check-offer-reservation-proof.test.ts`.
- **U3** Provenance fix: `check-candidate-bindings.js`/`action-check.js` route+action matching, `composition-validator.md` vocabulary, `provenance-*` fixtures.

### Wave 2

- **U4** Prep wiring: new `subroutines/prep/forms-provision.md` (D2 contract), `dev-build-astro/SKILL.md` route step + subroutine table + `offer_slug` input, `compute-batch-assignments.md` form-keys join, `phases/page-assembly.md` step 6 + input table + checklist.
- **U5** Finalize + status pages + gate decode: `finalize/forms-declaration.md`, `finalize/page-assembly-finalize.md`, `generate-status-pages.mjs` (key = form_key verbatim), `unchanged-output.ts` `formKeysFromHtml` decodeURIComponent, related unit tests.

### Wave 3 (need Wave 2 surfaces)

- **U6** Deploy join: `deploy-core.ts` receipt-readiness check + codes, deploy-core join tests + fixtures (`09-undeclared-form-entry` and siblings), deploy skill docs.
- **U7** Blueprints: `advertising-landing-page.md` (all form-access-key refs), `global/blueprints/_template.md`.

### Wave 4

- **U8** Proof harness: `run-formspark-build-wiring-proof.ts`, `check-formspark-build-wiring-proof.test.ts`, call-log preload shim, seeded consumer fixtures, minimal template-derived blueprint. Runs the verification matrix below; produces `implementation/report.md`.

## Verification (done-criterion → proof)

Grant: readiness.yaml grants — all real calls inside operations/bounds (≤1 create+delete, ≤1 labeled submission, reads on retained fixtures). Env from holder `.env` ambient only.

| # | Proof | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun run hooks:parity && bun run contracts:verify` + `bun test` on touched suites (offer-forms/reservation/scoping/privacy fixtures, validate-handoff-schema, action-check provenance, csp-compiler/spine, deploy-core join, generate-status-pages) | contract/fixture drift | minutes | every change |
| 2 | `rg "form-access-key\|form_intake_path\|--intake\|FORM_INTAKE_MISSING" .claude/` → 0 hits; validator fixture run shows route+action provenance behavior | intake residue | seconds | doc/code change |
| 3 | Dispatch `page-assembly-prep` on: local-business, national-brand, ecommerce, landing unbound, landing `--bind offer_slug` (static), landing bound EmDash-hub seed, template-derived blueprint, no-form control | missing wiring per path | ~8 sessions, minutes each | blueprint/route change |
| 4 | Rerun case 3 (one site + one offer slug) → call log GET-only, identical form-keys.yaml/forms.yaml | non-idempotent provision | minutes | provision contract change |
| 5 | Pending-path: fresh key → HALT with botpoison-paste action (name+form_id), call log shows 1 POST; paste → rerun ready; DELETE id | pending contract | minutes + operator paste | protection flow change |
| 6 | Problems-before-API: malformed key + unclear purpose + missing recipients in seeds → single halt listing all problems, call log empty (zero requests incl. GET /me) | per-problem short-circuit | minutes | input validation change |
| 7 | Two-offer rerun: second `offer_slug` dispatch → call log GET-only, both receipt entries ready | offer re-provisioning | minutes | owner/scope change |
| 8 | Criterion 5: labeled submission `_email: akrogon-proof-formspark-build-wiring-<ts>` via Playwright on the built proof page (endpoint POST fallback) → HTTP 200, submission id recorded in report | emitted wiring broken end-to-end | minutes | forms/formspark emit change |
| 9 | `recipients_confirmation_unknown` entries → WARN-only in step output and report, not a halt | info treated as problem | seconds | result contract change |

Restart boundaries: units are file-disjoint; Waves 1-3 need no live calls. Wave 4 dispatch sessions run sequentially; each is resumable (provision is resumable per design). Report all run artifacts under `.temp/formspark-build-wiring/` in the worktree.

## Risks

- R1 `action-check.js` route+action change is leaf scope (design mandates the match rule); flag it in the repair brief if check-review disagrees.
- R2 Website blueprints intentionally unedited — criterion 1 verifies their path through the shared route doc; if reviewers want per-blueprint prose, that is a follow-up, not this leaf.
- R3 `key_env`/`forms_key_env` fields on `offers.yaml` lose meaning under receipt ownership; keep the schema field (deploy may still read it) but stop emitting it in `reserve-offer` — confirm no reader requires it during U6.

## Open limitation (preserved)

Recipient-delivery confirmation stays `unknown`/WARN-only; `recipients_confirmation_unknown` never blocks a ready result. Formspark-side spam-folder routing of the labeled submission is reported, not gated.
