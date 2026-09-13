# Review A: portal-activation

Base: `4f6ad8e8611f3f114fa1ad00831f7685757ed242`
Reviewed head: `043474729` (`feat(portal-activation): flip portal integration to active after live doctor pass`)

## Diff

Two files, two lines: `integrations/portal/config.yaml` (`status: planned` → `active`) and `integrations/portal/README.md` (status paragraph now states `active` and names `.temp/integrations/portal/doctor-active.json`). Matches plan D3/D4 and the brief change list exactly; no out-of-scope edits, no committed `.env`/`.temp` (both gitignored, `.env` present in worktree root with both portal keys).

## Criteria check

1. Doctor artifact `.temp/integrations/portal/doctor-active.json` exists; `ok: true`, all five steps `ok: true`, clientId `launch-smoke-20260715`, partnerId `tamdoma`. Pass.
2. `config.yaml` contains `status: active`, no other field changes (diff confirms). Pass.
3. Reran: `bun run integrations:verify` → `integrations: ok`; `bun run validators:verify-secret-env-index` → ok; `bun run test:integrations` → exit 1 with the single `lens-closure-proof` failure. Verified unrelated: the failing assertion is the `handoff-subroutines-removed` envelope rule, which exists at base (`git grep` on `4f6ad8e8` confirms the validator and its test were already present), and the test file never touches portal config. Pass.
4. `list-modules` artifact exists: `{ "ok": true, "modules": [] }` — real payload, empty catalog is a deployed-state fact, not a defect. Pass.
5. README states `active` and names the doctor evidence path verbatim. Pass.

## Checks

- `AKROGON_BASE=4f6ad8e8... bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio subroutines, unrelated).

## AREA.md files

None in the diff.

## Findings

- N1 (nit): Report's known-limitations claims `ponytail.md` "does not exist anywhere in the repo." It exists at `skills/implement-issue/ponytail.md` (the skill folder the brief meant). Report inaccuracy only; no correctness impact.

## Verdict

`ready` — all five criteria verified against live artifacts and reran gates; the only test failure is pre-existing on base and provably unrelated to a two-line config/README flip.

## Merge evidence (slot A)

- Rebased `043474729` onto `origin/main` `7ea1523ee` → new head `b0f134fd6`, clean rebase, no conflicts.
- Refreshed `AKROGON_BASE=7ea1523ee72e1c01cf3346fb73c6fa7ec8c9f1f4`.
- `bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (same pre-existing test-audit-backlink-portfolio warnings).
