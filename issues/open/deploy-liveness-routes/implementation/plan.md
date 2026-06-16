# Implementation Brief

Imported seed: `issues/deploy-liveness-root-assumption.md`
Issue root: `issues/open/deploy-liveness-routes/`

## Inherited Intent Snapshot

- **Requested change:** Reshape the Cloudflare Workers deploy lane so bring-up and go-live judge liveness against the routes a package actually serves, not against a hardcoded `GET / == 200`. An index-less landing package (root `/` 404 by design) must pass both phases without faking a root index or overloading `workers_dev_url`.
- **Execution outcome sought:** One optional `worker.liveness_routes` config field (default `["/"]`), one reshaped-in-place route-aware `checkLiveness` consumed identically by both phases, additive per-route evidence, the go-live post-cutover probe scoped to declared routes (C1), and reconciled docs/blueprint — landing on a green `bun run hooks:typecheck` and deploy-core suite.
- **Why this implementation matters now:** The root-page assumption already bit a real run (landing-pages Phase 22, 2026-06-15): bring-up halted on a healthy deployment and go-live would have reported a healthy production cutover as failed with no workaround. The `advertising-landing-page` blueprint that drives this lane produces exactly this index-less shape.
- **Constraints and exclusions:** Backward compatibility is absolute — absent the field, the lane probes `/` and requires HTML 200, byte-for-byte today. No `root_404_permitted` flag. No `_schema_version` bump. No new halt code. No C2 pre-cutover gate in this issue. No DNS/TLS classification (owned by `issues/open/custom-domain-readiness/`). No cutover rollback/unwind mechanics. No edge-pinned (`curl --resolve`) liveness.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation synthesis complete (`I-draft` → `I-synth`); awaiting operator approval to mark execution-ready (`I-synth` → `I-ready`).

## Implementation Scope

In scope — the shared deploy primitive and its config/evidence/doc contracts:

- `checkLiveness` evaluator — `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:201` — reshaped in place from `(url, phase)` to `(baseUrl, routes, phase)` and exported as a script-local testable helper.
- Bring-up liveness call — `deploy-core.ts:302` — base `config.worker.workers_dev_url`, routes `config.worker.liveness_routes ?? ["/"]`.
- Go-live liveness call — `deploy-core.ts:373` — base `https://${config.worker.canonical_host}`, routes `config.worker.liveness_routes ?? ["/"]`.
- `projectConfigFromPrep` — `deploy-core.ts:94` (undefined-omitted spread precedent for `build_poll_budget_seconds` at `:114`).
- Project config schema — `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `worker.properties` (`:22-35`), `worker.required` (`:21`), `additionalProperties: false` (`:36`).
- Project config + handoff types — `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `ProjectDeployConfig.worker` (`:29-42`), `PrepHandoff.inputs` (`:68-91`), `HttpLivenessCheck` non-skipped member (`:132-140`).
- Evidence schema — `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — `$defs/liveness` non-skipped variant (`:95-107`), `_schema_version` held at `"1.0.0"`.
- Halt context — `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — reuse `WORKERS_DEV_LIVENESS_FAILED` (`:18`) and `LIVENESS_HTTP_ERROR` (`:23`).
- Docs — `.claude/skills/dev-cf-workers-deploy/SKILL.md` (prep inputs `:55-74`; liveness rows `:134,140`) and the `advertising-landing-page` blueprint (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, "Pages Required: 1. Landing Page (`/`)" line 1156, static `/` route emit line 668).
- Tests — `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.

## Non-Goals

- DNS/TLS custom-domain readiness classification, resolver-path diagnosis, SNI/certificate evidence — owned by `issues/open/custom-domain-readiness/`.
- C2 pre-cutover workers.dev reachability gate — recorded deferred follow-up, not part of this acceptance path.
- Cutover rollback / partial-cutover unwind beyond reporting the served-route verdict.
- Edge-pinned verification as a final liveness signal.
- `_schema_version` bump; `root_404_permitted` flag; any new halt code; any new module or broadened skill API.
- Build-trigger UUID recovery and prep→consume schema drift — separate seeds.

## Deliverables

1. Optional `worker.liveness_routes` config surface threaded through schema + type + prep handoff + prep mapping + SKILL.md prep input docs, with a schema-level route-shape invariant.
2. One route-aware `checkLiveness` reshaped in place and exported, consumed identically by bring-up and go-live (host differs by phase; route list does not).
3. Additive per-route `routes` evidence on the non-skipped `liveness_check` variant in `deploy-log.schema.json` and `HttpLivenessCheck`, backward-compatible with single-route consumers.
4. Go-live post-cutover probe scoped to declared routes (C1); mutation order unchanged; C2 recorded as deferred follow-up.
5. Docs: SKILL.md liveness rows + prep input updated; `advertising-landing-page` blueprint corrected so an index-less, root-404 package is a stated, default-permissible shape.
6. Test coverage: default `/`+200 unchanged (both phases); root-404 + declared-routes-200 passes; mid-list route failure halts carrying that `path`; per-route evidence recorded; first-effective-route scalar summary; go-live route-aware success; call-site wiring; `bun run hooks:typecheck` and deploy-core suite green.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Test reachability (load-bearing).** Liveness executes only on the non-dry-run branch (`deploy-core.ts:302,373`); every existing bring-up/go-live fixture runs `dry_run: true`, and the suite's `beforeEach` makes any unexpected `fetch` throw (`deploy-core.test.ts`). Driving the route matrix through a full non-dry `runBringUp`/`runGoLive` would require mocking wrangler, REST, build-poll, and config-sync-smoke. **Mitigation (both consultants agree):** export the reshaped `checkLiveness` as a script-local testable helper — no new module, no broadened API — and unit-test the matrix directly, plus one call-site wiring assertion that the runners resolve `liveness_routes ?? ["/"]` against the correct origin.
- **URL-join correctness.** `new URL(route, baseUrl)` is correct only when routes are root-absolute. **Mitigation:** enforce the invariant at the schema boundary (route `pattern: "^/"`) rather than as prose or a runtime guard, and assert joined URLs in tests against the fixture's trailing-slash origin (`deploy-core.test.ts`).
- **Scalar-consumer drift.** Readers of scalar `liveness_check.url`/`status_code` must keep working. **Mitigation:** scalars summarize `routes[0]` (first effective route); `routes` is additive; grep evidence consumers before finalizing. The dry-run skipped variant is untouched, so `evidence.liveness_check.skipped` assertions (`deploy-core.test.ts`) stay green.
- **Strict schema threading.** `worker` is `additionalProperties: false` (`project-deploy.schema.json:36`); missing any one of schema, `ProjectDeployConfig.worker`, `PrepHandoff.inputs`, `projectConfigFromPrep`, or SKILL.md creates immediate drift. **Mitigation:** the ordered execution structure moves all five in lockstep.
- **`workers_dev_url` semantic migration.** Reverting it to a base-origin role changes behavior for any project that repointed it at a serving route (the Phase-22 workaround). **Mitigation:** documented disambiguation in SKILL.md; that project sets `liveness_routes` instead — a one-project config migration, not a code fallback.
- **Quickref/halt-enum test.** `deploy-core.test.ts` asserts the halt enum matches `HALT_CODES` and quickref. No halt code is added, so it stays green — confirm no accidental code addition.
- **Blueprint blast radius.** The doc edit must reconcile the root-homepage mandate without desyncing `validation/no-navigation` or `variant-manifest` contracts. **Mitigation:** scope the edit to the homepage-mandate language only.

## Ordered Execution Structure

### Workstream 1 — Config surface (threaded in lockstep)

1. `project-deploy.schema.json`: add to `worker.properties` (`:22-35`):
   `"liveness_routes": { "type": "array", "minItems": 1, "items": { "type": "string", "pattern": "^/" } }`.
   Leave it **out** of `worker.required` (`:21`) so absent is valid; `minItems: 1` rejects present-but-empty; `pattern: "^/"` makes a non-root-absolute route unrepresentable at the boundary (mirrors the strict `custom_domains` shape at `:31`).
2. `contracts.ts`: add `liveness_routes?: string[]` to `ProjectDeployConfig.worker` (`:29-42`) and `PrepHandoff.inputs` (`:68-91`).
3. `projectConfigFromPrep` (`deploy-core.ts:94`): add the field with the existing undefined-omitted spread, mirroring `build_poll_budget_seconds` (`:114`): `...(handoff.inputs.liveness_routes === undefined ? {} : { liveness_routes: handoff.inputs.liveness_routes })`.
4. `SKILL.md`: add an optional `liveness_routes` row to the `prep` variant inputs (`:55-74`) — "routes that must return HTML 200 for bring-up and go-live; defaults to `/`."

### Workstream 2 — Route-aware evaluator (reshape in place, export)

5. Change the signature at `deploy-core.ts:201` from `const checkLiveness = async (url: string, phase: string)` to `export const checkLiveness = async (baseUrl: string, routes: string[], phase: string)`. Export it as the script-local test seam (no new module, no broadened public skill API).
6. Loop **sequentially** over `routes`; each route gets the existing full per-attempt budget (5 attempts, `AbortSignal.timeout(30000)`, `Bun.sleep(15000)` backoff, HTTP 200 + `text/html`). **Fail-fast** on the first route that cannot serve HTML 200, preserving single-route timing exactly.
7. Build each probe URL **inline** with `new URL(route, baseUrl).toString()` (single-use; no extracted helper). For the default `["/"]`, this resolves byte-identically to today's bring-up target (`workers_dev_url`) and go-live target (`https://${canonical_host}/`).
8. On failure, pass the failing `path` into the existing halt `context` alongside `url`/`status_code`; reuse `WORKERS_DEV_LIVENESS_FAILED` and `LIVENESS_HTTP_ERROR` (`halt-codes.ts:18,23`). No new halt code.

### Workstream 3 — Call sites

9. Bring-up (`deploy-core.ts:302`): `await checkLiveness(config.worker.workers_dev_url, config.worker.liveness_routes ?? ["/"], "validation/workers-dev-liveness")`.
10. Go-live (`deploy-core.ts:373`): `await checkLiveness(\`https://${config.worker.canonical_host}\`, config.worker.liveness_routes ?? ["/"], "validation/custom-domain-liveness")` — the trailing `/` moves out of the literal into the route join (byte-identical for root-absolute routes).
11. Keep the `dryRun ? { skipped: true, reason: "dry_run" } : await checkLiveness(...)` wrapper at both sites unchanged.

### Workstream 4 — Per-route evidence (additive)

12. `deploy-log.schema.json` non-skipped `$defs/liveness` variant (`:95-107`): add optional
    `"routes": { "type": "array", "items": { "type": "object", "required": ["path","status_code","attempts","duration_seconds"], "properties": { "path": {"type":"string"}, "status_code": {"type":"integer"}, "attempts": {"type":"integer"}, "duration_seconds": {"type":"number"} }, "additionalProperties": false } }`
    to `properties`; do **not** add it to `required`; keep the variant's `additionalProperties: false`. `_schema_version` stays `"1.0.0"`.
13. `contracts.ts` `HttpLivenessCheck` non-skipped member (`:132-140`): add `routes?: Array<{ path: string; status_code: number; attempts: number; duration_seconds: number }>`.
14. The evaluator returns the non-skipped object whose scalar `url`/`status_code`/`attempts`/`duration_seconds`/`title` summarize `routes[0]` (first effective route), with `routes` carrying every probed route. Populate for both `runBringUp` and `runGoLive`. Dry-run skipped variant unchanged.

### Workstream 5 — Go-live ordering (C1 only)

15. Do **not** reorder the go-live mutation block (`config_declared` redeploy + `createCanonicalRedirect`, `deploy-core.ts:353-372`). Scoping the post-cutover probe (`:373`) to declared routes is the whole fix.
16. Record C2 (pre-cutover workers.dev HTTP reachability check) as a deferred, non-blocking, HTTP-only follow-up that must not overlap `custom-domain-readiness/` if later adopted.

### Workstream 6 — Docs / blueprint

17. SKILL.md liveness rows (`:134,140`): describe route-list probing and root-404 permissibility.
18. `advertising-landing-page` blueprint: correct the root-page mandate ("Pages Required: 1. Landing Page (`/`)" line 1156; static `/` emit line 668) so an index-less, root-404 package is a stated, default-permissible shape. Scope strictly to the homepage-mandate language; leave `validation/no-navigation` and `variant-manifest` contracts untouched.

### Workstream 7 — Verification

19. Unit-test the exported evaluator: default `/`+200 (both phases) unchanged; root-404 + declared routes 200 passes; mid-list route failure halts carrying that `path`; per-route evidence recorded; first-effective-route scalar summary; joined URLs correct against the fixture trailing-slash origin.
20. Add a call-site wiring assertion that bring-up and go-live resolve `liveness_routes ?? ["/"]` against the correct origin.
21. Update `deploy-core.test.ts` fixtures for the new field; confirm schema validation passes; confirm the halt-enum/quickref test stays green.
22. Run `bun run hooks:typecheck` and the deploy-core suite green.

## Review Addendum

QA reviewer pass complete (2026-06-16).

- [x] Contract compliance checked against the implementation brief, changed files, and grounding anchors.
- [x] Regression checklist verified with `bun run hooks:typecheck` and `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [x] No findings requiring implementation changes.
- [x] Implementation is ready for finalization.

## Regression Checklist

- [x] Absent `liveness_routes`: bring-up and go-live probe exactly `/` and require HTML 200 — byte-for-byte today's behavior.
- [x] `dry_run` still skips liveness and emits the `{ skipped: true, reason }` shape; `evidence.liveness_check.skipped` assertions unchanged.
- [x] Scalar `liveness_check.url`/`status_code`/`attempts`/`duration_seconds`/`title` remain present and summarize `routes[0]`.
- [x] `_schema_version` unchanged at `"1.0.0"`; no new halt code; halt-enum/quickref test green.
- [x] Single-route timing identical (sequential, per-route full retry budget, fail-fast).
- [x] No DNS/TLS classification, no edge-pinning, no pre-cutover gate enters this skill.
- [x] Blueprint validator contracts (`validation/no-navigation`, `variant-manifest`) unchanged.
- [x] `bun run hooks:typecheck` and the deploy-core suite pass.

## Rollout Notes

- Backward compatible by construction: the default `["/"]` resolves byte-identically through `new URL`, so existing projects need no config change and emit the same evidence scalars.
- One-project migration: the Phase-22 workaround project that repointed `workers_dev_url` at a serving route should set `liveness_routes` and revert `workers_dev_url` to its base origin. Documented disambiguation in SKILL.md; no code fallback.
- C2 remains a separate, deliberate follow-up issue; do not bundle it into this rollout.

## Done Means

The deploy lane verifies the routes a package actually serves through one configurable, exported route-aware `checkLiveness` used identically by bring-up and go-live; an index-less landing package passes both phases cleanly; existing single-page projects are unaffected; per-route evidence is recorded with first-effective-route scalar summaries; the docs and blueprint no longer assert a mandatory root homepage; and `bun run hooks:typecheck` plus the deploy-core suite are green.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- **Blueprint vs. field reality (root homepage).** `advertising-landing-page.md` mandates a root page ("Pages Required: 1. Landing Page (`/`)" line 1156; static `/` emit line 668), contradicting the index-less reality this issue supports. Deliverable 5 removes a false contract; scoped to homepage-mandate language only. (Diverged.)
- **`workers_dev_url` semantics.** SKILL.md describes `workers_dev_url` as the "expected workers.dev URL" (`:63-65`), but bring-up used it as the probe target (`deploy-core.ts:302`). The route-list surface resolves the conflation; `workers_dev_url` reverts to a base origin. (Diverged — semantic.)
- **Seed line numbers vs. live code.** Seed cited bring-up `:308`/go-live `:379`; live file is bring-up `:302`/go-live `:373`/mutations `:353-372`. Structure matches; this brief uses live line numbers. (Diverged — line numbers only.)
- Route-shape invariant (`pattern: "^/"`) is a schema strengthening adopted during implementation synthesis, not a doc-vs-code mismatch. (No tension; recorded for traceability.)

## Addendum Log

- 2026-06-16 — Placeholder implementation scaffold created during seed import; awaits planning approval.
- 2026-06-16 — Implementation synthesis written from both implementation consultant independent positions plus both rebuttal addendums and the approved `planning/plan.md`. Merged center adopted verbatim from planning (one optional `liveness_routes` with `minItems: 1`, reshaped-in-place evaluator, additive `routes` evidence, no version bump, C1 only, no new halt code, blueprint reconciliation). Three implementation-level resolutions: (1) export the reshaped `checkLiveness` as a script-local test seam (both consultants converged) plus a call-site wiring assertion; (2) sequential fail-fast per-route loop reusing the existing retry/timeout policy with `new URL` join inlined (single-use, no extracted helper); (3) adopt Codex's schema-level route-shape invariant (`pattern: "^/"`) so root-absolute routes are enforced at the boundary rather than in prose or a runtime guard. Go-live base trailing slash recorded as a byte-identical non-fork. C2 deferred by unanimous agreement. No unresolved fork. Phase advances `I-draft` → `I-synth`, awaiting operator approval to mark execution-ready.
