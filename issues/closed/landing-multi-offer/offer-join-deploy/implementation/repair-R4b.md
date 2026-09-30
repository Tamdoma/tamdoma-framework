# Repair R4b: form_entries keys in docs and fixtures (B-F9 doc part)

## 1. Goal

Restore the design interface that `form_entries` holds `forms.yaml` entry keys (not provider form IDs) in the finalize doc and its fixture model. The gate half of B-F9 is unit G1; this unit owns docs plus fixtures only.

## 2. Numbered acceptance criteria

1. `finalize/forms-declaration.md` says `form_entries` is replaced with the entry keys written (e.g., `offer-b-lead`), in all three spots (input description, Step 3, checklist). `formsKeyEnvFor` stamping, merge-keeps-others, and offers.yaml update behavior unchanged.
2. `test/offer-forms/run-fixtures.ts` model writes keys (`offer-b-lead`) to `form_entries`, not IDs; assertions updated to keys.
3. Fixtures prove: two offers each render their own action and `_redirect` carrying their own key; `form_entries` holds the keys; missing intake still halts naming the artifact.
4. No wording in the touched doc implies IDs belong in `form_entries`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` (Step 3, checklist)
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` (model + assertions)
- Design Interfaces `offers.yaml` example (`form_entries: [offer-b-lead]`) — the restored contract

## 4. Change list and needed interfaces

Prerequisites: none. Wave 1.
Owns: `finalize/forms-declaration.md`, `test/offer-forms/`. No other file (not the gate, not deploy-core).
Consumes: nothing. Produces: key-semantics docs/fixtures consistent with G1's gate (semantics spelled out identically in both briefs; no file coupling).

Binding semantics (shared with G1): `form_entries` entries are `forms.yaml` keys (`offer-b-lead`); the rendered artifact carrying a key is the `_redirect` `?form=<key>` value; the intake artifact holds the provider form ID consumed at page assembly.

## 5. Do-not, reasons and exceptions

- Do not touch the gate, deploy-core, or their tests; G1/D1 own them. Reason: independent picks. Exception: none.
- Do not change merge behavior, `key_env` stamping, or missing-intake halts. Reason: out of finding scope. Exception: none.
- Do not weaken any assertion to fit; fix the model or return a mismatch. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `forms-declaration.md` for criteria 1 and 4: keys wording in 3 spots.
2. `run-fixtures.ts` for criteria 2-3: model writes keys, assertions match; show red (old ID assertions fail against key model or vice versa) then green.
3. Run the offer-forms runner plus section 7 command.

Advisory size: about 2 files and under 10 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
