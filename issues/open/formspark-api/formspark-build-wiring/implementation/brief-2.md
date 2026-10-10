# Brief 2 — U2: reserve-offer de-intake (offers-v1 → receipt source_ref)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-build-wiring-u2`
Plan: `plan.md` D8 — leaf at `issues/open/formspark-api/formspark-build-wiring/plan.md`.

## 1. Goal

Remove the intake-artifact transport from offer reservation. `reserveOffer` records `forms_source_ref` pointing at the provision receipt (`/.spec/shared/business/integrations/formspark.yaml`), emits `form_entries: []` until `finalize/forms-declaration` fills it, and keeps emitting `forms_key_env`. Every caller, doc and fixture that names `intakePath`/`--intake`/`form_intake_path`/`form-access-key.txt` moves to the new shape.

## 2. Acceptance criteria

1. `reserve-offer.ts`: `ReserveOfferInput.intakePath` → `formsSourceRef` (string, required — it is a recorded path, not resolved or existence-checked); `buildEntry` writes `form_entries: []` (was `[<slug>-lead]` placeholder) and `forms_source_ref: input.formsSourceRef`; CLI drops `--intake` for `--forms-source-ref`. Everything else unchanged.
2. `offer-reservation.md`: `form_intake_path` input removed; `forms_source_ref` documented as the provision receipt path (default `/.spec/shared/business/integrations/formspark.yaml`), recorded verbatim, not existence-checked (the receipt may legitimately not exist yet — provision creates it later in `page-assembly-prep`). Command sample uses `--forms-source-ref`. Output example shows `form_entries: []` and `forms_source_ref: /.spec/shared/business/integrations/formspark.yaml`. `forms_key_env`/`form_entries`-replaced-by-declaration prose updated (declaration replaces `[]` when the offer declares forms; a formless offer keeps `[]` and deploy skips its receipt check).
3. `SKILL.md` `prep/offer-reservation` subroutine-table row: `form_intake_path` → `forms_source_ref`.
4. `validate-handoff-schema.test.ts` (~line 5315): `OFFER_RESERVATION_INPUTS` drops `form_intake_path`, adds `forms_source_ref: '.spec/shared/business/integrations/formspark.yaml'`; the `form_intake_path`-required test in the `for (const missing of ...)` loop becomes `forms_source_ref` required — REQUIRED means `offer-reservation.md` frontmatter declares `forms_source_ref` under `inputs.required` (keep the subroutine's own semantics: it is always recorded, so required stays correct).
   - Recheck before editing: if making `forms_source_ref` required breaks the "no receipt yet" semantics, keep it `inputs.optional` and instead drop `form_intake_path` from the required-missing loop; whichever you choose, the handoff-schema test must pass and the frontmatter must be internally consistent. The receipt path default in the subroutine doc then applies when unbound.
5. `test/offer-reservation/run-fixtures.ts`: `intakePath` → `formsSourceRef` (value `/.spec/shared/business/integrations/formspark.yaml`); all 4 case `fixture.json`s updated if they carry intake fields; expected entry assertions match (`form_entries: []`, new `forms_source_ref`).
6. `test/offer-scoping/run-fixtures.ts` + `two-offer-chain`/`two-offer-media` fixture.jsons: `intakePath` → `formsSourceRef` receipt path.
7. `test/offer-privacy/run-fixtures.ts` + fixture: `reserveOffer` call updated; the `variantRedirect` assertion's `form` query value becomes the encoded provision key for that offer leg — use `encodeURIComponent('offer/<slug>/lead')` (the `page-assembly.md`/forms-declaration contract under the sibling units: `?form=` carries `encodeURIComponent(form_key)`, e.g. `?form=offer%2Foffer-b%2Flead&variant=a`). Fixture seeds dropping `form-access-key.txt` files can go; keep whatever the privacy model itself reads.
8. `run-offer-reservation-proof.ts`: `HANDOFF.inputs` drops `form_intake_path`, gains `forms_source_ref: '/.spec/shared/business/integrations/formspark.yaml'`; `verified_inputs` updated to match; `INTAKE_PATH` const and `plantFixture` intake write removed (no intake artifact planted); `expected.forms_source_ref` = the receipt path. `check-offer-reservation-proof.test.ts` updated for the same expected shape.
9. `deploy-core.test.ts` `reserveJoinOffers` (~line 6742): `intakePath:` → `formsSourceRef: '/.spec/shared/business/integrations/formspark.yaml'` — minimal edit; join-gate semantics change belongs to a later unit, do not touch other join code.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (current shape; `OfferEntry` interface)
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md`
- `.claude/skills/dev-build-astro/SKILL.md` line ~389 (subroutine table row)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` ~5310-5350
- `.claude/skills/dev-build-astro/test/offer-reservation/` (all files), `test/offer-scoping/run-fixtures.ts` + fixtures, `test/offer-privacy/run-fixtures.ts` + fixture
- `.claude/workflow/scripts/run-offer-reservation-proof.ts`, `check-offer-reservation-proof.test.ts`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` line ~6735-6760 only
- `ponytail.md` (skill folder)

## 4. Change list and interfaces

Owns the files listed in section 2 exactly. Interfaces other units rely on:
- `ReserveOfferInput.formsSourceRef: string`, `--forms-source-ref` flag, `form_entries: []` initial.
- Receipt canonical path literal: `/.spec/shared/business/integrations/formspark.yaml`.
- `formsKeyEnvFor` unchanged.

## 5. Do-not

- Do not change `formsKeyEnvFor`, slug/folder/route collision logic, `optional_routes`, `sitemap_urls`.
- Do not add receipt existence checks — reservation records the path only; readiness is deploy-core's (later unit).
- Do not edit `deploy-core.ts` source, `page-assembly.md`, `forms-declaration.md`, `offer-forms/` fixtures, blueprints, or the forms subroutine docs — other units own them.
- Do not leave `form_intake_path`, `--intake`, `intakePath`, or `form-access-key.txt` anywhere in your owned files — grep them clean at the end.
- Mismatch rule: if `formsSourceRef` required-vs-optional frontmatter semantics (section 2.4) can't satisfy the schema test without contradiction, return a mismatch naming the conflict.

## 6. Ordered steps

1. Read read-first files.
2. Edit `reserve-offer.ts` (criteria 1) then `offer-reservation.md` (criterion 2) then SKILL.md row (3).
3. Edit `validate-handoff-schema.test.ts` (4).
4. Update the three fixture suites (5-7) and run them.
5. Update the proof script + checker (8), `deploy-core.test.ts` call site (9).
6. `rg "form_intake_path|--intake|intakePath|form-access-key" <owned paths>` → zero hits.
7. Run commands; fix until green.

Advisory size: ~15 files, under 55 turns.

## 7. Commands

```bash
export AKROGON_BASE=26320418e678da3a4aef35bd15cb6c600ca84d1d
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:parity && bun run contracts:verify
bun run test:sb-offer-reservation && bun run test:sb-offer-scoping && bun run test:sb-offer-privacy
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "offer"
bun test ./.claude/workflow/scripts/check-offer-reservation-proof.test.ts
```

## 8. Done-when

All criteria green; listed commands pass; no intake residue in owned files. `Test-Change:` trailer for each changed test file (reserve-offer input rename + receipt source_ref; offer fixture updates; `?form=` now carries the encoded provision key).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
