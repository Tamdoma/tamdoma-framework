# Brief 5 — U5: finalize + key transport (status pages, gate decode, offer-forms suite)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-build-wiring-u5`
Plan: `plan.md` D7 — leaf at `issues/open/formspark-api/formspark-build-wiring/plan.md`. Requires U1 (form_key contract) and U2 (reserve-offer new signature) landed.

## 1. Goal

Carry `form_key` through the finalize surface: `form_entries`/`forms.yaml` hold provision keys, `generate-status-pages.mjs` uses `form_key` verbatim, the unchanged-output gate decodes the encoded `?form=` value, and the offer-forms fixture suite models the new wiring contract.

## 2. Acceptance criteria

1. `generate-status-pages.mjs`: collected `forms[]` entries take `key = entry.form_key` verbatim (slashes allowed — `initStatusLead` matches `params.get('form')` which URL-decodes); fall back to the existing slugify when `form_key` is absent so old callers keep working. Header comment + self-test updated: at least one self-test entry carries a `form_key` with a slash (e.g. `offer/offer-b/lead`) and asserts it lands verbatim in the init call. `node generate-status-pages.mjs --self-test` passes.
2. `unchanged-output.ts` `formKeysFromHtml`: the captured `?form=` value is `decodeURIComponent`-ed before pushing so `?form=offer%2Fb%2Flead` compares equal to declared `form_entries` `offer/b/lead`. Add/adjust a unit-level assertion if the file's test covers it; at minimum extend a `deploy-core.test.ts` unchanged-output fixture path or add a focused test proving `offer%2Fb%2Flead` in `_redirect` matches declared `offer/b/lead`.
3. `page-assembly-finalize.md`: collected `form_entries` log block + Step 8 prose — entries carry `form_key` (verbatim, slashes preserved); the temp JSON written for the generator includes `form_key` per entry; `key` derivation prose (slugify) replaced by "verbatim `form_key`".
4. `forms-declaration.md`: merge writes `form_entries` = each entry's `form_key` (not the `<slug>-lead` placeholder, not a slugified name); the `source_ref`-naming-intake phrases become "receipt path"; checklists updated. `key_env` stamping via `formsKeyEnvFor(slug)` unchanged.
5. `test/offer-forms/` — remodel to the new contract end to end:
   - `run-fixtures.ts`: `wireOfferForms` seeds a `formspark.yaml` receipt under `spec/shared/business/integrations/` (entries `offer/<slug>/lead`, `protection: ready`, `form_id` per fixture), reads `form_id` from the receipt (replacing the intake-artifact read), emits `?form=` + `encodeURIComponent('offer/<slug>/lead')`, entries carry `form_key` + receipt `source_ref`; `missingIntake` becomes `missingReceipt`/missing-receipt-entry halt path; `reserveOffer` call uses `formsSourceRef`; `DOC_CONTRACTS` literals updated to the landed docs (read the current `page-assembly.md`/`forms-declaration.md` and pick literals that still exist — e.g. drop `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt`, keep structural literals); `form_entries` assertion = `["offer/<slug>/lead"]`.
   - `missing-intake/fixture.json` and `two-offer-actions/fixture.json`: seeds carry `formspark.yaml` receipt content instead of `offers/<slug>/form-access-key.txt`.
6. `rg "form-access-key|intakePath|form_intake" .claude/skills/dev-build-astro/` → zero hits.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (slugify ~214, init call ~324, self-test ~395-475, `--self-test` runner)
- `.claude/skills/dev-build-astro/kit/status-lead.js` (URLSearchParams decode — no edit, cite)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`formKeysFromHtml` ~492, `compareSites` declared-form-key use ~778)
- `.claude/skills/dev-build-astro/subroutines/finalize/{page-assembly-finalize.md,forms-declaration.md}`
- `.claude/skills/dev-build-astro/test/offer-forms/{run-fixtures.ts,*/fixture.json,reporting.test.ts}`
- Landed `subroutines/phases/page-assembly.md` + `subroutines/prep/forms-provision.md` + `_shared/subroutines/forms/formspark.md` (U1/U4 contracts — read current worktree state)
- `ponytail.md` (skill folder)

## 4. Change list and interfaces

Owns:
- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`
- `.claude/skills/dev-build-astro/test/offer-forms/` (all)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` ONLY for the decode coverage added in criterion 2 (one focused test — do not touch join/`reserveOffer` code)

Interfaces: `?form=` = `encodeURIComponent(form_key)`; `form_entries` = `form_key` verbatim; receipt `formspark-receipt-v1` entries `{key, owner, name, form_id, workspace_id, protection, botpoison_public_key, recipients_confirmation, applied{...}}`.

## 5. Do-not

- Do not touch `deploy-core.ts` (join gate is a later unit), `reserve-offer.ts`, `forms/formspark.md`, `check-candidate-bindings.js`, blueprints, or `run-offer-reservation-proof.ts`.
- Do not remove the slugify fallback in the generator (old `forms.json` callers still exist — e.g. lead-trigger fixtures).
- Do not leave `form-access-key.txt` seeds in offer-forms fixtures.
- Mismatch rule: if `deploy-core.test.ts` cannot host the decode assertion without entangling join fixtures, place it in the smallest existing unchanged-output test file or add a sibling test file — return a mismatch only if neither works.

## 6. Ordered steps

1. Read read-first files including landed U1/U2/U4 docs.
2. Edit `unchanged-output.ts` decode + its focused test (criterion 2 first — it is the riskiest).
3. Edit `generate-status-pages.mjs` + self-test (1).
4. Edit the two finalize docs (3-4).
5. Remodel `test/offer-forms/` (5).
6. Residue grep (6); run commands; fix until green.

Advisory size: ~8 files, under 50 turns.

## 7. Commands

```bash
export AKROGON_BASE=26320418e678da3a4aef35bd15cb6c600ca84d1d
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:parity && bun run contracts:verify
node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test
bun run test:sb-offer-forms
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "unchanged\|form"
```

## 8. Done-when

Criteria green; self-test + offer-forms suite + targeted deploy tests pass; `Test-Change:` trailer for each changed test file (offer-forms suite remodeled to receipt+form_key; status-pages self-test form_key case; deploy-core decode coverage).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
