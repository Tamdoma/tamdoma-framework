# Brief 1: pitch workers.dev tests (red)

## 1. Goal

Add the three plan D5 offline tests to `deploy-core.test.ts` proving the pitch workers.dev behavior. This brief lands first so the code brief verifies green against real failing tests. Plan: `pitch-workers-dev` D5; design reuses the existing offline Cloudflare harness, no auth faked.

## 2. Numbered acceptance criteria

- AC1: A pitch with `target_host` `<worker>.<account>.workers.dev` whose first label equals `target_project_name` deploys offline and the written `pitch_root/deploy/wrangler.jsonc` parses to `workers_dev: true` with `routes: []`. Fails before the code fix (red).
- AC2: A pitch with a custom-domain `target_host` (for example `reports.example.test`) writes `workers_dev: false` with `routes: [{pattern: <host>, custom_domain: true}]`. Passes before and after the fix; locks today's config.
- AC3: A pitch workers.dev host whose first label differs from `target_project_name` rejects with `INVALID_HANDOFF` and no `wrangler.jsonc` is written. Fails before the fix (today it deploys instead).
- AC4: Every pre-existing test in the file still passes and the section 7 command is green.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` lines 1-60 (harness: dns mock, env vars `CF_TEST_ACCOUNT_ID`/`CF_TEST_API_TOKEN`, fetch stub, `PATH` shim) and 108-145 (pitch success shape to copy: pitchRoot with `index.html` carrying noindex meta plus `_headers` with `X-Robots-Tag`, pitch handoff JSON, `runPerPitchDeploy`).
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` lines 698-716 only (`runPerPitchDeploy` flow, config path `pitch_root/deploy/wrangler.jsonc`).
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` `WorkersStaticAssetsConfig` type only (field names `workers_dev`, `routes[].pattern`, `routes[].custom_domain`).
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns only: `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (append three tests, no other file).
- Landed prerequisites: none. This is wave 1.
- Needed signatures (copy, do not re-derive): `runPerPitchDeploy(handoffPath: string): Promise<PitchDeployLog>`; pitch handoff inputs `{deploy_mode: "pitch", pitch_id, pitch_root, pitch_deploy_mode: "subdomain", target_project_name, hosting_account_label: "pool-a", cf_account_id_env: "CF_TEST_ACCOUNT_ID", cf_api_token_env: "CF_TEST_API_TOKEN", target_host}` with `outputs.log_path` under pitchRoot; `wrangler.jsonc` shape `{workers_dev: boolean, routes: Array<{pattern: string, custom_domain: boolean}>}`.
- Consumed output: none. Downstream code brief consumes these tests for its green run.

## 5. Do-not, reasons and exceptions

- Do not edit `deploy-core.ts` or any non-test file: the code brief owns the fix, and editing it here destroys the red evidence. Exception: none.
- Do not add test helpers, fixtures, or refactor existing tests: copy the pitch-success block inline three times with distinct hosts. Reason: smallest diff, matches file precedent. Exception: none.
- Do not use `as unknown` casts against contract types for new assertions: parse `wrangler.jsonc` into a locally declared structural type. Reason: casts silence required-field drift. Exception: none.
- Do not weaken AC1 or AC3 to pass without the fix: red is the deliverable. Reason: fail-first proof for a bug. Exception: none.
- Do not change scope or any interface on conflict: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.
- Restated: no production edits, no new helpers, no contract casts, no weakened assertions, mismatches return to B; only a revised brief authorizes deviation.

## 6. Ordered steps

1. Read the section 3 paths. Derive the three test bodies from AC1-AC3 before running anything (file AC1, AC2, AC3).
2. Append the three tests to the test file, each building its own pitchRoot plus handoff, setting `process.env.PATH` to the fixture binDir, calling `runPerPitchDeploy`, and asserting on the written `wrangler.jsonc` (AC1, AC2) or on rejection plus `existsSync(configPath) === false` (AC3). Suggested hosts: AC1 `target_project_name: "tamdoma-wd-pitch"`, `target_host: "tamdoma-wd-pitch.acme.workers.dev"`; AC2 `target_host: "reports-wd.example.test"`; AC3 `target_project_name: "tamdoma-wd-pitch"`, `target_host: "other-name.acme.workers.dev"`.
3. Run `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` with a name filter for the three new tests; confirm AC1 and AC3 fail (red) and AC2 passes, and paste the failure lines as evidence.
4. Run the full file unfiltered; confirm AC4 (all pre-existing tests pass).
5. Install dependencies in the worktree if needed, then run the section 7 command.
6. Commit only the test file.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. This is the only suite command; the targeted file runs in steps 3-4 are evidence runs, not substitutes.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with red evidence for AC1/AC3, the section 7 command is green, and only the test file is committed. Paste the red failure lines, the full-file result, and the section 7 result. No end-to-end artifact applies beyond the test file itself.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
