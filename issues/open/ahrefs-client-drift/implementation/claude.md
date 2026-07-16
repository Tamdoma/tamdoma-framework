# Position

The approved planning brief is executable as one atomic patch across four surfaces plus one new script; no decision in it needs reopening. The implementation-relevant discoveries from this grounding pass:

1. **The `limits_and_usage` repair needs no new extractor and deletes code.** The documented `limits_and_usage` member carries its unit fields as direct scalars (`units_limit_api_key`, `units_usage_api_key`, `units_limit_workspace`, `units_usage_workspace`), so the existing `extractNamedRecord("limits_and_usage")` — once hardened to halt on a missing key — extracts it exactly; `extractFlattenedRows` and `toFlattenedScalarRecord` have no other consumer and can be deleted outright (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `extractFlattenedRows`, `limitsAndUsage`). The strict repair is net-negative lines in the extraction layer.
2. **`toRows` should be deleted, not just un-defaulted.** After the migration no in-repo caller uses it: the backlink library imports `toRecord`/`toScalarRecord` but not `toRows`, and the journey-strategy runner imports only the client factory and types (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` - imports; `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - imports). Keeping an exported silent-wrap extractor invites the exact lane this issue removes; its deletion is part of the same operator-ratified contract break as required `extractRows`.
3. **The scalar-row contract quietly drops the SERP `type` field from the shared method.** `toScalarRecord` filters out non-scalar entries, so once the shared `serpOverview` extracts `positions` whose `type` is an array, its rows carry `position` and `url` but no `type` (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `toScalarRecord`). That is correct per the brief (no `AhrefsRow` widening) and harmless in-repo — the only live SERP consumer is the backlink library's own strict extractor through raw `get` (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` - `extractSerpRows`) — but the shared method's test must assert the dropped-field behavior deliberately so it reads as contract, not accident.
4. **Required `extractRows` breaks exactly two in-repo call sites.** `pullEndpoint`'s optionless `client.get` (three endpoints through one call) and the shared `serpOverview` method's own `{ code: "SERP_API_ERROR" }`-only options (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` - `pullEndpoint`; `.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `serpOverview`). Every other call site already passes an extractor. The migration is small and the compiler enumerates it.

# Recommended Direction

Execute as one branch, ordered so `bun run hooks:typecheck` is the gate after each numbered step; steps 1–3 are one atomic contract change and must land together (the required-`extractRows` type error list is the migration worklist).

**Step 1 — shared client core** (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`):

- Add `extractNamedRows(key: string): RowExtractor` beside `extractNamedRecord`: `toRecord` the payload; read `record[key]`; if not an array, throw `AhrefsHalt("API_ERROR", status, apiErrorBody(context, "expected array member '<key>'; actual top-level keys: <Object.keys(record)>", body))`; else map entries through `toScalarRecord` with `${context}.${key}[i]` contexts. Export it — the backlink consumer needs it.
- Harden `extractNamedRecord`: replace the `toRows` fallback with the same expected-vs-actual halt.
- Make `AhrefsRequestOptions.extractRows` required (`code`/`validateRows` stay optional); drop the `?? toRows` default in `get`; make the `options` parameter non-optional on both `AhrefsClient["get"]` and the implementation.
- Delete `toRows`, `extractFlattenedRows`, and `toFlattenedScalarRecord` (grounded absence of remaining consumers per Position 2; the offline suites re-verify).
- Wire the matrix: organic-keywords/matching-terms/overview → `extractNamedRows("keywords")`, organic-competitors → `extractNamedRows("competitors")`, serpOverview → `extractNamedRows("positions")` (keeping `code: "SERP_API_ERROR"`), limitsAndUsage → `extractNamedRecord("limits_and_usage")`.
- Requests: `serpOverviewSelect = ["position", "url", "type"]`; `organicCompetitorsSelect = ["competitor_domain", "keywords_common", "share"]`; add `order_by: "volume:desc"` to the matching-terms `URLSearchParams` only.

**Step 2 — backlink consumer** (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`):

- Add `endpointResponseKey: Record<PullEndpoint, string> = { anchors: "anchors", backlinks: "backlinks", "referring-domains": "refdomains" }` beside `endpointPath`; `pullEndpoint` passes `{ extractRows: extractNamedRows(endpointResponseKey[endpoint]) }`. Its `serpOverview` already satisfies the required option (`extractSerpRows`).

**Step 3 — journey-strategy consumer** (`.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`):

- Replace `remainingUnits` (the `/remaining/i` scan) with a derivation over the single strict limits row: compute `units_limit_api_key - units_usage_api_key` and `units_limit_workspace - units_usage_workspace` where both terms are finite numbers; effective remaining is the smallest computed remainder; keep `RunnerHalt("API_ERROR", ...)` when neither pair is complete. `preflightQuota` is otherwise unchanged.

**Step 4 — offline fixtures** (atomic with 1–3):

- `test/ahrefs-client.test.ts`: replace every list mock in `installFetchMock` with its documented envelope (`keywords`, `competitors`, `positions` with `type: ["organic"]`, `limits_and_usage` with the four `units_*` fields); update the retry/cost-warning fixtures that reuse the limits shape. Add halt fixtures: legacy `{ rows: [...] }` envelope halts on a `keywords` endpoint; non-array member halts; `extractNamedRecord` missing-key halts. Pin `order_by=volume:desc`, `keywords_common`, `select=position,url,type`, and the deliberate absence of `type` in shared SERP output rows. Delete the flatten test with the deleted extractor.
- `ahrefs-pull-runner.test.ts` (journey-strategy): limits fixture becomes the `limits_and_usage` object; envelope fixtures become `keywords`/`competitors`; competitor field becomes raw `keywords_common`; add a below-quota halt case using the derived remainder.
- `ahrefs-runner.test.ts` (backlink): anchors/backlinks/refdomains fixtures gain their named envelopes; existing SERP contract test is already v3-real and stays.

**Step 5 — live smoke script** (`.claude/skills/_shared/libraries/ahrefs-client/scripts/ahrefs-v3-live-smoke.ts`):

- Inputs: `--keyword` (required), `--country` (default `us`), `--target` plus `--date` (required for the competitors probe). Probes in order: `limitsAndUsage()` first (free per docs; doubles as the credential gate so `INVALID_API_KEY` propagates before any billable call), then `keywordsExplorerMatchingTerms([keyword], country, 1)`, `keywordsExplorerOverview([keyword], country)`, `serpOverview(keyword, country)`, `siteExplorerOrganicCompetitors(target, country, date, 1)` — all through the public methods so the smoke exercises the exact repaired contracts, not parallel request builders.
- Behavior per the approved Decision 5: print the unit forecast before transport; per-probe catch `AhrefsHalt` only; rethrow `INVALID_API_KEY` immediately; let non-`AhrefsHalt` errors propagate; collect structured failures (endpoint, code, status, redacted body — already redacted by the client); print per-probe JSON (endpoint, row count, response key, actual cost header); after all probes, throw one smoke-run error naming the failed endpoints when any halted. The limits probe additionally asserts the four documented `units_*` fields are present, confirming the preflight rewrite's field mapping.
- Register **no** `package.json` script for it. The secret-env `scripts/` precedent registers offline-safe validators; a billable credentialed script with a registered name is one careless `&&` away from a verify chain. Invocation is documented in the script header: `bun .claude/skills/_shared/libraries/ahrefs-client/scripts/ahrefs-v3-live-smoke.ts --keyword ... --target ... --date ...` (`package.json` - `validators:verify-secret-env`, `framework:verify`).

**Verification order:** `bun run test:ahrefs-client` → `bun run test:ahrefs-env-runner` → backlink suite (`ahrefs-runner.test.ts` via its registered script) → `bun run hooks:typecheck` → operator runs the smoke script → smoke pass recorded in the implementation plan before `C-ready`.

# Risks

- **Shared `serpOverview` cost is uncapped.** The method sends no `top_positions`, so a live call returns all SERP positions; the smoke forecast must state the documented per-request pricing honestly rather than assume the 50-unit floor. If implementation-time docs reading shows materially higher cost, cap the smoke's serp probe via the method's existing parameters only — do not change the method signature (severity: low; money, not correctness).
- **Live `limits_and_usage` may include nulls** (e.g. workspace fields on single-key accounts). The smaller-non-null derivation handles it, but the fixture set must include a null-workspace case or the derivation's guard is untested (severity: medium; this is the preflight's new hot path).
- **`extractNamedRecord` hardening also governs authority-snapshot endpoints** (`domain_rating`, `metrics` members). Their fixtures already use named members, so no fixture inversion exists there, but a live drift in those envelopes now halts where it previously fell through — designed behavior, worth one halt fixture (severity: low, by design).
- **Out-of-repo raw-`get` callers typecheck-break on framework sync.** Operator-ratified in planning (deliberate contract break); the client's exported types make the fix mechanical (severity: low, accepted).

# Simpler Alternative

Keep `toRows` exported (deprecated, unused in-repo) so out-of-repo callers get a one-line migration (`extractRows: toRows`) instead of writing an extractor. Rejected: it preserves a working silent-empty lane behind the loud front door, and any out-of-repo caller reaching for it re-inherits the exact failure mode the operator paid 13,468 units to expose. The compile error should lead to a named extractor, not a legacy escape hatch.

# Checklist

- [ ] Step 1: `extractNamedRows` added + exported; `extractNamedRecord` hardened; `extractRows` required and default removed; `toRows`/`extractFlattenedRows`/`toFlattenedScalarRecord` deleted; matrix wired; three request corrections applied.
- [ ] Step 2: `endpointResponseKey` map added; `pullEndpoint` passes explicit extractors.
- [ ] Step 3: derived smaller-non-null remainder replaces the `/remaining/i` scan; `RunnerHalt` codes preserved.
- [ ] Step 4: all three offline suites' fixtures replaced/extended per direction, including the null-workspace remainder case, the legacy-envelope halt case, and the SERP `type`-dropped pin.
- [ ] Step 5: smoke script per Decision 5, limits-first probe order, field assertion on `limits_and_usage`, no package.json registration.
- [ ] Verification: both registered Ahrefs suites + backlink suite green; `hooks:typecheck` clean; operator smoke run recorded.
- [ ] Preservation: retry/redaction/cost-header/`AhrefsHalt` semantics untouched; KD asymmetry untouched; seven endpoint-method signatures unchanged; `AhrefsRow` stays scalar-valued.

## Rebuttal Addendum

Codex's position is executable and converges with mine on the atomic cut, the extractor factory, the endpoint map, the fixture inversion, and the unregistered billable smoke lane. Four Codex points are adopted, two are pushed back on, and this rebuttal's grounding pass surfaced one defect both independent positions missed.

### Adopted from Codex

1. **The targeted strict TypeScript compile is a real verification repair, and my position was defective without it.** `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`, so `hooks:typecheck` never compiles the shared client, either consumer, or the smoke script; Bun's test runner executes but does not typecheck (`tsconfig.hooks.json` - include; `package.json` - `hooks:typecheck`). My verification order used `hooks:typecheck` as the per-step gate — that gate would have reported clean without ever proving the required-`extractRows` break was migrated. Adopt Codex's targeted `tsc --noEmit` over every changed Ahrefs surface, plus its type-level assertion that `undefined` is not assignable to `get`'s options parameter.
2. **The backlink mock helper must be named in the fixture workstream.** `_helpers/ahrefs-rest-mock.ts` serves legacy `{ rows: [...] }` envelopes for limits, anchors, refdomains, and all-backlinks (its SERP route is already v3-real `positions`); my Step 4 named only `ahrefs-runner.test.ts` and would have left the helper as a partial-migration trap exactly as Codex's Risk 3 warns (`.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts` - `installAhrefsFetchMock`).
3. **`isScalar` joins the deletion set.** Its sole consumer is `toFlattenedScalarRecord`; `toScalarRecord` inlines its own filter (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `isScalar`, `toScalarRecord`). My deletion list missed it.
4. **Deterministically sorted actual-keys in the halt detail, and explicit `--country`.** Sorting makes the halt fixture stable; the approved plan's Workstream 5 already says "explicit keyword/country inputs," so Codex matches the plan and my `--country` default of `us` deviates from it. Both adopted.

### Pushed back

1. **`AhrefsResult<LimitsAndUsageRow>` and client-internal quota semantics overreach the approved plan.** The preservation constraint pins all seven `createAhrefsClient` endpoint-method signatures unchanged, and Workstream 3 assigns the remainder derivation to the consumer, not the client (planning `plan.md` - Preservation constraints, Workstream 3). Changing `limitsAndUsage()`'s return type is a signature change on a pinned surface. Worse, Codex's "all-null limits means unlimited" invents a permissive authorization path the plan never decided, contradicts Codex's own Risk 2 ("quota semantics become permissive by accident"), and is unverifiable by the live smoke — the operator's account has bounded key limits, so the unlimited branch would ship untested. Keep the client boundary at strict `extractNamedRecord("limits_and_usage")`; keep halt-when-no-complete-pair semantics; put the derivation in one exported pure helper (see the shared finding below), which captures Codex's don't-repeat-boundary-guards goal without touching a pinned signature.
2. **The smoke's raw-`get` SERP probe is accepted, with one condition.** Codex's `top_positions=1` probe resolves my own uncapped-cost risk and is the better cost posture. Condition: the probe must reuse the exported `serpOverviewSelect` join and the `SERP_API_ERROR` code so its request mirrors the shared method byte-for-byte; the method's own wiring stays pinned by the offline request-construction assertions (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `serpOverviewSelect`, `serpOverview`).

### Shared finding both positions missed

The backlink runner has its **own** limits preflight: `remainingUnits` in `run-ahrefs.ts` runs the same `/remaining/i` key scan and `credentialsDoctor` halts below threshold (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` - `remainingUnits`, `credentialsDoctor`). Under strict `limits_and_usage` extraction, no key matches `/remaining/i`, so every backlink API-mode run halts with `RunnerHalt("API_ERROR", ...)` at runtime. The approved plan's Workstream 3 migrates only Journey Strategy's copy; my Step 3 and Codex's Direction 4 both scoped quota work to Journey Strategy. The mock helper's legacy limits fixture currently hides the break; the atomic fixture migration will surface it in `ahrefs-runner.test.ts`. Execution consequence: the duplicated `/remaining/i` derivation across two runners resolves the DRY question in Codex's direction — one shared derivation — but as an exported pure helper (e.g. `remainingApiUnits(row: AhrefsRow): number | null` beside the extractors, smaller non-null API-key/workspace remainder, null when no complete pair) that both runners import and wrap in their own `RunnerHalt`s, preserving the pinned `limitsAndUsage()` signature. The synthesis must add `run-ahrefs.ts` preflight migration and its fixture case to the execution plan; without it the patch ships a runtime regression in the backlink skill.

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Independent implementation position written against the approved planning synthesis; keyed on deleting the flatten/`toRows` lanes as net-negative code, reusing `extractNamedRecord` for `limits_and_usage`, a compiler-driven migration of the two optionless call sites, and an unregistered methods-only smoke script.
- 2026-07-16: Rebuttal round 1 against Codex's independent implementation position — adopted the targeted `tsc --noEmit` gate (confirmed `tsconfig.hooks.json` excludes skill surfaces), the mock-helper fixture migration, the `isScalar` deletion, and explicit `--country`; pushed back on the `limitsAndUsage()` return-type change and the all-null-unlimited quota semantics; surfaced the backlink runner's own `/remaining/i` preflight in `run-ahrefs.ts` as a runtime regression neither position nor the approved plan covered, proposing one exported pure remainder helper shared by both runners.
