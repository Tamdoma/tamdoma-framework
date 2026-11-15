# Sub-brief 1 — join-form-gate U1: runJoinPrep form-delivery gate

Worktree: /home/ivan/.akrogon/worktrees/framework/join-form-gate-u1
Leaf branch HEAD: 7fb95327b3 (tests already committed red-first at plan time — do not touch them)

## 1. Goal

Implement plan decisions D1-D6: `verifyFormDelivery` runs inside `runJoinPrep` over the live candidate build, static runtime and non-dry-run only, halting `FORM_DELIVERY_FAILED` with per-finding offer ownership; passing checks record `form_delivery` in join prep evidence. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/form-delivery-other-deploys/join-form-gate/plan.md` (read it; D-numbers below are its contract).

## 2. Numbered acceptance criteria

1. A non-dry-run `runJoinPrep` call on a static hub whose injected verifier returns findings halts `FORM_DELIVERY_FAILED` with `phase` `"validation/join-prep"`, context `offer_slug`, `candidate_sha`, `policy_status`, and `findings` (JSON string of each finding plus `owner`); `unchanged-output.json` is still written; `workers-prep.json` and the done log are not.
2. `UNCHANGED_OUTPUT_NOT_COMPARED` and `UNCHANGED_OUTPUT_FAILED` keep precedence: they fire before the form halt when both apply.
3. The verifier receives the `buildAtCommit` candidate dist path while it exists; the existing `finally` discards it on success and failure.
4. A passing check writes `form_delivery: { policy_status, pages: <report.pages.length> }` in `JoinPrepEvidence`, which keeps validating against `data/deploy-log.schema.json` at `_schema_version` `3.0.0`; evidence without the field still validates (field is optional, not in `required`).
5. `dry_run === true` or `worker.runtime` `"emdash"`: verifier never called, `form_delivery` absent. `runPrep` one-argument callers keep working.
6. `formFindingOwner(page, entries)` resolves: exact normalized `routes`/`optional_routes` match → longest normalized route prefix `r + "/"` (or `"/"` for root) → `folderUrlPrefixes(folders)` containment → `"hub"`; ties take the earlier `offers.yaml` entry.

## 3. Read-first list

- `plan.md` at the leaf folder above — D1-D6 binding decisions.
- `scripts/deploy-core.ts`: `runFormDeliveryGate` :451 (the `??`-default dynamic import pattern to mirror), `VerifyFormDelivery` :446, `JoinPrepEvidence` :1685, `offersFileSchema`/`OfferEntry` :1724-1760, `readJoinOffersFile` :1800, `runJoinPrep` :2067, `runPrep` :2380.
- `scripts/libraries/unchanged-output.ts`: `normalizeRoute` :125, `folderUrlPrefixes` :1084, `buildAtCommit`/`discardBuildTree` :1241/:1250.
- `_shared/libraries/form-delivery/verify-form-delivery.ts`: `FormDeliveryReport`/`FormFinding` :40-61.
- `test/deploy-core.test.ts` new cases (commit 7fb95327b3, search `formFindingOwner`, `FORM_DELIVERY_FAILED with owning`) — the spec you must satisfy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns (no other unit touches these): `scripts/deploy-core.ts`, `scripts/libraries/unchanged-output.ts`, `data/deploy-log.schema.json`. No prerequisite units; consumes nothing from workers.

- `deploy-core.ts` (worktree-relative `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`):
  - `export type PrepDependencies = { verifyFormDelivery?: VerifyFormDelivery }` near `runPrep`.
  - `export const runPrep = async (handoffPath: string, dependencies: PrepDependencies = {})`; forward `dependencies` only into `runJoinPrep` (create-mode path unchanged).
  - `runJoinPrep(runId, handoff, offerSlug, join, dependencies: PrepDependencies = {})`. Declare `let formReport: FormDeliveryReport | null = null;` beside `live`/`candidate`. Inside the existing `try`, after `gate = compareSites(...)` and before `finally`, call `(dependencies.verifyFormDelivery ?? (await import("../../_shared/libraries/form-delivery/verify-form-delivery")).verifyFormDelivery)(candidateDist)` only when `handoff.inputs.dry_run !== true && (config.worker.runtime ?? "static") === "static"`; `candidateDist` is non-null at that point. One assignment per branch; `null` when skipped.
  - After both existing `UNCHANGED_*` halts, before `writeJsonAtomic(evidencePath, ...)`: when `formReport !== null && formReport.findings.length > 0`, `halt("FORM_DELIVERY_FAILED", "form delivery check reported N finding(s)", "validation/join-prep", { offer_slug: offerSlug, candidate_sha: candidateSha, policy_status: formReport.policy_status, findings: JSON.stringify(formReport.findings.map((f) => ({ ...f, owner: formFindingOwner(normalizeRoute(f.page), offers.offers) }))) })`. No `dist_root` in context.
  - `export const formFindingOwner = (page: string, entries: OfferEntry[]): string` — pure. Caller already normalized the page; normalize every declared route inside the function. Tiers per criterion 6; implement as `find`/`flatMap`+`reduce` single expressions, no mutation, no intermediate index maps.
  - `JoinPrepEvidence` gains `form_delivery?: { policy_status: "headers" | "no_headers"; pages: number }`; set via one object-literal conditional spread on the `evidence` literal — `...(formReport === null ? {} : { form_delivery: { policy_status: formReport.policy_status, pages: formReport.pages.length } })`.
  - Import `folderUrlPrefixes` alongside the existing `unchanged-output` import.
- `unchanged-output.ts`: add `export` to `folderUrlPrefixes` (:1084). Nothing else.
- `data/deploy-log.schema.json`: on the join prep branch (`deploy_action: "prep"`, `_schema_version` `3.0.0`, the `oneOf` member with `hub_check_path` in required, ~lines 216-232) add to `properties` (before `"iso_timestamp"`, keep `additionalProperties: false`): `"form_delivery": { "type": "object", "required": ["policy_status", "pages"], "properties": { "policy_status": { "enum": ["headers", "no_headers"] }, "pages": { "type": "integer", "minimum": 0 } }, "additionalProperties": false }`. Do not add to `required`; do not change `_schema_version` or the other branches.

## 5. Do-not, reasons and exceptions

- Do not edit `test/deploy-core.test.ts` or any test: a red or wrong planned test is a mismatch returned to A, never a worker fix. No exceptions.
- Do not touch `verify-form-delivery.ts`, `runFormDeliveryGate`, the create-mode prep path beyond the parameter, `runJoinBringUp`, `runJoinGoLive`, `end-offer.ts` — locked "not changed" surfaces per design; exception: a revised brief from A.
- Do not add `dist_root` to the halt context: the tree is discarded before the halt is read.
- Do not widen the check to emdash or dry-run; the guards are the criterion-5 proof. Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worker worktree (needed for tests and typecheck).
2. `unchanged-output.ts`: export `folderUrlPrefixes` (criterion 6 dependency).
3. `deploy-core.ts`: PrepDependencies + runPrep signature + forwarding (criterion 5).
4. `deploy-core.ts`: `formFindingOwner` (criterion 6), `formReport` declaration + gated call (criteria 2, 3, 5), halt (criteria 1, 2), evidence type + spread (criterion 4).
5. `deploy-log.schema.json`: `form_delivery` property (criterion 4).
6. Run the section-7 commands; a red planned test means stop and return a mismatch.

Advisory size: 3 files, under 20 turns.

## 7. Commands

From `plan.md`, run via `akrogon run-check --name <label> -- <cmd>` in the worker worktree root:

- `akrogon run-check --name u1-new-join-form-tests -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "FORM_DELIVERY_FAILED with owning|formFindingOwner resolves|UNCHANGED_OUTPUT_FAILED instead|hands the live candidate|discards the candidate dist|records form_delivery|never invokes the form-delivery|receipt halts fire"`
- `akrogon run-check --name u1-existing-join-tests -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep|form delivery gate"`
- `akrogon run-check --name u1-typecheck -- tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts .claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (run from the repo root so relative lib imports resolve; use `bunx tsc` if `tsc` is not on PATH — actually `tsc` resolves via node_modules/.bin only inside `bun run`; use `bun node_modules/typescript/bin/tsc --noEmit ...`).

The first `bun test` invocation runs two real `buildAtCommit` builds per case and may take several minutes; keep the process in the foreground until it exits. Never run `akrogon verify` or `checks` — those are A's.

## 8. Done-when, evidence and report

All nine new cases and the existing `join prep`/`form delivery gate` cases green; typecheck clean; commit the three files on the detached HEAD with message `feat(deploy): run form-delivery check inside join prep` (no Test-Change trailer — you touched no test file). Report the commit ID, the `check <label>: <exit> <path>` lines, and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
