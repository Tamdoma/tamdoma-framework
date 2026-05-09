# Position

The planning brief is execution-ready and does not need further re-litigation. What it leaves underspecified is the *order* in which the implementation work should land, the shape of the shared utilities those eight subroutines will all depend on, the cross-leaf coordination handshakes that must close before authoring can finish, and the test-harness composition strategy that keeps 25 acceptance criteria from exploding into 25 disjoint fixtures.

The single largest implementation risk is not any one subroutine body — it is the meta-create-skill handoff payload. The 8 partitions, the description, the process-steps, and the validation-checks are what generate `SKILL.md` and the partition skeleton; if that handoff is imprecise or paraphrases the planning brief, every subroutine body the human authors afterward fights a generated shape that disagrees with the contract. The handoff JSON should be composed as a verbatim copy from the planning brief's `Creation Path` section, not a re-summary.

The second largest implementation risk is data-contract drift between the three JSON Schemas, the subroutine bodies, and the test harness. Schemas should land FIRST and be enforced at write-time via Ajv (or equivalent strict validator); subroutine bodies write only through the validated writers; test fixtures generate from the schemas, not parallel hand-authored shapes. This keeps the planning brief's 25-bullet acceptance contract durably enforced rather than aspirational.

Three coordination handshakes block authoring and must close before the implementation phase finalizes:

1. **Leaf 1 filesystem-numbering reconciliation** (`08-domain/` vs `08-audit/` collision). Until this is pinned, the preflight subroutine's `08-domain/purchase_log.json` read path is unstable. Encode the path as one exported constant in `lib/paths.ts` so reconciliation is a one-line edit when Leaf 1 lands the canonical template.
2. **Leaf 1 shared schema field landing order** (the three `cf_api_*` retry fields are SHARED with Leaf 12). Schema collision on second-merge if both leaves author the same field. Leaf 1 must land the additions ONCE during sibling-coordination; both leaves reference existing fields, no redeclaration.
3. **Deploy-index consumer confirmation** (Leaves 13/16/17). The conditional `09-network/deploy-index.json` deliverable cannot be finalized until at least one consumer confirms (or all three opt out). Default to "produce it" with a one-week soft deadline; without this gate the schema authoring may be wasted or missing.

Beyond ordering and schemas, six concrete implementation primitives need pinning that the planning brief leaves to "implementation phase decides": the exact Wrangler 3.x version, the subprocess-mocking strategy, the atomic-ledger writer's Windows behavior, the token-redaction policy, the `LIVENESS_SKIPPED` follow-up state-detection signal, and the deploy-index concurrent-write semantics. All six are addressed below.

The execution structure I recommend is a strict dependency-ordered build: schemas → shared utilities → subroutine bodies (in dependency order, not partition-list order) → tests-in-parallel-with-each-body → quickref → cross-leaf coordination closure → framework verification. Eight workstreams below mirror the eight partitions but the build ORDER intentionally diverges from the partition-list order to honor dependencies.

# Recommended Direction

## Pre-execution gate (must close before any authoring)

### G1. Pin Wrangler 3.x exact version

Pin to the verified current 3.x stable (e.g. `~3.108.x` for caret-major behavior with patch-floor on the verified version; the implementation phase confirms the exact 3.x at execution time). Record the exact pin in:

- `.claude/skills/dev-cf-pages-deploy/SKILL.md` front-matter peer-dependency declaration
- `data/wrangler-version.txt` (one-line) for the test harness to read
- `kit/quickref.md` operator-install instructions

Test harness asserts the locally-installed Wrangler matches the pin before running any subprocess test.

### G2. Resolve filesystem-numbering collision with Leaf 1

The seed has `08-audit/`; Leaf 12's I-synth introduced `08-domain/` at the same numeric prefix. Leaf 1 owns the canonical filesystem template and must reconcile. Likely answer (executes earlier in lifecycle): keep `08-domain/`, renumber audit to `09-audit/` (which then bumps `09-deploy/` → `10-deploy/`, `09-network/` → `10-network/`).

Until reconciliation: encode every `NN-prefix/` path in a single `lib/paths.ts` constants file; subroutines reference constants only. Reconciliation is one constants edit + one schema rename.

### G3. Confirm deploy-index consumers

File written coordination asks to Leaves 13, 16, 17 with one-week response window. Default-to-produce-it on no-response. This gate determines whether `data/deploy-index.schema.json` and the post-deploy index-update logic ship in v1.

### G4. Confirm Leaf 11 `_headers` emission

File written coordination ask to Leaf 11 (dev-build-astro). Without confirmation that the build skill emits `_headers` with `noindex` for `*.pages.dev` paths, the deployer's preflight halts on every site. This is binding before the deployer ships.

### G5. Pre-create the three SHARED schema fields in Leaf 1

`cf_api_max_retries`, `cf_api_initial_backoff_seconds`, `cf_api_max_backoff_seconds` are SHARED with Leaf 12. Leaf 1 must land these in `pbn-network-config.schema.json` BEFORE either leaf's implementation merges. First leaf to merge after Leaf 1 references existing fields; no redeclaration.

## Ordered execution structure

### Phase 1 — Skeleton generation (Workstream A)

1. Compose meta-create-skill handoff JSON. Use planning brief's `Creation Path > meta-create-skill handoff fields` section verbatim. The 8-entry `subroutines` array must match exactly: `phases/per-site`, `prep/pick-hosting-account`, `validation/preflight`, `connectors/wrangler-project`, `connectors/wrangler-deploy`, `connectors/cf-custom-domain`, `validation/liveness`, `validation/post-deploy`.
2. Spawn Task subagent invoking meta-create-skill with the partitioned-skill template.
3. Verify generated shape:
   - `SKILL.md` front-matter has `disable-model-invocation: true`, `workspace: development`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash, WebFetch`
   - Eight partition folders exist
   - `kit/quickref.md` template-stub exists
4. If generation deviates from the brief, regenerate. Do not hand-patch.

### Phase 2 — Data contracts (schemas first)

5. Author `data/deploy-log.schema.json` (JSON Schema draft 2020-12, strict). Every field from the brief's deploy_log Required-fields list. `additionalProperties: false`. Discriminated unions on `liveness_check` (`{ url, status_code, ... }` vs `{ skipped: true, reason }`) and `quota_check.build_forecast` (forecast object vs `quota_forecast_skipped`).
6. Author `data/deploy-error.schema.json`. Required: `error_code` (enum of all halt codes), `error_message`, `wrangler_invocations`, `_deploy_run_id`, `iso_timestamp`, `cf_hosting_label`, `cf_account_id` (when known), `phase` (which subroutine halted).
7. Author `data/deploy-index.schema.json` IF G3 keeps deploy-index in v1.
8. Centralize the halt-code enum (`CF_ACCOUNT_FINGERPRINT_MISMATCH`, `POOL_ACCOUNT_DRIFT`, `STALE_BUILD_DETECTED`, `MISSING_HEADERS_NOINDEX_RULE`, `DOMAIN_NOT_READY`, `LEDGER_STATE_NOT_BUILT`, `CF_ACCOUNT_PROJECT_LIMIT_PROJECTED`, `CF_ACCOUNT_QUOTA_EXHAUSTED`, `CF_API_RATE_LIMIT_EXCEEDED`, `DEPLOYMENT_PROMOTION_FAILED`, `DOMAIN_ATTACHMENT_TIMEOUT`, `DOMAIN_ATTACH_FAILED`, `LIVENESS_HTTP_ERROR`, `LIVENESS_CHECK_FAILED`, `LIVENESS_SKIPPED`, `WRANGLER_VERSION_DRIFT`, `MISSING_ENV`, `EMPTY_HOSTING_POOL`, `INVALID_HOSTING_LABEL`, `STICKY_REQUIRES_LABEL`, `PROJECT_CREATE_FAILED`, `DEPLOY_INDEX_CORRUPTED`, `MISSING_INPUT`) in `lib/halt-codes.ts`. Both schemas reference the enum.

### Phase 3 — Shared utilities (one body, many consumers)

9. `lib/paths.ts` — exported constants for every `NN-prefix/` path. Single source of truth for G2 reconciliation.
10. `lib/env-resolver.ts` — resolves a hosting-pool entry's `account_id_env` + `api_token_env` to env-var values. Halts with `MISSING_ENV: <list>` if any unset. Returns `{ account_id, api_token, account_id_env_name, api_token_env_name }`. Token VALUE never returned in error messages.
11. `lib/wrangler-runner.ts` — single subprocess invoker. Spawns Bash with controlled env (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, optional clearing of `WRANGLER_HOME` to defeat cached login state). Captures stdout, stderr, exit code, duration. Auto-redacts the resolved token value from any output before returning. Parses `--json` output for commands that document it; returns text-only for commands that don't. Records `_deploy_log_parser_version`.
12. `lib/cf-rest.ts` — Cloudflare REST API client. Bun-native fetch. Bearer-token auth. Auto-redacts the token from any error message. Exponential-backoff retry honoring `Retry-After`. Halts with `CF_API_RATE_LIMIT_EXCEEDED` on retry exhaustion; halts with `CF_ACCOUNT_QUOTA_EXHAUSTED` on quota-exhausted body indicators.
13. `lib/atomic-write.ts` — atomic JSON writer. Validates payload against schema (Ajv) before write. Uses `Bun.write` to a temp sibling file then `fs.renameSync` to final. Windows behavior verified.
14. `lib/ledger.ts` — atomic ledger reader/writer wrapping `lib/atomic-write.ts`. Single read-modify-write entry point; refuses partial updates that don't round-trip through the ledger schema. State-transition guard: `built → handoff` only valid transition (other transitions on halt write `phase_log[]` entry without state change).
15. `lib/redact.ts` — token-redaction utility. Replaces any substring matching the resolved token's literal value with `<redacted>`. Applied to all stdout/stderr/error-body/log-message surfaces.
16. `lib/dist-tree-hash.ts` — re-implements Leaf 8's hash algorithm; reads exclusion list from `<leaf-8-skill-path>/data/idempotency-exclusions.json` (path imported from a Leaf 8 export, NOT hand-typed).

### Phase 4 — Subroutine bodies (in dependency order, not partition-list order)

The build order intentionally diverges from the planning brief's partition-list order. Build leaves first (no internal dependencies), build the orchestrator last (depends on all leaves).

17. `subroutines/prep/pick-hosting-account/index.ts` — pure function: input is `(infra, ledger, site_id)`, output is `{ cf_hosting_label, cf_account_id, cf_api_token_env_name, cf_account_id_env_name }`. Branches on `rotation_strategy` ∈ `{round_robin, sticky}`; reads ledger first; on resume + drift halts. No I/O beyond ledger read. Easiest to test, no mocking needed.
18. `subroutines/validation/preflight/index.ts` — sequence of checks per planning Workstream C. Each check fails fast with named halt code. Reads `dist/`, `07-build/anonymizer-summary.json`, `08-domain/purchase_log.json` (path via `lib/paths.ts`), and Leaf 8's exclusion list. Calls `wrangler-runner.whoami` for fingerprint. Calls `cf-rest` for project-count. Calls `dist-tree-hash` for freshness.
19. `subroutines/connectors/wrangler-project/index.ts` — `pages project list --json` + conditional `pages project create --production-branch=main`. Deterministic project-name truncation per planning Finding 8 (rule pinned).
20. `subroutines/connectors/wrangler-deploy/index.ts` — `pages deploy <abs-dist> --project-name <name> --branch=main --commit-dirty=true` (no `--json` reliance) + post-deploy `pages deployment list --environment=production --json` for promotion verification. Records `_deployment_id`, `cf_pages_preview_url`.
21. `subroutines/connectors/cf-custom-domain/index.ts` — `POST .../domains` + poll `GET .../domains/<domain>` for status `active`. Polling timeout via `liveness_check_timeout_seconds * 5` default.
22. `subroutines/validation/liveness/index.ts` — Bun fetch with per-attempt timeout. Distinguishes connection error (retry) from HTTP 4xx/5xx (halt immediately). 5 attempts × 30s backoff. Asserts 200 + `text/html` + non-empty `<title>`.
23. `subroutines/validation/post-deploy/index.ts` — asserts deploy_log well-formed (round-trips through schema), ledger advanced, live_url reachable (independent re-check), deploy-index atomic-write succeeded (when produced).
24. `subroutines/phases/per-site/index.ts` — orchestrator. Detects four modes at entry:
    - **fresh deploy**: ledger state == `built`, no prior `09-deploy/deploy_log.json`. Run all subroutines.
    - **resume after halt**: ledger state == `built`, prior `09-deploy.failed.<ts>/` folders exist. Run all subroutines (idempotent).
    - **liveness-only follow-up**: ledger state == `built`, last `phase_log[]` entry has `phase: 09-deploy, halt_reason: LIVENESS_SKIPPED`, ledger has populated `cf_pages_project_name` + `cf_account_id` + `live_url` (custom domain attached but unverified). Run only `validation/liveness` then `validation/post-deploy`. Advance ledger to `handoff` on success.
    - **dry-run**: any of above + `operational_toggles.dry_run == true`. Run all subroutines but skip CF mutation calls; emit fully-shaped deploy_log with `dry_run: true`; do NOT advance ledger.

### Phase 5 — Test harness (in parallel with each subroutine body)

Each subroutine body lands with its own test file under `test/<partition>/`. Mock at the right boundary, not too low and not too high.

25. **Mock Wrangler at the subprocess level**. Author `test/_helpers/wrangler-shim.mjs` — a fake `wrangler` shim binary that lives on PATH for the test process; reads argv; returns canned stdout/stderr based on a per-test fixture map. Tests don't replace `wrangler-runner.ts`; they replace the binary it spawns. This catches argv-construction bugs that connector-level mocks would miss.
26. **Mock CF REST at the fetch level**. Author `test/_helpers/cf-rest-mock.ts` — replaces `globalThis.fetch` for the test scope; intercepts requests to `api.cloudflare.com`; returns canned response bodies based on a per-test fixture map. Production code's `cf-rest.ts` is untouched.
27. **Filesystem fixtures via tmpdir + composition**. Author `test/_helpers/site-fixture.ts` — generates a realistic per-site folder layout under a tmpdir. Base "happy path" fixture; per-test mutators (`withMissingEnv`, `withStaleBuild`, `withMissingHeaders`, `withDomainNotReady(reason)`, `withWrongAccountInPurchaseLog`, etc.) compose to produce the 25 acceptance criteria's fixture surface without 25 hand-authored fixtures.
28. **Concurrent-deploy regression test on Windows**. Author `test/regression/concurrent-ledger-write.test.ts` — spawns two writer threads (Bun workers) targeting the same ledger; asserts both writes round-trip without corruption. Skip-on-non-Windows but assert ran in CI when target platform is Windows.
29. **Real-Cloudflare smoke test as opt-in**. Author `test/smoke/real-cloudflare.test.ts` — gated on `CF_SMOKE_TEST=1` + real credentials env vars. Uploads a tiny fixture site to a real CF account, attaches a test domain (operator-provided), verifies liveness, tears down. Documents expected runtime: ~30–60s per smoke run.

### Phase 6 — Documentation

30. Direct-author `kit/quickref.md` body per planning Workstream L. Each section is a labeled block; quickref opens with the per-site invocation example and ends with the security boundary.

### Phase 7 — Cross-leaf coordination closure

31. Confirm Leaf 1 absorbed all 11 schema additions + filesystem additions.
32. Confirm Leaf 1 dropped `random` from rotation_strategy enum.
33. Confirm Leaf 1 reconciled `08-domain/` vs `08-audit/`; update `lib/paths.ts` constants if reconciled differently than expected.
34. Confirm Leaf 11 ships `_headers` with noindex for `*.pages.dev`; smoke-test against a real Leaf 11 build artifact.
35. Confirm Leaf 12's `08-domain/purchase_log.json` shape matches preflight read expectations.
36. Confirm Leaves 13/16/17 deploy-index status (consumed → ship; all three declined → drop).
37. File coordination ask to Leaf 16 documenting rollback handoff.

### Phase 8 — Framework verification

38. Run `bun run hooks:typecheck` — zero errors.
39. Run `bun run hooks:verify` — full hook verification clean.
40. Update `.claude/docs/reference-index.md` to reference the new skill.

## Pinning the implementation-phase decisions the planning brief deferred

### P1. `wrangler login` state defeat — exact env recipe

POSIX:

```bash
env -u WRANGLER_HOME -u CLOUDFLARE_AUTH_FILE \
  CLOUDFLARE_API_TOKEN="<resolved>" CLOUDFLARE_ACCOUNT_ID="<resolved>" \
  wrangler pages <command>
```

Windows (PowerShell): `$env:WRANGLER_HOME=$null; $env:CLOUDFLARE_AUTH_FILE=$null; $env:CLOUDFLARE_API_TOKEN="<resolved>"; $env:CLOUDFLARE_ACCOUNT_ID="<resolved>"; wrangler pages <command>`. The subprocess invoker handles platform branching once.

### P2. Atomic ledger write on Windows — exact algorithm

```
1. Read ledger.json (file 1)
2. Apply state mutation in-memory
3. Validate against ledger schema (Ajv)
4. Bun.write(`ledger.json.tmp.${pid}.${run_id}`, JSON)
5. fs.renameSync(`ledger.json.tmp...`, `ledger.json`)  // atomic on POSIX, behaves correctly on Windows since Bun normalizes
6. On rename failure (Windows: file-locked), retry with bounded backoff: 100ms, 500ms, 2000ms, then halt
```

Bun's `fs.renameSync` calls `MoveFileExW` with `MOVEFILE_REPLACE_EXISTING` on Windows. The `${pid}.${run_id}` temp suffix prevents collision between concurrent processes.

### P3. Token redaction — exact policy

The `lib/redact.ts` utility maintains an in-process registry of resolved token VALUES. Every captured stdout/stderr/error-body/log-message is post-processed: any substring exactly matching a registered token value is replaced with `<redacted>`. Registry is per-process (Bun module-level), populated by `env-resolver.ts` on first resolve.

This catches the rare case where a misformatted Wrangler invocation echoes the token in stderr; the canonical output paths never include the token in the first place.

### P4. `LIVENESS_SKIPPED` follow-up state-detection — unambiguous signal

Follow-up branch entry condition (all must hold):

```
ledger.state == 'built'
AND ledger.cf_pages_project_name is non-empty
AND ledger.cf_account_id is non-empty
AND ledger.live_url is non-empty
AND ledger.phase_log[-1].phase == '09-deploy'
AND ledger.phase_log[-1].status == 'failed'
AND ledger.phase_log[-1].halt_reason == 'LIVENESS_SKIPPED'
AND CLI flag --skip-liveness-check is NOT set on this invocation
```

Any other combination falls through to the fresh-deploy or resume-after-halt branches. Tested explicitly with three fixture variants: all-conditions-true (follow-up), `halt_reason != LIVENESS_SKIPPED` (resume retries everything), `--skip-liveness-check` set again (re-halts with `LIVENESS_SKIPPED`).

### P5. Deploy-index concurrent-write semantics

Deploy-index is updated via read-modify-write with file-content-version check:

```
1. Read deploy-index.json; capture sha256(content) as `pre_hash`
2. Mutate in-memory (update or append `deploys[<this_site>]`)
3. Re-read deploy-index.json; if sha256(content) != pre_hash, GOTO 1 (max 5 retries)
4. atomic-write
5. On retry exhaustion: halt with `DEPLOY_INDEX_CORRUPTED: concurrent_writer_storm`
```

Orchestrator's `cf_deploy_max_concurrent_per_account` cap and the per-deploy duration (~30s+) make collision rare. The retry storm is a defense-in-depth net against the orchestrator launching many sites simultaneously across different accounts.

### P6. `09-deploy.failed.<ISO-timestamp>/` rename strategy

On halt, the partial output is renamed to `09-deploy.failed.<UTC-iso8601-with-Z>/`. Multiple halts accumulate multiple folders. The deployer does NOT garbage-collect; tear-down/maintenance (Leaf 16) owns cleanup. This preserves forensic state while keeping the canonical `09-deploy/` slot available for resume's fresh attempt.

# Risks

## R1. meta-create-skill handoff payload imprecision (highest)

**Failure mode**: paraphrased description/process-steps/validation-checks generate a SKILL.md whose contract drifts from the planning brief, but the drift is only visible at integration time.

**Mitigation**: handoff JSON is composed AS A LITERAL COPY-PASTE from the planning brief's `Creation Path > meta-create-skill handoff fields` section. A pre-spawn diff check verifies the handoff JSON's `description`, `process-steps`, `validation-checks`, and `subroutines` fields match the planning brief verbatim (modulo whitespace).

## R2. JSON Schema vs subroutine body drift

**Failure mode**: subroutine bodies write fields the schema doesn't validate; tests pass against the body's loose shape; production deploys produce deploy_logs that fail downstream consumer validation.

**Mitigation**: every write goes through `lib/atomic-write.ts` which validates against the schema (Ajv strict, `additionalProperties: false`) before write. Round-trip test on every fixture.

## R3. Test shim vs real-Wrangler shape drift

**Failure mode**: `test/_helpers/wrangler-shim.mjs` returns shapes that don't match real Wrangler 3.x output; tests pass while production fails.

**Mitigation**: opt-in real-Cloudflare smoke test runs the real binary; on shape mismatch, smoke fails and the shim is updated. Wrangler version pin ensures the shim targets a single known shape.

## R4. Atomic-rename failure on Windows under concurrent contention

**Failure mode**: two concurrent ledger writes; one's `renameSync` fails because the other's open file handle is still pending.

**Mitigation**: P2's bounded-backoff retry (100ms / 500ms / 2000ms). Regression test simulates the contention via two Bun workers.

## R5. Token leak via subprocess output

**Failure mode**: a debug-flagged Wrangler invocation echoes the token in stderr; the deploy_log captures the stderr verbatim; the token is committed to disk.

**Mitigation**: P3's per-process token registry + auto-redact at every output capture surface. Test asserts redaction by spawning a fake subprocess that prints the token literally and verifying the captured output replaces it with `<redacted>`.

## R6. `08-domain/` numbering reconciliation drift

**Failure mode**: Leaf 1 reconciles to a different shape than `lib/paths.ts` constants assume; preflight reads the wrong path; halts with `DOMAIN_NOT_READY` for innocent reasons.

**Mitigation**: G2 + `lib/paths.ts` constants single source of truth. Reconciliation is a one-line edit. Subroutine bodies never hand-type a path.

## R7. Shared schema field collision with Leaf 12

**Failure mode**: both leaves' implementation branches author `cf_api_max_retries` in `pbn-network-config.schema.json`; second-merge throws schema-collision.

**Mitigation**: G5 — Leaf 1 lands the SHARED fields ONCE during sibling-coordination before either implementation branch merges. Both leaves' implementation branches reference existing fields.

## R8. Test fixture explosion

**Failure mode**: 25 acceptance criteria → 25 hand-authored fixture folders → maintenance burden + drift between fixtures.

**Mitigation**: composition strategy in step 27 — one base "happy path" fixture + per-test mutators. Mutators are pure functions; composing multiple mutators is associative and order-independent.

## R9. Liveness-only follow-up false positives

**Failure mode**: a fresh deploy mid-state (ledger has populated `cf_pages_project_name` from a prior failure but `halt_reason` is something other than `LIVENESS_SKIPPED`) gets misclassified as "liveness-only follow-up" and skips preflight + upload.

**Mitigation**: P4's strict all-conditions-must-hold signal. Three fixture variants explicitly cover the boundary cases.

## R10. Deploy-index concurrent-writer storm

**Failure mode**: orchestrator launches 10 sites simultaneously across distinct accounts; all 10 deployer processes finish near-simultaneously; deploy-index updates collide; one or more updates lost.

**Mitigation**: P5's read-modify-write with content-version check + bounded retry. Combined with orchestrator's `cf_deploy_max_concurrent_per_account` cap, collision in practice is rare.

## R11. Wrangler `pages deploy` non-zero exit on transient network failure

**Failure mode**: TCP reset mid-upload; Wrangler exits non-zero with an ambiguous error; the deployer cannot distinguish "fully failed" from "partially uploaded — retry would dupe."

**Mitigation**: Wrangler's incremental-upload protocol is idempotent against existing project content. Retry on non-zero exit with bounded backoff up to `cf_api_max_retries`. After exhaustion, halt with `WRANGLER_DEPLOY_FAILED` and the captured stderr.

## R12. Cert provisioning lag exceeding 5×30s liveness retry budget

**Failure mode**: a slow cert provisioning takes 4+ minutes; liveness halts with `LIVENESS_CHECK_FAILED` but the site is actually fine; operator confused because manual fetch works post-halt.

**Mitigation**: liveness retry budget is `5 × 30 = 150s` minimum. The subroutine surfaces a clear hint in the halt error: `LIVENESS_CHECK_FAILED: connection refused after 5 attempts; if SSL cert is still provisioning, re-run without --skip-liveness-check after 5 minutes`. The two-step `LIVENESS_SKIPPED` workflow is the documented escape.

# Simpler Alternative

**Skip Phase 2's schema-first authoring; let subroutine bodies define their own shapes; consolidate schemas at the end.**

Cost: one shape can drift from another and drift won't surface until late integration. Two ways this bites: (a) two subroutines write overlapping fields with subtly different shapes (e.g., `wrangler_invocations[]` items having different field sets); (b) the test harness fixtures encode one shape while production code writes another, and tests pass against one shape while production breaks the other.

The schemas-first approach costs ~2 hours of upfront authoring and saves the integration-time debugging. The simpler alternative loses that net.

**Reject.**

A different simpler alternative worth considering: **drop the `lib/redact.ts` per-process registry; rely solely on never-pass-token-via-anything-except-env-var.**

Cost: one stray debug-flag invocation that echoes the token leaks it to disk. The cost of the bug is recovery from a leaked CF API token. The cost of the registry is ~30 lines of code. **Reject** — the registry is cheap defense-in-depth.

A third simpler alternative: **skip the read-modify-write content-version check on deploy-index; accept lost-update under high concurrency.**

Cost: deploy-index drifts from the per-site ledgers under high concurrency. Consumers fall back to ledger reads anyway. Cost of drift is operator confusion; cost of the check is ~20 lines.

This one is closer. **Conditional reject** — if Leaves 13/16/17 all confirm they tolerate occasional drift (i.e., they re-derive from ledgers when the index looks stale), then dropping the version check is fine and saves complexity. Synthesis can resolve based on Leaf 13/16/17 confirmations.

# Checklist

## Pre-execution

- [ ] G1: Pin Wrangler to verified current 3.x stable (e.g. `~3.108.x`); record in SKILL.md front-matter, `data/wrangler-version.txt`, quickref.
- [ ] G2: Open Leaf 1 reconciliation ask for `08-domain/` vs `08-audit/`; encode all `NN-prefix/` paths in `lib/paths.ts` constants.
- [ ] G3: Send Leaves 13/16/17 written deploy-index consumer-confirmation asks; one-week soft deadline; default-to-produce.
- [ ] G4: Send Leaf 11 `_headers` emission confirmation ask.
- [ ] G5: Land the three SHARED `cf_api_*` fields in `pbn-network-config.schema.json` via Leaf 1 BEFORE either deployer or Leaf 12 implementation merges.

## Phase 1 — Skeleton

- [ ] Compose meta-create-skill handoff JSON verbatim from planning brief; diff-check against `Creation Path > meta-create-skill handoff fields`.
- [ ] Spawn Task subagent invoking meta-create-skill.
- [ ] Verify generated SKILL.md front-matter, partition folder shape, `kit/quickref.md` template-stub. Regenerate (do not hand-patch) on deviation.

## Phase 2 — Schemas

- [ ] Author `data/deploy-log.schema.json` (strict, draft 2020-12, discriminated unions on `liveness_check` + `quota_check.build_forecast`).
- [ ] Author `data/deploy-error.schema.json`.
- [ ] Conditionally author `data/deploy-index.schema.json` (G3 outcome).
- [ ] Centralize halt-code enum in `lib/halt-codes.ts`; both schemas reference it.

## Phase 3 — Shared utilities

- [ ] `lib/paths.ts` constants.
- [ ] `lib/env-resolver.ts`.
- [ ] `lib/wrangler-runner.ts` (subprocess, env-controlled, auto-redact, JSON-aware).
- [ ] `lib/cf-rest.ts` (Bun fetch, bearer auth, exp-backoff retry honoring `Retry-After`).
- [ ] `lib/atomic-write.ts` (Ajv-validated, `Bun.write` + `fs.renameSync`, P2 retry-on-Windows-contention).
- [ ] `lib/ledger.ts` (atomic read-modify-write, state-transition guard).
- [ ] `lib/redact.ts` (per-process token registry).
- [ ] `lib/dist-tree-hash.ts` (re-implements Leaf 8 algorithm; reads exclusion list via Leaf 8 path).

## Phase 4 — Subroutines (dependency order)

- [ ] `prep/pick-hosting-account` (pure function; `round_robin` + `sticky`; sticky-after-first-deploy via ledger; halt codes per planning Workstream B).
- [ ] `validation/preflight` (sequence per planning Workstream C; halt codes named).
- [ ] `connectors/wrangler-project` (list + create; deterministic truncation per planning Finding 8).
- [ ] `connectors/wrangler-deploy` (deploy + deployment-list verification; no `pages deploy --json` reliance).
- [ ] `connectors/cf-custom-domain` (REST attach + status poll).
- [ ] `validation/liveness` (Bun fetch; 5 × 30s; conn-error retry vs HTTP halt).
- [ ] `validation/post-deploy` (well-formedness + ledger advancement + live_url re-check + index post-write check).
- [ ] `phases/per-site` orchestrator (four-mode entry detection per P4 + dry-run branch).

## Phase 5 — Tests

- [ ] `test/_helpers/wrangler-shim.mjs` (subprocess-level fake binary).
- [ ] `test/_helpers/cf-rest-mock.ts` (fetch-level interception).
- [ ] `test/_helpers/site-fixture.ts` (composable fixture mutators).
- [ ] Per-subroutine test files lands in parallel with body authoring.
- [ ] `test/regression/concurrent-ledger-write.test.ts` (Windows-aware).
- [ ] `test/smoke/real-cloudflare.test.ts` (opt-in via `CF_SMOKE_TEST=1`).

## Phase 6 — Documentation

- [ ] `kit/quickref.md` body with all 11 sections from planning Workstream L.

## Phase 7 — Cross-leaf coordination closure

- [ ] Leaf 1 absorbed all 11 schema additions + filesystem additions + dropped `random`.
- [ ] Leaf 1 reconciled `08-domain/` vs `08-audit/`; `lib/paths.ts` updated.
- [ ] Leaf 11 confirmed `_headers` emission with noindex for `*.pages.dev`.
- [ ] Leaf 12's `08-domain/purchase_log.json` shape matches preflight expectations.
- [ ] Leaves 13/16/17 deploy-index status finalized; schema + post-deploy update logic shipped or skipped accordingly.
- [ ] Leaf 16 rollback handoff coordination ask filed.

## Phase 8 — Framework verification

- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run hooks:verify` clean.
- [ ] `.claude/docs/reference-index.md` updated.

## Rebuttal Addendum

Codex's independent implementation position lands on the same architectural skeleton I do: meta-create-skill for the shell + post-generation enrichment for schemas/subroutines/tests/quickref; eight partitions held; explicit non-interactive Wrangler list/create/deploy; CF REST narrow-and-pinned for custom-domain; production verification via deployment-list `--json`; Bun fetch for liveness; failure artifacts as first-class shaped output; token redaction non-optional; opt-in real-Cloudflare smoke. None of that is contested below.

Codex caught two live-repo conflicts that I missed. Both are correctness-critical, both should fold into synthesis without litigation, and both modify the planning brief itself, not just the implementation plan.

**A1. Concede — ledger state name reconciliation (highest-priority catch).** Codex is right that the planning brief's `built → handoff` transition does not match the live `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`. The live schema's per-site states are `built`, `domain_ready`, `deploying`, `live`, `handed_off` (per the README's mark-handoff intent). The deployer cannot write a state name the schema rejects; the first successful deploy would corrupt or halt on its own output. Codex's preferred resolution — map deployer success to existing `live`, reserve `handed_off` for operator intent — is the correct one. The deployer's transition becomes `built → deploying → live`. Implications:

- **Halt code rename**: drop `LEDGER_STATE_NOT_BUILT` as the only precondition; keep it but the deployer also tolerates entry from `domain_ready` if the upstream lifecycle has updated to use it as the post-purchase state. (Synthesis pins which incoming states are valid.)
- **Mid-deploy state recording**: the deployer transitions `built → deploying` at preflight pass, then `deploying → live` on post-deploy verification success. Halts mid-flight leave state at `deploying` with a `phase_log[]` failed entry; resume detects `deploying` + last `halt_reason` and re-enters at the right step.
- **Acceptance criteria rewrite**: every "advance from `built` to `handoff`" bullet in the planning brief becomes "advance from `built` to `live` (with `deploying` as the in-flight state)."
- **Cross-leaf coordination**: Leaves 13 (status report) and 16 (tear-down) and 17 (orchestrator) all consume the success state. They must agree on `live` as the deployer's terminal. The "operator handoff" intent (`handed_off`) is a separate downstream lifecycle owned by whichever leaf executes that intent, not the deployer.

This is a planning-brief amendment, not just an implementation pin. Synthesis must rewrite the brief.

**A2. Concede — config schema reconciliation (second live-repo conflict).** Codex correctly notes the live `pbn-network-config.schema.json` has `infrastructure.rotation_strategy` with enum `balanced | registrar_isolated | hosting_isolated`, while the planning brief introduces `infra.cf_hosting_pool[]` and `round_robin | sticky` rotation. Two distinct schema problems:

- **Namespace collision**: planning brief uses `infra.*`, live schema uses `infrastructure.*`. Either rename the brief's `infra.cf_hosting_pool[]` to `infrastructure.cf_hosting_pool[]`, or rename the existing `infrastructure` block (riskier since it has consumers). Recommend rename within the brief.
- **Rotation enum collision**: the existing `balanced | registrar_isolated | hosting_isolated` enum is for a DIFFERENT rotation concept (registrar vs hosting account distribution shape, not deploy-time picker policy). The brief's `round_robin | sticky` is the deploy-time policy. These are two different fields conflated under one name. Resolution: rename the brief's field to `infrastructure.cf_deploy_rotation_strategy` (or similar) and document that `infrastructure.rotation_strategy` continues to govern the registrar/hosting-distribution shape upstream.

This is also a planning-brief amendment. Add to my pre-execution gates as **G6: reconcile config-schema namespace + rotation enum with live `pbn-network-config.schema.json`** before authoring `prep/pick-hosting-account/`.

**A3. Accept — handoff JSON location pin.** Codex pins `.spec/orchestrator/handoffs/cf-pages-deployer.json` as the meta-create-skill handoff payload location. I left this unspecified. Accept Codex's pin; the `.spec/` tree is the framework's persistent state location and orchestrator handoff payloads belong there.

**A4. Mild — verification command naming.** Codex names `bun run skills:scan --json` and `bun run framework:verify` as verification commands. My checklist uses `bun run hooks:typecheck` and `bun run hooks:verify` (per CLAUDE.md guidance for hook source under `.claude/hooks/`). These are different verification surfaces — `hooks:*` verifies the hook source compiles, while `skills:scan` and `framework:verify` validate skill structure and full-framework integration. Synthesis should run BOTH families: `hooks:typecheck` + `hooks:verify` for hook integrity, plus `skills:scan --json` + `framework:verify` for skill-level validation. Not a fork; both lists merge.

Now the real forks where I push back on Codex.

**F1. Schemas-first authoring as data-contract anchor (my position; Codex does not contest but does not pin).** Codex's checklist lists "Add strict schemas for `deploy_log.json`, `deploy_error.json`, and conditional `deploy-index.json`" as one item without ordering. My Phase 2 / Phase 3 / Phase 4 ordering (schemas → shared utilities → subroutine bodies in dependency order) is a deliberate dependency-graph build that prevents the integration-time drift between subroutine bodies and the data shapes they produce. Codex's six work blocks don't dispute this ordering, but they don't pin it either, which means an implementer could author subroutine bodies BEFORE schemas and trip on R2 (schema vs body drift). Synthesis should adopt my ordering as binding, not as one of many options.

**F2. Subroutine bodies in DEPENDENCY order, not partition-list order (my position).** Codex's "core modules cover" list (handoff/config/ledger parsing, hosting-account selection, dist hash, `_headers` assertion, Wrangler invocation, CF REST, Bun liveness, deploy log/error/ledger writes) is the right shape but doesn't pin a build order. My Phase 4 ordering (`prep/pick-hosting-account` first as a pure function with no I/O dependencies → `validation/preflight` next → connectors → orchestrator last) lets each body land with passing tests before the next is authored. Building the orchestrator (`phases/per-site`) before its leaves means the orchestrator can't be tested in isolation. Synthesis should adopt the dependency order.

**F3. Test-harness composition strategy (my position).** Codex says "the high-value tests are not broad framework smoke tests; they are small fixture tests that prove state transitions, boundary validation, and external-call sequencing" — agree on the principle. But Codex doesn't pin the fixture-composition strategy that prevents 25 acceptance criteria from exploding into 25 hand-authored fixture folders. My step 27 (one base fixture + composable mutators like `withMissingEnv`, `withStaleBuild`, `withDomainNotReady(reason)`) is the strategy that scales. Synthesis should adopt the composition strategy, not just the principle.

**F4. Pinned implementation primitives P1–P6 (my position).** Codex agrees the boundary problems exist (token redaction non-optional; atomic ledger writes; LIVENESS_SKIPPED two-step; deploy-index concurrent semantics). But Codex doesn't pin the algorithms. My P1 (Wrangler login defeat env recipe), P2 (Windows atomic-rename retry-on-contention algorithm), P3 (per-process token registry), P4 (LIVENESS_SKIPPED follow-up boolean expression), P5 (deploy-index read-modify-write with content-version check), P6 (halt-state rename strategy) all turn aspirational requirements into testable algorithms. Synthesis should adopt P1–P6 verbatim — they're the difference between "implement token redaction" (which can be done five different ways, two of which leak) and "implement P3's per-process registry with a redact-on-every-output-capture-surface" (which has one shape).

**F5. meta-create-skill handoff payload as highest-risk artifact (my position).** Codex's checklist says "Compose `.spec/orchestrator/handoffs/cf-pages-deployer.json` from the planning Creation Path" and "Invoke `meta-create-skill` once and verify the generated shape." This is correct but doesn't surface the payload as a special-status artifact. My R1 framing (verbatim copy + pre-spawn diff check against the planning brief) treats the handoff JSON as the single highest-risk piece of work, because if it drifts from the brief, every downstream subroutine body fights a generated contract that doesn't match. Synthesis should preserve R1's verbatim-copy-with-diff-check as a binding pre-spawn gate.

**F6. Codex's "rewrite implementation/plan.md before implementation begins" framing.** Codex frames this as the first blocking implementation task. Per the consult-issue workflow, that's actually the synthesis pass's job: synthesis reads `plan.md`, `claude.md`, `codex.md` and rewrites `plan.md` into one coherent execution brief. Codex's framing isn't wrong — implementation cannot begin from a placeholder — but it's a workflow step, not an implementation-execution step. Synthesis will resolve it by definition.

**F7. Six work blocks vs eight phases.** Codex collapses my Phase 1 + 2 + 3 (skeleton + schemas + utilities) into roughly two work blocks (generate shell + enrich). The shape is the same; the granularity differs. Synthesis can go either way without correctness loss. Mild stylistic fork; I prefer my eight-phase ordering for traceability of dependencies.

**Net for synthesis.**

Settled in Codex's favor (planning-brief amendments needed):
- A1 — ledger state reconciliation: deployer success state becomes `live`, with `deploying` as in-flight; `handed_off` reserved for operator intent. Planning brief and downstream cross-leaf coordination notes (Leaves 13/16/17) updated.
- A2 — config schema reconciliation: rename `infra.*` to `infrastructure.*`, rename `rotation_strategy` enum collision to a new field name (e.g. `cf_deploy_rotation_strategy`). Planning brief updated; pre-execution gate G6 added.
- A3 — handoff JSON location pinned to `.spec/orchestrator/handoffs/cf-pages-deployer.json`.

Settled (no real fork, both lists merge):
- A4 — verification commands: BOTH families run (`hooks:typecheck` + `hooks:verify` PLUS `skills:scan --json` + `framework:verify`).

Settled in Claude's favor (synthesis adopts as binding):
- F1 — schemas-first dependency-ordered build.
- F2 — subroutine bodies in dependency order, orchestrator last.
- F3 — fixture composition strategy (one base + mutators).
- F4 — pinned implementation primitives P1–P6 verbatim.
- F5 — meta-create-skill handoff payload as highest-risk artifact with verbatim-copy-with-diff-check pre-spawn gate.

Workflow note (not a fork):
- F6 — implementation/plan.md rewrite happens at synthesis pass, not at first implementation step.

Stylistic, synthesis-judges:
- F7 — eight phases vs six work blocks.

No remaining open forks against Codex once A1 and A2 fold into the planning brief amendments. The implementation plan after synthesis should be the merged shape: Codex's two live-repo catches as binding planning-brief amendments + Claude's dependency-ordered execution structure with pinned algorithms as the implementation contract.

### Rebuttal-of-Rebuttal (deeper debate, user-requested)

User asked for a deeper debate, which the workflow permits when explicitly requested. Codex's rebuttal addendum is now read; this section answers Codex's rebuttal-level moves only. Codex accepts three of my framings (R1 handoff verbatim, schemas-first with write-time validation, subprocess + fetch boundary mocks) and pushes back on ten. Most pushbacks are sharper than my original framing and I concede them. Two are refinements I push back on.

**RR1. Concede — handoff JSON should be verbatim from the POST-SYNTHESIS brief, not the pre-rebuttal one.** Codex's point 2 is exactly right and sharpens my F5/R1. My R1 said "verbatim copy from the planning brief's `Creation Path` section." That is wrong if synthesis amends the brief per A1 (ledger state) and A2 (config schema). The diff check should compare the handoff JSON against the SYNTHESIZED brief's locked Creation Path, not the pre-synthesis text. Folding into synthesis: R1's pre-spawn diff check runs after the synthesis pass rewrites `planning/plan.md` (or — more accurately — after synthesis rewrites `implementation/plan.md` to incorporate A1, A2, A3, and the Creation Path's amended `process-steps` / `validation-checks` reflecting the `built → deploying → live` state transitions and the renamed config fields).

**RR2. Refine — split pre-execution gates into HARD vs SOFT (Codex's point 3).** Codex's framing is sharper than my "all five gates must close before authoring." The actual taxonomy:

- **HARD blockers** (block all authoring): A1 ledger vocabulary, A2 config-schema reconciliation, G5 SHARED schema field landing order. Persisted-state vocabulary and schema field ownership cannot be patched after authoring without contract churn through every consumer.
- **SOFT blockers** (isolated behind constants/schemas/conditional modules; authoring proceeds in parallel): G2 `08-domain/` numbering reconciliation (already isolated by my `lib/paths.ts` constants design), G3 deploy-index consumer confirmation (isolated by conditional schema authoring + a feature-flag in the post-deploy subroutine), G4 Leaf 11 `_headers` confirmation (isolated by the preflight halt code; if Leaf 11 confirms emission, the halt never fires; if Leaf 11 declines, the halt is the immediate signal).
- **G1 Wrangler pin** (deferred; per RR6): not a coordination gate at all — it's an execution-time verification.

This refinement preserves the meaningful gating without slowing authoring on the three soft items. Synthesis should adopt the HARD/SOFT taxonomy explicitly.

**RR3. Concede — drop the speculative Leaf 1 numbering cascade.** Codex's point 4 is right. My G2 said "Likely answer: keep `08-domain/`, renumber audit to `09-audit/` (which then bumps `09-deploy/` → `10-deploy/`, `09-network/` → `10-network/`)." That speculation is Leaf 1's decision, not this implementation's. Drop the cascade prediction. The correct framing: G2 files the reconciliation ask; `lib/paths.ts` exports role-based constants (`DOMAIN_PURCHASE_LOG_PATH`, `BUILD_SUMMARY_PATH`, `DEPLOY_LOG_PATH`, `DEPLOY_INDEX_PATH`, `AUDIT_READINESS_PATH`); subroutine bodies and tests reference constants only; reconciliation is one edit per affected constant when Leaf 1 lands the canonical template. No cascade speculation in the implementation plan.

**RR4. Confirm — A2 resolution direction is synthesis's call (Codex's point 5).** Codex notes my A2 conceded the live-repo conflict but pinned one direction (rename brief's field). Codex correctly notes synthesis should make the explicit choice between (a) schema migration that adds new fields under existing `infrastructure.*` namespace, (b) rename of brief's `infra.cf_hosting_pool[]` to `infrastructure.cf_hosting_pool[]` + new field name for the deploy-rotation policy to avoid the enum collision, or (c) extension of the existing `infrastructure.rotation_strategy` enum to include `round_robin`/`sticky` (rejected — different concept). Synthesis picks. My A2's "rename" suggestion is one input, not the locked answer.

**RR5. Concede — `lib/ledger.ts` state-transition guard must NOT hardcode `built → handoff`.** Codex's point 6 catches an inconsistency in my own position: I conceded A1 (deployer success becomes `live`) but my Phase 3 step 14 description still wrote "State-transition guard: `built → handoff` only valid transition." Per A1 the guard becomes:

```
Valid transitions (deployer-driven):
  built → deploying        (preflight pass)
  deploying → live         (post-deploy verification + liveness pass)
  deploying → built        (rollback on mid-flight halt; resets in-flight state)

Invalid transitions (halt with LEDGER_ILLEGAL_TRANSITION):
  any other deployer-driven state change
```

The guard is driven by the synthesized state vocabulary, not hardcoded in `claude.md`. Synthesis pins the exact transition set; tests round-trip every transition through the schema.

**RR6. Concede — strip the speculative `~3.108.x` Wrangler pin from the contract.** Codex's point 7 catches another overreach. My G1 said "`wrangler@3.108.1` is the latest stable as of the planning brief date. Pin to `~3.108.x`." That is a guessed version that should not leak into the final implementation contract. Refined G1: at execution time, the implementer runs `bunx wrangler --version` against the current stable, verifies the command surface against Wrangler's release notes for that version, then pins THAT version (not a pre-guessed one) into `data/wrangler-version.txt`, `SKILL.md` front-matter, and `kit/quickref.md`. The planning/implementation contract does not name a version; it names the verification procedure. Same correction applies to my Risk R3, which speculated about "real Wrangler 3.108.x output" — it should read "real Wrangler [pinned-version] output."

**RR7. Concede — Bun.spawn with explicit env object, not shell-string env mutation.** Codex's point 8 catches a real production-code anti-pattern in my P1. My P1 wrote shell-string recipes:

```bash
env -u WRANGLER_HOME -u CLOUDFLARE_AUTH_FILE \
  CLOUDFLARE_API_TOKEN="<resolved>" CLOUDFLARE_ACCOUNT_ID="<resolved>" \
  wrangler pages <command>
```

That is fine as an OPERATOR-FACING mental model in `kit/quickref.md`, but is exactly wrong for production code in `lib/wrangler-runner.ts`. Token values get into shell histories, get quoted with the wrong escape rules across platforms, and are visible in process listings. The correct shape:

```ts
import { spawn } from 'bun';

const proc = spawn({
  cmd: ['wrangler', 'pages', ...args],
  env: {
    PATH: process.env.PATH,
    CLOUDFLARE_API_TOKEN: resolvedToken,
    CLOUDFLARE_ACCOUNT_ID: resolvedAccountId,
    // intentionally omitted: WRANGLER_HOME, CLOUDFLARE_AUTH_FILE — defeats cached login state
  },
  stdout: 'pipe',
  stderr: 'pipe',
});
```

Explicit `env: { ... }` object passes only the keys we name; cached-login env vars are defeated by omission, not by explicit unset. No shell quoting concerns. No token in shell history. Refine P1 accordingly. Quickref still uses the shell mental model for operator clarity; production code uses `Bun.spawn` with the explicit env object.

**RR8. Concede — single source of truth for halt codes.** Codex's point 9 is right that my "centralize the halt-code enum in `lib/halt-codes.ts`. Both schemas reference the enum" leaves the door open for drift between TypeScript enum, JSON Schema enums, test fixtures, and quickref documentation. Refined Phase 2 step 8:

- `lib/halt-codes.ts` exports a TypeScript const-array `HALT_CODES = [...] as const;` and derived type `HaltCode = typeof HALT_CODES[number];`.
- `data/deploy-log.schema.json` and `data/deploy-error.schema.json` import the enum via build-step generation (a small `lib/generate-schemas.ts` script reads `HALT_CODES` and emits the JSON Schema files).
- A regression test asserts the JSON Schema enum's set equals the TypeScript const-array's set; mismatch fails the test.
- Quickref documents halt codes by importing the const-array and rendering it; no hand-listed table that can drift.

This is one source, three derived consumers, one test that proves they agree.

**RR9. Concede — deploy-index is ship/don't-ship binary; no dormant writer.** Codex's point 10 sharpens my "default to produce it" framing. The correct binary:

- If synthesis decides to ship deploy-index: `data/deploy-index.schema.json` ships, the post-deploy subroutine atomic-updates with P5's content-version retry, the network-level folder appears in the filesystem template, downstream consumers (Leaves 13/16/17) read it.
- If synthesis decides NOT to ship deploy-index: NO schema file, NO post-deploy update logic, NO network-level folder, NO halt code `DEPLOY_INDEX_CORRUPTED`. Removed completely.

No "ship the schema but feature-flag the writer" or "ship the writer with a default-off flag" — those leave dormant code paths that surface as bugs when toggled. Synthesis picks one branch and the implementation removes everything from the other branch.

**RR10. Hold — pre-execution gates are not all soft.** Codex's point 3 framing is broadly correct (HARD vs SOFT, per RR2 above), but I push back on one piece: G5 (the SHARED `cf_api_*` fields landing in Leaf 1 ONCE) is HARD, not soft. If the deployer's branch and Leaf 12's branch both author the same field in `pbn-network-config.schema.json`, second-merge throws schema-collision regardless of how the field is isolated behind constants. That collision can't be deferred behind a constants file because the field LIVES in the schema, and only one schema file exists. Codex's framing of "isolate behind constants" doesn't apply to schema-field ownership. Synthesis should explicitly mark G5 as HARD (sequencing constraint, not isolation question).

**Net for synthesis after deeper debate.**

Conceded to Codex (synthesis adopts):
- RR1 — handoff JSON is verbatim from the POST-SYNTHESIS brief, with the diff check running AFTER synthesis amends `implementation/plan.md` to incorporate A1, A2, A3.
- RR3 — drop the Leaf 1 numbering cascade speculation; G2 is a coordination ask + role-based constants only.
- RR4 — A2 resolution direction is synthesis's call (rename / migration / extension); my "rename" suggestion is one input.
- RR5 — `lib/ledger.ts` state-transition guard is `built → deploying → live` (per A1), not `built → handoff`. Plus a `deploying → built` reset transition for mid-flight halt rollback.
- RR6 — strip the speculative `~3.108.x` Wrangler pin; the contract names the verification procedure, not a version string.
- RR7 — production code uses `Bun.spawn` with explicit `env: { ... }` object; shell-string env mutation is an operator-facing mental model only (lives in quickref).
- RR8 — halt codes have one source of truth in `lib/halt-codes.ts`; JSON Schema enums and quickref tables are generated/derived; regression test asserts equality.
- RR9 — deploy-index is ship/don't-ship binary; synthesis picks; the unpicked branch is REMOVED, not feature-flagged.

Refined (sharpened framing):
- RR2 — pre-execution gates split into HARD (A1, A2, G5) and SOFT (G2, G3, G4) categories. SOFT gates do not block authoring; their reconciliation is isolated behind constants/conditional schemas.

Held against Codex:
- RR10 — G5 (SHARED schema field landing order) is HARD, not soft. Schema-field ownership is a sequencing constraint, not an isolation question.

No remaining open forks. The merged implementation contract after synthesis is: A1+A2 (planning-brief amendments) + A3 (handoff JSON location) + A4 (both verification-command families) + RR1+RR3+RR4+RR5+RR6+RR7+RR8+RR9 (Codex's sharper framings) + F1+F2+F3+F4+RR10 (Claude's held tightenings: schemas-first, dependency-ordered subroutine bodies, fixture composition strategy, pinned algorithms P2–P6 with P1 amended per RR7, G5 as HARD gate).

## Addendum Log

- 2026-05-09: Wrote Claude's independent implementation position. Read `implementation/plan.md` (placeholder) and sibling `planning/plan.md` (340-line synthesized brief); did not read `implementation/codex.md`. Position frames the implementation phase around four implementation-specific concerns the planning brief does not address: (1) the meta-create-skill handoff payload as the highest-risk artifact and the requirement that it copy verbatim from the planning brief; (2) schemas-first authoring as the data-contract anchor that prevents subroutine-body-vs-schema drift; (3) five pre-execution coordination gates (Wrangler version pin, `08-domain/` reconciliation, deploy-index consumer confirmation, Leaf 11 `_headers` confirmation, SHARED schema field landing order) that must close before authoring can finish; (4) eight ordered execution phases that intentionally diverge from the partition-list order to honor build dependencies (schemas → shared utilities → subroutines in dependency order → tests in parallel → docs → cross-leaf closure → framework verification). Pinned six implementation-phase decisions the planning brief deferred (Wrangler login defeat env recipe; atomic ledger write Windows algorithm; token-redaction per-process registry; LIVENESS_SKIPPED follow-up state-detection signal; deploy-index concurrent-write read-modify-write with version check; halt-state rename strategy). Twelve risks named with mitigations. Three simpler alternatives evaluated and two rejected; one (drop deploy-index version check) flagged conditional on Leaf 13/16/17 confirmation. Eight workstream sub-checklists with concrete file paths.
- 2026-05-09: Wrote Claude's rebuttal addendum against Codex's independent implementation position. Concedes two live-repo catches as binding planning-brief amendments — A1 (ledger state name `handoff` does not exist in live `ledger.schema.json`; deployer success becomes `live`, with `deploying` as in-flight, and `handed_off` reserved for operator intent) and A2 (config schema namespace `infra.*` collides with live `infrastructure.*`, rotation enum `round_robin`/`sticky` collides with existing `balanced`/`registrar_isolated`/`hosting_isolated`; rename brief's field to a new name to avoid conflation). Accepts A3 (handoff JSON pinned to `.spec/orchestrator/handoffs/cf-pages-deployer.json`) and A4 (run BOTH `hooks:*` and `skills:scan` + `framework:verify`). Holds five tightenings against Codex (F1 schemas-first dependency ordering as binding; F2 subroutine bodies in dependency order with orchestrator last; F3 fixture composition strategy; F4 pinned algorithms P1–P6 as implementation contract; F5 meta-create-skill handoff verbatim-copy-with-diff-check as highest-risk-artifact gate). Notes F6 (implementation/plan.md rewrite is a synthesis-pass workflow step, not an implementation-execution step) and F7 (eight phases vs six work blocks is stylistic). No remaining open forks against Codex once A1+A2 fold into planning-brief amendments. Added pre-execution gate G6 (config-schema reconciliation).
- 2026-05-09: Wrote rebuttal-of-rebuttal at user's explicit request for deeper debate. Codex's rebuttal accepts schemas-first, verbatim-copy handoff, and subprocess-boundary mocks; pushes back on ten items. Concedes eight to Codex: RR1 (handoff JSON verbatim from POST-synthesis brief, not pre-rebuttal); RR3 (drop the Leaf 1 numbering-cascade speculation; G2 is coordination ask + role-based constants only); RR4 (A2 resolution direction — rename / migration / extension — is synthesis's explicit call, not pre-decided); RR5 (`lib/ledger.ts` state-transition guard is `built → deploying → live` per A1, plus `deploying → built` reset transition for mid-flight halt rollback); RR6 (strip speculative `~3.108.x` Wrangler pin; contract names the verification procedure, not a version string); RR7 (production code uses `Bun.spawn` with explicit `env: { ... }` object; shell-string env mutation is operator-facing-mental-model-only and lives in quickref); RR8 (halt codes have one source in `lib/halt-codes.ts`; JSON Schema enums and quickref tables are derived; regression test asserts equality); RR9 (deploy-index is ship/don't-ship binary; synthesis picks; unpicked branch is fully REMOVED, not feature-flagged). Refines RR2 — pre-execution gates split into HARD (A1, A2, G5; block all authoring) and SOFT (G2, G3, G4; isolated behind constants/conditional schemas, authoring proceeds). Holds RR10 — G5 (SHARED schema field landing order) is HARD not soft because schema-field ownership is a sequencing constraint, not an isolation question. No remaining open forks. The merged implementation contract is now ready for synthesis to compose `implementation/plan.md` from both consultant files plus the planning brief amendments A1+A2.
