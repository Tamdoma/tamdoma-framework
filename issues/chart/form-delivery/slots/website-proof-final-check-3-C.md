# Focused final-shape check 3, fork website-proof, slot C

Disagreements only. "none" means the correction is accepted as written.

## [S3-1] Deploy-prep attachment dropped

none

## [S3-2] Fix loop covered in `apply-site-annotations` Step 4

none

## [S3-3] Registry gate `form-delivery`, `apply-change` declares `project_path`

- F1: No handoff producer supplies the new value, and the shape changes none. The gate binder needs the key declared in the route's manifest chain and carried on the handoff, else `GATE_INPUT_UNBOUND` (`.claude/hooks/infrastructure/verification-gates.ts`, `bindDeclaredKey`). Today `targeted/apply-change` declares only `output_path` and `project_name` (its front matter), and the only blueprint caller, `technical-seo-fix`, lists its Phase 3 handoff fields as `objective`, `execution_plan_path`, `output_path`, `project_name` (`.claude/workspaces/website/blueprints/technical-seo-fix.md`, Phase 3 handoff sections). S3-5 changes five other blueprints, not this one. Declaring `project_path` required makes handoff validation refuse those dispatches; declaring it optional or not at all makes the blocking gate fail unbound on every `apply-change`. Fix one way: add `project_path` to the `technical-seo-fix` handoff and the manifest as required, or bind the gate from a key every route already carries.

## [S3-4] `csp-freshness` stays in post-build-gate

none

## [S3-5] Forms declared before the build on the full route

- F2: Inside one dispatch, the assembly log `finalize/forms-declaration` reads does not exist yet. `finalize/page-assembly-finalize` emits the collected `form_entries` in its execution log (its `form_entries` output and Step 6 area), and that log is the single dispatch log at `handoff.outputs.log_path` (its Step 14 Return), written when the dispatch completes. `finalize/forms-declaration` Step 1 reads `form_entries` from the file at its required input `form_entries_log`. As the second entry of the same route it would read a file the same dispatch has not written. The shape needs the mechanism picked: finalize writes the entries to a declared intermediate file before the route continues, or forms-declaration stops reading a log file. "Reads only the assembly log, so it needs no dist" misses the existence timing, not the dist.

## [S3-6] Targeted routes compile then build, compiler-owned sites only

none

## [S3-7] Website scope by project path

- F3: The matching rule is not stated, and the obvious one silently never checks. `${project_path}` binds as an absolute path (`.claude/hooks/infrastructure/verification-gates.ts`, `bindDeclaredKey`: a `path` type value goes through `resolveRepoPathField`), so a check for the prefix `.spec/workspaces/website/` matches nothing and every run exits 0 out of scope, the silent-pass shape of #587. Recorded `project_path` values confirm absolute and scratch forms (`.claude/hooks/tests/fixtures/`, gate-route-binding recordings carry `/home/ivan/.../.temp/.../project`), and a scratch copy of a consumer repo is an approved proof mode (signposts, "Recorded, no row"). Bind the rule in the shape: match the `.spec/workspaces/website` segment anywhere in the absolute path, so scratch copies and fixtures with that segment are checked and only true non-website projects skip.

## [S3-8] EmDash exclusion dropped

- F4: The stated reason holds only before conversion. After conversion, EmDash builds and targeted changes run through `dev-build-emdash` routes (`default` is `convert` plus `import`, plus its own `targeted/apply-change`; `.claude/skills/dev-build-emdash/SKILL.md`, routes), whose `verification-gates.json` carries no `form-delivery` gate. Outcome today is the same because EmDash has no forms, but nobody should read coverage into EmDash rebuilds. State that limit where the exclusion is dropped.

## [S3-9] Botpoison replies built to the SDK validator

none. Proven in this check: the real `@botpoison/browser@1.2.0` served by interception, a fabricated `/challenge` reply (`payload.nonce` a string, `payload.modulus` base64 bytes, `payload.squarings` 5, no `algo`), `/session` 200. Result: `{"violations":[],"challenge":1,"session":1,"posts":["POST"],"postHasBotpoison":true,"errors":[]}`. One detail the shape does not state: the SDK decodes `modulus` with `atob`, so it must be base64, not an arbitrary string. Scratch deleted, no remote state.

## [S3-10] Block changes

- F5: The list misses the block F1 creates: until `apply-change` handoffs carry `project_path`, the new gate blocks every `apply-change` dispatch (or its handoff validation does), including ones that touch no form. Restate the block list once F1's supply path is picked.

Most important: F2. As written, the reordered `page-assembly-finalize` route cannot run, because its second entry reads a log file the same dispatch writes last.
