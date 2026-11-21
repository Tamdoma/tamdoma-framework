# Implementation report: form-declarations-gate (slot A, implement)

## Scope

Serial-solo run per plan D10 (every wave holds one unit). Ports lock #769 D2 from Buffalo `f772a0b07` with the dated corrections in contracts pick 5 / rebuttal-B F9.

## Changed files

- `.claude/skills/dev-build-astro/scripts/verify-form-declarations.js` (new) — Buffalo port, byte-identical except two corrections: `yaml.load` wrapped so a syntax error returns `FORMS_YAML_INVALID:<path>` as a finding, and `doc.forms` rows are guarded so a null/non-object row returns `FORMS_YAML_INVALID` instead of throwing `TypeError`.
- `.claude/skills/dev-build-astro/verification-gates.json` — `form-declarations` row between `analytics-id-presence` and `schema-conformance`: routes `["build-verify"]`, blocking, args `["${project_path}", "--forms-path", "${forms_path}", "--dist-root", "${dist_root}"]`, `timeout_ms: 15000`, `"artifacts": []`.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — `forms_path` moved from optional to required, description "bound by the form-declarations gate and the pre-build CSP policy compile".
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — gate bullet in Content Safety (all seven findings + producers `finalize/forms-declaration` and `prep/forms-provision`), checklist row, `form-declarations` added to the co-equal built-output gates line, two Failure Recovery rows (one for `FORM_UNDECLARED`/`DECLARED_NOT_RENDERED`/`ROUTE_NOT_BUILT` naming declare-forms/provision, one for `DUPLICATE_ENTRY`/`NOT_POST`/`ACTION_UNWIRED`/`YAML_INVALID`).
- Tests (committed before product code, `898139467`; correction `59cc4846`): gate cases in `test/forms-declaration/`, live-list route filter + `forms_path` + row case, replay exclusion, `validate-handoff-schema` refusal case.

## Commits on the leaf branch

- `898139467` tests (gate fixtures, refusal, binding proofs) — red before product code.
- `95c10858` gate script + gate row + required input + gate docs.
- `59cc4846` refusal-case correction (`pathsModule` out of scope → `resetWorkspaceCache`; error text carries the input description → `toContain` match; `$schema`/`id` added).

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 (script-written passes, shortened fails FORM_UNDECLARED, seven codes each have a case) | `npm run -s test:sb-forms-declaration` | 2a845184 | 24 pass 0 fail — `check f4-forms-declaration: 0` |
| 2 (syntax error + null row → FORMS_YAML_INVALID, no stack) | same | 95c10858 | in the same run |
| 3 (landing case: reserved variant + --offer-slug + built project) | same | 95c10858 | in the same run |
| 4 (runs once on build-verify only, `artifacts: []`) | `bun test --isolate gate-input-scope gate-route-binding-live-list gate-route-binding-replay` | c666ef6e | 33 pass 0 fail — `check repair-c4-gate-binding: 0` |
| 5 (admission refusal naming forms_path) | `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` | 59cc4846 | 299 pass 0 fail — `check c5-validate-handoff-green: 0` |
| 6 (post-build-gate.md names gate + producers) | doc section | 95c10858 | bullet, checklist row, co-equal line, two recovery rows; for review |

- `akrogon verify` on head `59cc4846e`: green (`check-cheap` log covers `framework:verify:cheap` incl. `test:sb-forms-declaration`, typechecks, scans, lint).
- Initial implementation base `1102819a59` and head `59cc4846e`. The merge repair below records the rebased revisions.

## Red history (plan pass)

- `test-sb-forms-declaration-red` — 4 new gate cases fail `Module not found verify-form-declarations.js`.
- `gate-binding-red` — row case fails `verification-gates.json must carry form-declarations`.
- `validate-handoff-red` — refusal case fails; at that commit the fixture referenced an unimported `pathsModule`, so the observed red was a `ReferenceError`, not a refusal assertion (corrected to `resetWorkspaceCache()` in `59cc4846`; post-review probe `b-admission-optional-probe` confirmed the current case is red against the pre-change optional-`forms_path` contract).
- Temp unguarded stub — syntax case emitted `YAMLException` + stack, null-row emitted `TypeError`, both without `FORMS_YAML_INVALID`; stub deleted.
- `c5-validate-handoff` (first implement run) — `ReferenceError: pathsModule` and bare-text mismatch; fixed in `59cc4846`.

## Grant use

No grants (`grants: []`); no paid or live operations. No `.env` touched; `akrogon status` shows no `Missing:` env.

## Known limitations

- The replay `deferred` exclusion is the dated stopgap; `gate-route-binding-rerecord` removes it and stages the recorder's `forms_path` (2026-11-20 correction — recorder edits deliberately not in this leaf).
- `status-page-obligations` adds one finding to this script later; `post-build-gate.md` wording may also move under `status-page-schema-graph`.
- Lock-declared non-scope: `run-formspark-build-wiring-proof.ts`, `test/offer-forms/run-fixtures.ts`, stale prose in `formspark.md`/`forms-config.md`/`page-assembly.md`, conditional template sections, shared forms.yaml, handover row count — all off route.

## check.fix repair (head `c666ef6ec`)

Review B returned `fix` and handed two findings to A (it repaired F3 itself in `c62fcd6d7`, splitting `FORMS_YAML_INVALID` into its own recovery row — restore a valid forms-config-v1 copy before rerunning the writer, since the writer re-reads the manifest).

- F1 (criterion 3): the landing fixture's `offers.yaml` row lacked the reservation's `routes`, so the reserved-variant scenario was unproved. The case now seeds through the real `reserveOffer()` export (`variants: ['b']` records `/offer-a/v/b` under `routes`) and asserts the emitted declaration's sources equal `['/offer-a', '/offer-a/v/b']` before the gate runs.
- F2 (criterion 4): the route proofs derived expectations from the same `enabled` flag the executor reads, so `enabled: false` passed all cases. Three new cases assert the actual launch log: `scripts/verify-form-declarations.js` launches exactly once on `build-verify` and zero times on `default` or `page-assembly-finalize`. Red evidence: with the row flipped to `enabled: false`, check `probe-gate-disabled: 1` at `implementation/check-probe-gate-disabled-1795218452835-3912303.log` fails exactly the build-verify launch case (19 pass, 1 fail); the row was reverted and is unchanged in the diff.

Repair checks:

- `check repair-c1-forms-declaration: 0` — `npm run -s test:sb-forms-declaration`: **17 pass, 0 fail** at `implementation/check-repair-c1-forms-declaration-1795218443615-3908979.log`.
- `check repair-c4-gate-binding: 0` — planned three-file run: **33 pass, 0 fail** at `implementation/check-repair-c4-gate-binding-1795218448068-3910134.log` (three new launch cases included).
- `check repair-c5-validate-handoff: 0` — `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`: **299 pass, 0 fail** at `implementation/check-repair-c5-validate-handoff-1795218461030-3915385.log`.
- `akrogon verify` green on `c666ef6ec`.

Committed `c666ef6ec` with `Test-Change:` for both test files. Slot B re-checked `ready`.

## check.fix repair 2 — merge verify F4

- Rejected merge run `2ef1ad38-6850-4a90-a372-427c4896db97`, base `32dda558260a05ed4f80fbb6a8676507bc98707d`, head `b786f8f0960f69ab41fab8a6a93e6e3e552e2e04`. `akrogon verify --attempt 893ef577-1685-4ccd-abe4-e82ea5e60b66` ran `bun run framework:verify` and exited 1. The guard reported `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts :: Bun.spawnSync -> --self-test`. The consumer-suite check reported the same guard failure. Log `implementation/check-verify-1795222145677-1044482.log`.
- Repair base `32dda558260a05ed4f80fbb6a8676507bc98707d`, head `2a8451849977a8d15e31baf29e2e390873e16b8f`. The previous proof spawned `verify-form-declarations.js --self-test` from the test file. The replacement drives the normal gate CLI with `<project-path> --forms-path <forms.yaml> --dist-root <dist>` once per fixture. It preserves the eight scenarios, including the passing case and each of the seven finding codes. The test runner command stays `npm run -s test:sb-forms-declaration`.
- On the repaired head, `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` passed all seven cases (`check b-f4-recheck-guard: 0 implementation/check-b-f4-recheck-guard-1795222407617-1637583.log`). `npm run -s test:sb-forms-declaration` passed all 24 cases (`check b-f4-recheck-forms: 0 implementation/check-b-f4-recheck-forms-1795222408177-1637572.log`).
- The deliberate break suppressed `FORM_UNDECLARED` in an isolated copy of the repaired gate. The undeclared fixture failed because the gate exited successfully (`check b-f4-undeclared-break: 1 implementation/check-b-f4-undeclared-break-1795222407618-1637681.log`).
- `akrogon verify` recorded a green leaf receipt `235cec6d-88a0-4d8f-a7bd-0ef8e77ea2ef` for the repaired head. Full merge verification remains pending. The rejected run also printed a `CONNECT cdn.shopify.com` fixture assertion whose cause has yet to be established.

Commit `2a8451849` carries the F4 `Test-Change` trailer.
