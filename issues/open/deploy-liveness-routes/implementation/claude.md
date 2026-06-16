# Position

The approved planning decision is sound and maps almost one-to-one onto the live code, but the implementation grounding pass surfaces two execution realities the planning brief did not have to resolve and the implementation must: **how the multi-route loop behaves** (retry budget, ordering, fail-fast) and **how route-aware liveness gets tested at all**, given that every existing bring-up/go-live test runs `dry_run: true` and therefore never reaches `checkLiveness` (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`). Liveness only executes on the non-dry-run branch (`deploy-core.ts:302`, `:373`), and non-dry-run `runBringUp`/`runGoLive` stand up wrangler, REST, build-poll, and config-sync-smoke gating — so the route×status matrix cannot be exercised through the public runners without mocking the entire pipeline. That makes a small, directly-callable evaluator seam the load-bearing implementation decision, not the config field.

Everything else is a faithful, minimal-diff execution of the merged plan: one optional `worker.liveness_routes` field with `minItems: 1`, a reshaped-in-place `checkLiveness`, an additive `routes` evidence array, C1 go-live scoping, and the doc/blueprint reconciliation. No new subsystem, no new halt code, no `_schema_version` bump.

# Recommended Direction

**1. Reshape `checkLiveness` into a base+routes evaluator and export it for unit testing.**
Change the signature from `checkLiveness(url, phase)` to `checkLiveness(baseUrl: string, routes: string[], phase: string)` (`deploy-core.ts:201`). Join each route to the base with `new URL(route, baseUrl).toString()` — for the default `["/"]`, `new URL("/", "https://host.workers.dev/")` resolves to `https://host.workers.dev/`, byte-identical to today's bring-up target (`config.worker.workers_dev_url`) and today's go-live target (`https://${canonical_host}/`), so backward compatibility is exact. Routes are root-absolute paths (leading `/`).

Loop semantics (the planning brief left this open; I pin it to preserve current timing): probe routes **sequentially**, each route getting the existing full 5-attempt / 15s-backoff / 30s-timeout budget, **fail-fast** on the first route that cannot serve HTML 200. This keeps a single-route run timing- and behavior-identical to today and makes "a declared route is down" halt immediately with that route in context.

Export the function (`export const checkLiveness`) because no existing exported liveness seam exists and the test harness mocks `globalThis.fetch` globally (`deploy-core.test.ts:122`); a directly-callable evaluator is the minimal testable surface and avoids driving the full non-dry-run pipeline just to assert a 404-root pass. This is the one new exported symbol; it follows the file's existing `const`-arrow style.

**2. Config field, threaded through the strict chain in lockstep.**
- `project-deploy.schema.json`: add `"liveness_routes": { "type": "array", "minItems": 1, "items": { "type": "string" } }` to `worker.properties` (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json:22-35`); leave it out of the `worker.required` array so absent is valid and present-but-empty is rejected at the boundary.
- `contracts.ts`: add `liveness_routes?: string[]` to `ProjectDeployConfig.worker` (`:29-42`) and to `PrepHandoff.inputs` (`:68-91`).
- `projectConfigFromPrep`: add the field with the existing `undefined`-omitted spread, mirroring `build_poll_budget_seconds` (`deploy-core.ts:114`): `...(handoff.inputs.liveness_routes === undefined ? {} : { liveness_routes: handoff.inputs.liveness_routes })`.
- `SKILL.md`: add an optional `liveness_routes` row to the `prep` variant inputs (`SKILL.md:55-74`), described as "routes that must return HTML 200 for bring-up and go-live; defaults to `/`."

**3. Call sites resolve base origin + routes.**
- Bring-up (`deploy-core.ts:302`): `await checkLiveness(config.worker.workers_dev_url, config.worker.liveness_routes ?? ["/"], "validation/workers-dev-liveness")`. `workers_dev_url` reverts to a base origin.
- Go-live (`deploy-core.ts:373`): `await checkLiveness(\`https://${config.worker.canonical_host}\`, config.worker.liveness_routes ?? ["/"], "validation/custom-domain-liveness")`. Note the trailing `/` moves out of the literal into the route join.
- Both keep the `dryRun ? { skipped: true, reason: "dry_run" } : await checkLiveness(...)` wrapper unchanged, so the dry-run skipped shape is untouched.

**4. Additive per-route evidence.**
- `deploy-log.schema.json` `$defs/liveness` non-skipped variant (`:96-106`): add optional `"routes": { "type": "array", "items": { object: path, status_code, attempts, duration_seconds, additionalProperties:false } }` to `properties`; do not add it to `required`; keep the variant's `additionalProperties: false`.
- `contracts.ts` `HttpLivenessCheck` non-skipped member (`:132-140`): add `routes?: Array<{ path: string; status_code: number; attempts: number; duration_seconds: number }>`.
- The evaluator returns the non-skipped object whose scalar `url`/`status_code`/`attempts`/`duration_seconds`/`title` summarize the **first effective route** (`routes[0]`), with `routes` carrying every probed route. `_schema_version` stays `"1.0.0"`.

**5. Go-live ordering — C1 only.** No reorder of the mutation block (`deploy-core.ts:353-372`). Scoping the post-cutover probe (`:373`) to declared routes is the whole fix: a 404 root no longer fails a healthy cutover. C2 stays a recorded follow-up; do not add a pre-cutover gate or evidence event in this issue.

**6. Halt context.** Reuse `WORKERS_DEV_LIVENESS_FAILED` and `LIVENESS_HTTP_ERROR` (`halt-codes.ts:18,23`); add the failing `path` to the existing `context` map alongside `url`/`status_code` so per-route failures are diagnosable. No new halt code.

**7. Docs/blueprint.** SKILL.md liveness rows (`:134,140`) describe route-list probing and root-404 permissibility; the `advertising-landing-page` blueprint's "Pages Required: 1. Landing Page (`/`)" (line 1156) and `/` route emit (line 668) are corrected to state index-less, root-404 packages are supported by default — scoped to the homepage-mandate language only, leaving `validation/no-navigation` and `variant-manifest` contracts untouched.

# Risks

- **Test reachability is the real risk, not the field.** Without exporting the evaluator, the only way to test route-aware liveness is a full non-dry-run `runBringUp` with `globalThis.fetch`, wrangler, REST, and build-poll all mocked — brittle and far larger than the change. Mitigation: export `checkLiveness` and unit-test the route matrix directly (default `/`+200; root-404-but-routes-200 pass; mid-list route failure halts with that path; per-route evidence shape; first-effective-route scalar summary).
- **URL-join correctness.** `new URL(route, base)` is correct only when `base` is an origin (or origin+`/`) and routes are root-absolute. A `workers_dev_url` that ever carried a path segment would be truncated by a root-absolute route. Mitigation: routes are documented root-absolute; `workers_dev_url` is an origin per its restored role; assert the joined URLs in tests against the fixture's trailing-slash origin (`deploy-core.test.ts:81`).
- **Scalar-consumer drift.** Any reader of `liveness_check.url`/`status_code` as a scalar must keep working. Mitigation: scalars summarize `routes[0]`; grep evidence consumers before finalizing (the planning residual risk). The dry-run skipped variant is unchanged, so `evidence.liveness_check.skipped` assertions (`deploy-core.test.ts:175`) stay green.
- **`workers_dev_url` semantic migration.** The Phase-22 workaround project repointed `workers_dev_url` at a serving route; once it reverts to base-origin role, that project must move its path into `liveness_routes` or its bring-up probes the origin root. Mitigation: documented disambiguation in SKILL.md; this is a config migration for one project, not a code fallback.
- **Quickref/halt enum test.** `deploy-core.test.ts:608` asserts the halt enum matches `HALT_CODES` and quickref. Since no halt code is added, this stays green — but confirm no accidental code addition.

# Simpler Alternative

Keep `checkLiveness` unexported and test route-aware liveness only through a default-path regression plus a single non-dry-run integration test with a fully-mocked pipeline. Rejected: it buys a marginally smaller export surface at the cost of a heavy, fragile test that couples liveness assertions to wrangler/REST/build-poll mocking — the opposite of the codebase's tight per-unit test style. The export is one symbol and is the honest seam.

A second, smaller-still option exists for evidence: omit `routes` and rely on scalars. Rejected — it fails acceptance #5 (per-route evidence), which the plan locks.

# Checklist

- [ ] `checkLiveness(baseUrl, routes, phase)` reshaped in place, exported, sequential per-route, fail-fast, existing retry/timeout policy reused; `new URL(route, baseUrl)` join.
- [ ] Returns non-skipped object: scalars summarize `routes[0]`; `routes` array populated for every probe.
- [ ] `worker.liveness_routes` added to `project-deploy.schema.json` with `minItems: 1`, optional (not in `required`).
- [ ] `liveness_routes?: string[]` mirrored on `ProjectDeployConfig.worker` and `PrepHandoff.inputs`; mapped in `projectConfigFromPrep` with the undefined-omitted spread.
- [ ] Bring-up (`:302`) and go-live (`:373`) call the evaluator with base origin + `liveness_routes ?? ["/"]`; dry-run skipped wrapper unchanged; go-live trailing `/` moved into the route join.
- [ ] `deploy-log.schema.json` non-skipped `$defs/liveness` gains optional `routes` array (path, status_code, attempts, duration_seconds; `additionalProperties:false`); `HttpLivenessCheck` mirrored; `_schema_version` stays `"1.0.0"`.
- [ ] Failing-route `path` added to halt `context`; no new halt code.
- [ ] SKILL.md prep input row + liveness rows updated; `advertising-landing-page` blueprint root-page mandate corrected (lines 1156, 668), validator contracts untouched.
- [ ] Tests: default `/`+200 unchanged (bring-up & go-live); root-404 + declared routes 200 passes; mid-list route failure halts with that path; per-route evidence recorded; first-effective-route scalar summary; go-live not reported failed when declared routes serve 200; fixtures updated for the new field.
- [ ] `bun run hooks:typecheck` and the deploy-core suite green.

## Rebuttal Addendum

Rebuttal against Codex's independent implementation position (`implementation/codex.md`). We converge on the entire execution center: thread one optional `worker.liveness_routes` with `minItems: 1` through the strict chain, reshape `checkLiveness` in place (keep the 5-attempt / 30s / HTML-200 policy), default the effective list to `["/"]`, extend evidence additively with optional `routes` while keeping the scalars required and summarizing the first effective route, hold `_schema_version` at `"1.0.0"`, do C1 only with no new halt code, and correct the blueprint's root-page mandate. The deltas are narrow.

- **Test strategy — the one genuine implementation fork; I hold my position with a concession.** Codex's only test guidance is "focused non-dry fetch stubs for bring-up and go-live, not only schema fixture edits" (`implementation/codex.md`), i.e. exercise the route matrix by driving non-dry `runBringUp`/`runGoLive` with `globalThis.fetch` stubbed. Grounded in the harness, that understates the cost: liveness sits on the non-dry branch (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:302`, `:373`), and a non-dry run first stands up wrangler, REST, build-poll, and config-sync-smoke gating before liveness is ever reached — so "stub fetch" is really "mock the entire deploy pipeline," and the suite's `beforeEach` deliberately makes any unexpected `fetch` throw (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`). Exporting the reshaped evaluator is the minimal honest seam to assert the route×status matrix directly. **Concession:** Codex's underlying instinct is right that an export-only unit test never proves the call sites pass the correct base+routes. I fold that in — the export covers the matrix, and a lightweight default-path assertion (or a wiring check that the call sites resolve `liveness_routes ?? ["/"]` against the right origin) covers call-site wiring. Export plus one wiring assertion, not a full mocked pipeline.

- **URL join helper — substance conceded, extraction declined.** Codex names the route join "the most bug-prone implementation detail" and proposes "a small pure helper" built on the platform `URL` API (`implementation/codex.md`). I agree on the substance — use `new URL(route, baseUrl)`, never string concatenation, and assert the joined URLs in tests against the fixture's trailing-slash origin (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`). But after the reshape the join lives in exactly one place — the evaluator's per-route loop, since both call sites now hand the evaluator a base + route list. A separate pure helper for a single-use one-liner is abstraction the codebase does not need (YAGNI); inline `new URL(route, baseUrl).toString()` inside the loop is the smaller diff and is just as testable through the exported evaluator. I keep it inline.

- **Go-live base trailing slash — a non-fork; both are byte-identical.** Codex's checklist passes go-live `https://${canonical_host}/` as the base (`implementation/codex.md`); my position strips that trailing slash. Because routes are root-absolute, `new URL("/", "https://host")` and `new URL("/", "https://host/")` both resolve to `https://host/` — identical for every root-absolute route. There is no behavioral difference. I keep the no-trailing-slash form because it reads cleaner once the slash belongs to the route, but I record that either base string is correct; this is not a decision that needs adjudication.

- **Where Codex adds a point I endorse: repair the brief before `I-ready`.** Codex correctly foregrounds that `implementation/plan.md` is still the seeded placeholder and must be rewritten from the approved planning synthesis before execution is marked ready (`implementation/codex.md`; confirmed against `issues/open/deploy-liveness-routes/implementation/plan.md`, all sections "Pending planning approval"). This is not a fork — it is the implementation synthesis step that follows this rebuttal round. I endorse it; my position's checklist is execution-grade input for that synthesis, not a substitute for it.

Net: adopt the shared execution center; the only real fork is the test seam, where I hold "export the evaluator" over Codex's mocked-pipeline approach while conceding a call-site wiring assertion; inline the `new URL` join rather than extracting a helper; treat the go-live base slash as a non-difference; and agree the placeholder `implementation/plan.md` must be synthesized before `I-ready`. No fork blocks implementation synthesis. Codex's rebuttal addendum not read (still pending).

## Addendum Log

- 2026-06-16 — Independent implementation position written from approved `planning/plan.md` plus a live grounding pass over `deploy-core.ts` (`checkLiveness`, both call sites, `projectConfigFromPrep`), `contracts.ts`, `project-deploy.schema.json`, `deploy-log.schema.json`, `halt-codes.ts`, `deploy-core.test.ts`, and `SKILL.md`. Pinned the open execution details the plan deferred: sequential fail-fast per-route loop reusing the existing retry policy, `new URL` base+route join (byte-identical default), and exporting the evaluator as the minimal test seam. `implementation/codex.md` not read for this pass (pending scaffold).
- 2026-06-16 — Claude implementation rebuttal addendum written against Codex's independent implementation position. Held "export the evaluator" over Codex's non-dry mocked-pipeline test approach (conceded a call-site wiring assertion); declined extracting a separate URL-join helper in favor of an inline single-use `new URL` join; recorded the go-live base trailing slash as a byte-identical non-fork; endorsed Codex's point that the placeholder `implementation/plan.md` must be synthesized before `I-ready`. Codex's rebuttal addendum not read (still pending).
