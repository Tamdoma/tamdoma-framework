# Review A: frozen-status-read

Base `99543924c`, reviewed head `6ade8815c` (5 branch commits: `e35f0961d` tests, `5d426acbf` trailer cite, `9c5d2a38c` U1, `2256c7d38` U2, `6ade8815c` expectation correction).

## Evidence reviewed

- `check status-fixtures: 0 implementation/check-status-fixtures-1792285547287-4018641.log` — 51 PASS, `FROZEN_0_5_0_NETWORK` + `FROZEN_REMOVED_PERSONA_PARTIAL` green (criterion 1), all `MISSING_*`/`NULL_*` negatives name the dropped field (criterion 2). Run on `9c5d2a38c`; later commits are prose + test-only, inputs unchanged.
- `check shutdown-proof: 0 implementation/check-shutdown-proof-1792285561996-4025610.log` — all steps pass on `6ade8815c`; `status.paths` lines name the resolved config/ledger/site dirs (criterion 3), `status.invalid-config` green (criterion 4).
- `check frozen-admission: 0 implementation/check-frozen-admission-1792285550827-4019310.log` — 4/4 (criterion 5).
- `verify cheap: 0 implementation/check-cheap-1792285598535-4031485.log` — `akrogon verify` green on `6ade8815c`.
- Diff inspected whole: `git diff origin/main...HEAD`.

## Checks against plan/design

- D1/D2: `data/status-read.schema.json` `$ref`s the writer `$id` leaf pointers for exactly the six fields; `additionalProperties: true` on containing objects; `_schema_version` unconstrained; fresh Ajv instance keyed on both stat pairs; ledger validation unchanged. Writer schema untouched. Matches.
- D3: `teardown: string | null` surfaced; `network-state.schema.json` gains it in `required`; `_state_model_version` stays `1.0.0`; ledger `tear_down_state` is optional, so absent→null is valid.
- D4: suppression set `{stage_1_running, cooldown, stage_2_running, stage_2_failed, archived}`; `none`/absent/`aborted` keep lifecycle recommendations. Matches design "abort restores the prior lifecycle".
- D5: `resolveSiteRoot` candidates canonical → ledger `artifact_root` → `<networkRoot>/sites/<id>`, fallback canonical. Order is safe: canonical first preserves current-network behavior; teardown layout only wins when canonical doesn't exist. `artifact_root` is required by the ledger schema so `resolveRepoPathField` gets a string.
- D6/D7: tests committed before product code with `Test-Change` trailers; all four wrappers name `--mode direct` on the status-refresh line; decommission wrappers carry the refresh-failure guidance; runbook names direct mode.
- `errorsText` for read-schema errors uses the module-level `ajv` — same shape/options as before, output identical; not a defect.
- Deviation: header renders `Teardown: <v>` as `<p>`, not `<dt>/<dd>` — plan's test asserts the literal `Teardown: cooldown`, which a dl pair cannot produce; accepted.

## Docs changed by behavior

Status's config validation target changed; `cast-satellite-status-report/SKILL.md` says only "Validate inputs, schemas" — no concrete claim went stale. No AREA.md in the diff. The runbook's frozen paragraph now names direct mode (in the diff, reviewed).

## Findings

None.

## Verdict

ready — `akrogon phase frozen-status-read merge --slot A --verdict ready`
