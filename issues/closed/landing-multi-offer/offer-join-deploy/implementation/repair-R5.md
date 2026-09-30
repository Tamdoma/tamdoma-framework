# Repair R5: blueprint contract sentences (review-A F1, review-B F10)

## 1. Goal

Correct two wrong contract claims in the landing blueprint. Refines plan D14/D10/D1.

## 2. Numbered acceptance criteria

1. Form Requirements no longer says the key itself comes from the intake artifact. It states: each offer's form ID comes from its intake artifact `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt`, `key_env` is a declared name only, and nothing reads the env value.
2. The deployment-prep mode rule no longer says a bound offer "without a verifying hub runs create mode". It states: an unbound walk, or a bound offer with no recorded hub, runs create mode; a recorded hub that fails verification halts `HUB_CHECK_FAILED` and never falls back to create.
3. No other sentence in the touched sections contradicts the two corrections (grep the join-mode and Form Requirements sections for stale claims).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (Form Requirements, deployment-prep join notes)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` Join Mode section (correct rule to mirror)
- `.claude/skills/_shared/schemas/forms-config.md` `key_env` row (correct contract to mirror)

## 4. Change list and needed interfaces

Prerequisites: none. Wave 1.
Owns: `advertising-landing-page.md` only. No other file.
Consumes: the two correct source wordings above. Produces: corrected human doc.

Exact replacements:
- A-F1 old: "`FORM_ACCESS_KEY` or equivalent required key is stored in environment configuration. When `offer_slug` is bound, the provider key's env name is declared in `forms.yaml` as `key_env` and the key itself comes from the offer's intake artifact `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt`."
- A-F1 new: same first sentence, then "When `offer_slug` is bound, the provider key's env name is declared in `forms.yaml` as `key_env` (a declared name only — nothing reads the env value) and each offer's form ID comes from its intake artifact `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt`."
- B-F10 old: "an unbound walk or a bound offer without a verifying hub runs create mode."
- B-F10 new: "an unbound walk, or a bound offer with no recorded hub, runs create mode; a recorded hub that fails verification halts `HUB_CHECK_FAILED` and never falls back to create."

## 5. Do-not, reasons and exceptions

- Do not touch skill docs or code; other units own them. Reason: independent picks. Exception: none.
- Do not reword beyond the two sentences plus required grammar fit. Reason: minimal diff. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in the one owned file for the reasons above; any scope change needs a revised brief from A.

## 6. Ordered steps

1. Apply the A-F1 replacement for criterion 1.
2. Apply the B-F10 replacement for criterion 2.
3. Grep the join-mode and Form Requirements sections for stale claims for criterion 3.
4. Run section 7 command.

Advisory size: about 1 file and under 6 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold, section 7 passes, one commit holds only the blueprint.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
