# Brief U5: Offer reservation script, subroutine, route, fixtures

## 1. Goal

Reserve an offer's slug, folders, and routes before assembly and write offers.yaml. Covers plan D8 and AC4.

## 2. Numbered acceptance criteria

1. New `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` exports `formsKeyEnvFor(slug: string): string` returning `FORM_ACCESS_KEY_<SLUG>` (upper-case, `-` to `_`) and `reserveOffer(input): OfferReservation` writing `/.spec/workspaces/<workspace>/deliverables/development/offers.yaml` (`offers-v1`) with slug, folders, routes, `sitemap_urls`, `form_entries`, `forms_key_env`, `forms_source_ref`.
2. Reservation refuses a slug, folder, or route already reserved by another offer or already present in the built site, naming the collision.
3. New subroutine `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` documents inputs (workspace, slug, variants, intake path, project root), the offers.yaml contract, and collision halts.
4. `dev-build-astro/SKILL.md` `data-extraction-prep` route lists `prep/offer-reservation` after `phases/environment-check` and before `prep/shared-data-prepass`.
5. Fixtures under `.claude/skills/dev-build-astro/test/offer-reservation/` cover clean reservation, slug collision, route collision, each asserting the verdict and the offers.yaml content or the named collision.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/SKILL.md` (data-extraction-prep route l.336-339)
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` (input style to copy)
- Design Interfaces `offers.yaml` example (copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none. Wave 1.
Owns: `scripts/reserve-offer.ts`, `subroutines/prep/offer-reservation.md`, the one route hunk in `dev-build-astro/SKILL.md`, `test/offer-reservation/`. No other file.
Consumes: nothing. Produces: offers.yaml shape and `formsKeyEnvFor` for U6 and U7.

Interfaces:
```yaml
$schema: offers-v1
offers:
  - slug: offer-b
    reserved_at: "2026-10-01T09:00:00Z"
    folders: [src/offers/offer-b/, public/offers/offer-b/]
    routes: [/offer-b, /offer-b/v/a, /offer-b/v/b, /offer-b/disclaimer, /offer-b/thank-you]
    sitemap_urls: [/offer-b, /offer-b/v/a, /offer-b/v/b, /offer-b/disclaimer]
    form_entries: [offer-b-lead]
    forms_key_env: FORM_ACCESS_KEY_OFFER_B
    forms_source_ref: /.spec/shared/business/integrations/offers/offer-b/form-access-key.txt
```
- `formsKeyEnvFor('offer-b') === 'FORM_ACCESS_KEY_OFFER_B'`.
- Routes always include `/<slug>`, `/<slug>/v/<variant>` per variant, `/<slug>/disclaimer`, `/<slug>/thank-you`. Folders always the two offer dirs. `sitemap_urls` written by reservation; `form_entries` initial empty or placeholder, updated later by forms-declaration.

Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not write offer pages, data, or forms; U6/U7 own them. Reason: scope. Exception: none.
- Do not change the route order beyond inserting the one entry. Reason: minimal diff. Exception: none.
- Do not invent a second env-name rule; `formsKeyEnvFor` is the single rule. Reason: writer and checker share one rule. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `reserve-offer.ts` plus `formsKeyEnvFor` for criteria 1-2: pure reservation logic with collision checks. Derive fixture expectations before code.
2. `offer-reservation.md` for criterion 3: inputs, contract, halts.
3. `SKILL.md` route for criterion 4: insert one line.
4. Fixtures for criterion 5: clean, slug collision, route collision. Show red then green.
5. Run section 7 command.

Advisory size: about 4 files and under 16 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, section 7 passes, and one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
