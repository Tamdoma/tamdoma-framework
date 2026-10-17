# Brief: unit 1 — upload scope guard code

Worktree: `/home/ivan/.akrogon/worktrees/framework/upload-scope-guards-u1` (detached HEAD `42aa33782`).

## 1. Goal

Implement the shared upload-scope refusal in `dev-cf-workers-deploy` per plan.md D1–D5 and D8: the `UPLOAD_SCOPE_UNSUPPORTED` halt code, one `assertUploadScope` helper, and three call sites. Plan reference (already read by A): `/home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-scope-guards/plan.md`.

## 2. Acceptance criteria

1. `runPrep` with handoff `runtime: "emdash"` halts `UPLOAD_SCOPE_UNSUPPORTED` when forms.yaml declares `file_upload_field`, or when `deploy.yaml` records `worker.uploads` (either suffices), before the `dist_root` → `public/_headers` write and before the `UPLOAD_DECLARATION_MISSING` stale-record halt. Existing `public/_headers` and `deploy.yaml` bytes are unchanged after the halt.
2. `runEmdashBringUp` halts `UPLOAD_SCOPE_UNSUPPORTED` as its first statement when `config.worker.uploads` is recorded.
3. `runJoinPrep` halts `UPLOAD_SCOPE_UNSUPPORTED` as its first statement when the bound offer's forms.yaml declares `file_upload_field`; the check runs ahead of `assertUploadKitWorkingBytes`.
4. Context is uniform `{ mode, offer_slug, bucket_name }` (`null` for absent members): `mode: "join"` when triggered by the join rule (offerSlug defined + uploadsDeclared), else `mode: "emdash"`. Join rule is checked first for deterministic context.
5. EmDash halt message contains `launch-preflight` and `locally`; it states launch-preflight may already have set `worker.runtime: "emdash"` and `review.mode: "off"` in the project deploy config and the operator undoes that locally before rerunning. Join message names the offer slug and states uploads are only supported on static create deploys.
6. Halt phase string is `validation/upload-scope`. `UPLOAD_SCOPE_UNSUPPORTED` sits between `UPLOAD_KIT_MISMATCH` and `UPLOAD_DECLARATION_MISSING` in `HALT_CODES` and in the `error_code` enum of `data/deploy-error.schema.json`.
7. The planned tests turn green: the four `upload scope` tests failing at HEAD pass, and the fifth (static create with `offer_slug`, no recorded hub) stays green.

## 3. Read-first list

- `scripts/deploy-core.ts` — `readUploadDeclaration` (:335), `projectConfigFromPrep` (:386), `projectHasUploads` (:505), `runJoinPrep` (:1650), `runPrep` (:1956; read point :1977-1978, stale halt :1979-1983, `_headers` write :1985-1995), `runEmdashBringUp` (:2560), `runBringUp` emdash dispatch (:2728). Pattern to copy: `uploadKitMismatch` helper (:508) and the `UPLOAD_DECLARATION_MISSING` halt (:1980).
- `scripts/libraries/halt-codes.ts` — `HALT_CODES` list and `halt` signature.
- `data/deploy-error.schema.json` — `error_code` enum.
- `test/deploy-core.test.ts` — `describe("upload scope guards")` and the `emdash bring_up > upload scope` test (planned, red; do not edit).
- `dev-build-emdash/scripts/launch-core.ts` :213-220 — the config write the emdash halt text must name.
- Ponytail rules at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `scripts/libraries/halt-codes.ts`: add `"UPLOAD_SCOPE_UNSUPPORTED"` between `"UPLOAD_KIT_MISMATCH"` and `"UPLOAD_DECLARATION_MISSING"`.
- `data/deploy-error.schema.json`: add `"UPLOAD_SCOPE_UNSUPPORTED"` between `"UPLOAD_KIT_MISMATCH"` and `"UPLOAD_DECLARATION_MISSING"` in `error_code.enum`.
- `scripts/deploy-core.ts`:
  - New helper near `readUploadDeclaration` (:335-360):
    ```ts
    const assertUploadScope = (scope: {
      runtime: "static" | "emdash";
      uploadsDeclared: boolean;
      bucketName: string | null;
      offerSlug?: string;
    }): void
    ```
    Halts `UPLOAD_SCOPE_UNSUPPORTED` (phase `validation/upload-scope`, context `{ mode, offer_slug: offerSlug ?? null, bucket_name: bucketName }`) when `scope.offerSlug !== undefined && scope.uploadsDeclared` (mode `"join"`), or when `scope.runtime === "emdash" && (scope.uploadsDeclared || scope.bucketName !== null)` (mode `"emdash"`).
  - `runPrep`: after `const uploadsDeclared = ...` (:1977) and `const preserved = ...` (:1978), call `assertUploadScope({ runtime: emdash ? "emdash" : "static", uploadsDeclared, bucketName: preserved.uploads?.bucket_name ?? null })`. Do not touch the `UPLOAD_DECLARATION_MISSING` block.
  - `runJoinPrep`: first statement: `assertUploadScope({ runtime: join.config.worker.runtime ?? "static", uploadsDeclared: await readUploadDeclaration(handoff), bucketName: join.config.worker.uploads?.bucket_name ?? null, offerSlug })`, before `assertUploadKitWorkingBytes`.
  - `runEmdashBringUp`: first statement in the function body: `assertUploadScope({ runtime: "emdash", uploadsDeclared: false, bucketName: config.worker.uploads?.bucket_name ?? null })` (place after `let config = context.config` if needed for the binding; use `context.config`).
- Paths owned by this unit: `scripts/deploy-core.ts`, `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`.
- Prerequisites: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `test/deploy-core.test.ts` or any test — planned tests are red until the code lands; a red planned test is a mismatch returned to A, never a test fix. Because the helper and behavior land at once, run the section-7 command to confirm green before committing.
- Do not change the `UPLOAD_DECLARATION_MISSING` condition or `projectConfigFromPrep`; (C) is satisfied by ordering alone.
- Do not add a forms.yaml read to `runEmdashBringUp` — the bring-up handoff has no `workspace` input (recorded limitation, plan D6).
- Do not touch `runJoinBringUp`/`runJoinGoLive` — design binds the check to join prep.
- Do not edit `kit/quickref.md` — owned by unit 2.
- Do not add options, fallbacks, or other runtime modes.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `halt-codes.ts` — add the code. Criteria: registration exists.
2. `data/deploy-error.schema.json` — add the enum member. Criterion: deploy-error payload with `UPLOAD_SCOPE_UNSUPPORTED` validates.
3. `deploy-core.ts` — write `assertUploadScope` then wire the three call sites. Criteria 1-5.
4. Run the section-7 command; all five `upload scope` tests pass.
5. Commit on the detached HEAD with message `feat(upload-scope-guards): halt UPLOAD_SCOPE_UNSUPPORTED in prep, join prep and emdash bring_up` plus a body naming the helper, call sites and context shape.

Advisory size: 3 files, under 20 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` first (worktree lacks node_modules).
- Targeted tests: `bun test --timeout=30000 -t "upload scope" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — keep output via `akrogon run-check --name upload-scope-unit1 -- <cmd>`; cite the printed `check upload-scope-unit1: <exit> <path>` line.

## 8. Done-when, evidence and report

The helper exists with the specified signature and wording, the three call sites land in the stated order, the five `upload scope` tests pass, and the change is committed. Report commit id, the `check` citation line, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
