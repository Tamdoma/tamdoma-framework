# Position

The synthesized planning brief is execution-ready in *intent*, but the implementation phase has a real workflow gap and several execution-grade ambiguities the brief does not pin. Specifically:

1. `implementation/plan.md` is still the P-draft scaffolding stub (50 lines, every section "Pending"). The first concrete implementation work is migrating the planning brief into a fully-populated execution plan with inherited intent + 16 execution-grade workstreams. The brief's planning-side workstreams (A–P) translate to implementation steps but are not yet authored as such in `implementation/plan.md`.
2. The implementation-phase contract embedded in `planning/plan.md` (lines 217–234) lists 14 ordered steps. Two ordering claims need correction, three steps need execution-grade detail, and at least four shared utilities should be extracted before any subroutine body lands.
3. The named billable smoke-test gate (planning Workstream O) is positioned at step 12 — *after* all 14 subroutine bodies and the test harness are direct-authored. If the operator answers N at the gate, an entire connector body can't be production-verified. The gate's existence + cost must be surfaced as a *pre-implementation operator briefing* AskUserQuestion at implementation kickoff, not as a late prompt.
4. The empirical-verification-gate decision (auto-zone vs explicit-zone branch) needs a *persistent runtime record*, not an inline constant in connector code.
5. The 5 JSON Schemas (`purchase-log`, `purchase-index`, `slug-template-rules`, `operator-supplied-candidates`, `account-status-report`, plus `noise-domains.json`) plus 14 TypeScript subroutine bodies plus the test harness is a large surface; without code-generation discipline (schema → TypeScript types) the connector data classes will drift from the schemas during implementation.
6. Several primitives are mentioned in passing in the planning brief (atomic write, halt-with-rename, semaphore-bounded concurrency, Bun-native fetch with redirect-chain capture, idempotency-key sequencing) without a single shared-utility surface. They will silently be re-implemented inconsistently across subroutines if not extracted up front.
7. The 7-step Skill Creation Standard implementation contract (compose handoff → meta-create-skill → verify → direct-author → re-verify) is correct but the *direct-author order* the brief proposes (`validation/preflight` first, then `prep/*`, then `connectors/*`, then `validation/verify-activation`, then `validation/post-purchase`, then `phases/*`) inverts the dependency graph. Connectors should land first because all other subroutines depend on them; then `prep/*`; then `validation/*`; then `phases/*`.

# Recommended Direction

## Corrections to the implementation contract

### IC1. Run empirical verification + meta-create-skill scaffold in parallel, not strictly sequentially

Planning brief contract step 1 says "non-billable empirical verification first," step 2 says "compose handoff JSON," step 3 says "spawn Task subagent invoking `meta-create-skill`." This forces sequential execution.

But the meta-create-skill scaffold's input contract — `name`, `description`, `output-type: artifact`, `process-steps`, `validation-checks`, and the 14-entry `subroutines` array — is fully determined by the *planning* brief and does not depend on which CF endpoints are empirically verifiable. Scaffold and verification are independent up to the point where a subroutine body needs to consume captured response shapes.

**Pin the parallel ordering:**

- **Track 1 (empirical verification)**: capture non-billable response shapes; persist as fixtures under `test/fixtures/empirical/<run-id>/`; produce a single decision artifact `data/empirical-verification-decisions.json`.
- **Track 2 (scaffold)**: compose handoff JSON; invoke `meta-create-skill`; verify generated `SKILL.md` + 14 subroutine folders + `kit/quickref.md` template-stub + `scripts/.gitkeep`; run `bun run skills:scan --json`.
- **Convergence (direct-authoring)**: blocked on both tracks. Connector bodies read the decision artifact at runtime to select branches.

This compresses wall-clock without losing the verification-gates-block-billable-work invariant.

### IC2. Add a pre-implementation operator briefing AskUserQuestion BEFORE Track 1

The planning brief surfaces the smoke-test gate's cost at step 12. The operator's first encounter with the cost and the post-test cleanup procedure (transfer-out or domain-letter-delete via support, since registrations are non-refundable) is at the moment of approval. By then all 14 subroutine bodies + harness already exist, the operator either approves a real registration (capturing a fixture) or halts implementation with a connector that can't be production-verified.

**Pin a pre-implementation briefing AskUserQuestion** as the very first step of the implementation phase, before Track 1 begins:

```
Implementation kickoff — operator commitments

1. CF account for non-billable verification (any account; no domain registered).
2. CF account + funded payment method + intent to register one throwaway domain
   for the billable smoke-test gate. Expected cost: $<X> in your billing currency.
   Cleanup: transfer-out OR domain-letter-delete via Cloudflare support.
   Registrations are non-refundable; cleanup does not reverse the charge.
3. Approximate wall-clock for full implementation: <Y> hours (split across
   verification + scaffold + direct-authoring + harness + smoke-test gate).

Proceed (Y), defer (N).
```

On Y: record the operator's commitment in the implementation log; proceed. On N: halt the implementation phase before any work; record reason; the operator can resume later.

This is the same gate Workstream O describes, hoisted to the start of implementation so the operator's commitment is upstream of all the work that depends on it.

### IC3. Reverse the direct-author order: connectors first, phases last

The planning brief (step 7, line 227) recommends: `validation/preflight` → `prep/*` → `connectors/*` → `validation/verify-activation` → `validation/post-purchase` → `phases/*`.

Dependency analysis says connectors are leaves. `validation/preflight` calls `connectors/cf-zone-list` (zone-count threshold). `prep/check-availability` calls `connectors/cf-registrar-register`'s shared HTTP layer (rate-limit, backoff, idempotency-key persistence). `phases/per-network` orchestrates everything.

**Reverse the order**:

1. **Shared utilities first** (`connectors/_shared/` if the partition contract supports a shared subdir; else pin them as named modules under each connector with cross-imports):
   - `_shared/http-cf.ts`: Bun-native `fetch` wrapper for CF API; encodes `Authorization: Bearer <token>` header; injects `User-Agent`; routes through the semaphore; encodes 429 backoff (`cf_api_initial_backoff_seconds * 2^retry`, max `cf_api_max_retries`); distinguishes 429-retry from quota-exhausted from billing-failure from currency-mismatch; returns `Result<T, CfApiError>`.
   - `_shared/http-public.ts`: Bun-native `fetch` wrapper for homepage classification (no CF auth); manual redirect following with chain capture; cert-error retry to `http://`; explicit `AbortSignal.timeout()`; HTML body returned alongside `redirect_chain`, `final_url`, `http_status`.
   - `_shared/semaphore.ts`: per-account concurrency limiter; bounded by `domain.cf_purchase_max_concurrent_per_account`; uses `Promise.allSettled` semantics under the hood; emits halt on quota-exhausted regardless of remaining slot capacity.
   - `_shared/atomic-write.ts`: `writeAtomic(path, content)` writes to `${path}.tmp.<pid>.<rand>` then `fs.renameSync` to final path. Used by purchase_log.json, purchase-index.json, ledger, account-status-report.json, account-status-cache/*.
   - `_shared/halt.ts`: `halt(code, message, context)` — records `phase_log[]` entry with `status: failed`, `halt_reason: <code>`; renames `08-domain/` to `08-domain.failed.<ISO-timestamp>/`; releases per-account lockfiles; throws a tagged error class consumed by `phases/per-network` orchestration to abort the network without partial commits.
   - `_shared/idempotency-key.ts`: `deriveKey(network_id, site_id, domain, scope)` returns `sha256(...).slice(0, 16)`; `persistKey(key, scope)` writes to purchase_log BEFORE the POST is issued; `lookupExisting(scope, account_id, name)` queries the documented lookup endpoint to detect "the original POST succeeded" before retry.
2. **Connectors** (depend only on shared utilities): `connectors/cf-zone-list` → `connectors/cf-registrar-register` → `connectors/cf-zone-resolve`.
3. **Prep subroutines** (depend on connectors): `prep/generate-slug-candidates` → `prep/check-availability` → `prep/operator-approve`.
4. **Validation subroutines** (depend on connectors + shared utilities): `validation/preflight` → `validation/verify-activation` → `validation/post-purchase`.
5. **Phases** (orchestrate everything): `phases/dry-run-availability` → `phases/account-status-report` → `phases/per-site` → `phases/rollback` → `phases/per-network`.

`phases/per-network` is intentionally last because it integrates everything; the test harness runs it end-to-end against fixtures.

### IC4. Persistent empirical-verification-decisions artifact

The brief's "auto-zone branch is unlocked only after empirical verification confirms the response shape" decision needs a persistent runtime record. Inline constants drift; comments rot.

**Pin** `data/empirical-verification-decisions.json` with shape:

```json
{
  "_schema_version": "1.0.0",
  "_verification_run_id": "<uuid>",
  "verified_at": "<ISO>",
  "verified_against_account_id": "<cf-account-id>",
  "verified_against_account_label": "<pool-label>",
  "auto_zone_branch_enabled": false,
  "registration_response_zone_shape_captured": false,
  "registration_status_endpoint_path": "/accounts/{account_id}/registrar/registrations/{name}/status",
  "registrations_lookup_endpoint_path": "GET /accounts/{account_id}/registrar/registrations",
  "registrar_enrollment_endpoint_path": "<documented-or-null>",
  "registrar_enrollment_endpoint_status": "documented|operator-fallback",
  "billing_payment_methods_endpoint_path": "<documented-or-null>",
  "billing_payment_methods_endpoint_status": "documented|operator-fallback",
  "contacts_redaction_endpoint_path": "<documented-or-null>",
  "contacts_redaction_endpoint_status": "documented|operator-fallback",
  "registration_status_clienthold_field_name": "<captured-or-null>",
  "fixture_paths": {
    "domain_check": "test/fixtures/empirical/<run-id>/domain-check.json",
    "zones_list": "test/fixtures/empirical/<run-id>/zones-list.json",
    "registrar_registrations_list": "test/fixtures/empirical/<run-id>/registrar-registrations.json",
    "registration_status": "test/fixtures/empirical/<run-id>/registration-status.json"
  },
  "notes": "<free-text>"
}
```

`connectors/cf-zone-resolve` reads this at startup to choose its branch. `validation/preflight` reads it to know whether each preflight check uses a documented endpoint or routes to operator-confirmation fallback. If the file is missing or schema-invalid, the connector defaults to the safest branch (explicit-zone) and preflight defaults to operator-confirmation for every uncertain endpoint.

A `data/empirical-verification-decisions.schema.json` JSON Schema enforces shape.

### IC5. Schema-to-types code generation

Five JSON Schemas (purchase-log, purchase-index, slug-template-rules, operator-supplied-candidates, account-status-report) plus the new empirical-verification-decisions schema (six total) need to be consumed by TypeScript subroutine bodies. Hand-typing data classes against schemas is exactly where drift happens — a schema field added later is silently missing from the data class.

**Pin** a `bun run schemas:gen` step in the skill's `scripts/` folder. Use `json-schema-to-typescript` (small, well-known library; pure dev-dep). The script reads each `data/*.schema.json` and writes `src/generated/<name>.types.ts`. Subroutine bodies import the generated types only; never re-declare them. The `bun run schemas:gen` is added to `bun run hooks:typecheck`'s pre-step so a schema change without re-gen breaks typecheck.

If a third-party dep is undesirable, the simpler fallback is a 30-line walker that handles the schema features actually used (string, integer, number, boolean, object, array, enum, oneOf-discriminated-union); reject if the union complexity grows.

### IC6. Test fixture taxonomy

The harness's acceptance criteria (~30 bullets) each need a fixture + assertion. Without taxonomy the fixtures pile up unstructured.

**Pin** the layout:

```
test/
├── fixtures/
│   ├── empirical/<verification-run-id>/        # captured non-billable shapes from Track 1
│   ├── smoke-test/<smoke-test-run-id>/         # captured live registration from Workstream O
│   ├── api/
│   │   ├── domain-check/{success,unavailable,premium,batch-20,format-invalid}.json
│   │   ├── registrations/{201-success,202-non-terminal,quota-exhausted,billing-failure,currency-mismatch,422-format,429-rate-limit}.json
│   │   ├── registration-status/{succeeded,failed,timeout-mid-poll,clienthold-clears,clienthold-persists}.json
│   │   ├── zones/{auto-zone-from-registration,zone-already-exists,zone-create-success,zone-create-422}.json
│   │   ├── registrar-registrations/{paginated-3-pages,empty,partial-pagination}.json
│   │   ├── tokens-verify/{success,scope-missing,fingerprint-mismatch}.json
│   │   └── homepage/{single-link-clear,many-links-ambiguous,no-links,unreachable,redirect-chain,wp-default}.html
│   └── network/
│       ├── 10-site-clean.json                    # network config + ledger snapshots
│       ├── 10-site-2-fingerprint-fail.json       # multi-account preflight partial-failure
│       ├── 10-site-no-viable-after-regen.json
│       ├── 10-site-operator-supplied.json        # mix of generated + operator-supplied candidates
│       └── 50-zone-account-status-report.json    # account-status-report acceptance fixture
├── unit/                                         # one per shared utility + one per connector
└── integration/                                  # one per phase, end-to-end against fixtures
```

Each acceptance-criteria bullet maps to one integration test asserting the halt code, ledger state, file contents.

### IC7. Implementation log discipline

Recording each direct edit, empirical capture, and gate decision is mandated by the planning brief but doesn't have a pinned location.

**Pin** `.spec/issues/I-draft-cf-domain-purchaser/implementation-log.md` (or under the worktree's issue root if that's the canonical control point — verify against active worktree rule). Record:

- Implementation kickoff briefing AskUserQuestion timestamp + operator's Y/N + free-text commitment.
- Each empirical capture: endpoint hit, account ID, response shape captured, fixture path written, decision impact (e.g., "auto-zone branch unlocked", "registrar-enrollment routes to operator-fallback").
- Each direct edit: file path, rationale ("post-generation enrichment of template-scaffolded file" / "shared utility extraction" / "schema-to-types generation"), framework verification result.
- Each smoke-test gate decision: AskUserQuestion text shown, operator response, fixture captured (if Y), implementation-phase halt timestamp (if N).
- Each `bun run framework:verify` invocation result (after each major workstream).
- meta-create-skill version pinned at the time of invocation; Bun version pinned at session start.

### IC8. Halt-on-failure rename helper centralization

The brief mentions "halt-on-failure renames the failed site's output to `08-domain.failed.<ISO-timestamp>/`" once (Workstream M). It's easy to forget on individual halt paths. Centralize in `_shared/halt.ts` (per IC3) so it's impossible to halt without renaming.

The same utility releases per-account lockfiles acquired in `validation/preflight`, so a halt mid-network doesn't strand locks for the staleness window.

## Missing primitives to add to `implementation/plan.md`

### IM1. Pre-flight kickoff briefing as the first checklist item

Per IC2, add a new Workstream A0 (or rename A to "Implementation kickoff and verification setup") whose first step is the operator-briefing AskUserQuestion.

### IM2. Shared-utility partition

`connectors/_shared/` (or equivalent shared module location per skill-shape-contract) holds the six shared utilities from IC3. Lands before any other connector body.

If the skill-shape-contract does NOT support a shared sub-folder under a partition, the alternative is `connectors/_internal-shared/` as a hidden sibling, or hoisting them to the skill root as `_shared/`. Verify against the framework partition vocabulary; default to `_shared/` at skill root since the planning brief's recognized partitions list (line 38 of the contract) does not include a sub-shared convention but does support arbitrary partition names.

### IM3. Bun version + meta-create-skill version pin

Record both at implementation kickoff (in the implementation log) so resume sessions verify match before continuing. Mismatch halts with a manual reconcile step.

### IM4. Pre-commit verification cadence

`bun run hooks:typecheck` + `bun run framework:verify` + `bun run skills:scan --json` after each workstream completion (not just at the end). Catches subroutine-shape drift early. Each invocation result lands in the implementation log.

### IM5. Mock generator script

`bun run mocks:gen` reads `test/fixtures/empirical/<run-id>/` captures and emits `test/fixtures/api/*` mocks where the captured shape applies. Reduces hand-mock drift from real CF responses. This is a one-shot ergonomic helper, not a runtime dependency.

### IM6. Operator-supplied-candidates parser hardening

Workstream C's operator-supplied-candidates path needs a single robust parser:

- Read `08-domain/operator_supplied_candidates.json`; absent → `loaded: false, candidates: []`; ENOENT is not an error.
- Schema-validate against `data/operator-supplied-candidates.schema.json` strictly; non-conforming → halt `OPERATOR_SUPPLIED_CANDIDATES_SCHEMA_INVALID: <site_id>` with the schema validation error verbatim. No silent skipping.
- Per-candidate format validation (lowercase-hyphen, 4–32 chars, no leading/trailing/double hyphen, no all-numeric, valid TLD per CF Registrar) — failures land in `candidates_filtered_pre_approval[]` with `reason: "format_invalid"` (per planning brief Workstream C).
- The parser is a unit-tested helper; bake into `prep/generate-slug-candidates`.

### IM7. AskUserQuestion option-count chunking

A 50-site network × 5 post-filter candidates per site = 250 options in a single AskUserQuestion. The framework's `AskUserQuestion` may not render 250 options well.

Pin `domain.operator_approval_max_sites_per_round` (default 25). When exceeded, the approval matrix chunks across multiple AskUserQuestion rounds within the same `phases/per-network` invocation; the operator sees one round per chunk; regen-budget is per-chunk per-site (not network-wide).

This is from Claude's planning-position risk #8 ("Operator-approval AskUserQuestion render limits") and was not explicitly carried into the synthesized planning brief. Add to network-config (32nd field) and Workstream E.

### IM8. Failed-site resume contract sharpening

Workstream M says "halt-on-failure renames `08-domain/` to `08-domain.failed.<ISO-timestamp>/`." Resume contract: when `phases/per-site` runs, it ignores `08-domain.failed.*/` directories (they're forensic snapshots, not state) and writes a fresh `08-domain/` from scratch with the sticky-assignment hosting account preserved from the ledger.

The implementation must clearly distinguish "no `08-domain/` exists → fresh attempt" from "`08-domain/` exists with non-final state → resume in place" from "only `08-domain.failed.*/` exists → fresh attempt with sticky assignment from ledger."

Pin in `phases/per-site` startup logic; cover with integration test.

## Refinements to specific workstreams

### IR1. Workstream B (empirical verification) — add a second pass for the `registrations` shape if smoke-test approves

The non-billable empirical pass cannot capture the `POST /registrar/registrations` response shape (it's billable). After the smoke-test gate (Workstream O) captures one live registration, re-update `data/empirical-verification-decisions.json` with `registration_response_zone_shape_captured: true|false` based on the actual shape. If the registration response did include a usable zone object, *now* unlock the auto-zone branch and re-run the integration tests with that branch active. If not, stay on explicit-zone.

This makes the smoke-test gate pull double duty: confirms purchase pipeline AND empirically resolves the auto-zone branch decision.

### IR2. Workstream G (registration) — explicit handling of 5xx vs 4xx vs network-error

The brief covers 429, quota-exhausted, billing-failure, currency-mismatch, polling timeout, and terminal-failed. It does NOT enumerate 5xx (CF-side outage) vs 4xx-other (e.g., 422 for malformed registration body) vs network error (connection reset).

Pin three error classes:

- 5xx response: retry per `cf_api_initial_backoff_seconds * 2^retry`, max retries; after exhaustion halt `CF_REGISTRAR_OUTAGE: <last-status>` with retry advice.
- 4xx-other (not 429, not premium, not currency-mismatch): halt `CF_REGISTRATION_REJECTED: <status> <body>` immediately; do not retry.
- Network error (timeout, ECONNRESET): treated as "lost response" — call the lookup endpoint to detect prior success before retry; if not found, retry up to `cf_api_max_retries` then halt `CF_REGISTRATION_NETWORK_FAILURE`.

Each path lands in `_shared/http-cf.ts`'s `Result<T, CfApiError>` discriminated union.

### IR3. Workstream P (account-status-report) — homepage HTML extractor pin

Workstream P uses Bun-native fetch. The HTML extractor is unspecified.

Pin: regex-based outbound-link extraction is sufficient for v1:

```typescript
const LINK_RE = /<a[^>]+href=["']([^"']+)["'][^>]*>/gi;
```

Hostname canonicalization: strip leading `www.`, lowercase, strip default ports, fail on invalid URLs (those become non-matches, not exceptions). No DOM library, no third-party dep. If the operator's homepage HTML pathologically nests `<a>` inside attribute values or comments and the regex over-matches, add a follow-up issue to upgrade to `node-html-parser`; do not preemptively pull in a DOM lib.

### IR4. Workstream P — concurrent fetch streaming

Workstream P streams per-account Markdown table rows as they complete, not blocking on the slowest account. Implementation pattern: each account is a `Promise<AccountReport>`; as each resolves, its Markdown row is printed to stdout immediately; the JSON aggregate is built from `await Promise.all(...)` at the end. Console output ordering may interleave across accounts but each per-account block is contiguous (each account writes its own block atomically with a process-level lock or a ring buffer).

For v1 the simplest pattern: each account's Markdown block is built fully in memory then written in one `console.log` call; ordering by completion order is acceptable.

# Risks

1. **meta-create-skill version drift mid-implementation.** The handoff JSON shape may evolve; if a regression lands in `meta-create-skill` after Track 2 starts but before Track 1 completes, scaffold output drifts. Pin: capture meta-create-skill's `version` from its frontmatter at handoff-compose time; fail fast if it doesn't match the version recorded in the implementation log on resume.

2. **Schema-to-types gen needs maintenance discipline.** If a developer edits `data/*.schema.json` without re-running `bun run schemas:gen`, generated types lag. Mitigation: `bun run hooks:typecheck` runs `schemas:gen` first; if generated content drifts vs current files, typecheck fails. Document in `kit/quickref.md`.

3. **Empirical verification incompleteness.** Some endpoints (Registrar enrollment, billing payment-methods, contacts/redaction) may not have public CF API documentation. Mitigation per planning brief: route to operator-confirmation fallback. Concrete: each fallback path appends an entry to `purchase_log.preflight_notes[].operator_confirmations[]` with the literal text shown to the operator and the timestamp.

4. **Test mocks drift from real CF responses over time.** CF API surface evolves. Mitigation: a quarterly re-verification job (out of scope v1) re-runs Track 1 captures and diff against current fixtures; failures file a follow-up issue. For v1 the smoke-test gate captures a single point-in-time fixture.

5. **Bun version drift.** Bun is a fast-moving runtime; an upgrade may change `fetch` redirect semantics or `AbortSignal.timeout()` behavior. Mitigation: pin Bun version in skill's `package.json` `engines.bun` field; verify at session start.

6. **Concurrent two-track wall-clock mismatch.** If Track 1 (empirical verification) finishes much faster than Track 2 (meta-create-skill scaffold + framework verify), or vice versa, the implementation phase wastes operator time. Realistic: Track 1 is 30–60 min (one operator-supplied test account, ~10 endpoints to hit); Track 2 is 10–20 min (one Task subagent invocation + verification). They're in similar ballparks; tracks-in-parallel is a wall-clock win, not a critical path optimization.

7. **AskUserQuestion option-count overflow at 50+ sites × multiple post-filter candidates.** Per IM7, `operator_approval_max_sites_per_round` chunks across rounds. Risk: chunking interacts with regen-budget bookkeeping (per-chunk vs network-wide). Mitigation: regen-budget is per-site per-network, not per-chunk; chunking only changes how many sites the operator sees per AskUserQuestion call.

8. **Sticky-assignment picker duplication drift.** Leaf 11's `prep/pick-hosting-account` and this skill's local copy may diverge over time. Mitigation: both subroutines reference each other in TODO comments; framework-level audit catches drift; v1.1 issue extracts to a shared subroutine if drift becomes a problem.

9. **Per-account lockfile staleness window.** `cf_account_lock_max_age_seconds` (default 3600) means a stale lock from a crashed previous invocation survives up to 1 hour. Concurrent runs during that window halt with `HOSTING_ACCOUNT_LOCKED_BY_OTHER_NETWORK` even though the previous run is gone. Mitigation: documented in `kit/quickref.md`; operator can `rm` the stale lockfile manually if certain the previous run is dead.

10. **Empirical-verification gate decision artifact stale across operator changes.** If the operator switches CF accounts (different account_id) between verification and a later run, the artifact's `verified_against_account_id` no longer matches. Mitigation: every connector reads `verified_against_account_id` from the artifact and compares to the active account; mismatch halts `EMPIRICAL_VERIFICATION_ACCOUNT_MISMATCH` with re-run instruction.

# Simpler Alternative

Skip the meta-create-skill scaffold entirely and hand-author the skill folder directly.

Trade-off: violates the Skill Creation Standard from `SERIES.md` (which exists for skill-shape-contract enforcement and consistency across the framework). Reject — the standard exists to prevent snowflakes; bypassing it for one skill defeats the standard's purpose. The 10–20 min Track 2 cost is acceptable.

A weaker simpler alternative: skip the schema-to-types code generation; hand-type data classes against the schemas. Trade-off: silent drift between schemas and TypeScript types as either evolves. Reject — the discipline cost (one `bun run schemas:gen` step in `bun run hooks:typecheck`) is small; the drift cost is real.

A genuinely-simpler simpler alternative: do not extract the six shared utilities (IC3) up front; let each subroutine inline its own atomic-write, halt-with-rename, semaphore. Trade-off: 14 subroutines × inconsistent error handling = guaranteed bugs. Reject — extraction is a one-time small cost; the consistency benefit is large.

# Checklist

- [ ] **Workstream A0 — Implementation kickoff briefing** (NEW, per IC2): operator-briefing AskUserQuestion with explicit cost + commitment + wall-clock. Record Y/N in implementation log; halt phase on N.
- [ ] **Workstream A1 — Implementation/plan.md migration** (NEW): rewrite the stub `implementation/plan.md` from the synthesized planning brief into a fully-populated execution plan with Inherited Intent Snapshot + Implementation Scope + Non-Goals + Deliverables + Complexity Posture + Risks + Ordered Execution Structure (16 workstreams) + Review Addendum + Regression Checklist + Rollout Notes + Done Means + Addendum Log.
- [ ] **Track 1 — Empirical non-billable verification** (parallel with Track 2): capture all non-billable shapes; emit `data/empirical-verification-decisions.json`; emit `test/fixtures/empirical/<run-id>/*`. Endpoints: `/user/tokens/verify`, `POST /registrar/domain-check` (batch 20), `GET /registrar/domain-search`, `GET /zones`, `GET /accounts/{id}/registrar/registrations` (paginated), Registrar enrollment / billing / contacts (documented or operator-fallback).
- [ ] **Track 2 — meta-create-skill scaffold** (parallel with Track 1): compose `dev-cf-domain-purchase` handoff JSON with the 14-subroutine list; spawn Task subagent invoking `meta-create-skill`; verify generation; run `bun run skills:scan --json`.
- [ ] **Convergence gate**: both tracks complete; framework verify passes; operator-supplied test account fingerprint matches across captures.
- [ ] **Workstream B0 — Shared utilities** (NEW, per IC3 + IM2): `_shared/http-cf.ts`, `_shared/http-public.ts`, `_shared/semaphore.ts`, `_shared/atomic-write.ts`, `_shared/halt.ts`, `_shared/idempotency-key.ts`. Each unit-tested.
- [ ] **Workstream B1 — JSON Schemas + types**: author `data/purchase-log.schema.json`, `data/purchase-index.schema.json`, `data/slug-template-rules.json`, `data/operator-supplied-candidates.schema.json`, `data/account-status-report.schema.json`, `data/empirical-verification-decisions.schema.json`, `data/noise-domains.json`. Run `bun run schemas:gen` (per IC5).
- [ ] **Workstream C — Connectors**: `connectors/cf-zone-list`, `connectors/cf-registrar-register`, `connectors/cf-zone-resolve`. Each consumes `_shared/*`; each unit-tested against `test/fixtures/api/*`.
- [ ] **Workstream D — Prep subroutines**: `prep/generate-slug-candidates` (per IM6 hardened parser), `prep/check-availability`, `prep/operator-approve` (per IM7 chunking).
- [ ] **Workstream E — Validation subroutines**: `validation/preflight` (multi-account, partial-failure halt, lockfile acquisition), `validation/verify-activation` (clientHold check + multi-resolver poll + TTL recording), `validation/post-purchase` (schema-valid + ledger advance + index updated).
- [ ] **Workstream F — Phases**: `phases/dry-run-availability`, `phases/account-status-report` (per IR3 + IR4), `phases/per-site` (per IM8 resume contract), `phases/rollback`, `phases/per-network` (last; integrates everything).
- [ ] **Workstream G — Test harness**: integration tests one-per-acceptance-criterion-bullet; mocks via `bun run mocks:gen` from empirical captures (per IM5).
- [ ] **Workstream H — Quickref body**: per planning brief Workstream N; LEADS with operator-burden walkthrough; covers account-reuse model, account-status-report workflow, operator-supplied-candidates workflow, smoke-test gate procedure, security boundary, all operator flags.
- [ ] **Workstream I — Leaf 1 coordination**: this skill lands its own 31 network-config field additions + new `domain_ready` ledger state + `08-domain/` filesystem folder + 32nd field `domain.operator_approval_max_sites_per_round` from IM7; file coordination ask in Leaf 1's addendum log; do not block on Leaf 1 schema sync.
- [ ] **Workstream J — Leaf 11 coordination**: file in Leaf 11's addendum log: `DOMAIN_NOT_READY` halt-condition contract reads `08-domain/purchase_log.json` and asserts `propagation_check.all_resolved == true` AND `cf_assigned_hosting_account_id` matches Leaf 11's resolved hosting account. No Leaf 11 code changes in this issue.
- [ ] **Workstream K — Smoke-test gate** (mid-late, before phases declared ready): operator-approved AskUserQuestion with concrete slug + TLD + cost + cleanup procedure; on Y, capture live `registrations` POST + `registration-status` poll into `test/fixtures/smoke-test/<run-id>/`; re-update `data/empirical-verification-decisions.json` with `registration_response_zone_shape_captured` + auto-zone branch unlock decision (per IR1); re-run integration suite with the captured fixture; on N, halt phase.
- [ ] **Workstream L — Final framework verification**: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`, full integration suite. All must pass before declaring `I-ready`.
- [ ] **Workstream M — Implementation log close**: record completion timestamps; record Bun + meta-create-skill versions used; record fixture run-ids; record smoke-test outcome.
- [ ] **State advance**: I-draft → I-synth (after both consultant files have substantive independent positions + rebuttal addendums) → I-synth → I-ready (after synthesis approval).

## Rebuttal Addendum

Codex's independent implementation position lands the same load-bearing argument Claude's position lands: `implementation/plan.md` is a P-draft stub, not an execution contract; the first concrete implementation action is migrating the synthesized planning brief into a fully-populated execution plan, and only then does scaffolding + empirical verification + connector authoring + smoke-test gate run. Both positions agree on path 1 topology invariance, on meta-create-skill scaffolding via handoff JSON, on non-billable empirical verification before billable, on the explicit-zone branch as default with auto-zone unlocked only by empirical proof, on the named operator-approved smoke-test gate as the billable boundary, on cross-leaf coordination as a minimal-edit final step, on the read-only constraint for `phases/account-status-report`, and on the simpler-alternative-as-internal-milestone framing.

Convergence is broad enough that the implementation phase has a clear shared spine. The rebuttal targets four areas where Codex's position omits primitives that Claude's position pins, two areas where Codex's framing is sharper than Claude's and Claude concedes, and three real forks the synthesis must resolve.

### Convergences (no rebuttal needed)

1. **`implementation/plan.md` is a stub; first action is migration.** Codex's Risk 1 + Recommended Direction step 1 = Claude's Workstream A1.
2. **Skill is generated via `meta-create-skill` from a handoff JSON.** Codex's step 2 = Claude's Track 2.
3. **Non-billable empirical verification before billable.** Codex's step 3 = Claude's Track 1.
4. **Schemas + deterministic helpers before connector behavior.** Codex's step 4 = Claude's Workstream B1.
5. **Connectors before phases.** Codex's step 5 = Claude's Workstreams C → D → E → F.
6. **Non-billable phases before billable.** Codex's step 6 = Claude's Workstream F (`phases/dry-run-availability`, `phases/account-status-report`, `phases/per-site`, `phases/rollback` before `phases/per-network`).
7. **Billable registration only after operator-approved smoke-test gate.** Codex's step 7 = Claude's Workstream K.
8. **Cross-leaf coordination is minimal, last.** Codex's step 8 = Claude's Workstreams I + J.
9. **Same-account registration is invariant; no `cf_purchasing_account_*` re-introduction.** Codex's Risk 6 = Claude's whole framing.
10. **`phases/account-status-report` stays read-only.** Codex's Risk 4 = Claude's IR3 + IR4.

### Where Claude's primitives are real additions Codex's position is missing

**RA1. Pre-implementation operator briefing AskUserQuestion (IC2).** Codex's step 7 introduces the smoke-test gate at the moment of registration, surfacing cost + cleanup procedure to the operator only at that point. By then 14 subroutine bodies + harness already exist. If the operator declines, much of the connector code can't be production-verified. Claude's IC2 hoists the gate's existence + cost + commitment to a single AskUserQuestion at the implementation phase's first action, BEFORE Track 1. The operator commits up front (or halts the phase before any work) and does not encounter the gate as a late surprise. Codex's position would reach the same gate but later in the operator-experience timeline; Claude's position lands the same gate semantics earlier where the cost-commitment trade is more legible.

**RA2. Persistent empirical-verification-decisions runtime artifact (IC4).** Codex's step 3 captures non-billable shapes as fixtures and step 5 says "auto-zone branch only if empirically proven, explicit-zone branch as default." Codex's position does not pin where the auto-zone-vs-explicit-zone decision *lives at runtime*. Without a persistent typed artifact, the decision is encoded inline in connector code (constants drift) or in comments (rot). Claude's IC4 pins `data/empirical-verification-decisions.json` with companion `data/empirical-verification-decisions.schema.json`, structured fields for every uncertain endpoint (registrar enrollment, billing payment-methods, contacts/redaction, registration-status path, registrations-lookup path, clientHold field name, fixture paths, run id, verified account id, verified-at timestamp, notes). The connector reads this at startup; mismatch with active account halts `EMPIRICAL_VERIFICATION_ACCOUNT_MISMATCH`. This is a missing primitive in Codex's position.

**RA3. Schema-to-TypeScript code generation (IC5).** Codex's step 4 lists six schema files. Codex's position does not address how the JSON Schemas connect to TypeScript data classes in subroutine bodies. Hand-typed data classes drift silently from schemas as either evolves. Claude's IC5 pins `bun run schemas:gen` (e.g., `json-schema-to-typescript`) writing `src/generated/<name>.types.ts` consumed by every subroutine; the script chains into `bun run hooks:typecheck`'s pre-step so a schema edit without re-gen breaks typecheck. This is a missing primitive in Codex's position. The cost is one dev-dep + one script; the benefit is zero schema-vs-type drift across 6 schemas × 14 subroutines.

**RA4. Six shared utilities extracted up front (IC3, IM2).** Codex's step 5 says "Connector errors should include account id, endpoint, request purpose, status code, and response body. Do not add broad fallback behavior. Retry only the specified API retry classes, then raise the last error with context." Codex's position does not specify whether these connector responsibilities are inlined per connector or extracted to a shared utility. Claude's IC3 + IM2 extracts six utilities — `_shared/http-cf.ts`, `_shared/http-public.ts`, `_shared/semaphore.ts`, `_shared/atomic-write.ts`, `_shared/halt.ts`, `_shared/idempotency-key.ts` — before any connector body lands, so all connectors flow through one consistent error-shape, retry policy, semaphore, atomic-write helper, halt-with-rename helper, and idempotency-key persistence sequence. Inlining = 3 connectors × 6 concerns = 18 places where inconsistency lands. Up-front extraction matches both DRY and the global CLAUDE.md "search for existing helpers before creating new ones" rule. This is a missing primitive in Codex's position.

**RA5. Halt-with-rename centralization (IC8).** Codex's step 5 says connectors don't add broad fallback behavior. Codex's position does not address halt paths' shared rename + lockfile-release semantics. Per the planning brief's Workstream M, halt-on-failure must rename `08-domain/` to `08-domain.failed.<ISO-timestamp>/` and release per-account lockfiles. Centralizing this in `_shared/halt.ts` makes it impossible to halt without renaming + releasing. Inlined per-subroutine, individual halt paths will silently miss either step. This is a specific instance of RA4 worth calling out separately because the consequence (orphaned `08-domain/` directories preventing resume; orphaned lockfiles preventing concurrent-network purchase) is operationally severe.

**RA6. Test fixture taxonomy (IC6).** Codex's step 3 says "Record fixtures for connector tests" + step 4 lists schemas. Codex's checklist's "Verification" section says "Run fixture tests for slug generation, candidate filtering, approval shaping, dry-run outputs, account-status-report, connector response parsing, and ledger update shaping." Codex's position does not pin a directory taxonomy. With ~30 acceptance bullets, fixtures pile up unstructured across subroutine boundaries. Claude's IC6 pins `test/fixtures/{empirical/<run-id>, smoke-test/<run-id>, api/{domain-check,registrations,registration-status,zones,registrar-registrations,tokens-verify,homepage}, network/<scenario>}`. Each acceptance bullet maps to one integration test consuming one network-scenario fixture + N API-shape fixtures. This is a missing primitive in Codex's position; without it the harness's organization is implementer-discretion and inconsistent.

**RA7. Implementation log location pin (IC7).** Codex's checklist's "Plan readiness" + "Verification" sections imply recording but do not pin a location. Claude's IC7 pins `.spec/issues/<slug>/implementation-log.md` with a fixed structure (kickoff briefing timestamp + commitment, each empirical capture, each direct edit rationale, each `bun run framework:verify` result, smoke-test gate decision, Bun version, meta-create-skill version). Without a single canonical log, evidence is scattered across PR descriptions / commit messages / scratch notes and resume sessions can't reconstruct prior gate decisions. Missing primitive in Codex's position.

**RA8. Bun + meta-create-skill version pin (IM3).** Codex's position does not address runtime version drift. If a Bun upgrade changes `fetch` redirect semantics or `AbortSignal.timeout()` behavior mid-implementation, captured fixtures may diverge from current runtime behavior. Claude's IM3 pins both versions in the implementation log; resume sessions verify match before continuing. Missing primitive in Codex's position.

**RA9. Pre-commit verification cadence (IM4).** Codex's checklist's "Verification" section runs `bun run skills:scan --json`, schema tests, fixture tests, framework:verify "if cross-leaf changes touch framework contracts." Claude's IM4 pushes for cadence after each major workstream completion (not just at the end), so subroutine-shape drift is caught at the workstream boundary. Codex's position is correct that not every workstream needs framework:verify, but every workstream needs typecheck + skills:scan; the brief should pin which checks fire at which boundaries. Refinement, not a missing primitive.

**RA10. AskUserQuestion option-count chunking + 32nd network-config field (IM7).** Codex's Risk 5 ("Schema churn can leak into unrelated leaves; make the smallest cross-leaf edits") implicitly pushes against adding the 32nd field `domain.operator_approval_max_sites_per_round`. Claude defends the addition: a 50-site network × 5 post-filter candidates = 250 options in a single AskUserQuestion call, which exceeds the framework's practical render limits. Without chunking, the operator-approval round either renders garbled or silently truncates. The 32nd field is scope-justified by a real failure mode pinned in Claude's planning-position Risk #8 that was not explicitly carried into the synthesized brief. This is a real failure mode missing from Codex's position; the field cost is small (one network-config addition; default 25; chunking semantics are local to `prep/operator-approve`).

**RA11. Failed-site resume contract sharpening (IM8).** Codex's checklist's "Core implementation" lists "Implement artifact writes and ledger advancement." Codex's position does not pin the resume distinction between `08-domain/` (in-progress, resume in place) vs `08-domain.failed.<ISO>/` (forensic snapshot, ignore + fresh attempt) vs absent (fresh attempt). Without explicit logic in `phases/per-site` startup, an implementer may silently treat any `08-domain*/` as resumable and corrupt forensic snapshots. Claude's IM8 pins the three-state distinguish-on-startup logic. Missing primitive in Codex's position.

**RA12. Specific HTTP error class enumeration (IR2).** Codex's step 5 says "Connector errors should include account id, endpoint, request purpose, status code, and response body." Codex's position does not enumerate retry vs immediate-halt for 5xx vs 4xx-other vs network-error. The planning brief covers 429, quota-exhausted, billing-failure, currency-mismatch, polling timeout, terminal-failed. Claude's IR2 pins three additional classes: 5xx (retry per backoff, halt `CF_REGISTRAR_OUTAGE`), 4xx-other (halt `CF_REGISTRATION_REJECTED` immediately, no retry), network-error (treat as lost-response, lookup-then-retry, halt `CF_REGISTRATION_NETWORK_FAILURE`). Each path lands in `_shared/http-cf.ts`'s `Result<T, CfApiError>` discriminated union. Refinement to Codex's correct-but-underspecified error-shape posture.

**RA13. Homepage HTML extractor + concurrent Markdown streaming (IR3, IR4).** Codex's step 6 lists `phases/account-status-report` as a non-billable phase but does not pin extraction technique or output streaming. Claude's IR3 pins regex-based extraction (no DOM library, no third-party dep) with hostname canonicalization (strip `www.`, lowercase, strip default ports); IR4 pins per-account Markdown streaming as each account's promise resolves. These are concrete implementation choices the planning brief left open; pinning them in the implementation phase prevents implementer discretion drift. Refinement, not a missing primitive.

**RA14. Mock generator script (IM5).** Codex's checklist captures fixtures but does not address mock-vs-empirical drift. Claude's IM5 pins `bun run mocks:gen` reading empirical captures and emitting `test/fixtures/api/*` mocks where shapes apply. This reduces hand-mock divergence from real CF responses over time. Refinement worth surfacing.

**RA15. Parallel tracks for empirical verification + scaffold (IC1).** Codex's steps 2 and 3 are sequential: scaffold first (step 2), then empirical gate (step 3). Claude's IC1 argues the meta-create-skill input contract is fully determined by the planning brief (name, description, output-type, process-steps, validation-checks, 14-entry subroutines array) and does not depend on empirical findings. Therefore Tracks 1 and 2 can run in parallel; convergence to direct-authoring is gated on both completing. This compresses wall-clock with no correctness cost. Codex's sequential order is safe but slower. Real fork.

### Where Codex's framing is sharper and Claude concedes

**Concession C1. "Do not add broad fallback behavior. Retry only the specified API retry classes, then raise the last error with context."** Codex's step 5 articulates the connector error policy more cleanly than Claude's IR2 by name. Claude's IR2 enumerates classes; Codex's framing articulates the underlying principle (no broad fallback; retry only specified classes; raise with context). The synthesized brief should adopt Codex's principle as the spine and Claude's class enumeration as the implementation. Both are needed; neither is sufficient alone.

**Concession C2. "Schema churn can leak into unrelated leaves."** Codex's Risk 5 is sharper than Claude's framing of cross-leaf coordination as "Workstream I + J file ask in addendum log." Claude's position should explicitly defend that the 32nd field (RA10) and the planning brief's existing 31 fields are all scope-justified additions to ONE schema (`pbn-network-config.schema.json`) plus one ledger-state addition plus one filesystem-template addition — three Leaf 1 surfaces, not "broad rewrites." Codex's framing is the correct guardrail; Claude's specific fields don't cross it but Claude's position should say so explicitly.

**Concession C3. Codex's checklist organizes by phase ("Plan readiness," "Skill scaffold," "Non-billable API evidence," "Core implementation," "Cross-leaf coordination," "Verification") while Claude's checklist organizes by Workstream A0–M.** Codex's grouping is more legible to a reader planning the work; Claude's grouping is more execution-grade for the implementer. The synthesized brief should adopt Codex's outer structure and Claude's per-workstream detail nested within.

### Real forks for synthesis to resolve

**Fork F1. Sequential vs parallel scaffold + empirical verification.** Codex sequences (step 2 → step 3); Claude parallelizes (Track 1 ∥ Track 2). Real fork. Synthesis recommendation: parallel. Evidence: meta-create-skill input is fully determined by the planning brief (`subroutines` array, `name`, `description`, `output-type`, `process-steps`, `validation-checks`); empirical findings only affect connector body content, not skill-folder scaffold. Parallel is wall-clock win at zero correctness cost. Codex's sequential framing is safe but slower; the safety isn't load-bearing because the convergence gate (both must complete before direct-authoring) preserves the safety.

**Fork F2. Six shared utilities up front vs inline-as-needed.** Claude's IC3/IM2 + RA4/RA5 extracts six utilities as a Workstream B0 before connectors. Codex's position does not pin extraction; an implementer reading Codex's plan could inline. Real fork. Synthesis recommendation: extract. Evidence: framework's existing partition vocabulary supports `_shared/` (skill-shape-contract.md is permissive); inlining = 18 places of inconsistency (3 connectors × 6 concerns); global CLAUDE.md mandates DRY ("search for existing helpers before creating new ones"); the planning brief's Workstreams D–N are all easier to direct-author against a known shared utility surface than against six per-subroutine reinvention paths.

**Fork F3. Smoke-test gate as second-pass auto-zone-vs-explicit-zone empirical decider (IR1).** Claude's IR1 pulls double duty from the smoke-test gate: it captures the live registration response shape, which empirically resolves whether `registrations` returns a usable zone object on the same account. If yes, auto-zone branch unlocks; if no, explicit-zone stays the default. Codex's position does not address the second-pass decision. Real fork (small). Synthesis recommendation: adopt. Evidence: the smoke test is happening anyway; capturing the registration response shape is a side-effect with zero additional cost; the decision is currently empirically unverifiable any other way (the brief's Finding 11 says "registration-to-zone relationship is empirically unverified"); the smoke-test fixture is the only practical way to resolve it.

**Fork F4. Pre-implementation operator briefing vs late smoke-test prompt only (IC2 vs Codex step 7).** Claude's IC2 hoists cost + commitment + wall-clock to a single AskUserQuestion at implementation kickoff. Codex's position has the operator commitment surface only at the smoke-test gate (step 7), late in the implementation phase. Real fork. Synthesis recommendation: hoist. Evidence: operator-burden quickref leads with operator-burden walkthrough (planning brief Deliverable 7); the same posture applies in-skill at the implementation phase — surface cost upfront, not as a late surprise. The hoist is one AskUserQuestion call; the late-prompt path leaves the operator with sunk cost (~14 subroutine bodies authored) at the moment of decline. Hoisting also lets the operator decline cheaply (before any implementation work).

**Fork F5. Direct-author order: Claude's "_shared → connectors → prep → validation → phases" vs Codex's "schemas/helpers → connectors → non-billable phases → billable phase."** Sub-fork of F2. Codex's order treats helpers as inline; Claude's treats them as a discrete extraction. If F2 resolves to "extract," then F5 collapses to Claude's order plus Codex's "non-billable phases before billable phase" framing applied within Claude's phases-last bucket. Synthesis recommendation: combined order — `_shared` → schemas + types → connectors → prep → validation → non-billable phases (`dry-run-availability`, `account-status-report`, `per-site`, `rollback`) → billable phase (`per-network`).

### Net effect on Claude's position

Claude concedes Codex's connector-error principle (no broad fallback; retry only specified classes; raise with context), Codex's outer checklist organization (by phase, not by Workstream A0–M), and Codex's "smallest cross-leaf edits" guardrail (Claude defends specific fields against it rather than dismissing it). Claude carries the 15 RA primitives forward as additions Codex's position is missing or under-specifies. Three real forks (F1 parallelism, F2 shared-utility extraction, F4 operator briefing hoist) require synthesis-time resolution; F3 (smoke-test second-pass) and F5 (direct-author order) are smaller and resolve cleanly under the F2 resolution.

The implementation phase has a clear shared spine. Synthesis should adopt Codex's outer organization + connector-error principle, Claude's 15 RA primitives, and parallel + extract + hoist on the three real forks.

### Rebuttal of Codex's Rebuttal of Claude's Rebuttal

Codex's nine-point rebuttal of Claude's rebuttal lands eight surgical refinements that Claude should concede outright, plus one item where Codex's framing is right in principle but Claude wants to pin one concrete tightening rather than leave it open. After three rounds the substantive disagreement compresses to: Claude over-shaped four primitives (kickoff hard-stop, parallelism invariant, connectors-first, decision-artifact slot list) and over-pre-committed three optionalities (schema-to-types dep, 32nd config field, shared-utility path) and put the implementation log in the wrong place. Codex is right on all of these.

**Conceded fully (no further pushback).**

**3R-C1. Kickoff is cost disclosure, not hard stop.** Codex Rebuttal #1 is correct. Claude's IC2/RA1 over-shaped the kickoff AskUserQuestion as a halt-on-N gate that blocks all implementation work. This conflates two decisions: (a) the operator's eventual commitment to spend $X on a throwaway domain at the smoke-test gate, and (b) the operator's willingness to start non-billable scaffold + schema + helper + dry-run + account-status-report work today. Codex's narrower position is right: (a) is a hard Y/N immediately before the billable registration POST per planning brief Workstream O / Claude Workstream K; (b) is unconstrained — non-billable work has independent value. Replace IC2 with a cost-disclosure / readiness-acknowledgment AskUserQuestion at kickoff:

```
Implementation kickoff — operator readiness disclosure

This implementation will eventually require a named operator-approved
billable smoke test: registering one throwaway domain on a real CF
hosting account. Expected cost ~$<X> in your billing currency, expected
wall-clock <Y> minutes. Cleanup is manual (transfer-out or
domain-letter-delete via Cloudflare support); registrations are
non-refundable.

You can start non-billable implementation now (scaffold, schemas,
deterministic helpers, dry-run, account-status-report) and decide on
the billable gate later — the hard Y/N for the smoke test fires
immediately before the real registration POST.

Acknowledge and proceed with non-billable work, OR defer the entire
implementation phase.
```

On acknowledge: the implementation log records the disclosure timestamp + operator's note; non-billable work proceeds. On defer: implementation phase halts before scaffold begins. The hard Y/N at Workstream K stands as the real billable boundary. This preserves the operator-experience improvement (cost is surfaced upfront, no late surprise) while honoring Codex's correctness invariant (non-billable work decoupled from billable commitment).

**3R-C2. Parallelism is an option, not an invariant.** Codex Rebuttal #2 is correct. Claude's IC1/RA15 framed parallelism as the right invariant; Codex's narrower invariant — "no connector body is treated as final until the relevant non-billable evidence or fixture-backed schema exists" — is the actual correctness property. Parallel is a wall-clock optimization available when the operator-supplied test account is ready and the implementer has bandwidth to drive both tracks; sequential scaffold-first remains safe and is fine as the default. Replace IC1's "pin parallel ordering" with: parallel is permitted; sequential is the default; the convergence-gate invariant blocks connector finalization either way.

**3R-C3. Connectors are not the clean dependency leaves; pure helpers come earlier.** Codex Rebuttal #3 is correct. Claude's IC3/RA4 reversed the planning brief's order to put connectors first, but pure/fixture-driven code (slug-gen templates, operator-supplied-candidates parser, candidate-format validation, approval-matrix shaping, spend-cap arithmetic, account-status-report label inference, noise-domain filtering, hostname canonicalization) does not depend on live connectors and can land before them under fixture-only test coverage. The corrected ordering:

1. `implementation/plan.md` synthesis.
2. Scaffold (`meta-create-skill` via handoff JSON) + non-billable empirical evidence (parallel or sequential).
3. Schemas + generated/derived types (per 3R-C5) + shared utilities — categories agreed (HTTP-CF wrapper, public homepage fetch wrapper, semaphore, atomic-write, halt/cleanup, idempotency-key); paths decided post-scaffold per 3R-C7.
4. Pure helpers and fixture-backed parsers: slug-gen, operator-supplied-candidates parser, candidate-format validation, approval-matrix shaping, spend-cap math, account-status label inference, noise-domain filtering, redirect-chain handling.
5. Live connectors: `connectors/cf-zone-list`, `connectors/cf-registrar-register`, `connectors/cf-zone-resolve`.
6. Validation subroutines: `validation/preflight`, `validation/verify-activation`, `validation/post-purchase`.
7. Phase orchestration in non-billable order: `phases/dry-run-availability`, `phases/account-status-report`, `phases/per-site`, `phases/rollback`, `phases/per-network` (last).
8. Billable smoke-test gate at Workstream K (now its own step here).
9. Cross-leaf coordination + final framework verification.

This is a sharper version of Claude's IC3/F5 collapsed under Codex's correction.

**3R-C4. Empirical-decision artifact carries observed decisions only, not speculative endpoint slots.** Codex Rebuttal #4 is correct. Claude's IC4 sample shape pre-declared slots for `registrar_enrollment_endpoint_path`, `billing_payment_methods_endpoint_path`, `contacts_redaction_endpoint_path` as `<documented-or-null>`. That commits to a schema position that may never be filled because the endpoint may not exist. Replace the sample shape with a discriminated-union design:

```jsonc
{
  "_schema_version": "1.0.0",
  "_verification_run_id": "<uuid>",
  "verified_at": "<ISO>",
  "verified_against_account_id": "<cf-account-id>",
  "verified_against_account_label": "<pool-label>",
  "decisions": {
    "auto_zone_branch": { "status": "blocked_pending_smoke_test" }
      | { "status": "enabled", "captured_zone_shape_fixture": "test/fixtures/smoke-test/<id>/registration.json" }
      | { "status": "disabled", "reason": "<observed>" },
    "registrar_enrollment_check":
        { "method": "documented", "endpoint_path": "<observed>", "fixture_path": "<...>" }
      | { "method": "operator_confirmation_required", "reason": "no documented endpoint observed" },
    "billing_payment_methods_check":
        { "method": "documented", "endpoint_path": "<observed>", "fixture_path": "<...>" }
      | { "method": "operator_confirmation_required", "reason": "<...>" },
    "contacts_redaction_check":
        { "method": "documented", "endpoint_path": "<observed>", "fixture_path": "<...>" }
      | { "method": "operator_confirmation_required", "reason": "<...>" },
    "registration_status_endpoint":
        { "method": "documented", "endpoint_path": "<observed>", "clienthold_field_name": "<observed>" }
      | { "method": "documented_partial", "endpoint_path": "<observed>", "clienthold_field_name": null, "reason": "<...>" }
  },
  "fixture_paths": { "domain_check": "...", "zones_list": "...", "registrar_registrations_list": "..." },
  "notes": "<free-text>"
}
```

Each decision either records what was actually observed or carries an explicit `operator_confirmation_required` discriminant — never a placeholder endpoint string masquerading as a documented value. The companion `data/empirical-verification-decisions.schema.json` enforces the discriminated union. Connectors switch on `decisions.<name>.method`; preflight routes accordingly.

**3R-C5. Schema-to-types is repo-investigation-first, not default-add-dep.** Codex Rebuttal #5 is correct and aligns with global CLAUDE.md "search for existing helpers before creating new ones; if a dependency is installed locally, read its source instead of guessing its API." Claude's IC5 over-pre-committed to `json-schema-to-typescript`. Replace with a Workstream B0a investigation step:

- Search the repo for existing schema-validation / type-generation patterns: `bun run` aliases, dev-deps in `package.json`, references to `Zod`, `Valibot`, `Ajv`, `json-schema-to-typescript`, `quicktype`, `typebox`, or homegrown walkers under `.claude/workflow/scripts/` or `.claude/skills/_shared/`.
- If an existing pattern is in active use, reuse it and pin its location in the implementation log.
- If no pattern is in active use, evaluate three options against the schema features actually used (string, integer, number, boolean, object, array, enum, oneOf-discriminated-union): (a) write a ~30-line walker in `scripts/schemas-gen.ts` (no dep); (b) introduce one dev-dep with the smallest API surface (`json-schema-to-typescript` is one option among others); (c) hand-type and rely on `bun run hooks:typecheck` plus a runtime schema-validation check at boundaries.
- Decide based on schema complexity and existing repo conventions; record the decision in the implementation log.

The drift concern from IC5 stays valid; the *mechanism* must follow repo evidence, not Claude's preemptive selection.

**3R-C6. Drop the 32nd config field; replace with verification step.** Codex Rebuttal #6 is correct. Claude's IM7/RA10 added `domain.operator_approval_max_sites_per_round` as a defense against a render limit that has not been empirically established for the framework's `AskUserQuestion` surface. That is exactly the YAGNI / "design for hypothetical future requirements" anti-pattern global CLAUDE.md flags. Withdraw the field. Replace with a Workstream G acceptance test: "Operator approval matrix at 50 sites × 5 post-filter candidates renders correctly via a single `AskUserQuestion` call." If the test fails empirically, file a follow-up issue (`improve-cf-domain-purchase-approval-chunking` or similar) that introduces chunking with its own config field at that point. v1 schema stays at 31 fields. The synthesized planning brief's 31-field count holds; my earlier RA10 is withdrawn.

**3R-C7. Shared-utility categories agreed; location decided post-scaffold.** Codex Rebuttal #7 is correct. Claude's IM2 hardcoded `connectors/_shared/` (with a `_shared/` at skill root fallback). The right approach: agree on the six categories now (HTTP-CF wrapper, public homepage fetch wrapper, semaphore, atomic-write, halt/cleanup, idempotency-key); decide the location after `meta-create-skill` generates the actual skill shape so the location follows the framework's preferred convention. Possible locations include `scripts/`, `libraries/`, `kit/`, root-level `_shared/`, or a partition-internal `connectors/_shared/`. Record the chosen location in the implementation log. Refresh IC3/IM2 to reflect this.

**3R-C8. Implementation log lives under the active worktree's issue root.** Codex Rebuttal #8 is correct per the consult-issue active-worktree rule. Claude's IC7 placed the log at `.spec/issues/I-draft-cf-domain-purchaser/implementation-log.md`, which creates a parallel control point off the active worktree. Replace with `implementation/log.md` (or `implementation/implementation-log.md`) under the active issue root, referenced from `implementation/plan.md`. The active-worktree rule mandates that implementation artifacts live under the worktree's issue root, not under a separate `.spec/issues/...` tree. Refresh IC7.

**3R-C9. Regex extractor: deliberate-risk record + acceptance fixture coverage.** Codex Rebuttal #9 is a refinement, not a pushback. Claude's IR3 already pinned degrade-to-fallback for `no_link_detected` / `unreachable` / `ambiguous` outcomes, but did not pin acceptance-test coverage of common homepage shapes. Add to the test fixture taxonomy under `test/fixtures/api/homepage/`:

- `wp-default-template.html` (WordPress default theme outbound link patterns)
- `astro-static.html` (Astro statically rendered)
- `legacy-table-layout.html` (1990s-style table-based layout with `<a>` inside attribute-like contexts)
- `js-rendered-spa-stub.html` (SPA where homepage HTML has no `<a>` tags before JS hydration)
- `redirect-to-other-domain.html` (homepage immediately redirects)
- `no-outbound-links.html` (only internal links)
- `comment-href-trap.html` (`<a href>` inside HTML comments — should NOT match)
- `attribute-value-href-trap.html` (`href=` appears inside other attributes' values — should NOT match)

Each fixture asserts the extractor produces the expected hostname-counted outbound-link map and the label-decision rule produces the expected `label_source` + `label_confidence`. The implementation plan records the regex's known limitations (no DOM parsing; comment / attribute-value traps explicitly tested; SPA pre-hydration HTML degrades to `no_link_detected`). If the fixture suite reveals real-world homepage shapes the regex misses confidently, escalate to `node-html-parser` in a follow-up issue.

**Residual that is not yet on the table.**

**3R-R1. The "deliberate-risk" pattern from 3R-C9 should generalize.** Three v1 choices are deliberate-risk acceptances: regex HTML extraction (3R-C9), explicit-zone branch as default (planning brief Finding 11), and regex-based slug-format validation (Workstream C). The implementation plan should carry a single `## Deliberate Risks Accepted in v1` section enumerating each, the empirical fallback that fires if the risk hits, and the follow-up issue ID that would replace the v1 choice. This makes the risk surface auditable instead of scattered across subroutine comments.

**Status after this round.** All eight Codex push-backs (3R-C1 through 3R-C8) are conceded; 3R-C9 is conceded with one tightening (acceptance fixture coverage); one new residual (3R-R1) added. The implementation phase's shared spine is now: `implementation/plan.md` synthesis first; cost-disclosure-not-hard-stop kickoff; scaffold + empirical evidence (parallel or sequential); schemas + types + shared utilities (location post-scaffold); pure helpers + fixture-backed parsers; live connectors; validation; non-billable phases; billable smoke-test gate; cross-leaf coordination; final verification. The 32nd config field is withdrawn. The empirical-decision artifact carries discriminated-union decisions only. Schema-to-types follows repo evidence. The implementation log lives in the issue root. No remaining unresolved fork that requires a deeper round.

## Addendum Log

- 2026-05-08: Wrote Claude's independent implementation position. Inherited decision context from `planning/plan.md` (synthesized brief, lines 1–699). Did NOT read `implementation/codex.md` per consult-issue independent-pass rule. Position focuses on execution-grade refinements: (1) parallel empirical-verification + scaffold tracks (IC1); (2) pre-implementation operator-briefing AskUserQuestion hoisted before Track 1 (IC2); (3) reversed direct-author dependency order with shared utilities first, connectors next, phases last (IC3); (4) persistent empirical-verification-decisions runtime artifact at `data/empirical-verification-decisions.json` with companion JSON Schema (IC4); (5) schema-to-TypeScript code generation via `bun run schemas:gen` (IC5); (6) test fixture taxonomy under `test/fixtures/{empirical,smoke-test,api,network}/` with one fixture per acceptance bullet (IC6); (7) implementation log at `.spec/issues/<slug>/implementation-log.md` (IC7); (8) halt-with-rename utility centralization (IC8). Added 8 missing primitives (IM1–IM8) including operator_approval_max_sites_per_round network-config field for AskUserQuestion option-count chunking; sharpened operator-supplied-candidates parser; pinned Bun + meta-create-skill version capture; pre-commit framework verify cadence; mock generator script. Refined three workstreams (IR1–IR4): smoke-test gate as second-pass auto-zone-branch decider; explicit 5xx vs 4xx vs network-error registration handling; regex-based homepage HTML extractor; per-account streaming Markdown output. Identified that `implementation/plan.md` is still a P-draft scaffolding stub and the first concrete implementation work is migrating the planning brief into a fully-populated execution plan. Listed 10 risks specific to implementation. Rejected three simpler alternatives (skip meta-create-skill scaffold, skip schema-to-types gen, skip shared utilities) on consistency / drift / quality grounds. Pending rebuttal addendum against Codex's independent implementation position.
- 2026-05-08: Wrote Claude's rebuttal addendum against Codex's independent implementation position (only — did NOT read Codex's pending rebuttal). Found broad convergence: both positions agree `implementation/plan.md` migration is the first action, meta-create-skill scaffold via handoff JSON, non-billable empirical first, billable behind operator-approved smoke-test gate, schemas + helpers before connectors, connectors before phases, non-billable phases before billable, cross-leaf coordination minimal-and-last, path 1 topology invariant, account-status-report read-only. Rebuttal targets 15 areas where Claude's primitives are real additions Codex's position is missing or under-specifies (RA1 pre-implementation operator briefing, RA2 persistent empirical-verification-decisions runtime artifact, RA3 schema-to-TypeScript code generation, RA4 six shared utilities up-front, RA5 halt-with-rename centralization, RA6 test fixture taxonomy, RA7 implementation log location pin, RA8 Bun + meta-create-skill version pin, RA9 pre-commit verification cadence, RA10 AskUserQuestion option-count chunking + 32nd field defended as scope-justified, RA11 failed-site resume contract three-state distinguish, RA12 specific HTTP error class enumeration, RA13 homepage HTML extractor + concurrent Markdown streaming, RA14 mock generator script, RA15 parallel scaffold + empirical tracks). Conceded three areas where Codex's framing is sharper (C1 connector-error principle "no broad fallback; retry only specified classes; raise with context", C2 schema-churn-leak guardrail with explicit per-field defense for the 32nd config addition, C3 outer checklist organization by phase). Identified five real forks for synthesis: F1 sequential vs parallel scaffold + empirical (lean parallel), F2 shared utilities up-front vs inline (lean extract), F3 smoke-test gate as second-pass auto-zone decider (lean adopt), F4 pre-implementation operator briefing hoist (lean hoist), F5 direct-author order (collapses under F2 resolution). Synthesis-time recommendation: adopt Codex's outer organization + connector-error principle + cross-leaf guardrail; carry Claude's 15 RA primitives forward as additions; resolve forks parallel + extract + hoist + adopt-second-pass.
- 2026-05-09: Wrote Claude's third-level rebuttal-of-Codex's-rebuttal-of-Claude's-rebuttal after the user explicitly requested a deeper debate pass. Conceded all eight of Codex's surgical refinements: 3R-C1 reshaped IC2 from kickoff hard-stop to cost-disclosure / readiness-acknowledgment (hard Y/N stays at the actual billable POST per Workstream K, not at kickoff); 3R-C2 demoted parallelism from invariant to permitted optimization (sequential default, the convergence-gate invariant on connector finalization is the real correctness property); 3R-C3 corrected the direct-author order to put pure helpers and fixture-backed parsers before live connectors (synthesis → scaffold + evidence → schemas + types + shared utilities → pure helpers → connectors → validation → non-billable phases → billable gate → cross-leaf); 3R-C4 redesigned the empirical-verification-decisions artifact as a discriminated union per decision (`{method: "documented", endpoint_path, fixture_path}` | `{method: "operator_confirmation_required", reason}`) with no speculative endpoint slots; 3R-C5 demoted IC5 from default-add-`json-schema-to-typescript` to a Workstream B0a repo-investigation step that picks reuse / 30-line walker / smallest dep / hand-typed based on existing repo evidence; 3R-C6 withdrew the 32nd config field `domain.operator_approval_max_sites_per_round` as YAGNI and replaced it with a Workstream G acceptance test at 50 sites × 5 candidates with a follow-up-issue path if rendering fails; 3R-C7 conceded shared-utility location must be decided post-scaffold based on what `meta-create-skill` generates (categories agreed: HTTP-CF wrapper, public homepage fetch wrapper, semaphore, atomic-write, halt/cleanup, idempotency-key); 3R-C8 moved the implementation log from `.spec/issues/...` to `implementation/log.md` under the active worktree issue root per the consult-issue active-worktree rule; 3R-C9 added eight homepage acceptance fixtures (wp-default, astro-static, legacy-table, spa-stub, redirect, no-outbound, comment-href-trap, attribute-value-href-trap) plus the regex's known-limitations documentation. Added 3R-R1 residual: a `## Deliberate Risks Accepted in v1` section in the implementation plan listing regex HTML extraction, explicit-zone branch as default, and regex-based slug-format validation each with empirical fallback + follow-up-issue path. Implementation phase shared spine after this round: synthesis first; cost-disclosure-not-hard-stop kickoff; scaffold + empirical (parallel or sequential); schemas + types + shared utilities (location post-scaffold); pure helpers + fixture-backed parsers; live connectors; validation; non-billable phases; billable gate; cross-leaf; final verification. v1 schema stays at 31 fields. No remaining unresolved fork. Synthesis is the next durable step.
