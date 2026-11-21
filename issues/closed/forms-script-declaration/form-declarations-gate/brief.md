# Brief: form-declarations-gate

## What

Port lock #769 D2 from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) commit f772a0b07, with the dated corrections in contracts pick 5. Consumes `scripts/declare-forms.ts` from `forms-declared-by-script` (the ported suite spawns both, and the landing case declares with it before running the gate).

- New blocking gate `form-declarations` (`.claude/skills/dev-build-astro/scripts/verify-form-declarations.js`) on route `build-verify` only, comparing built pages with forms.yaml in both directions per (route, action), Formspark entries only, with findings `FORM_ROUTE_NOT_BUILT`, `FORM_DECLARED_NOT_RENDERED`, `FORM_UNDECLARED`, `FORM_NOT_POST`, `FORM_DUPLICATE_ENTRY`, `FORM_ACTION_UNWIRED`, `FORMS_YAML_INVALID`.
- `FORMS_YAML_INVALID` is returned as a finding for a YAML syntax error or a null row, never thrown (correction, slots/contracts-rebuttal-B.md F9).
- Its `verification-gates.json` row is ported by row and carries `"artifacts": []` (gate-input-scope criterion 6).
- `forms_path` becomes a required input of `subroutines/phases/build-verify.md`.
- `subroutines/phases/post-build-gate.md` names `form-declarations` and the producers its findings point to, like the other gates (slots/map-D.md R1).
- `.claude/hooks/tests/gate-route-binding-live-list.test.ts` takes only the route filter and `forms_path`, keeping main's `subroutines` symlink; `.claude/hooks/tests/gate-route-binding-replay.test.ts` excludes the new gate as Buffalo did, until `gate-route-binding-rerecord` removes the exclusion.
- A landing case: a reserved variant and an offer-bound declaration (`declare-forms.ts --offer-slug`) checked against the built project.

Observable outcome: a build whose rendered Formspark forms differ from forms.yaml fails build-verify.

## Why

#769: website builds had no form-declaration check at all; `form-integration` runs only in the landing blueprint, so a shortened forms.yaml shipped.

## Done-criteria

1. #769 Done when, clause 2 ("a build whose rendered Formspark forms differ from forms.yaml fails before deploy"): on the same built project, the gate passes a script-written forms.yaml and fails one holding a shortened entry with `FORM_UNDECLARED` per missing route; each of the seven finding codes has one case that produces it. Proof: `npm run -s test:sb-forms-declaration`.
2. A forms.yaml with a YAML syntax error, and one with a null row, each produce a `FORMS_YAML_INVALID` finding and a non-zero exit with no thrown stack. Proof: same command.
3. The landing case passes: reserved variant, offer-bound declaration, gate against the built project. Proof: same command.
4. `form-declarations` runs once, on build-verify only, and its row has `"artifacts": []`. Proof: `bun test --isolate ./.claude/hooks/tests/gate-input-scope.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts`.
5. A build-verify handoff otherwise valid but without `forms_path` is refused at admission naming `forms_path` (slots/leaf-review-B.md F2, slots/leaf-review-D.md LR2). Proof: one refusal case in `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`.
6. `post-build-gate.md` names the gate and its producers. Proof: the reviewing seat reads the section.
