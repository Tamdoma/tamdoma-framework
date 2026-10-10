# Brief 1 — U1: shared form contract (receipt-based provenance)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-build-wiring-u1`
Plan: `plan.md` D4, D5 (row in "Interfaces") — leaf at `issues/open/formspark-api/formspark-build-wiring/plan.md`.

## 1. Goal

Replace intake-artifact provenance with provision-receipt provenance across the shared form contract surfaces: `forms/formspark` becomes `form_key`-driven with Botpoison always on, `forms-config-v1` gains `form_key`, `validation/form-integration` matches provenance by route+action and resolves `source_ref` to the provision receipt, and the CSP writer allowlists `form_key`.

## 2. Acceptance criteria

1. `forms/formspark.md` (version → 3.0.0): required inputs are `form_key`, `form_id`, `source_ref`, `form_name`, `owner`, `site_url`; optional `field_mapping`, `botpoison_public_key`, `thank_you_path`, `variant`. Botpoison wiring is always emitted (`data-botpoison-public-key` + unpkg script per library rule `botpoison`); there is no dashboard-state question and no `spam_protection` branching — the returned entry always carries `spam_protection: botpoison`. The emitted `_redirect` is `<site_url>/thank-you/?form=<encodeURIComponent(form_key)>` (or `<site_url><thank_you_path>?form=...`), plus `&variant=<variant>` when `variant` is supplied; `form_name`/`form_location` params are NOT added (unchanged from current). The returned entry gains `form_key: "<form_key>"`. Doc must explain: `form_id`/`source_ref`/`botpoison_public_key` arrive resolved on the unit's `form_keys` entry (from `form-keys.yaml` written by `prep/forms-provision`); the subroutine must HALT `MISSING_INPUT` when `botpoison_public_key` is absent (provision always sets BOTPOISON; a missing key means wiring would silently submit unprotected).
2. `forms-config.md`: entry table gains required `form_key` (string, the provision receipt key, e.g. `site/contact`); `source_ref` description becomes "provision receipt the `form_id` was provisioned under; must resolve to an existing file (canonical `/.spec/shared/business/integrations/formspark.yaml`)"; example updated; Validation Rules 1-2 now say "route + action match" and "provision receipt".
3. `form-integration.md` Step 4: link 1 = rendered action + page route must match exactly one `forms.yaml` entry on (action, normalized `source`); link 2 = `source_ref` resolves to the provision receipt containing the entry's `form_key` with `protection: ready`. Update schema reference text and any intake-artifact phrasing. Everything else unchanged.
4. `write-policy.ts` `FORM_FIELDS` gains `'form_key'`.
5. `csp-compiler.test.ts` `FORMS_YAML` and `csp-spine.test.ts` inline second-form literals carry `form_key` and a receipt `source_ref`; `fixtures/csp-spine/inputs/forms.yaml` gains `form_key: "site/contact"` and `source_ref: "inputs/formspark.yaml"`, and `inputs/form-intake.txt` is replaced by `inputs/formspark.yaml` (a minimal `schema: formspark-receipt-v1` fixture). Every test in both files passes.
6. `_shared/subroutines/README.md` `forms/formspark` row reflects form_key/receipt wording.

## 3. Read-first

- `.claude/skills/_shared/subroutines/forms/formspark.md` (current doc — keep structure/frontmatter style, bump version)
- `.claude/skills/_shared/schemas/forms-config.md`, `.claude/skills/_shared/subroutines/validation/form-integration.md` (Step 4 only)
- `.claude/skills/_shared/libraries/formspark/INDEX.md` (rule IDs only — never restate provider facts)
- `integrations/formspark/receipt.ts` (receipt schema: `schema: formspark-receipt-v1`, `entries[]` with `key`, `owner`, `name`, `form_id`, `workspace_id`, `protection`, `botpoison_public_key`)
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (`FORM_FIELDS` ~line 104)
- `.claude/hooks/tests/csp-compiler.test.ts` (~line 215 `FORMS_YAML`), `.claude/hooks/tests/csp-spine.test.ts` (~lines 495, 546 appended literals), `.claude/hooks/tests/fixtures/csp-spine/inputs/`
- `ponytail.md` (skill folder)

## 4. Change list and interfaces

Owns:
- `.claude/skills/_shared/subroutines/forms/formspark.md` — rewrite to contract above; keep "Single-writer contract", "Return Values", "Usage from Skills" sections.
- `.claude/skills/_shared/schemas/forms-config.md` — add `form_key` row (required), rewrite `source_ref` row, rules 1-2, example.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 4 only.
- `.claude/skills/_shared/subroutines/README.md` — one row.
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — one set element.
- `.claude/hooks/tests/csp-compiler.test.ts` — `FORMS_YAML` literal (+ any other inline formspark entries): add `form_key: "site/contact"`, `source_ref` → receipt path.
- `.claude/hooks/tests/csp-spine.test.ts` — two appended second-form literals: add `form_key: "site/second"`, `source_ref: "inputs/formspark.yaml"`.
- `.claude/hooks/tests/fixtures/csp-spine/inputs/forms.yaml` — add `form_key`, `source_ref: "inputs/formspark.yaml"`.
- `.claude/hooks/tests/fixtures/csp-spine/inputs/form-intake.txt` → replaced by `formspark.yaml` fixture:
  ```yaml
  schema: formspark-receipt-v1
  entries:
    - key: site/contact
      owner: site
      name: "csp-spine-fixture - Website - Lead capture"
      form_id: "AbCdEfGh"
      workspace_id: "ws-fixture"
      protection: ready
      intent_at: "2026-10-01T00:00:00Z"
      botpoison_public_key: "pk_fixture"
      recipients_confirmation: unknown
      applied:
        notification_emails: ["fixture@example.com"]
        custom_spam_words_sha256: "0".repeat(64)  # any 64-hex
        automatic_spam_filter: true
        custom_honeypot: null
        email_threading: true
  ```

New field consumed by later waves (do not implement them): `form_keys.yaml` map entry shape `{key, form_id, botpoison_public_key, owner, routes[]}` — mention this in the `forms/formspark` doc's input note exactly as the source of `form_id`/`source_ref`/`botpoison_public_key`.

## 5. Do-not

- Do not touch `integrations/` — the provision command is merged and out of scope.
- Do not restate Formspark provider rules; cite `INDEX.md` rule IDs.
- Do not remove `form_id`, `name`, `owner`, `action`, `source`, `thank_you_path`, `key_env` fields from the schema — `form_key` is additive; `key_env`/`source_ref` semantics change as specified only.
- Do not edit `deploy-core.ts`, `reserve-offer.ts`, blueprints, `page-assembly*.md`, `forms-declaration.md`, `compute-batch-assignments.md` — later units own them.
- Do not edit recorded transcript fixtures under `.claude/hooks/tests/fixtures/` other than `csp-spine/inputs/`.
- Mismatch rule: if `INDEX.md` or the receipt schema contradicts a contract point above, return a mismatch with the file/line evidence instead of improvising.

## 6. Ordered steps

1. Read the read-first files (est. 10 files, ~30 turns total budget).
2. Rewrite `forms/formspark.md` (criterion 1).
3. Edit `forms-config.md`, `form-integration.md` Step 4, README row, `write-policy.ts` (criteria 2-4).
4. Update csp-compiler/csp-spine literals + `inputs/` fixtures (criterion 5).
5. Run tests (section 7). Fix and rerun until green.

Advisory size: ~10 files, under 45 turns.

## 7. Commands

```bash
export AKROGON_BASE=26320418e678da3a4aef35bd15cb6c600ca84d1d
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-spine.test.ts
```

## 8. Done-when

All acceptance criteria green; both csp test files pass; parity+contracts clean. Commit with a `Test-Change:` trailer naming each changed file under `.claude/hooks/tests/` with reason "form_key added to forms-config-v1; intake artifact replaced by provision receipt (leaf formspark-build-wiring)".

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
