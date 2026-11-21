# Seed decision #769: forms-declaration builds forms.yaml from agent-transcribed form_entries, which every finalize and batch log shortened (source: "<route>" for 117 routes)

## Question

Tamdoma/tamdoma-framework#769, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20T21:28:05Z, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; `lastEditedAt` null; `userContentEdits.totalCount` 0, so no body editor and no edit at or after the pull start.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:769){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`. Mirror `issues/seeds/769-forms-declaration-builds-forms-yaml-from.md` matches its INTAKE.md copy.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

The fix below was designed with two consultants (AGY Neon and Claude Code Fable 5.2 high) over two design rounds and one code review, and is the solution. Applied locally on Buffalo Exterminators.

### D1. A script writes forms.yaml

- New `dev-build-astro/scripts/declare-forms.ts` is the only writer of `deliverables/development/forms/forms.yaml`. It builds one `forms-config-v1` entry per distinct route of each `form-keys.yaml` row (`/x` and `/x/` are one route), using the Formspark receipt for `name`.
- Every receipt entry must be `protection: ready`, with the row's `form_id` and `owner` and a `workspace_id`. Otherwise it fails `RECEIPT_ENTRY_NOT_READY`.
- Offer rows (`owner: offer/<slug>`) get `key_env` from `formsKeyEnvFor` and `thank_you_path: /<slug>/thank-you`. Site rows get neither.
- A run replaces every entry owned by its scope (`site`, or `offer/<slug>` with `--offer-slug`) plus every entry whose `form_key` it declares. A removed or renamed form leaves nothing behind, and other offers' entries stay.
- With `--offer-slug` it sets that offer's `form_entries` in `offers.yaml`. An unreserved slug fails `OFFER_NOT_RESERVED`.
- All checks run before the first write, and every write is atomic.
- `finalize/forms-declaration` now runs this script. Its `form_entries_log` input is removed.

### D2. A post-build gate checks forms.yaml against the built pages

- New blocking gate `form-declarations` (`scripts/verify-form-declarations.js`) on route `build-verify` only. forms.yaml does not exist yet at page-assembly-finalize.
- It compares the built pages with forms.yaml in both directions, per (route, action), for Formspark entries only.
- Findings:
  - `FORM_ROUTE_NOT_BUILT`, `FORM_DECLARED_NOT_RENDERED`, `FORM_UNDECLARED`, `FORM_NOT_POST`
  - `FORM_DUPLICATE_ENTRY`
  - `FORM_ACTION_UNWIRED` (a leaked deferred `action="formspark"` marker)
  - `FORMS_YAML_INVALID`
- `forms_path` is now a required input of `phases/build-verify`. Every blueprint with build-verify already binds it.
- The existing `form-integration` validation runs only in the landing-pages blueprint. Website builds had no form-declaration check at all.

### D3. Agents no longer transcribe the per-route list

- `finalize/page-assembly-finalize` Step 6 emits one `form_entries` item per distinct `form_key` and lists no routes. It still feeds `generate-status-pages.mjs --forms` and the finalize CSP pre-check.
- `prep/forms-provision` now says `routes` is the source of every per-route forms.yaml entry, and that offer forms also record every reserved `/<slug>/v/<variant>` route.

### Verification

- `hooks:verify` passes (5501 pass, 0 fail). `test:sb-forms-declaration` passes 9/9, including the gate self-test. `test:sb-offer-forms` passes.
- On this site, the script wrote 117 entries and the gate reports "ok (117 entries, 117 rendered forms)".
- A forms.yaml holding the old shortened entry fails with 117 `FORM_UNDECLARED` and 1 `FORM_ROUTE_NOT_BUILT`.
- Gate tests changed:
  - `gate-route-binding-live-list` now expects the enabled gate set per route.
  - `gate-route-binding-replay` excludes the new gate, because the recording predates it.

Not in scope:
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` still passes `form_entries_log` and patches the old sentences (around lines 1254, 1952-1990, 2089). It is a paid live-model proof outside hooks:verify and needs re-recording.
- `test/offer-forms/run-fixtures.ts` still re-implements the old merge.
- Stale prose: `_shared/subroutines/forms/formspark.md:125-130`, `_shared/schemas/forms-config.md:17-19,93-96` and `page-assembly.md:205` still say per-page entries are collected and merged into forms.yaml.
- Known gate limits, not seen on this site:
  - A template form section marked `conditional: true` and skipped on a member would fail `FORM_DECLARED_NOT_RENDERED`, because forms-provision records every `pages[]` route.
  - Two projects sharing one workspace forms.yaml would fail `FORM_ROUTE_NOT_BUILT` on each other's entries.
- Handover inventory still emits one row per entry, so this site gets 117 rows for one form.

Done when: forms.yaml on every website and landing build is written only by a script from form-keys.yaml plus the receipt, and a build whose rendered Formspark forms differ from forms.yaml fails before deploy.

seed decision from Tamdoma/tamdoma-framework#769, taken at import on 2026-11-20, not asked, decided by ivanjuras
