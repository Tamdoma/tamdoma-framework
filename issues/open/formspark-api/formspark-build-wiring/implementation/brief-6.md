# Brief 6 — U6: deploy join gate → receipt readiness

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-build-wiring-u6`
Plan: `plan.md` D9 — leaf at `issues/open/formspark-api/formspark-build-wiring/plan.md`. Requires U2 (reserveOffer `formsSourceRef` + `form_entries` semantics) landed.

## 1. Goal

Replace the join-prep intake-artifact existence check with a receipt-readiness check: an offer whose `form_entries` are non-empty must have `forms_source_ref` resolving to the provision receipt with every declared `form_key` present and `protection: ready`. Formless offers skip the check.

## 2. Acceptance criteria

1. `deploy-core.ts` `runJoinPrep` (~line 1575): when `offer.form_entries` is non-empty —
   - `forms_source_ref` absent or unresolvable → `halt("FORM_RECEIPT_MISSING", ...)` naming slug + path;
   - receipt parses but a `form_entries` key is absent → `halt("FORM_RECEIPT_NOT_READY", ...)` naming slug + key + `missing`;
   - entry `protection !== 'ready'` → same code naming the actual protection.
   When `form_entries` is empty/absent → skip the check entirely. Load the receipt via `specRootedInputPath(offer.forms_source_ref, ...)` + YAML parse (`js-yaml` is already a dependency; check imports). Keep `specRootedInputPath`; drop the fallback default intake path (no default — `form_entries` non-empty without `forms_source_ref` is `FORM_RECEIPT_MISSING`).
2. `deploy-core.test.ts`: rewrite the two `FORM_INTAKE_MISSING` tests (~6256, ~6505) to the new codes — one `FORM_RECEIPT_MISSING` (no `forms_source_ref` / file absent) and one `FORM_RECEIPT_NOT_READY` (receipt present, key `pending` or missing). `joinIntakePathFor` helper → receipt path helper writing `shared/business/integrations/formspark.yaml` receipts; every fixture write of `form-access-key.txt` (e.g. ~5946) becomes a receipt file whose `form_entries` keys are `ready`. `writeJoinOffers` (~5913) offers with `form_entries` non-empty gain `forms_source_ref: "/.spec/shared/business/integrations/formspark.yaml"` and matching receipt seeds; offers that never declare forms get `form_entries: []` and no receipt needed.
3. `test/fixtures/unchanged-output/09-undeclared-form-entry/offers.yaml` (and siblings that carry `forms_source_ref`/`form_entries`/`forms_key_env`): `forms_source_ref` → `/.spec/shared/business/integrations/formspark.yaml`; `form_entries` values → provision keys (e.g. `offer/offer-b/lead`) matching the HTML `?form=` values in that fixture's candidate pages (fixture HTML `?form=offer-b-lead` must become `?form=offer%2Foffer-b%2Flead` since the gate decodes — update the HTML files accordingly); `forms_key_env` stays.
4. `rg "form-access-key|FORM_INTAKE_MISSING" .claude/skills/dev-cf-workers-deploy/` → zero hits (fixture comments may mention it only inside unchanged recorded outputs — check and remove if editable fixtures).
5. Deploy docs: any `dev-cf-workers-deploy` doc/SKILL.md/subroutine mentioning the intake check or `form-access-key` updated to the receipt-readiness description (find with grep; update only real references).

## 3. Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (~1280-1400 OfferEntry schema + `declaredAdditionsFor`, ~1475 `specRootedInputPath`, ~1560-1600 `runJoinPrep`, `halt` helper + error-code conventions)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (~5790-5815 join helpers, ~5913 writeJoinOffers, ~5940 writeJoinFixture, ~6250-6260, ~6500-6530, ~6735-6760 reserveJoinOffers)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/` (all offers.yaml + the 09 HTML files)
- `integrations/formspark/receipt.ts` (receipt shape)
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (landed signature — `reserveJoinOffers` call site already updated by U2; verify)
- `ponytail.md` (skill folder)

## 4. Change list and interfaces

Owns:
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/**` (offers.yaml + HTML files carrying `?form=`)
- `.claude/skills/dev-cf-workers-deploy/` doc files only where intake is referenced

Interfaces: halt codes `FORM_RECEIPT_MISSING`, `FORM_RECEIPT_NOT_READY` recorded in the deploy-error artifact like other codes (`DeployHalt`).

## 5. Do-not

- Do not change the unchanged-output gate comparison logic beyond what landed (decodeURIComponent already landed in U5 — read it, don't redo it).
- Do not broaden the check to `forms_key_env` or env values.
- Do not keep the `form-access-key.txt` fallback default.
- Do not edit `reserve-offer.ts`, `page-assembly*.md`, `forms-declaration.md`, or anything outside `dev-cf-workers-deploy/`.
- Mismatch rule: if a fixture's `form_entries`/`forms_source_ref` shape is consumed by a reader you find that requires the old intake meaning, return a mismatch naming the reader — do not silently shim.

## 6. Ordered steps

1. Read read-first files; list every `form-access-key`/`intake` reference in the skill (`rg -n "form-access-key|intake|FORM_INTAKE" .claude/skills/dev-cf-workers-deploy/`).
2. Edit `deploy-core.ts` (criterion 1).
3. Rewrite join tests + helpers + `writeJoinOffers`/fixtures (criteria 2-3).
4. Residue grep + doc sweep (4-5).
5. Run commands; fix until green.

Advisory size: ~6 files + fixture dirs, under 55 turns.

## 7. Commands

```bash
export AKROGON_BASE=26320418e678da3a4aef35bd15cb6c600ca84d1d
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:parity && bun run contracts:verify
bun run test:cf-workers-deploy
```

## 8. Done-when

Criteria green; `test:cf-workers-deploy` passes; `Test-Change:` trailer naming `deploy-core.test.ts` + changed fixture files with reason "join gate checks provision-receipt readiness; form keys replace intake artifacts".

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
