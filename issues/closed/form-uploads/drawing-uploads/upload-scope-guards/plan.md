# Plan: upload-scope-guards

Debate off (`debate: "no"`); synthesized directly from brief and locked design. Blocked-by leaf `upload-deploy-record` is merged into this worktree's base: `readUploadDeclaration` (deploy-core.ts:335), the `uploads` owned region (contracts.ts:PROJECT_DEPLOY_OWNED_REGIONS), the reordered prep reads (:1977-1978) and the `UPLOAD_KIT_MISMATCH`/`UPLOAD_DECLARATION_MISSING` registrations all exist.

## Open-for-the-plan answers

- **D1** — Where join prep reads the bound offer's declaration: the same `readUploadDeclaration(handoff)` used by `runPrep`. `handoff.inputs.workspace` names the joining offer's workspace and `specRootForConfig(handoff.inputs.project_config_path)` resolves its `.spec` root, so `workspaces/<workspace>/deliverables/development/forms/forms.yaml` is the bound offer's forms file by construction. Join reads the declaration only; a hub's recorded `worker.uploads` is legal and is not a scope trigger (scope is declared uploads only on join), though the recorded bucket still lands in the halt context when present.
- **D2** — Halt wording. Two message shapes, one code:
  - `mode: "emdash"` (prep or bring-up): `UPLOAD_SCOPE_UNSUPPORTED: runtime "emdash" does not support upload declarations` (or `a recorded worker.uploads bucket`), plus `launch-preflight may already have set worker.runtime: "emdash" and review.mode: "off" in the project deploy config; undo that locally before rerunning`.
  - `mode: "join"`: `UPLOAD_SCOPE_UNSUPPORTED: offer <offer_slug> declares file upload fields; uploads are only supported on static create deploys`.
  - Context is uniform: `{ mode, offer_slug, bucket_name }` with `null` for absent members.

## Decisions

- **D3** — `UPLOAD_SCOPE_UNSUPPORTED` is added to `HALT_CODES` in `scripts/libraries/halt-codes.ts` and to the `error_code` enum in `data/deploy-error.schema.json`, both placed between `UPLOAD_KIT_MISMATCH` and `UPLOAD_DECLARATION_MISSING` so the trio stays adjacent.
- **D4** — One shared helper `assertUploadScope({ runtime, uploadsDeclared, bucketName, offerSlug })` beside `readUploadDeclaration`. It halts `UPLOAD_SCOPE_UNSUPPORTED` at phase `validation/upload-scope` when `offerSlug !== undefined && uploadsDeclared` (mode `"join"`, checked first so context is deterministic) or `runtime === "emdash" && (uploadsDeclared || bucketName !== null)` (mode `"emdash"`). Join prep gets no stale-record semantics: the hub's `worker.uploads` without an offer declaration is a valid state.
- **D5** — Call sites and ordering:
  - `runPrep` (deploy-core.ts:1977): after `uploadsDeclared` and `preserved` are read, before the `UPLOAD_DECLARATION_MISSING` halt and the `dist_root` → `public/_headers` write. Static path call: `assertUploadScope({ runtime: emdash ? "emdash" : "static", uploadsDeclared, bucketName: preserved.uploads?.bucket_name ?? null, offerSlug: undefined })`. The existing `!emdash` stale-record guard stays as written (D4 supersedes it on the emdash branch — C).
  - `runJoinPrep` (:1651): first statement, before `assertUploadKitWorkingBytes` (join kit check). Args: `uploadsDeclared = await readUploadDeclaration(handoff)`, `runtime: join.config.worker.runtime ?? "static"`, `bucketName: join.config.worker.uploads?.bucket_name ?? null`, `offerSlug`. `joinContextFor`'s `hub-check.json` evidence write precedes this and is diagnostic, not a project-file or wrangler write (standing design).
  - `runEmdashBringUp` (:2561): first statement in the function body. Args: `runtime: "emdash"`, `bucketName: context.config.worker.uploads?.bucket_name ?? null`, `offerSlug: undefined`. `uploadsDeclared: false` — see D6.
- **D6** — Recorded limitation: the bring-up handoff type carries no `workspace` input (contracts.ts:288), so `runEmdashBringUp` cannot locate forms.yaml and the check fires only on a recorded `worker.uploads`. A declaration-only hand-edited emdash config at bring_up is unreachable through the normal flow: prep with a declaration would already have recorded `worker.uploads` (upload-deploy-record) or halted (this leaf). Brief criterion 2 names the recorded-bucket case only.
- **D7** — `kit/quickref.md` gains `UPLOAD_SCOPE_UNSUPPORTED` in the halt-code list beside the other `UPLOAD_*` entries, one line naming the refusal and the launch-preflight local undo.
- **D8** — No changes to `project-deploy.schema.json`, `PROJECT_DEPLOY_OWNED_REGIONS`, kit files, SKILL.md or subroutines. `worker.uploads` already validates on the emdash runtime; the scope check is what refuses it.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `readUploadDeclaration` :335, `projectConfigFromPrep` :386, `projectHasUploads`/`assertUploadKit*` :505-530, `runJoinPrep` :1650, `runPrep` :1956 (read point :1977, `_headers` write :1990-1995), `runEmdashBringUp` :2560, `runBringUp` emdash dispatch :2728.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES` :3, `halt` signature :95.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `PROJECT_DEPLOY_OWNED_REGIONS` (`uploads` region), `BringUpHandoff`/`PrepHandoff` types.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/hub-check.ts` — `deployModeFor`, `joinContextFor` evidence write context.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — `error_code` enum.
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` :213-220 — the `runtime`/`review.mode` write the halt text must undo.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `createFixture` :830, `writeEmdashPrepHandoff`/`writeEmdashWorkerEntry`/`prepareEmdashBringUpFixture`/`installEmdashSpawnStub`/`emdashBringUpDeps`, `writeJoinFixture`/`installJoinFetch`/`writeFormsYaml`/`seedDeployConfig`, `describe("upload scope guards")`.
- `docs/reference-index.md`; `learnings/LESSONS.md` read — no lesson applies.

## Units and waves

Serial-solo: the two units share `scripts/deploy-core.ts` adjacency only through U1; U2 touches a disjoint file. Both land in wave 1 (disjoint paths, no shared test resource, no ordering dependency).

Wave 1:
- **U1 — halt, schema enum, shared check, call sites** owns `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`, `scripts/deploy-core.ts`. Criterion tests: all four red tests in `describe("upload scope guards")` plus the `emdash bring_up > upload scope` test.
- **U2 — quickref** owns `kit/quickref.md`. No tests; doc lists the new halt.

## Affected docs

- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — one `UPLOAD_SCOPE_UNSUPPORTED` line (U2).
- No SKILL.md, agent doc or other human doc is affected.

## Criterion proofs

- **C1** (emdash prep declaration-only and recorded-bucket halt before any write; recorded case gets UPLOAD_SCOPE_UNSUPPORTED not the stale halt; `_headers` unchanged under `dist_root`): tests `upload scope: emdash prep with an upload declaration halts UPLOAD_SCOPE_UNSUPPORTED before any write` and `upload scope: emdash prep with a recorded bucket halts UPLOAD_SCOPE_UNSUPPORTED before the stale-record halt` in `describe("upload scope guards")`. Boundary: real `runPrep` over the fixture with `dist_root` handoff input and pre-existing `public/_headers`. Observes the halt code, `context.mode`, `context.bucket_name`, the launch-preflight undo text, `_headers` bytes, absent `deploy.yaml`/`wrangler.jsonc`, unchanged seeded config, and `workers-deploy-error.json.error_code`. Command: `bun test --timeout=30000 -t "upload scope" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — seconds. Rerun on any change to prep ordering, the shared check, or the halt registration. Red at plan: `runPrep` resolved where the halt was expected (check-upload-scope-tests-red-1792107231774-3161108.log).
- **C2** (emdash bring_up on hand-edited `runtime: emdash` with recorded bucket halts at the top before any allocation or deploy): test `upload scope: emdash bring_up halts UPLOAD_SCOPE_UNSUPPORTED on a recorded bucket before any allocation or deploy` inside `describe("emdash bring_up")`. Boundary: real `runBringUp` with the emdash dependency harness. Observes `UPLOAD_SCOPE_UNSUPPORTED`, empty spawn-call and git-dep arrays (no `d1 create`/`deploy`/`commit`), unchanged `deploy.yaml`, absent `workers-bring-up.json`. Same command — seconds. Red at plan: `EMDASH_RESOURCE_CREATE_FAILED` — the branch allocated resources, proving the entry is unguarded (same log).
- **C3** (join prep halts naming the offer): test `upload scope: join prep halts UPLOAD_SCOPE_UNSUPPORTED naming the offer when its forms declare uploads`. Boundary: real `runPrep` join dispatch on a join fixture whose offer forms.yaml declares `file_upload_field`, with a drifted `upload-worker.mjs` proving the scope check runs ahead of the kit byte check. Observes code, `context.mode: "join"`, `context.offer_slug`, `context.bucket_name`, unchanged config, absent `unchanged-output.json` and prep evidence. Same command — seconds. Red at plan: `UPLOAD_KIT_MISMATCH` — the kit check ran first, unguarded (same log).
- **C4** (static create with declaration + `offer_slug` + no recorded hub succeeds; plain joins, `join_stage: draft`, `HUB_CHECK_FAILED` unchanged): new test `upload scope: static create with an upload declaration and offer_slug but no recorded hub succeeds` (green at plan: resolves and records `worker.uploads`, same log), plus the existing unchanged-behavior suite — join prep/join bring_up/`join_stage: draft` tests and `deploy mode halts HUB_CHECK_FAILED ... never falls back to create` (:6251). Command for regression coverage: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — minutes. Rerun on any change to `runPrep`/`runJoinPrep`/`runBringUp`/`joinContextFor`.

No new proof machinery: all proofs use the existing bun:test suite, fixtures and fake wrangler. No env values named by the design; `akrogon status` shows no `Missing:` lines.

## Committed criterion tests

Commit `42aa33782` on `upload-scope-guards`: five "upload scope" tests, with the `Test-Change` trailer. Four are red for the missing halt/call sites (declared-only prep resolved, recorded-bucket prep resolved, bring_up reached `EMDASH_RESOURCE_CREATE_FAILED`, join hit `UPLOAD_KIT_MISMATCH` first); the static-create guard is green as written and asserts the no-hub create path stays working.
