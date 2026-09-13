# Implementation brief: portal-activation

Worktree (edit code here only): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/portal-activation`

## 1. Goal

Flip the portal integration to `status: active` per plan.md D1–D6: capture passing doctor output as the evidence artifact, flip `integrations/portal/config.yaml`, update the README status note, prove the three verify commands pass with the active status, and record one live `list-modules` read as the second artifact.

## 2. Acceptance criteria

1. `bun run integration portal doctor` exits 0 with every step `ok: true` (config, env, schema, client-session with a `clientId`, partner-session with a `partnerId`); its JSON output is saved to `.temp/integrations/portal/doctor-active.json`.
2. `integrations/portal/config.yaml` contains `status: active` and no other field changes.
3. `bun run integrations:verify`, `bun run validators:verify-secret-env-index`, and `bun run test:integrations` all exit 0 with the active status in place.
4. `bun run integration portal list-modules` (no `--expected-refs`) exits 0 with a real `modules` payload; its JSON output is saved to `.temp/integrations/portal/list-modules.json`.
5. `integrations/portal/README.md` states the integration is `active` and names the doctor evidence artifact path.

## 3. Read-first

- `issues/open/portal-integration-bridge/portal-activation/plan.md` in the registered checkout (authoritative; the worktree does not contain it — read `/home/ivan/Work/infra/tamdoma/framework/issues/open/portal-integration-bridge/portal-activation/plan.md`)
- `integrations/portal/config.yaml`, `integrations/portal/README.md` (the two edited files)
- `integrations/portal/commands/doctor.ts`, `integrations/portal/commands/list-modules.ts` (what the live runs assert)
- `integrations/_runner.ts`, `integrations/_internal/profiles.ts` (artifact dir, `env_file` resolution)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `integrations/portal/config.yaml` — change `status: planned` to `status: active`. Nothing else.
- `integrations/portal/README.md` — replace the `Status is planned…` paragraph (line 5) with an `active` statement naming `.temp/integrations/portal/doctor-active.json` as the evidence artifact. Nothing else.
- `.temp/integrations/portal/doctor-active.json` — doctor's stdout JSON (gitignored evidence artifact).
- `.temp/integrations/portal/list-modules.json` — list-modules' stdout JSON (gitignored evidence artifact).
- `.env` — already copied into the worktree root by B with both portal keys present; do not touch it.

No code interfaces change; this leaf invokes existing commands only.

## 5. Do-not, reasons and exceptions

- No changes to any command file, `shared.ts`, `index.ts`, `_internal/`, or `_runner.ts` — design exclusion; the leaf owns only the config status field, the README note, and the artifacts. Exception: none; a genuine need returns a mismatch.
- No edits to `.env`, `.env.example`, or the env-index verifier — the collectors already include `planned` configs, so the flip needs no index change. Exception: none.
- No `--expected-refs` on list-modules — criterion 4 specifies the bare read. Exception: none.
- No committing `.temp/` or `.env` — both are gitignored; the report records artifact paths. Exception: none.
- If doctor or list-modules fails live, stop and return a mismatch naming the failing step — no fixture substitute is accepted as evidence. Exception: none; this is the design's termination rule.

Reasons restated: the leaf's owned surface is exactly config status + README note + artifacts; everything else is excluded by design, and live failure ends the attempt rather than being patched around.

## 6. Ordered steps

1. `bun run integration portal doctor | tee .temp/integrations/portal/doctor-active.json` — confirm exit 0 and all steps ok (criterion 1). Already observed passing once; this run produces the artifact.
2. Edit `integrations/portal/config.yaml`: `status: planned` → `status: active` (criterion 2).
3. Edit `integrations/portal/README.md` status paragraph (criterion 5).
4. Run `bun run integrations:verify`, `bun run validators:verify-secret-env-index`, `bun run test:integrations` — all must exit 0 (criterion 3). If `test:integrations` shows the known pre-existing `lens-closure-proof` failure, verify it reproduces on `AKROGON_BASE` before reporting it as pre-existing.
5. `bun run integration portal list-modules | tee .temp/integrations/portal/list-modules.json` — confirm exit 0 and a `modules` array (criterion 4).

Advisory size: 2 edited files, 2 artifact files, under 15 turns.

## 7. Commands

Changed-tests command: `AKROGON_BASE=4f6ad8e8611f3f114fa1ad00831f7685757ed242 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All five criteria verified with pasted command results; both artifact paths recorded verbatim in the report (named items must appear verbatim, not summarized). The two file edits are trivial one-liners — no test needed beyond the listed commands.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
