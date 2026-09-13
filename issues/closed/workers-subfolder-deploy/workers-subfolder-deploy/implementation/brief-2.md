# Brief 2: setup producer + docs + blueprint seed

## 1. Goal

Rename `root_directory` → `repo_subdirectory` in the `dev-cf-workers-setup` prep-handoff producer, and update the deploy.yaml seed surfaces (quickref, blueprint) plus builds-wiring doc. Plan D6–D8.

## 2. Acceptance criteria

1. `dev-cf-workers-setup/scripts/libraries/setup-contracts.ts`: `SmokeProjectInput.root_directory` → `repo_subdirectory: string` (required — the generated handoff must carry the field explicitly).
2. `dev-cf-workers-setup/scripts/setup-core.ts` `writePrepHandoff` emits `repo_subdirectory: project.repo_subdirectory` and no `root_directory`.
3. `dev-cf-workers-setup/test/setup-core.test.ts`: the five `root_directory: "/"` fixture fields (:121, :159, :301, :408, :460) become `repo_subdirectory: "/"`; the smoke_handoff test (:541-555) also asserts the emitted prep handoff carries `inputs.repo_subdirectory === "/"`.
4. `dev-cf-workers-deploy/kit/quickref.md`: seed block carries `repo_subdirectory` (drop `root_directory`) and `_schema_version: "3.0.0"` in both the prose (:29) and the YAML (:32); the artifact-authority note (:105) says the proof anchors to `project_root`.
5. `dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md`: one line noting both triggers carry `worker.repo_subdirectory` as the Cloudflare root-directory descriptor.
6. `.claude/workspaces/website/blueprints/local-business-website.md`: seed block (:927-945) carries `repo_subdirectory: <directory>` and `_schema_version: "3.0.0"`; the intake question (:917) asks for the repo subdirectory of the site (the workspace artifact root) instead of "root directory for Workers Builds".
7. No other blueprint or skill doc touched.

## 3. Read-first

- `implementation/brief.md` and `../plan.md`.
- `dev-cf-workers-setup/scripts/setup-core.ts` (:560-595), `scripts/libraries/setup-contracts.ts` (:51-80), `test/setup-core.test.ts` (:100-170, :280-470, :541-575).
- `dev-cf-workers-deploy/kit/quickref.md` (:29-50, :105), `subroutines/connectors/builds-wiring.md`.
- `.claude/workspaces/website/blueprints/local-business-website.md` (:907-950).
- `.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files: `setup-contracts.ts`, `setup-core.ts`, `setup-core.test.ts`, `kit/quickref.md`, `builds-wiring.md`, `local-business-website.md`.

`SmokeProjectInput` field rename is the only interface change; `ProvisionProjectInput` inherits it via `Omit<SmokeProjectInput, ...>`.

## 5. Do-not, reasons and exceptions

- Do not touch `deploy-core.ts`, schemas, or the deploy SKILL.md — brief-1 owns them; the deploy side already landed.
- Do not add `repo_subdirectory` to setup's SKILL.md input manifest — setup handoff inputs are not manifest-declared today; keep the existing pattern.
- Do not reword blueprint prose beyond the seed field and the one intake question — minimal diff.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Restated: only the six files above; conflicts come back to B as mismatches.

## 6. Ordered steps

1. `setup-contracts.ts` + `setup-core.ts` rename.
2. `setup-core.test.ts` fixture renames + emitted-field assertion; run `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` to green.
3. `quickref.md`, `builds-wiring.md`, `local-business-website.md` edits.
4. Changed-tests gate.

Advisory size: 6 files, under 25 turns.

## 7. Commands

Changed-tests gate: `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Targeted evidence: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`

## 8. Done-when, evidence and report

All criteria green with pasted output; `grep -rn "root_directory" .claude/skills/dev-cf-workers-setup .claude/workspaces/website/blueprints` returns nothing.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
