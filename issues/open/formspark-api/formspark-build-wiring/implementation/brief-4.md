# Brief 4 — U4: prep wiring (new prep/forms-provision + manifest join)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-build-wiring-u4`
Plan: `plan.md` D1, D2, D3 — leaf at `issues/open/formspark-api/formspark-build-wiring/plan.md`. Requires brief-1/U1 and brief-2/U2 landed (contract + receipt shape are referenced verbatim below — do not recheck the upstream docs beyond reading them).

## 1. Goal

Add the `prep/forms-provision` subroutine to `dev-build-astro`'s `page-assembly-prep` route (after `analytics/apply-config`, before `phases/pre-page-gate`), which derives provision keys, runs `bun run integration formspark provision`, and publishes `form-keys.yaml`; then teach `compute-batch-assignments` to join those keys onto manifest `units[]` so batch workers receive them in `work.items`.

## 2. Acceptance criteria

1. New file `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` (frontmatter same shape as `prep/offer-reservation.md`: name `prep/forms-provision`, parent_skill dev-build-astro, version 1.0.0, inputs/outputs_written/outputs blocks). Contract:
   - Inputs (subroutine-frontmatter `optional`, all also optional in SKILL.md manifest): `composition_maps_path` (path), `business_data_path` (path), `offer_slug` (string), `output_path` (required, existing).
   - Step 1 inventory: enumerate forms rendered in `composition_maps_path` (component maps' form-bearing sections; a composition form marked for an alternate provider e.g. `botpoison`/`turnstile` choice is skipped — Formspark is the default). Derive each form's `<purpose>` slug (lowercase-hyphen), `where`, `what`, and `recipients` from `goals/conversion.md`, `campaigns/brief.md`, and `business/info.md` under `business_data_path`. Keys: `site/<purpose>`; `offer/<offer_slug>/<purpose>` when `offer_slug` is bound. `owner`: `site` or `offer/<offer_slug>` matching the key's scope (receipt rule).
   - Collect every malformed key, missing/unclear purpose, and missing-recipients case and report them ALL in one halt `FORMSPARK_INPUT_PROBLEMS` before any provision call (operator fixes briefs, reruns — no partial creates).
   - Step 2 provision: write the provision input JSON `{client, forms: [{key, owner, where, what, recipients}]}` to `.temp/integrations/formspark/provision-input.json` under the repo root (per `integrations/formspark/input.ts` — `client` top-level from business info), then run `bun run integration formspark provision --input .temp/integrations/formspark/provision-input.json --agent-acknowledged-write true` at the repo root (profile `prod` reads repo-root `.env`; ambient env overrides — `integrations/_internal/profiles.ts`). Parse stdout result JSON.
   - Result mapping: `ok: true` → write `/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/form-keys.yaml` `{schema: form-keys-v1, forms: [{key, owner, form_id, botpoison_public_key, routes[]}]}`, `form_id`/`botpoison_public_key` from the receipt entries the result names, `routes[]` = inventory routes per key. `ok: false` / `action-needed` → HALT `FORMSPARK_PROVISION_ACTION_NEEDED` printing `problems[]` + `actions[]` verbatim (one stop, operator acts, rerun). Non-JSON/throw → HALT `FORMSPARK_PROVISION_FAILED` naming the artifact path.
   - No rendered forms → skip the call entirely (zero network), write nothing, return DONE.
   - `recipients_confirmation_unknown` in the result → log WARN lines only, never a halt.
   - Validation checklist + Return Values sections in the same style as sibling subroutines.
2. `SKILL.md`: `page-assembly-prep` route gains `prep/forms-provision` between `analytics/apply-config` and `phases/pre-page-gate`; subroutine table gains the row (key inputs `composition_maps_path, business_data_path, offer_slug`; ordered-only or yes multi-fit matching sibling prep rows); `inputs.optional` gains `offer_slug` and `business_data_path` entries (string/path with descriptions) — check `validate-handoff-schema.test.ts` expects no new required inputs.
3. `compute-batch-assignments.md`: new step (before Step 4.5 manifest write) reads `form-keys.yaml` when present under the unit-specs dir and stamps each manifest unit whose `route` matches a form's `routes[]` entry with `form_keys: [<map row verbatim minus routes>]`; a form-bearing route with no matching entry halts `FORMSPARK_KEY_MISSING:<route>` (stale map). Validation checklist gains the item. (`batch-lane.ts` carries units verbatim — `form_keys` reaches `work.items`; `status` is the only dropped field.)
4. `page-assembly.md`: offer-wiring block rewritten — batch workers invoke `forms/formspark` with `form_key`/`form_id`/`source_ref`/`botpoison_public_key` from the unit's `form_keys` entry (never from an intake artifact); `source` = page route; `thank_you_path`/`variant` inputs unchanged; the `form_id`-from-intake paragraph and `offers.yaml forms_source_ref` phrasing removed; checklist items 419-421 updated to match (offer entries carry the provision key + receipt source_ref). `source_ref` = `/.spec/shared/business/integrations/formspark.yaml` verbatim.
5. `rg "form-access-key|form-access|intake" .claude/skills/dev-build-astro/subroutines/prep/forms-provision.md .claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md .claude/skills/dev-build-astro/SKILL.md` → zero hits.
6. `bun run generate:deps` produces no diff to `.claude/workflow/skill-dependencies.yaml` beyond legitimately-new input entries, or run it and include its diff if the SKILL.md input additions regenerate rows (check `contracts:verify` output first — it regenerates and diffs).

## 3. Read-first

- `integrations/formspark/{input.ts,commands/provision.ts,provision-run.ts,receipt.ts}` — provision input shape, result contract (`ok`/`problems`/`actions`/`outcomes`/`recipients_confirmation_unknown`), receipt entry fields, `repoRoot` derivation
- `integrations/README.md` + `integrations/_internal/profiles.ts` — `bun run integration` contract, env resolution
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` (frontmatter/style template), `prep/compute-batch-assignments.md`, `phases/page-assembly.md` (~88-120 offer wiring, ~419-421 checklist)
- `.claude/skills/dev-build-astro/SKILL.md` (inputs manifest ~12-90, routes ~266-305, subroutine table ~348-400)
- `.claude/skills/_shared/subroutines/forms/formspark.md` (landed U1 contract — cite it, do not restate)
- `.claude/skills/_shared/business-data-discovery.md` (business lane file names)
- `.claude/skills/_shared/scripts/batch-lane.ts` `batchItems`/`createBatchItems` (~line 100-135 batch-size-fit.ts — unit pass-through, cite in doc)
- `ponytail.md` (skill folder)

## 4. Change list and interfaces

Owns:
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` (new)
- `.claude/skills/dev-build-astro/SKILL.md` (route list, inputs.optional, subroutine table)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/workflow/skill-dependencies.yaml` ONLY via `bun run generate:deps` regeneration if contracts-verify requires it

Interfaces for later units: `form-keys.yaml` schema `form-keys-v1` entries `{key, owner, form_id, botpoison_public_key, routes[]}`; manifest `units[].form_keys` = map row minus `routes`; `?form=` = `encodeURIComponent(form_key)`; `source_ref` = `/.spec/shared/business/integrations/formspark.yaml`.

## 5. Do-not

- Do not implement provision itself — it is merged under `integrations/formspark/`; this unit only calls it.
- Do not write forms.yaml, offers.yaml, or the receipt — single-writer rules stand.
- Do not touch `reserve-offer.ts`, `deploy-core.ts`, `forms/formspark.md`, `forms-config.md`, `form-integration.md`, `action-check.js`, `generate-status-pages.mjs`, `unchanged-output.ts`, `forms-declaration.md`, `page-assembly-finalize.md`, blueprints, or any test/fixture directory.
- Do not add `form_intake_path`, intake artifacts, or `form-access-key.txt` wording anywhere.
- Mismatch rule: if `composition_maps` JSON cannot reveal "a form is rendered on route X" (no form-bearing marker), return a mismatch quoting the real composition-map shape and the smallest contract correction — do not invent a marker. Check a real composition-map fixture first (`.claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/composition.json`).

## 6. Ordered steps

1. Read read-first files (provision contract + sibling subroutine style + composition-map form marker — confirm step 5's real shape before writing the inventory rule).
2. Write `forms-provision.md` (criterion 1).
3. Edit `SKILL.md` (criterion 2).
4. Edit `compute-batch-assignments.md` (3) and `page-assembly.md` (4).
5. Residue grep (5); run commands (6 incl. generate:deps check).

Advisory size: ~5 files, under 40 turns.

## 7. Commands

```bash
export AKROGON_BASE=26320418e678da3a4aef35bd15cb6c600ca84d1d
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "offer"
```

## 8. Done-when

Criteria green; route order + subroutine row present; doc contracts consistent with landed U1/U2 semantics; `Test-Change:` trailer if `validate-handoff-schema.test.ts` or any test file changed (expected: none — if it does, name it and the reason).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
