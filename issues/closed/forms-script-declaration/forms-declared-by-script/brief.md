# Brief: forms-declared-by-script

## What

Port lock #769 D1 and D3 from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) commit f772a0b07 into framework, under `.claude/skills/dev-build-astro/`:

- New `scripts/declare-forms.ts`, the only writer of `deliverables/development/forms/forms.yaml`: one `forms-config-v1` entry per distinct route of each `form-keys.yaml` row (`/x` and `/x/` are one route), `name` from the Formspark receipt; offer rows get `key_env` from `formsKeyEnvFor` and `thank_you_path: /<slug>/thank-you`, site rows neither; a run replaces its scope's entries plus every entry whose `form_key` it declares; `--offer-slug` sets that offer's `form_entries` in `offers.yaml`; all checks before the first write, every write atomic.
- `subroutines/finalize/forms-declaration.md` runs the script; its `form_entries_log` input is removed.
- `subroutines/finalize/page-assembly-finalize.md` Step 6 emits one `form_entries` item per distinct `form_key` and lists no routes; it still feeds `generate-status-pages.mjs --forms` and the finalize CSP pre-check.
- `subroutines/prep/forms-provision.md` says `routes` is the source of every per-route forms.yaml entry and that offer forms also record every reserved `/<slug>/v/<variant>` route.
- `.claude/skills/dev-build-astro/SKILL.md` subroutine index row for forms-declaration, as Buffalo rewrote it (slots/leaf-review-D.md LR1), and the finalize `outputs.form_entries` description, which still says forms-declaration consumes the log (slots/leaf-review-B.md F1).
- The writer cases of Buffalo's `test/forms-declaration/` suite. The gate self-test case and the landing case belong to `form-declarations-gate`.

Observable outcome: forms.yaml holds exactly one entry per declared route and changes only through the script.

## Why

#769: agents transcribed the per-route list into forms.yaml by hand, and a shortened list shipped (Buffalo: one entry for 117 rendered forms). Nothing on main writes the file from its sources.

## Done-criteria

1. #769 Done when, clause 1 ("forms.yaml on every website and landing build is written only by a script from form-keys.yaml plus the receipt"): `declare-forms.ts` writes one entry per distinct route of each row, merges `/x` and `/x/`, takes `name` from the receipt, gives offer rows `key_env` and `thank_you_path: /<slug>/thank-you` and site rows neither, and `forms-declaration.md` runs it with no `form_entries_log` input. Proof: `npm run -s test:sb-forms-declaration`.
2. A receipt entry that is not `protection: ready`, lacks the row's `form_id` or `owner`, or lacks `workspace_id` fails `RECEIPT_ENTRY_NOT_READY`; an unreserved `--offer-slug` fails `OFFER_NOT_RESERVED`; in both cases forms.yaml and offers.yaml are byte-identical after the run. Proof: same command.
3. A rerun with one form removed or renamed leaves no entry for it, and entries owned by another offer parse equal before and after (reserialization may change their quoting; slots/leaf-review-B.md F1); a fresh workspace with `forms: []` in form-keys.yaml gets `forms: []` (slots/contracts-rebuttal-B.md F1). Proof: same command.
4. Finalize Step 6 and forms-provision say what lock D3 says. Proof: the reviewing seat reads both sections against D3.
