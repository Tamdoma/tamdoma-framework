# Slot B Notes: satellite-truth (blind)

Date: 2026-12-02
Seat: B
Chart: `satellite-truth` (`Tamdoma/tamdoma-framework#998`, `#999`, `#990`, `#994`)

Guiding carry (operator 2026-12-02 door message 2): reduce code and complexity that causes the issue first; add code only when complexity is not the cause. Every report here is a live instance of Loop L2 (split truth: duplicate host matchers, duplicate config-default resolution, duplicate trap-log parsers) or Loop L5 (absence reads as pass: missing TTL yields `NaN`, missing `trap.log` returns `null`).

---

## Q1 · Where does "this URL is a ranked provider's own site" get decided, and by what matcher (#998, #999)?

### Pick, reason, and cost

**Pick: `a` (one shared same-site matcher extracted from `build-providers.ts`; `build-pools.ts` drops every provider-site URL — client included — on freeze and append and refuses them on `--check`; `PROVIDER_WEBSITE_LINKED` uses the same matcher). Sub-question: No platform-host rule.**

- **Citation-consumer audit (does any consumer legitimately need a provider-site URL in `00-network/citations.json`?): No.** Every consumer in the repo was inspected:
  - `dilutor-fit.ts` and `arch-plan-satellite-network/scripts/dilutor-contract.ts`: read `citations.json` solely as dilutor candidates; provider sites are never legal dilutors.
  - `arch-plan-satellite-network/scripts/network-plan.ts`: allocates dilutors from `citations.json` (including direct `allocateDilutors` draws for appended pages). Leaving provider URLs in `citations.json` leaks them directly into planned dilutors.
  - `write-satellite-publish-cadence/scripts/proposal-context.ts`: hands `citations.json` straight to cadence proposals (`dilutor_refresh`, `new_article`). Raw citations leak provider URLs into post-deploy cadence proposals too.
  - `write-satellite-content/scripts/prepare-briefs.ts`, `assemble-page.ts`, `verify-network.ts`, `home-display.ts`, `check-editorial-direction.ts`: all five pass `citations` exclusively to `buildPageProperNounAllowlist`, which only reads `citation.publisher` for URLs already in the page's `dilutorUrls`. Review pages never need `citations.json` for provider facts or names — they read `00-network/providers.json` directly (`buildSiteProperNounAllowlist` + `provider_context`).
  - `write-satellite-content/scripts/dilutor-opener.ts`: hashes `citations.json` bytes for fit binding only.
  - `arch-discover-providers/scripts/topic-facts.ts`: builds facts only for `TOPIC_PAGE_KINDS` (`blog_post`, `article`, `topic_hub`, `question_detail`, `topic_cluster`, `geo_cluster`, `comparison`), never `topn_list` or `provider_review`. Informational topic pages should cite independent authorities, not a ranked local competitor's catalog page (which also puts the competitor's name into `fact.publisher` and onto non-review pages). Even if an excerpt ever legitimately came from a URL outside `citations.json`, `buildTopicFactsFile` does **not** require `fact.source_url` to appear in `citations.json` — it checks `captures/` and falls back to `capture.publisher` via `--capture --url <url> --publisher <name>` (documented in `arch-discover-providers` `subroutines/finalize/topic-facts.md` `## Procedure`).
  - `build-pools.ts` (`shortageLines`): compares per-page dilutor `need` against `citationCount` before `dilutor-fit`. Keeping provider URLs in `citations.json` inflates supply and masks shortages until late.
- **Why `a` wins under systems thinking and the operator's carry**:
  - `arch-discover-providers/SKILL.md` (`default` and `finalize` routes) already runs `finalize/build-providers-file` **before** `finalize/build-pools-file`, so `00-network/providers.json` already exists when `build-pools.ts` freezes or appends citations.
  - Dropping provider-site URLs once at the producer (`build-pools.ts`) makes `00-network/citations.json` a single clean invariant: *zero provider-site or client-site URLs ever enter `citations.json`*. Every downstream consumer (`dilutor-fit`, `network-plan`, `proposal-context`, `topic-facts`, `shortageLines`) gets the fix with **zero** added filtering code.
  - Extracting one shared host-or-subdomain matcher (using `new URL(url).hostname`, lowercasing, stripping trailing dot and leading `www.`, testing `host === target || host.endsWith('.' + target)`) out of `build-providers.ts` deletes the buggy duplicate `urlHost` regex in `content-weaver-contract.ts` (which also mishandles `:port`, `?query`, and `#hash`) and eliminates the exact-match vs subdomain split between `build-providers.ts` and `content-weaver-contract.ts`.
  - Keeping `PROVIDER_WEBSITE_LINKED` on the same shared matcher remains necessary (not a duplicate veto) because a writer session can still hallucinate or paste a provider URL directly into prose outside the dilutor list.
- **Why NO platform-host rule on the sub-question**:
  - Zero providers in any test or fixture in the repo use a social/platform URL as `provider.website.value`.
  - A platform-host denylist (`facebook.com`, `instagram.com`, `yelp.com`, `linktr.ee`, `wixsite.com`, `sites.google.com`, `square.site`, etc.) is an unbounded maintenance surface added for a hypothetical case with zero observed failures, violating Signpost 1a (live defects only) and the operator's carry (remove complexity first).
  - Even if a local provider lists `facebook.com/<page>` as its website, blocking `facebook.com` from `citations.json` causes no real harm — `facebook.com` is not an authoritative industry citation source anyway.
- **Cost**:
  - Small net code change: one ~15-line shared matcher module (e.g. under `.claude/workspaces/seo/satellite-network/lib/` or `.claude/skills/_shared/libraries/`), replacing `stripWww`/`matchField`'s host logic in `build-providers.ts` and `urlHost`/`providerByWebsiteHost` in `content-weaver-contract.ts`, plus provider-host filtering in `build-pools.ts`.
  - Pre-existing networks with provider-site URLs already frozen in `citations.json` (such as `nbco-academy-st-johns-fl-2026-12`) will fail `build-pools.ts --check` until refreshed/rebuilt, which is the intended truth-telling behavior.

### Rejected options

- **`b` (keep `citations.json` raw; filter in `dilutor-fit.ts` `--preview`/`--freeze` and assembly)**:
  - **Rejected because it creates Loop L2 (split truth) and leaves leaks open.** Keeping provider URLs in `citations.json` forces every other consumer of `citations.json` — `network-plan.ts` (appended-page `allocateDilutors`), `proposal-context.ts` (cadence proposals), `topic-facts.ts`, and `build-pools.ts` (`shortageLines`) — to either add their own duplicate provider filters or keep leaking provider sites. Because zero consumers legitimately need provider URLs in `citations.json`, keeping them raw adds complexity across multiple scripts for zero benefit.
- **`c` (fix only the assembly matcher `#999`)**:
  - **Rejected because it institutionalizes late-stage rework.** Provider pages are still judged eligible in `dilutor-fit`, allocated by `network-plan`, written into briefs and prose across every site, and only fail at `assemble-page` — reproducing the exact operator cost documented in `#998` (`INTAKE.md`, `## Urgency`: hand-editing 139 links on 51 pages, replanning, and rewriting 18 pages). Also leaves `verify-network` / assembly failing on planned dilutors that the planner itself required (`DILUTOR_LINK_MISSING` vs `PROVIDER_WEBSITE_LINKED` deadlock!).
- **Sub-question "yes" (add a platform-host URL-prefix rule now)**:
  - **Rejected** as speculative complexity with no live failure in intake or fixtures; adds an ever-growing hardcoded host list.

### Evidence

- **Operator** (2026-12-02, `INTAKE.md` `## Source: operator 2026-12-02 message 2`): "We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code."
- **Practitioner** (2026-12-02, `INTAKE.md` `## Source: Tamdoma/tamdoma-framework#998` and `#999`): Live consumer failure in `nbco-academy-st-johns-fl-2026-12` bound 7 ranked Jacksonville schools' websites (`fscj.edu`, `fctc.edu`, `psijax.edu`, `beaveda.com`, `kckbbacademy.org`, `jacksonvillehealthbeautyschool.com`, client `nbcoaestheticsacademy.com`) as eligible dilutors; `https://catalog.fscj.edu/programs/5101` passed assembly/verify against `https://www.fscj.edu`.
- **Practitioner** (2026-12-02, direct inspection of framework code):
  - `arch-discover-providers/SKILL.md` (`routes.default`, `routes.finalize`): `finalize/build-providers-file` executes before `finalize/build-pools-file`.
  - `arch-discover-providers/scripts/build-providers.ts` (`stripWww`, `matchField`): already implements `www.`-stripped host-or-subdomain matching via `new URL(website).hostname`.
  - `write-satellite-content/scripts/content-weaver-contract.ts` (`urlHost`, `assertClaimBindings`, `assertPageLinks`): regex `/^https?:\/\/([^/]+)/` + exact `Map.has(targetHost)` lookup misses subdomains and fails on ports/queries.
  - `arch-discover-providers/scripts/topic-facts.ts` (`buildTopicFactsFile`) and `subroutines/finalize/topic-facts.md` (`## The excerpt rule`, `## Procedure`): facts bind to `captures/`, not `citations.json`; `citations.json` is only a `publisher` fallback.
  - `arch-plan-satellite-network/scripts/network-plan.ts` (`allocateDilutors`), `write-satellite-publish-cadence/scripts/proposal-context.ts`, `write-satellite-content/scripts/prepare-briefs.ts`, `assemble-page.ts`, `verify-network.ts`, `home-display.ts`, `check-editorial-direction.ts`: verified every `citations.json` reader in `.claude/`.
  - `write-satellite-content/scripts/verify-network.ts` (`urlHost`, `isClientDomain`), `test-audit-satellite-network/scripts/link-payload-core.ts` (`isClientHost`), `test-audit-satellite-network/scripts/audit-core.ts` (`checkLocalQaAnswerAttribution`): additional divergent host matchers exist in the same satellite stack.

### Pitfalls and removals

1. **Cross-city / `EMPTY_GEOGRAPHY` blind spot in `assemble-page.ts` and `verify-network.ts`**:
   - *Pitfall*: `prepare-briefs.ts` and `verify-network.ts` look up `dossier.geographies.find(g => g.target_city === targetCity) ?? null`. For an informational site in city B (e.g. St. Johns) when providers are ranked in city A (Jacksonville), `provider_context` / `site.geography` is `null` -> `EMPTY_GEOGRAPHY` (`providers: []`), so `PROVIDER_WEBSITE_LINKED` checks an empty list! And when `providers.json` has `active: false` (`geographies: []`), even `client.website` is absent from `geography.providers`.
   - *Removal*: Collect provider websites from **all** geographies in `00-network/providers.json` plus `providers.client.website` and `config.client.primary_site` in `build-pools.ts`. In `assertPageLinks` (or via a network-level blocked-host list passed alongside `geography`), include `clientUrl` host (still exempting exact `opts.clientUrl`) and, if desired, all network provider websites so cross-city non-review sites cannot link a competitor from another city either.
2. **Redirect evasion (`citation.probe.final_url` vs `citation.url`)**:
   - *Pitfall*: A non-provider redirect/shortener `citation.url` can resolve to a provider's domain in `citation.probe.final_url`.
   - *Removal*: Check both `citation.url` and `citation.probe.final_url` against the same-site matcher in `build-pools.ts`.
3. **Pre-fix frozen `citations.json` passing `build-pools.ts --check` or `runRecordedBuild`**:
   - *Pitfall*: Dropping only new observations during build/append leaves already-frozen provider URLs untouched in `citations.json` during `--check` or `mergedCitations`.
   - *Removal*: Run the same provider-site check inside `checkPoolFile` (for `def === 'citations'`) so `--check` refuses a pre-fix `citations.json` carrying provider URLs (and `mergedCitations` drops provider URLs from `fresh` while surfacing any pre-existing frozen violations).
4. **Unit tests invoking `build-pools.ts` without `providers.json` on disk**:
   - *Pitfall*: `skills/arch-discover-providers/test/build-pools.test.ts` constructs pools fixtures with `providers_path: '/nonexistent/providers.json'` and may not write `00-network/providers.json`.
   - *Removal*: Read `00-network/providers.json` when present (halting if present and unparseable/invalid), and always include `config.client?.primary_site` when present in the network config; add dedicated tests for `providers.json` present (multi-city + client + subdomain) and absent.
5. **Silent drop vs observable drop (and empty-pool edge case)**:
   - *Pitfall*: Dropping silently makes a researcher wonder why observed citations vanished; dropping all citations leaves `sources: []`.
   - *Removal*: Print one `dropped provider-site citation <url> (<provider>)` line per dropped entry (matching `build-providers.ts`'s `dropLine` convention for excluded providers). If all observations are dropped on a fresh build, `checkPoolFile` already halts on empty `sources`; on `runRecordedBuild`, empty `fresh` cleanly returns `citations.json unchanged`.
6. **GBP link collision if a provider ever listed `google.com` as its website, plus URL-parsing edge cases**:
   - *Pitfall*: Regex `urlHost` breaks on `:port`, `?query`, `#hash`, trailing `.` (`fscj.edu.`), and `PROVIDER_WEBSITE_LINKED` runs before the GBP check in `assertPageLinks`.
   - *Removal*: Parse hosts via `new URL(value).hostname` (lowercased, stripping trailing `.` and leading `www.`), and exempt `maps.providerByGbp.has(link.target)` right beside `link.target !== opts.clientUrl`.

### Questions the fork does not ask

1. **Should `build-pools.ts` drop provider-site citations (printing a drop line like `build-providers.ts` does for excluded providers) or halt `POOLS_SOURCE_REJECTED` (like bot-check/non-2xx)?** Dropping (Option `a`) avoids a wasted observation-edit retry loop when enough clean citations remain, while `checkPoolFile` still refuses any provider URL already frozen in `citations.json`. Confirming drop-on-build + refuse-on-check settles the exact CLI contract.
2. **Should the same shared host matcher also replace the other three divergent client-host matchers (`verify-network.ts` `isClientDomain`, `link-payload-core.ts` `isClientHost`, and `audit-core.ts` `checkLocalQaAnswerAttribution`)?** `verify-network.ts` and `link-payload-core.ts` currently fail to strip `www.` (so `www.client.com` vs `client.com` mismatches), and `audit-core.ts` uses exact host equality only. Folding them onto the same 15-line helper deletes ~25 lines of duplicate code and closes Loop L2 completely.
3. **Should `PROVIDER_WEBSITE_LINKED` on non-review sites in a different `target_city` check all ranked providers across the network's `providers.json`, not just `site.geography`?** Today a non-review site in St. Johns gets `EMPTY_GEOGRAPHY` even when Jacksonville providers exist in `providers.json`.

---

## Q2 · Where does the schema default for `strategy.audit_evidence_ttl_days` get applied (#990)?

### Pick, reason, and cost

**Pick: `a` (one exported reader in `satellite-ledger.ts` returning configured value else the schema default and refusing non-positive-integer values; used by both `resolve-gate.ts` and `audit-core.ts`; mark `SatelliteNetworkConfig.strategy.audit_evidence_ttl_days` optional).**

- **Why `a` wins under systems thinking and the operator's carry**:
  - **One source of truth (closes Loop L2)**: `audit-core.ts` (`attestationTtlDays`) already resolves `strategy.audit_evidence_ttl_days` via `satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days')` and validates positive integer; `resolve-gate.ts` (`approveSatelliteGate`) reads the raw field and gets `NaN` when omitted. Moving that one ~8-line reader into `satellite-ledger.ts` (e.g. `auditEvidenceTtlDays(config)`) and calling it from both `resolve-gate.ts` and `audit-core.ts` **reduces** duplicated logic while guaranteeing identical behavior even though `audit-core.ts` reads raw JSON via `audit-io.ts:readConfig` rather than `readSatelliteConfig`.
  - **Compile-time prevention of Loop L5**: Marking `strategy.audit_evidence_ttl_days?: number` optional on `SatelliteNetworkConfig` turns any future raw arithmetic read (`config.strategy.audit_evidence_ttl_days * ...`) into a TypeScript compile error instead of a silent `NaN` gate bypass.
  - **Preserves config-hash and byte-identity invariants**: `readSatelliteConfig` continues to return the unmutated JSON object, so `sha256(stableJsonForHash(parsed))` remains identical to the file's canonical hash (verified critical by `legacy-config-compat.test.ts`).
- **Cost**:
  - Minimal (~15 lines moved/edited across `satellite-ledger.ts`, `resolve-gate.ts`, `audit-core.ts`, plus absent-TTL tests in `resolve-gate` tests).
  - Does not automatically fix other optional-with-default fields if someone reads them raw later — acceptable because `strategy.audit_evidence_ttl_days` is the only optional-with-default field on `SatelliteNetworkConfig` currently mistyped as required, and mutating configs globally with `useDefaults` breaks live invariants (see below).

### Rejected options

- **`b` (`readSatelliteConfig` fills every schema default via Ajv `useDefaults`)**:
  - **Rejected with hard empirical proof — it breaks active contracts and tests.**
  - A scratch probe against the live `satellite-network-config.schema.json` with `Ajv2020({ strict: false, allErrors: true, useDefaults: true })` proved that `useDefaults` mutates **every** shipped and frozen config and changes its canonical SHA-256 hash:
    - `examples/satellite-network-config.example.json` and `.local-qa.example.json`: injects **5** keys, including the **deprecated/retired** `drip_cadence.page_inventory_freshness_threshold_days=30`, plus `infrastructure.liveness_check_attempts=60`, `infrastructure.liveness_settle_timeout_sec=1800`, `network_concurrency_cap=4`, `strategy.audit_evidence_ttl_days=30`.
    - `test/fixtures/frozen-configs/pre-dda95eaaa.satellite-network-config.json`: injects **15** keys, directly breaking `legacy-config-compat.test.ts` (`expect(configHashAfter === configHashBefore)`) and shifting `siteSeed` and `identityBindingHash`.
    - `test/fixtures/frozen-configs/inline-0-6-0.satellite-network-config.json`: injects **16** keys and changes its canonical hash.
  - Furthermore, `useDefaults` silently changes behavior for configs omitting `lighthouse_sample_size_per_site` (`|| 0` becomes `5`), `lighthouse_floors` (`|| {}` becomes `{85, 90, 90, 90}`), `dilutor_count_range`, and `sentence_length_variance_*` (`RECOMMENDED_DEFAULT_PENDING_CALIBRATION`).
  - Finally, `audit-core.ts` reads config via `audit-io.ts:readConfig` (raw `JSON.parse`), not `readSatelliteConfig`, so option `b` wouldn't even unify the two TTL readers!
- **`c` (inline `?? satelliteConfigSchemaDefault(...)` in `resolve-gate.ts` only)**:
  - **Rejected because it keeps Loop L2 alive.** It duplicates `audit-core.ts`'s `attestationTtlDays` validation and leaves `SatelliteNetworkConfig.strategy.audit_evidence_ttl_days: number` lying as non-optional, inviting the next reader to make the same `NaN` mistake.

### Evidence

- **Operator** (2026-12-02, `INTAKE.md` `## Source: operator 2026-12-02 message 2`): prefer simpler single-truth code over sprawling changes.
- **Practitioner** (2026-11-19, `learnings/history/2026-11-19-raw-config-read-skips-nested-schema-default.md` `## Case`, `## Evidence`, `## Learning`): documents the exact root cause in `audit-core.ts` and notes `resolve-gate.ts` produces `NaN` on the same absent field.
- **Practitioner** (2026-12-02, direct code inspection):
  - `workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`SatelliteNetworkConfig`, `satelliteConfigValidator`, `satelliteConfigSchemaDefault`, `readSatelliteConfig`): Ajv compiles without `useDefaults`; `satelliteConfigSchemaDefault` already supports dot-separated nested paths (`field.split('.').reduce(...)`); TS type declares `strategy.audit_evidence_ttl_days: number` non-optional.
  - `skills/admin-satellite-approve/scripts/resolve-gate.ts` (`approveSatelliteGate`): multiplies `config.strategy.audit_evidence_ttl_days * 24 * 60 * 60 * 1000` raw (producing `NaN` and printing `ttl_days=undefined` in the error string).
  - `skills/test-audit-satellite-network/scripts/audit-core.ts` (`attestationTtlDays`, `sampledPageFiles`, `runLighthouse`) and `audit-io.ts` (`readConfig`): `audit-core.ts` already calls `satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days')` and halts `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`, and does not use `readSatelliteConfig`.
  - `workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`: asserts `sha256(stableJsonForHash(parsed)) === configHashBefore` after `readSatelliteConfig`.
- **Better-than-training** (2026-12-02, local Bun 1.4.5 scratch probe outside the repo): ran `Ajv2020({ strict: false, allErrors: true, useDefaults: true })` against `example`, `local-qa`, `legacy-pre-dda95eaaa`, and `inline-0-6-0`; all 4 had `hashChanged=true` with 5, 5, 15, and 16 injected keys respectively.

### Pitfalls and removals

1. **Error-type contract difference between `audit-core.ts` and `resolve-gate.ts`**:
   - *Pitfall*: `audit-core.ts` (`attestationTtlDays`) must throw `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')` (asserted by audit tests), whereas `satellite-ledger.ts` must not depend on `test-audit-satellite-network`'s `AuditHalt` class.
   - *Removal*: Have `auditEvidenceTtlDays(config)` in `satellite-ledger.ts` throw a clear `Error` (or accept an optional `onInvalid` callback / let `audit-core.ts` catch and wrap into `new AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`), while validating `typeof ttl === 'number' && Number.isInteger(ttl) && ttl > 0`.
2. **Error message in `resolve-gate.ts` still printing raw `config.strategy.audit_evidence_ttl_days`**:
   - *Pitfall*: `resolve-gate.ts` formats `ttl_days=${config.strategy.audit_evidence_ttl_days}` in `SATELLITE_APPROVAL_STALE_AUDIT`; forgetting to use the resolved `ttlDays` variable would print `ttl_days=undefined`.
   - *Removal*: Bind `const ttlDays = auditEvidenceTtlDays(config);` once and use `ttlDays` for both `ttlMs` and the error message.
3. **`NaN` `completedAt` or `now` silently bypassing `now - completedAt > ttlMs`**:
   - *Pitfall*: `Date.parse(readiness.network_audit_completed_at)` or `Date.parse(nowIso)` returning `NaN` also makes `now - completedAt > ttlMs` evaluate to `false` (another Loop L5 trap on the exact same line!).
   - *Removal*: Assert `Number.isFinite(completedAt) && Number.isFinite(now)` before the comparison and fail closed (throw `SATELLITE_APPROVAL_STALE_AUDIT` or invalid-timestamp error) if either is `NaN`.
4. **Test fixtures always populating `audit_evidence_ttl_days`**:
   - *Pitfall*: Existing fixtures all set `audit_evidence_ttl_days: 30`, hiding the omitted-field path.
   - *Removal*: Add unit tests for `approveSatelliteGate` with `strategy.audit_evidence_ttl_days` omitted (both stale -> refuses `SATELLITE_APPROVAL_STALE_AUDIT` with `ttl_days=30`, and fresh -> proceeds past the TTL check).

### Questions the fork does not ask

1. **Should `resolve-gate.ts` also guard `Number.isNaN(completedAt) || Number.isNaN(now)` on the exact same stale-audit check?** Right now an unparseable `network_audit_completed_at` silently passes the stale check for the exact same `NaN > ttlMs === false` reason.
2. **Are any other optional-with-default fields in `satellite-network-config.schema.json` (like `network_concurrency_cap`, `infrastructure.liveness_check_attempts`, or `drip_cadence.*`) read raw without a fallback?** Worth a quick grep during implementation (not a broad refactor) to be sure no second `NaN` gate bypass exists.

---

## Q3 · How does the live-replay checker tell a trap that ran from a trap that never loaded (#994)?

### Pick, reason, and cost

**Pick: `a` (the preload appends one `armed` JSONL line at module load; one shared trap-log parser in `satellite-replay-consumer.ts` powers both `readTrapHits` and `checkTrap`; `checkTrap` fails when `trap.log` is missing, malformed, has zero `armed` lines, or has any hit line).**

- **Why `a` wins under systems thinking and the operator's carry**:
  - **Proves the real invariant (closes Loop L5)**: The only thing that actually proves the fetch-trap preload existed, parsed, executed inside a consumer bun process, and had `SATELLITE_REPLAY_TRAP_LOG` wired to the evidence dir is a write emitted by the preload itself when it runs. Adding ~3 lines at top-level of `satellite-replay-fetch-trap.ts` writes `{ event: 'armed', at: new Date().toISOString() }` when `SATELLITE_REPLAY_TRAP_LOG` is set.
  - **Removes split parsing (closes Loop L2)**: Today `checkTrap` (`check-satellite-live-replay.ts`) and `readTrapHits` (`satellite-replay-consumer.ts`) independently read and parse `trap.log` (with `checkTrap` treating *any* non-empty line as a hit and `readTrapHits` requiring `{ url, at }`). Extracting one tiny shared `readTrapLog(trapLogPath)` (returning `{ exists, armed, hits }`) in `satellite-replay-consumer.ts` lets `readTrapHits` simply return `hits` (staying backward-compatible for all four runners and stub tests) and lets `checkTrap` check `!exists || armed === 0` vs `hits.length > 0` through the exact same parser.
  - **Backward-compatible hit line format**: Keeping hit lines as `{ url, at }` (or `{ event: 'hit', url, at }` while accepting `{ url, at }`) keeps existing hit fixtures (`workflow/scripts/fixtures/satellite-live-replay/trap-hit.json` and `satellite-replay-consumer.test.ts`) valid without churn.
- **Cost**:
  - Tiny (~25 lines across `satellite-replay-fetch-trap.ts`, `satellite-replay-consumer.ts`, and `check-satellite-live-replay.ts`), plus updating `check-satellite-live-replay.test.ts`'s passing `buildEvidence()` builder to write an `armed` line and adding negative fixtures for missing `trap.log` and empty/unarmed `trap.log`.
  - Each driver-spawned bun subprocess during a replay appends one ~50-byte `armed` line (~2–5 KB total over a full replay; atomic under POSIX `O_APPEND` well below `PIPE_BUF`).

### Rejected options

- **`b` (consumer creates an empty `trap.log` at setup; missing log fails)**:
  - **Rejected because it is theater (preserves Loop L5 under a new name).** Creating an empty file inside `createReplayConsumer` only proves consumer setup ran. If `applyConsumerEnv` drops `bunPreloadFlag`, `spawnBun` forgets `BUN_OPTIONS`, `SATELLITE_REPLAY_TRAP_LOG` is unset, or the preload fails to load, the empty file still exists and `checkTrap` still prints `{"pass":true}`. Directly violates `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md`.
- **`c` (checker inspects each recorded session's `argv` or `BUN_OPTIONS` for the preload flag)**:
  - **Rejected — architecturally impossible on the live codebase.** As documented in `satellite-replay-consumer.ts` (file header) and `run-satellite-live-replay.ts` (`bunPreloadFlag`, `applyConsumerEnv`), `BUN_OPTIONS` is **deliberately stripped** before launching `claude -p` sessions because the `claude` CLI is a bun-compiled binary and preloading the fetch trap into it blocks `claude`'s own subscription calls to `api.anthropic.com`. Therefore `ctx.receipt.sessions[].argv` never carries `--preload=...`, and `BUN_OPTIONS` is neither passed to sessions nor recorded in receipts. Even recording driver-spawned bun argv would only assert intent, not that the preload actually loaded and ran.

### Evidence

- **Practitioner** (2026-09-29, `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` `**Case.**`, `**Evidence.**`, `**Learning.**`): review-A Nit N3 establishing that absent guard evidence must fail (or emit a distinct failure name), never pass.
- **Practitioner** (2026-12-02, direct code inspection):
  - `workflow/scripts/check-satellite-live-replay.ts` (`checkTrap`, `checkSatelliteLiveReplay`): `if (!fs.existsSync(trapLog)) return null;` returns pass on missing file; any non-empty line returns `fail('trap-hit')`.
  - `workflow/scripts/lib/satellite-replay-fetch-trap.ts`: only calls `appendFileSync` inside `globalThis.fetch` when `hostname === 'api.anthropic.com'`.
  - `workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `scriptEnv`, `readTrapHits`): explicitly documents why `BUN_OPTIONS` is omitted from `consumer.env` and kept on `trap_preload_flag` for script spawns only; `readTrapHits` returns `[]` when `trap_log_path` is absent and throws `malformed trap log line` on any line lacking string `url` and `at`.
  - `workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`: all four call `readTrapHits(consumer)` and check `hits.length > 0`.
  - `hooks/tests/check-satellite-live-replay.test.ts` (`buildEvidence`, `applyFixture`) and `workflow/scripts/fixtures/satellite-live-replay/trap-hit.json`: base passing fixture currently creates no `trap.log` at all; hit fixture appends `{ url, at }`.
  - Multiple unit tests (`record-satellite-write-stage.test.ts`, `fixture-weave-recorder.test.ts`, `satellite-live-replay-batch-phase.test.ts`, `record-design-step-timing.test.ts`) build stub `ReplayConsumer` fixtures with `trap_preload_flag: ''`.

### Pitfalls and removals

1. **`readTrapHits` crashing on `armed` lines**:
   - *Pitfall*: Existing `readTrapHits` throws `malformed trap log line` if any line lacks string `url` and `at`. Adding `armed` lines to `trap.log` without updating `readTrapHits` breaks all four runners and `satellite-replay-consumer.test.ts` immediately.
   - *Removal*: Use one shared `readTrapLog` parser in `satellite-replay-consumer.ts` that recognizes `{ event: 'armed', at }` as an armed record, `{ url, at }` as a hit record, and throws on any other/malformed line; `readTrapHits` returns only `hits`.
2. **Failure-code precedence when a log has a hit line (with or without an armed line)**:
   - *Pitfall*: If `checkTrap` checks `armed === 0` before `hits.length > 0`, a hand-crafted hit-only log (like an unedited negative fixture) could report `trap-not-armed` instead of `trap-hit`.
   - *Removal*: Check in order: (1) file missing -> `fail('trap-not-armed')`, (2) parse error / malformed line -> `fail('shape-invalid')`, (3) `hits.length > 0` -> `fail('trap-hit')`, (4) `armed === 0` -> `fail('trap-not-armed')`, else `null` (pass). Also have `buildEvidence()` in `check-satellite-live-replay.test.ts` write one `armed` line so the passing fixture reflects real runs.
3. **Breaking stub unit tests that pass `trap_preload_flag: ''` / `trap_log_path: ''`**:
   - *Pitfall*: Making `readTrapHits` itself throw when `trap.log` is absent would break unit-test harnesses that stub `ReplayConsumer` with empty `trap_log_path` and never spawn trapped subprocesses.
   - *Removal*: Keep `readTrapHits` returning `[]` when `trap_log_path` is empty or missing (hits count = 0); enforce the `armed >= 1` requirement in `checkTrap` (and optionally in live runner final checks when `consumer.trap_preload_flag !== ''`).
4. **Concurrent bun subprocess appends**:
   - *Pitfall*: Parallel bun script spawns appending to `trap.log` could interleave if lines were huge.
   - *Removal*: Keep each `armed` JSONL line tiny (~45 bytes: `{"event":"armed","at":"..."}\n`), well under POSIX `PIPE_BUF` (4096 bytes), written in one `appendFileSync` call.
5. **Preload loaded when `SATELLITE_REPLAY_TRAP_LOG` is unset**:
   - *Pitfall*: `satellite-replay-fetch-trap.ts` silently skips writing if `process.env.SATELLITE_REPLAY_TRAP_LOG` is unset.
   - *Removal*: This is actually caught automatically by `checkTrap`: if `SATELLITE_REPLAY_TRAP_LOG` is unset, no `armed` line reaches `<evidence>/trap.log`, so `checkTrap` fails `trap-not-armed`.

### Questions the fork does not ask

1. **Should the other three live runners (`run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`) — which do not run `check-satellite-live-replay.ts` — also fail if `readTrapLog(consumer.trap_log_path).armed === 0` (when `consumer.trap_preload_flag !== ''`)?** Right now only `check-satellite-live-replay.ts` would enforce armedness; adding a 2-line check in the live runners (or a shared `assertTrapCleanAndArmed(consumer)` helper) closes the same Loop L5 gap across all four runners.
2. **What is the documented trust boundary for `bun` subprocesses invoked inside `claude -p` Bash tool calls?** Because `BUN_OPTIONS` cannot be passed to `claude -p`, `armed >= 1` proves the driver's `spawnBun` / `scriptEnv` processes armed the trap, while in-session `claude` Bash commands rely on `ANTHROPIC_API_KEY` being stripped (`checkApiKey`). Should `check-satellite-live-replay.ts` document that boundary explicitly so future readers don't mistake `armed` for session-interior coverage?
3. **What exact kebab-case failure name should `checkTrap` emit for missing/unarmed `trap.log` (`trap-not-armed` vs `trap-unarmed`)?** Checking whether any external doc or schema enumerates `check-satellite-live-replay` failure names avoids surprise drift.

---

## Q4 · How is the work split?

### Pick, reason, and cost

**Pick: `a` (three standalone issues, each owning its reports: provider-site links `#998`/`#999`, audit TTL default `#990`, armed fetch trap `#994`).**

- **Why `a` wins**:
  - **Zero shared files, zero shared tests, zero runtime coupling**:
    - Issue 1 (`#998`, `#999`): shared host matcher + `arch-discover-providers` (`build-providers.ts`, `build-pools.ts`) + `write-satellite-content` (`content-weaver-contract.ts`, plus client-host cleanup if included).
    - Issue 2 (`#990`): `satellite-ledger.ts` + `admin-satellite-approve/scripts/resolve-gate.ts` + `test-audit-satellite-network/scripts/audit-core.ts`.
    - Issue 3 (`#994`): `workflow/scripts/lib/satellite-replay-fetch-trap.ts` + `satellite-replay-consumer.ts` + `check-satellite-live-replay.ts` + replay tests/fixtures.
  - **Risk isolation & faster landing of live gate fixes**: `#990` is a live silent bypass on the stale-audit approval gate (~30 lines) and `#994` is a small replay-checker fix (~40 lines). Issue 1 (`#998`, `#999`) has a broader blast radius across `build-pools` tests, `content-weaver-contract` tests, and potentially `verify-network`. Splitting lets `#990` and `#994` land immediately (and even in parallel) without being blocked by check/repair rounds on Issue 1.
  - **Review clarity & rollback granularity**: Each issue has one clear invariant, one domain, one focused test command, and clean 1:1 traceability to its GitHub report(s).
- **Cost**:
  - 3× issue lifecycle overhead (3 leaves planned/checked/merged instead of 1). Because Issues 2 and 3 are small, self-contained, and conflict-free, the extra overhead is minor compared to the risk of mixing three unrelated subsystems in one review/rollback unit.

### Rejected options

- **`b` (one standalone issue, one leaf holding all three)**:
  - **Rejected** because the three defects share only an abstract theme ("truth-telling checks"), not code, state, or test suites. Bundling them couples an active approval-gate security fix (`#990`) and a replay-harness fix (`#994`) to the higher-surface citation/matcher refactor (`#998`, `#999`), creates a mixed-domain diff that invites reviewer blind spots, and makes reverting any one fix harder.

### Evidence

- **Practitioner** (2026-12-02, `forks/satellite-truth.md` `### Q4 · How is the work split?`): confirms "The three outcomes are independently checkable and share the framework destination."
- **Practitioner** (2026-12-02, direct inspection of all touched file paths): confirmed zero file overlap across the three scopes (`arch-discover-providers`/`write-satellite-content` vs `satellite-ledger`/`admin-satellite-approve`/`test-audit-satellite-network` vs `workflow/scripts` live-replay).
- **Model-knowledge** (2026-12-02, software engineering practice): orthogonal fixes with disjoint file graphs and asymmetric test blast radius land faster and with higher review precision as independent small changes than as a bundled cross-cutting PR.

### Pitfalls and removals

1. **Ordering ambiguity if all three are queued at once**:
   - *Pitfall*: All three land cleanly in any order, so an operator/watcher might wonder which to prioritize.
   - *Removal*: Note priority order in the chart: `#998`/`#999` (active consumer failure hitting every network whose citation pool includes provider pages) and `#990` (active silent stale-audit gate bypass on shipped configs) first; `#994` (replay-harness guard) alongside or immediately after.
2. **Duplicate work if Q1 also cleans up `audit-core.ts` `checkLocalQaAnswerAttribution`**:
   - *Pitfall*: If Issue 1 touches `audit-core.ts` (for host matching) while Issue 2 touches `audit-core.ts` (for `attestationTtlDays`), parallel worktrees would conflict on `audit-core.ts`.
   - *Removal*: Either keep Issue 1 strictly scoped to `build-providers.ts`, `build-pools.ts`, `content-weaver-contract.ts` (and optionally `verify-network.ts` / `link-payload-core.ts`, none of which Issue 2 touches), or sequence Issue 2 before Issue 1 if `audit-core.ts` is also folded into the shared host matcher.

### Questions the fork does not ask

1. **Can Issues 2 (`#990`) and 3 (`#994`) use the chart's direct route (or fast single-unit leaves) to keep the 3-issue lifecycle cost minimal while preserving clean separation?**
