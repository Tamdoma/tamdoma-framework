# Brief 7 — U7: blueprint updates

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-build-wiring-u7`
Plan: `plan.md` D10 — leaf at `issues/open/formspark-api/formspark-build-wiring/plan.md`. Requires U1/U2/U4/U6 contracts (read landed docs for exact wording to cite).

## 1. Goal

Bring `advertising-landing-page.md` and `global/blueprints/_template.md` in line with receipt-based form wiring: every `form-access-key.txt` / intake-artifact reference replaced by the provision-receipt contract, and the `prep/forms-provision` step documented on the `page-assembly-prep` path.

## 2. Acceptance criteria

1. `advertising-landing-page.md`:
   - Folder tree (~line 432-435): `form-access-key.txt` under `integrations/` removed; the tree shows `formspark.yaml` (provision receipt) or drops the line with a note that provision writes it.
   - Phase 1 Required Files (~457): drop `/.spec/shared/business/integrations/form-access-key.txt`.
   - Handoff 2 validation (~1121): replace `` `form-access-key.txt` exists `` with the receipt-readiness statement (provision ran; receipt entries `ready` — keep it checkpoint-appropriate: the criterion is that form intents in conversion.md/campaigns/brief.md are complete enough for provision).
   - Phase 4c page-assembly-prep documentation (~lines 799-930, wherever prep inputs/actions are listed): add `prep/forms-provision` between `analytics/apply-config` and `phases/pre-page-gate` — inputs `conversion.md` + `campaigns/brief.md` (form intents, recipients), `composition_maps_path`, `offer_slug` when bound; output `unit-specs/form-keys.yaml`; halts listed once before any provider call.
   - Phase 6-prep join-mode action 3 (~930): "Skill confirms the offer's receipt entries are `ready` (`/.spec/shared/business/integrations/formspark.yaml`)" replacing the intake-artifact line.
   - ~1463/`form_id`/form requirements (~1505-1515): Form Requirements block rewritten — every provider-backed form declared in `forms.yaml` (`forms-config-v1`) with `form_key` + `source_ref` resolving to the provision receipt; `form_id`/`workspace_id`/`botpoison_public_key` resolved from the receipt; the `FORM_ACCESS_KEY`/`key_env` + intake-artifact sentences removed (`key_env` is still stamped by forms-declaration — keep a single accurate sentence about declared-name-only `key_env` if the block references it; otherwise drop).
   - Offer-reservation inputs mentions (~434 or wherever `form_intake_path` appears) updated to `forms_source_ref` = receipt path.
2. `_template.md` (~99-133 typical-subroutines / page-assembly-prep guidance): `prep/forms-provision` listed under the `page-assembly-prep` typical subroutines (matching the landed `dev-build-astro` route), with the one-line purpose (provision Formspark forms → `unit-specs/form-keys.yaml`).
3. `rg -n "form-access-key|form_intake|intake" .claude/workspaces/` → zero hits in edited files (recorded transcript fixtures under other dirs are out of scope — verify none exist under `.claude/workspaces/`).
4. `contracts:verify` passes (blueprint contract rows may reference paths — if a coverage row names `form-access-key.txt` update the row the same way; check `rg "form-access-key" .claude/` repo-wide at the end and report any remaining hits that are recorded fixtures or out-of-scope).

## 3. Read-first

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (the sections listed in criteria — read each region before editing)
- `.claude/workspaces/global/blueprints/_template.md` (~95-140)
- Landed docs to cite: `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`, `.claude/skills/_shared/subroutines/forms/formspark.md`, `.claude/skills/_shared/schemas/forms-config.md`, `subroutines/prep/offer-reservation.md`, `subroutines/finalize/forms-declaration.md`
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website.md}` — confirm they carry NO form-access-key references (grep only; they should need no edits)
- `ponytail.md` (skill folder)

## 4. Change list and interfaces

Owns:
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/global/blueprints/_template.md`

Interface: cite `prep/forms-provision`, `forms/formspark`, `forms-config-v1`, and the receipt path `/.spec/shared/business/integrations/formspark.yaml` by their landed names only — never restate provider rules.

## 5. Do-not

- Do not edit website blueprints unless grep shows a real `form-access-key`/intake reference (expected: none).
- Do not restructure blueprint YAML phase lists beyond inserting the documented subroutine/step reference where the file documents the route's steps — `page-assembly-prep` phase entries stay `route: page-assembly-prep`.
- Do not touch skills, scripts, tests, or integration code.
- Mismatch rule: if a blueprint's contract-coverage table row names an intake artifact in a way `contracts:verify` enforces, return a mismatch with the row text — do not silently drop coverage.

## 6. Ordered steps

1. Grep both owned files for `form-access-key|form_id|intake|forms_source_ref|forms/formspark|forms.yaml` and read each region.
2. Edit `advertising-landing-page.md` sections in file order.
3. Edit `_template.md`.
4. Grep `.claude/workspaces/` residue + run commands.

Advisory size: 2 files, under 30 turns.

## 7. Commands

```bash
export AKROGON_BASE=26320418e678da3a4aef35bd15cb6c600ca84d1d
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/blueprint-call-refs.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts 2>/dev/null || true
rg -n "form-access-key|form_intake" .claude/workspaces/
```

## 8. Done-when

All references updated; residue grep clean in owned files; contracts/parity pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
