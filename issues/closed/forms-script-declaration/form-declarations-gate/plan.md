# Plan: form-declarations-gate (slot A, plan.synthesis)

## Decisions

- D1: Port Buffalo `f772a0b07:.claude/skills/dev-build-astro/scripts/verify-form-declarations.js` as-is except two dated corrections from contracts pick 5 / rebuttal-B F9: `yaml.load` is wrapped so a YAML syntax error returns `FORMS_YAML_INVALID:<path>` instead of throwing, and each `doc.forms` row is null-guarded so a null row also returns `FORMS_YAML_INVALID` instead of `TypeError`. Everything else (finding codes, `<CODE>:<route>:<action>` line format, `--self-test`, `FORMS_PATH_MISSING`/`FORMS_YAML_MISSING`, `dist-dir`/`walk-files` helpers, route normalization) stays byte-identical.
- D2: Gate row ported by row into `verification-gates.json` between `analytics-id-presence` and `schema-conformance` (Buffalo order) with the dated `"artifacts": []` correction — the gate's `${dist_root}` is directory-shaped, so gate-input-scope criterion 6's census requires `artifacts` declared on the row. Routes `["build-verify"]` only, `blocking: true`, `timeout_ms: 15000`, args `[${project_path}, --forms-path, ${forms_path}, --dist-root, ${dist_root}]`, Buffalo description verbatim.
- D3: `subroutines/phases/build-verify.md`: move `forms_path` from `inputs.optional` to `inputs.required`, description "bound by the form-declarations gate and the pre-build CSP policy compile" (Buffalo port). No other manifest change.
- D4: `subroutines/phases/post-build-gate.md` names the gate like the others (map-D R1): one Content Safety bullet describing the gate and its seven findings, one checklist row, and one Failure Recovery row naming `finalize/forms-declaration` (rerun `scripts/declare-forms.ts`) and `prep/forms-provision` (routes in form-keys.yaml) as the producers its findings point to.
- D5: `gate-route-binding-live-list.test.ts` ports only the route filter plus `forms_path: 'forms'` in `runCompletion` inputs — main already keeps the `subroutines` symlink (dated correction from pick 5, so Buffalo's `build-verify.md` copy is dropped). Plus one new binding-row case pinning `routes: ["build-verify"]` and `artifacts: []`.
- D6: `gate-route-binding-replay.test.ts` adds `scripts/verify-form-declarations.js` to `deferred` (Buffalo's exclusion; removed by `gate-route-binding-rerecord`, pick 8). Recorder `forms_path` staging is `gate-route-binding-rerecord`'s job per the 2026-11-20 correction (A took B's owner assignment; leaf-review-B F9/F10, leaf-review-D LR3/LR4) — not this leaf, despite LR3's "put it in form-declarations-gate" which the correction supersedes.
- D7: The admission-refusal case lives in `validate-handoff-schema.test.ts` (brief criterion 5 names that file; leaf-review-B F2 confirmed gate tests bypass admission). Handoff is direct-mode `route: 'build-verify'` with all required inputs bound and only `forms_path` missing; the assert demands the sole `Missing required input:` error names `forms_path`, proving "otherwise valid".
- D8: Gate cases spawn `process.execPath` (Bun), the same interpreter `executeVerificationGates` uses (`spawnSync(process.execPath, ...)`). Buffalo spawned `node` for the self-test; `process.execPath` is the tighter binding and both interpreters are equivalent for this CJS script.
- D9: The landing case runs the real `declare-forms.ts` CLI with `--offer-slug offer-a` against `form-keys.yaml` holding a reserved `/offer-a/v/<variant>` route (the reserved variant), then the gate against a synthetic built project; the shortened-forms.yaml half drops the variant entry and asserts `FORM_UNDECLARED:/offer-a/v/b` — `FORM_ROUTE_NOT_BUILT` does not apply (route is built) and Buffalo covered it in its own fixture.
- D10: Serial-solo: every wave holds exactly one unit, so implement-issue's serial-solo rule applies — A implements the plan itself, no workers.

## Read-first list

- `docs/reference-index.md` (grounding index) → `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`, `lib/walk-files.js`
- `.claude/skills/dev-build-astro/scripts/declare-forms.ts` (merged sibling leaf)
- `.claude/hooks/infrastructure/verification-gates.ts` (binder + `spawnSync(process.execPath)`)
- `.claude/hooks/infrastructure/subroutine-registry.ts` (`resolveReceivingManifest`, first-route-entry rule)
- `.claude/hooks/tests/gate-route-binding-live-list.test.ts`, `gate-route-binding-replay.test.ts`, `gate-input-scope.test.ts`, `gate-input-sources.test.ts`, `validate-handoff-schema.test.ts`
- `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts`
- Buffalo `f772a0b07` hunks (read-only): `git show f772a0b07 -- <path>` for the gate script, gate row, build-verify.md, live-list, replay, test file

## Interfaces

- `bun .claude/skills/dev-build-astro/scripts/verify-form-declarations.js <project-path> --forms-path <forms.yaml> --dist-root <dist>`; findings on stderr as `<CODE>:<route>[:<action>[:…]]`, ok line on stdout, exit 1 on findings, `--self-test` runs the fixture corpus.
- `bun .claude/skills/dev-build-astro/scripts/declare-forms.ts --workspace-root <dir> --form-keys <yaml> --repo-root <dir> --offer-slug <slug>`; prints `{formsPath, entries}` JSON.
- `validateHandoffSchema(handoff, 'dev-build-astro', ctx?)` → `{ valid, errors }`, error `Missing required input: forms_path`.

## File/criterion checklist — serial-solo, one unit

- [x] tests committed red on the leaf branch (commit `898139467`):
  - `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` — self-test case, syntax-error + null-row cases, landing case (C1, C2, C3)
  - `.claude/hooks/tests/gate-route-binding-live-list.test.ts` — route filter, `forms_path` input, binding-row case (C4)
  - `.claude/hooks/tests/gate-route-binding-replay.test.ts` — `deferred` exclusion (C4)
  - `.claude/hooks/tests/validate-handoff-schema.test.ts` — `forms_path` refusal case (C5)
- [ ] `.claude/skills/dev-build-astro/scripts/verify-form-declarations.js` — Buffalo port + D1 corrections (C1, C2, C3)
- [ ] `.claude/skills/dev-build-astro/verification-gates.json` — `form-declarations` row, `artifacts: []` (C4)
- [ ] `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — `forms_path` required (C5)
- [ ] `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — gate bullet, checklist row, recovery row (C6)

Docs affected: `build-verify.md` (required input), `post-build-gate.md` (gate + producers). `.claude/skills/dev-build-astro/SKILL.md` needs no edit — its `finalize/forms-declaration` row already names `scripts/declare-forms.ts` (commit `4131ac59`).

## Done-criterion proofs

| Criterion | Proof command | Evidence |
|---|---|---|
| 1: script-written forms.yaml passes; shortened fails `FORM_UNDECLARED`; seven codes each have one case | `npm run -s test:sb-forms-declaration` | `--self-test` case covers all seven codes + pass; landing case covers pass + `FORM_UNDECLARED`. Seconds. Rerun: suite file or gate script changes. |
| 2: syntax error and null row → `FORMS_YAML_INVALID`, non-zero exit, no thrown stack | same command | Two spawned cases assert status, `FORMS_YAML_INVALID` in stderr, no `\n\s+at ` stack frame and no `Uncaught`/`YAMLException`. Seconds. |
| 3: landing case passes (reserved variant, `--offer-slug`, built project) | same command | Real `declare-forms.ts` CLI → real gate over synthetic dist. Seconds. |
| 4: gate runs once on build-verify only, `artifacts: []` | `bun test --isolate ./.claude/hooks/tests/gate-input-scope.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts` | live-list runs the real binding per route + new row case; replay keeps the recorded list green via the dated exclusion; gate-input-scope c6 census requires `artifacts` on the row. Minutes. |
| 5: build-verify handoff otherwise valid without `forms_path` refused at admission | `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` | One case asserts the sole missing-required error is `forms_path`. Minutes. |
| 6: post-build-gate.md names gate and producers | reviewing seat reads the section | D4's bullet/row/recovery rows. |

## Condition check (decision × criterion conditions)

- `FORMS_YAML_INVALID` never thrown (C2, D1): cases are the two spawn tests. Shown red at planning by a temporary stub (no guards) — syntax case emitted `YAMLException` + stack, null-row case emitted `TypeError: null is not an object`, both failing without `FORMS_YAML_INVALID`. Stub discarded; same temp run also showed self-test and landing cases red on the violating script.
- `form-declarations` on `build-verify` only (C4, D2/D5): the new row case and per-route `enabledScripts(route)` order asserts fail without the row (`gate-binding-red` run: 21 pass, 1 fail).
- `forms_path` required at admission (C5, D3/D7): refusal case fails while `forms_path` is optional (`validate-handoff-red` run: 298 pass, 1 fail).
- Shortened manifest visibility (C1, D9): the landing's shortened half cannot pass while entries are dropped — the gate's `FORM_UNDECLARED` covers it; red shown in the `test-sb-forms-declaration` runs.
- `artifacts: []` on the row (C4, D2): pinned by the new row case; census enforcement in gate-input-scope c6 currently green and stays the regression net.

## Kept command output (run-check)

- `check test-sb-forms-declaration-red: 1` — npm/bun dep error (`node_modules` absent; `bun install` fixed it; superseded).
- `check test-sb-forms-declaration-red2: 1` — 13 pass / 4 fail; all four new gate cases fail with `Module not found "…/verify-form-declarations.js"`. Criterion-red as intended. Log: `implementation/check-test-sb-forms-declaration-red2-1795217692753-3453395.log`.
- `check gate-binding-red: 1` — 21 pass / 1 fail; new row case fails `verification-gates.json must carry form-declarations`. Log: `implementation/check-gate-binding-red-1795217696668-3455430.log`.
- `check gate-input-scope-red: 0` — 8 pass; c6 census green (proves the row's directory args need `artifacts` once the row lands). Log: `implementation/check-gate-input-scope-red-1795217699962-3457578.log`.
- `check validate-handoff-red: 1` — 298 pass / 1 fail; refusal case fails (`Missing required input: forms_path` absent — `forms_path` still optional). Log: `implementation/check-validate-handoff-red-1795217704411-3459324.log`.
- Temp-violation stub run (ad-hoc, not run-check): all four gate cases fail on the unguarded script — `YAMLException`/`TypeError` stacks, no `FORMS_YAML_INVALID`. Output quoted above in Condition check.

## Open limitation / known-red notes

- Replay exclusion is the dated stopgap; `gate-route-binding-rerecord` removes it (pick 8). No proof machinery is new: `npm run -s test:sb-forms-declaration` and the three `bun test` files exist on main.
- `run-formspark-build-wiring-proof.ts`, `test/offer-forms/run-fixtures.ts`, stale prose in `formspark.md`/`forms-config.md`/`page-assembly.md`, conditional template sections and shared forms.yaml stay off route per the lock's Not-in-scope list.
- No credentials required; `akrogon status` shows no `Missing:` env. No paid or live operations — all proof is local synthetic.
- Brief vs design: no conflict; design's owned-surfaces list matches the checklist. `deferred-gates-enable.test.ts` uses a `liveFour` subset file, so it needs no edit. `receiving-contract-draft.test.ts` picks the new required key up via blueprint bindings (all five bind `forms_path`).
