# Sub-brief U2: skill surface — SKILL.md route, subroutine doc, Playwright spec, record schema

## 1. Goal
Declare the `upgrade` route on `dev-build-emdash` and ship its operator-facing subroutine doc, the freeze-check Playwright spec, and the upgrade-record JSON schema (plan D10, D13, D9 schema).

## 2. Acceptance criteria
1. `SKILL.md` frontmatter `routes:` gains `upgrade: [upgrade]`; `inputs.optional` gains `target_version`? No — `target_version` is required on the subroutine manifest only; SKILL.md optional inputs gain `window_minutes` (integer, default 120), `canary` (boolean, default false), `registry_path` (path, default `.spec/shared/infrastructure/deploy-accounts.yaml`). Keep existing inputs untouched.
2. `SKILL.md` Subroutines table gains one `upgrade` row; Routes table gains one `upgrade` row pointing at `subroutines/upgrade.md`.
3. `subroutines/upgrade.md` exists with frontmatter `name: upgrade`, `parent_skill: dev-build-emdash`, `version`, `description`, required inputs `project_path`, `workspace`, `project`, `deploy_config_path`, `target_version`; optional `window_minutes`, `canary`, `registry_path`; output `upgrade_path`. Body gives the four Bash invocations on `scripts/run-upgrade.ts` (`run` in background, `decide`, `record-db-restore`, `unfreeze`), the evidence dir convention, the halt/secrecy rules — matching `subroutines/launch/gate-close-recovery.md` shape.
4. `scripts/freeze-check.spec.ts` is a Playwright spec that: loads `/` anonymously and fails on any response status >= 400 or any redirect to `*.cloudflareaccess.com`; fails on any `<img>` with `naturalWidth` 0; fails unless anonymous `GET /_emdash/admin` lands on a `*.cloudflareaccess.com` redirect. Trace on, video off. It takes the base URL from env `FREEZE_CHECK_BASE_URL` (or `--` arg, pick env for simplicity) and writes its trace path so the caller can record it.
5. `data/upgrade-record.schema.json` validates the record: `awaiting` enum `"bump"|"push"|null`, `decisions` object, `canary` boolean, `status`, required `target_version`, `worker`, `started_at`, `record_version`. Use L5's `data/access-gate-record.schema.json` and `admin-emdash-fleet/data/*.schema.json` for style.
6. `.claude/skills/dev-build-emdash/kit/quickref.md`: add `upgrade` only if it enumerates routes; otherwise leave it.

## 3. Read-first list
- `.claude/skills/dev-build-emdash/SKILL.md` (frontmatter routes + inputs + tables)
- `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md` and `launch/launch.md` (subroutine doc shape)
- `.claude/skills/dev-cf-workers-deploy/data/access-gate-record.schema.json` (schema style)
- `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts` and `acceptance-labels.playwright.ts` (Playwright conventions in this skill)
- `.claude/skills/_shared/scripts/inject-context.ts` lines 120-155 (routes contract — undeclared route fails)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owns: `SKILL.md`, `subroutines/upgrade.md`, `scripts/freeze-check.spec.ts`, `data/upgrade-record.schema.json`, possibly `kit/quickref.md` (one line). No shared test resource. Nothing must land first.
The spec must import `@playwright/test` (root package.json already has `@playwright/test` 1.63.0 as devDependency; the client repo side is run-upgrade.ts's job, not yours).
`GateRecord`/upgrade record interplay: schema is a plain JSON Schema draft matching the other `data/*.schema.json` files (no `$schema`/`$id` issues — check how access-gate-record.schema.json handles it).

## 5. Do-not
- Do not touch `scripts/` TypeScript other than the new spec. Reason: U4 owns run-upgrade.ts.
- Do not add `target_version` to SKILL.md required inputs — routes carry subroutine-scoped inputs; SKILL.md keeps shared ones. Reason: inject-context resolves subroutine manifests; see learnings (routed subroutine manifest replacement). Exception: if you find SKILL.md `inputs` is the only place read for routes, return a mismatch with the evidence.
- Do not invent schema fields contradicting the design record sections (freeze, scheduled, recovery-point, bump, push, go/no-go, unfreeze, bookmarks).
- Return a mismatch with evidence rather than expanding scope. Exception: revised brief from A.

## 6. Ordered steps
1. Write `data/upgrade-record.schema.json` (~2 turns).
2. Write `scripts/freeze-check.spec.ts` (~3 turns).
3. Write `subroutines/upgrade.md` (~2 turns).
4. Edit `SKILL.md` routes/inputs/tables (~2 turns); check `kit/quickref.md`.
5. Verify `bun .claude/skills/_shared/scripts/inject-context.ts dev-build-emdash /dev/null upgrade` does not fail on route declaration (it may fail later on handoff parsing — route-declaration check is what matters: error must not be "route upgrade not declared").

## 7. Commands
`: "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab`.

## 8. Done-when
Route declared, files exist, spec imports cleanly (`bun -e 'await import(".claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts")'` may need playwright deps — if root node_modules absent, at minimum `bun build --no-bundle` parses it), checks pass, commit landed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
