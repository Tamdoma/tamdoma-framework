# Report 2: setup producer + docs + blueprint seed

## Changed files and reasons

- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts` — `SmokeProjectInput.root_directory` renamed to required `repo_subdirectory: string`; `ProvisionProjectInput` inherits via `Omit`.
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — `writePrepHandoff` emits `repo_subdirectory: project.repo_subdirectory`; no `root_directory` emitted.
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — five fixture fields renamed to `repo_subdirectory: "/"` (:121, :159, :301, :408, :460); smoke_handoff test asserts emitted prep handoff `inputs.repo_subdirectory === "/"`.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — seed prose and YAML now carry `_schema_version: "3.0.0"` and `repo_subdirectory`; artifact-authority note anchors the proof to `project_root`.
- `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md` — added line: both triggers carry `worker.repo_subdirectory` as the Cloudflare root-directory descriptor.
- `.claude/workspaces/website/blueprints/local-business-website.md` — intake question asks for the repo subdirectory of the site (the workspace artifact root); seed block carries `repo_subdirectory: <directory>` and `_schema_version: "3.0.0"`.

## Tests run

- `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — 17 pass, 2 fail. Both failures are `git ENOENT` from `Bun.spawn(["git", ...])` in `repo-provision.ts:82` inside the two provision_handoff tests; identical 2 failures reproduce on the stashed baseline, so they are pre-existing/environmental, not caused by this change.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity` — 13 pass, 0 fail.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run contracts:verify` — `contracts: ok` (pre-existing outputs_written warnings in test-audit-backlink-portfolio only).
- `grep -rn "root_directory" .claude/skills/dev-cf-workers-setup .claude/workspaces/website/blueprints` — no matches (exit 1).

## Known limitations

- `.claude/hooks/tests/validate-handoff-schema.test.ts` still asserts `root_directory` on the dev-cf-workers-deploy prep manifest (e.g. :2203, :2248-2251, :1847, :2521). Since brief-1 renamed the manifest key to `repo_subdirectory`, `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "root_directory"` fails: `deploy prep rejects an empty root_directory descriptor` now validates clean. This file is outside brief-2's six-file scope; flagging to B as a residual rename surface.

## Unverified criteria

- None. All seven acceptance criteria verified; the two setup-core test failures and the hooks-test failure above are outside this brief's file scope and reproduced/attributable as described.
