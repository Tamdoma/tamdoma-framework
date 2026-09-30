# Brief U7: Page assembly plus per-offer forms

## 1. Goal

Place offer pages and wire each offer's own Formspark form with its variant redirect. Covers plan D9 (page half), D10 and AC6, AC12, AC5 privacy half.

## 2. Numbered acceptance criteria

1. With `offer_slug` bound, `phases/page-assembly` writes pages only at `src/pages/<slug>/index.astro`, `src/pages/<slug>/v/<variant>.astro`, `src/pages/<slug>/disclaimer.astro`, `src/pages/<slug>/thank-you.astro`, each with `export const prerender = true`. Components, data, tokens, fonts only under `src/offers/<slug>/` and `public/offers/<slug>/`.
2. Page assembly passes the offer's own `form_id` (read from `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt`), `source_ref`, `thank_you_path: /<slug>/thank-you`, and per-page `variant` into `forms/formspark`.
3. Privacy shared only when the offer's vendors and each vendor's purposes equal the shared page; else the offer gets `src/pages/<slug>/privacy.astro` plus its own consent config under `src/offers/<slug>/`.
4. `_shared/schemas/forms-config` gains optional `key_env` matching `^[A-Z][A-Z0-9_]*$`.
5. `_shared/subroutines/forms/formspark` gains optional `variant`; `_redirect` becomes `<site_url>/<slug>/thank-you?form=<form-key>&variant=<variant>`, main uses `variant=main`. Without `variant`, output unchanged.
6. `finalize/forms-declaration` writes offer entries with `key_env: FORM_ACCESS_KEY_<SLUG>` via `formsKeyEnvFor`, `source` under `/<slug>`, `thank_you_path`, `source_ref` to the offer intake artifact, keeps other offers, and replaces the offer's `form_entries` in `offers.yaml` with keys written. No code reads an env value.
7. Fixtures: `.claude/skills/dev-build-astro/test/offer-forms/` (two offers each render their own action and source_ref resolves; missing intake halts naming it) and `.claude/skills/dev-build-astro/test/offer-privacy/` (same vendor different purposes gives offer two its own privacy plus consent) plus one variant `_redirect` render assert.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/subroutines/forms/formspark.md` (Steps 3-4 to extend)
- `.claude/skills/_shared/schemas/forms-config.md` (entry table to extend)
- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` (merge rule to extend)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (assembly flow to scope)
- U5 `scripts/reserve-offer.ts` (`formsKeyEnvFor`, intake path)

## 4. Change list and needed interfaces

Prerequisites: U5 landed.
Owns: `phases/page-assembly.md`, `_shared/schemas/forms-config.md`, `_shared/subroutines/forms/formspark.md`, `finalize/forms-declaration.md`, `test/offer-forms/`, `test/offer-privacy/`. Does not own other phase docs (U6) or `test/offer-scoping/` (U6).
Consumes: U5 `formsKeyEnvFor` and intake path. Produces: form wiring U9 join-prep intake check relies on.

Interfaces:
- `formsKeyEnvFor(slug)` single rule; `key_env` declared name only.
- Intake artifact: `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt` holds the public form ID.
- `_redirect`: `<site_url>/<slug>/thank-you?form=<form-key>&variant=<variant>`.
- `form_entries` in offers.yaml holds forms.yaml entry keys for the offer.

## 5. Do-not, reasons and exceptions

- Do not read env values at build or request time. Reason: locked exclusion. Exception: none.
- Do not send a test submission. Reason: brief forbids it. Exception: none.
- Do not edit other phase docs or chain fixtures; U6 owns them. Reason: independent picks. Exception: none.
- Do not change formspark output when `variant` is absent. Reason: backward compat. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `forms-config.md` plus `formspark.md` for criteria 4-5: add optional fields with exact patterns.
2. `page-assembly.md` for criteria 1-3: offer paths, prerender, form pass-through, privacy split.
3. `forms-declaration.md` for criterion 6: key_env merge plus offers.yaml update.
4. Fixtures for criterion 7: two-offer actions, missing intake, privacy split, variant redirect. Derive assertions before edits; show red then green.
5. Run section 7 command.

Advisory size: about 6 files and under 24 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
