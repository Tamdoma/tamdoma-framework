# emdash-upgrade-route — implement report (slot A)

## Base and head

- Base: `f8668fbccf057d8eedbd9147899ced04150b92ab`
- Head: `76b3d6a26` on branch `emdash-upgrade-route`, 6 commits.

## Changed files and reasons

- `.claude/skills/dev-build-emdash/scripts/libraries/upgrade-plan.ts` — pure library: freeze plan, due-window check, exact-pair assertion, decision state, record types.
- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` — `run` / `decide` / `record-db-restore` / `unfreeze` runner.
- `.claude/skills/dev-build-emdash/SKILL.md`, `subroutines/upgrade.md`, `data/freeze-check.spec.ts`, `data/upgrade-record.schema.json` — route declaration, subroutine doc, spec, schema. `registry_path` sits in `required` because launch subroutines need it; `upgrade` is a flat subroutine file (like `convert`/`import`) so it appears in Routes, not the catalog table.
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` + `test/fixtures/upgrade/*` — 23 unit tests covering every criterion-1 bullet.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — prove-gate fix (below).
- `package.json` — typecheck file list + `test:emdash-upgrade` script.

## Live fixes found during verification (real bugs, all committed)

1. `access-gate.ts` `proveGate` stopped at the first attempt for non-`gated` expectations; Access bypass apps need propagation time. Now retries all expectations within the prove budget. Commit `6c4e209e3`. Proof: `access-gate.test.ts` 31 pass.
2. `backup-store.objectExists` detects missing keys via a thrown `DeployHalt`, but `run-upgrade`'s spawn wrapper converted throws into `{exit_code:1}` results, so every `sites/` key read as existing → `BACKUP_KEY_EXISTS` on every run. New `deps.rawRunner` / `getRawRunner` for the throwing path. Commit `8c163156e`.
3. `git push` does not move `refs/remotes/origin/main`; `backup-site` infers `deployed_commit` from local history, so the post-push backup recorded the pre-bump tip and the go sequence halted `UPGRADE_DRILL_COMMIT_MISMATCH`. `goSequence` now records an `update_remote_ref` step that pins the tracking ref to the verified pushed commit. Commit `8c163156e`.
4. `emdash migrate --status/--check` prints human banner lines before the JSON and returns `pending`/`unknownApplied` as name arrays; `parseJsonSafe` failed on the whole blob and `num()` rejected arrays, so `migrate_check` recorded `ok:false` on a clean check. `runMigrate` now scans lines for the JSON object and counts array lengths. Commit `76b3d6a26`.

## Checks run

- `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` — 23 pass, 0 fail (seconds).
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` — 31 pass.
- `bun run skills:typecheck` — clean.
- `bun run hooks:selftest` — 2059 pass, 0 fail (minutes).
- `bun run hooks:parity` — 17 pass; `bun run contracts:verify` — ok (2 pre-existing warnings on `test-audit-backlink-portfolio`, untouched by this diff).
- `bun run hooks:verify` — green end-to-end.

## Live acceptance (TAMDOMA account)

Fixture chain ran twice (v1 tore down after two surfacing bugs; v2 rerun clean): `run-prep` → `run-bring-up` (emdash runtime) → `launch-core --preflight` → `--launch` (claim, import, gateClose) → `run-go-live` on `emdash-upgrade-v{1,2}.tamdoma.ai`. Evidence under `.temp/emdash-upgrade/evidence/` (`workers-*.json`, `launch.json`, `upgrade/*.log`).

### Criterion 4 — rollback run first

Record `upgrade-1.1.0-2026-10-02T20-55-49-916Z.json`: `status:"rolled_back"`, decisions bump `go` / push `no-go`. `rollback.reverted_commit` `b425d263`, `revert_head` `8c0a535`; rollback push built successfully (`build_uuid 2ccdb705`, status success); all smokes green (liveness, sitemap, admin_redirect, manifest, freeze_check); freeze closed (`unfreeze.closed_at` 21:02). Remote head returned to the revert commit; `GET /workers/deployments` shows a new active version (`50569ab3`) replacing the upgraded one.

### Criterion 2 — canary run

Record `upgrade-1.1.0-2026-10-02T21-10-56-713Z.json`: `status:"success"`, `closed:true`, `canary:true`, go at both checkpoints. freeze-check trace at `freeze-check-post/freeze-check-trace.zip`; service-token admin request 302 → `/_emdash/admin/login`; `migrate --check` exit 0, `pending:0`, `unknownApplied:0`; all smokes green; post-upgrade backup `run_id 20261002T211516Z` with manifest `deployed_commit` `4ee921e` = bump commit; closeGate proven (unfreeze `closed_at`, login 302/200); L11 restore drill passed (`restore-drill-20261002T211546Z.json`). Bucket mirrors: `_runner/upgrades/1.1.0/canary.json` (status success) and per-worker mirror written; recovery point `sites/emdash-upgrade-v2/upgrade-2026-10-02T20-56-30-099Z/d1.sql` read back 200.

### Criterion 3 — scheduled-due negative

Record `upgrade-1.1.0-2026-10-02T21-20-44-109Z.json`: `status:"halted"`, `canary:false`, `scheduled:{due:1}`, error `UPGRADE_SCHEDULED_DUE`, freeze left recorded open (`unfreeze:null`). `unfreeze` then closed it (`closed=true`, login 302/200). Mirrored to `_runner/upgrades/1.1.0/emdash-upgrade-v2.json`.

### Criterion 5 — cleanup

Worker, custom domain, builds trigger, D1, KV, media R2 bucket (emptied then deleted), and GitHub repo `Tamdoma/emdash-upgrade-v2` all return 404; site responds 530. Same for the earlier v1 fixture.

## Known limitations

- The Access freeze leaves admin on Access until `unfreeze` runs; runs that halt mid-flight keep the gate open until `unfreeze` or `gate-close-recovery` — by design, and `unfreeze` is exercised live.
- `record.closed` stays `false` on aborted/halted records; it is set only by `finalizeRun` on success.
- `emdash migrate` fails to evaluate `.cjs` helper files in astro config projects ("require is not defined" through its module loader); the fixture converted them to `.mjs`. Client repos using `.cjs` astro helpers will see `migrate_status`/`migrate_check` record `ok:false` — recorded but non-halting.
- Workers Builds trigger create returned 409 "already exists" on one rerun while `GET` returned 404 — an API-side quirk; resolved by a delete then re-create.

## Commands (wall time)

- Fixture bring-up + launch + go-live: ~30 min each fixture run.
- Upgrade `run` end-to-end: ~10–15 min per run (build poll dominates).
- `bun run hooks:verify`: ~2 min; `bun run hooks:selftest`: ~90 s.
