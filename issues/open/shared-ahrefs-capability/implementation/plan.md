# Implementation Plan

Status: Synthesized; awaiting operator approval to advance to execution.

## Inherited Intent Snapshot

- **Requested change:** Promote the Ahrefs client to a general shared framework primitive with skill-owned executable leaves and an operator source gate.
- **Execution outcome sought:** `_shared/libraries/ahrefs-client/` serves any credentialed skill; `test-audit-journey-strategy` pulls real authority and keyword data through its own advertised leaf; the backlink skill runs unchanged on the shared core; the R0 source choice is operator-gated and provenance-stamped end to end.
- **Why this implementation matters now:** A live audit run shipped estimate-mode output despite a valid credential; the capability gap is placement and endpoints, not transport.
- **Constraints and exclusions:** Inherited from planning — no secret store, no `test-verify` gate or blueprint phase-list changes, no GSC, consumer-repo interim copy excluded, env-name-only credential transport, no secret value in any log or artifact.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation synthesis approved by the operator; issue advanced to `I-ready`.

## Implementation Scope

All planning forks 1–16 are inherited as settled (`planning/plan.md`, Decision Framing). The implementation-level facts that shape execution:

- The regression witness cannot be a zero-diff file: `ahrefs-runner.test.ts` imports `createAhrefsRestClient` from the module being deleted. "Passes unchanged" means assertions, fixtures, and behavior unchanged; import specifiers repointed — the witness diff is import lines only.
- The current client contains a backlink-composed surface, not only transport: `pullEndpoint`'s multi-profile loop, `dedupeBacklinkRows`, `boundHits`, and the SERP organic-position extractor are `QueryProfile` policy. That composition moves to a new skill-local module `test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`, which keeps the `createAhrefsRestClient` factory name so witness call sites read identically. This is real policy logic, not the rejected compatibility wrapper; the old `ahrefs-rest.ts` path is deleted with no re-export.
- The gate's key-presence probe is the existing `readSecret("AHREFS_API_KEY", ".env").ok` — non-throwing, value never surfaced to decision logic. No new probe code.
- The `limits-and-usage` flatten is **additive**: scalar top-level keys pass through exactly as `toScalarRecord` passes them today; flattened `units_limit_*`/`units_usage_*` keys are added alongside. Hard constraint: the backlink doctor regex-scans rows for `/remaining/i` and must keep seeing the same keys.
- **Pull invocation (synthesis-settled):** producer-invoked. `r0/sweep-signals.md` gains an Ahrefs-mode procedure step running `bun scripts/run-ahrefs-pull.ts authority-snapshot ...` before sweep analysis; `r0/extract-keywords.md` gains the `keyword-surfaces` step seeded from harvest/VOC vocabulary. The advertised leaf `r0/pull-ahrefs-data.md` carries the runner contract in its own frontmatter (`operation` as a required input), so it is also directly targetable via `handoff.subroutines`. The SKILL.md handoff input contract and the 19-token scope dispatch map are unchanged.
- **Gate documentation home (synthesis-settled):** the blueprint `journey-strategy-audit.md` R0 body prose is the normative home for the source gate (question wording, `readSecret` probe, `source-choice.json` write, resume-reuse rule). `interaction-checkpoints.md` is a generic protocol document whose Pre-Phase Validation section already authorizes operator interaction before spawn; it is not edited. The blueprint phase list stays frozen.

## Non-Goals

Inherited from `planning/plan.md`: no secret store; no `test-verify` or blueprint phase-list changes; no GSC; no backlink behavior change beyond import paths; consumer-repo interim copy excluded; cost discipline stays method-level guidance.

## Deliverables

- `_shared/libraries/ahrefs-client/index.ts` — transport core plus six R0 endpoint methods, colocated tests under `_shared/libraries/ahrefs-client/test/`.
- `test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` — composed backlink client (profiles, dedupe, boundHits, SERP extractor); `ahrefs-rest.ts` deleted.
- `test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` — leaf runner with `authority-snapshot` and `keyword-surfaces` operations; `subroutines/r0/pull-ahrefs-data.md` leaf doc; SKILL.md Subroutines table row.
- Source gate: blueprint R0 prose section; `source-choice.json` contract; producer-leaf updates (`sweep-signals`, `extract-keywords`, `synthesize-substrate`).
- Doc/index edits: `intel-sources.md`, `keyword-opportunity.md`, `reference-index.md`; `package.json` gains `test:ahrefs-client`.

## Risks

1. **Witness drift (highest).** Any change to `ahrefs-runner.test.ts` beyond import specifiers voids the migration's regression proof. Gate step 2 on a diff of the test file showing import-line changes only.
2. **Flatten breaking the backlink doctor.** A replace-style flatten silently breaks `credentials-doctor`'s `/remaining/i` scan. Mitigation: additive flatten plus a shared-lane test asserting a fixture with both scalar and nested keys yields both.
3. **Composed-client scope creep.** `ahrefs-pull.ts` is a move of existing policy logic, not a redesign — identical query profiles, dedupe identity, boundHits shape, SERP extractor. The untouched-assertions witness is exactly the check.
4. **Silent degradation.** Any "if Ahrefs fails, estimate" branch violates the settled decision. Ahrefs-mode failures HALT (`MISSING_ENV`, `AHREFS_QUOTA_BELOW_PROJECTED_NEED`, `AhrefsHalt` family, `SOURCE_CHOICE_MISSING`); web-search mode is an operator-recorded choice where the leaf does not run.
5. **Secret leakage via new artifacts.** `source-choice.json` and `pull-log.json` carry env-var names and statuses only, never values; all API bodies route through `redact`.

## Ordered Execution Structure

Each step leaves the tree green.

### Step 1 — Shared client core

- [x] Create `_shared/libraries/ahrefs-client/index.ts`: move `AhrefsHalt` + codes, `JsonScalar`/`JsonValue`/`AhrefsRow` types, request machinery (bearer auth via `resolveSecret("AHREFS_API_KEY", ".env")`, `redact`, 429/5xx retry with Retry-After cap, `x-api-units-cost-total-actual` capture, full-error-body halts, bare-`fetch` swap seam), `parseJsonBody`, `toRows`/`toScalarRecord`, `parseCostUnits`.
- [x] Shared `AhrefsResult<T>` = `{ rows, costUnits, costWarning? }` — no `boundHits`/`PullBoundHit` (backlink policy; the backlink layer extends the result type locally).
- [x] Export generic `get(path, params, opts?)` with optional `validateRows`/`extractRows` hooks (the current private `request` signature, made public). Factory `createAhrefsClient(retries = 2)`.
- [x] No import from any skill's `scripts/` — `PullEndpoint`/`PullScope`/`QueryProfile`/`queryProfilesFor` coupling removed.
- [x] Colocated `test/ahrefs-client.test.ts` with its own small fetch-mock fixture covering transport: auth header, retry, invalid-key halt, error-body redaction, cost capture. The backlink `_helpers/ahrefs-rest-mock.ts` stays untouched (the witness's helper is part of the witness).

### Step 2 — Backlink migration (proves the core)

- [x] New `test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`: composed `AhrefsRestClient` on top of shared `get` — `limitsAndUsage` passthrough, `anchors`/`backlinks`/`referringDomains` via `queryProfilesFor` iteration + `boundHits` + `dedupeBacklinkRows`, `serpOverview` with the organic-position extractor. Factory name `createAhrefsRestClient` preserved.
- [x] Repoint import specifiers in `run-ahrefs.ts`, `ahrefs-cost.ts` (if it imports client types), `ahrefs-runner.test.ts`, and `test/_helpers/*`.
- [x] Delete `scripts/libraries/ahrefs-rest.ts`; no re-export anywhere.
- [x] Gate: `git --no-pager diff` on `ahrefs-runner.test.ts` shows import lines only; `bun run test:ahrefs-env-runner` green with zero assertion edits.

### Step 3 — R0 endpoint methods

- [x] Six typed methods on the shared client returning raw endpoint fields: `siteExplorerOrganicKeywords`, `siteExplorerOrganicCompetitors`, `siteExplorerAuthoritySnapshot` (Domain Rating, referring domains, organic-keyword count, traffic value), `keywordsExplorerMatchingTerms`, `keywordsExplorerOverview`, `limitsAndUsage`.
- [x] `limitsAndUsage` uses the dedicated additive flatten: scalar passthrough identical to `toScalarRecord` today, plus `units_limit_*`/`units_usage_*` from one-level nesting. Other endpoints keep strict scalar parsing.
- [x] KD field-name asymmetry (`keyword_difficulty` site-explorer vs `difficulty` keywords-explorer) documented on the method contracts; returned raw (normalization is the leaf's job).
- [x] Extend the shared test lane: one fixture-backed test per method, including a flatten test with both scalar and nested keys asserting both survive.

### Step 4 — Journey-strategy leaf

- [x] Runner `test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` mirroring the `run-ahrefs.ts` idiom (operation-first argv, `--flag value` parsing, `RunnerHalt`, atomic temp-file-rename writes): operations `authority-snapshot`, `keyword-surfaces`.
- [x] Each operation: refuse when `<run_path>/source-choice.json` is absent (`SOURCE_CHOICE_MISSING`) or records web-search; `limitsAndUsage` preflight projecting units for the planned pull, HALT `AHREFS_QUOTA_BELOW_PROJECTED_NEED` on shortfall; execute; write `<run_path>/ahrefs/authority-snapshot.json` / `<run_path>/ahrefs/keyword-surfaces.json` plus appended `<run_path>/ahrefs/pull-log.json` (projected-vs-actual units per pull).
- [x] Output rows: `kind`/`source`/`date` provenance, measured zeros as direct signal, one normalized `kd` with `kd_source_field` preserved.
- [x] HALT passthrough: `MISSING_ENV` from secret-env; `AhrefsHalt` codes as HALTs.
- [x] Leaf doc `subroutines/r0/pull-ahrefs-data.md` with frontmatter declaring required inputs incl. `operation`, `client_slug`, `run_path`; declared outputs under the run path; Ahrefs-only note (does not run in web-search mode).
- [x] SKILL.md Subroutines table row added; handoff input contract and scope dispatch map unchanged.
- [x] Offline tests for the runner contract: `SOURCE_CHOICE_MISSING` fail-closed, web-search refusal, preflight shortfall HALT, measured-zero rows, `kd` normalization, pull-log append.

### Step 5 — Source gate + producer wiring

- [x] Blueprint `journey-strategy-audit.md` R0 body prose gains the gate section (normative home): at R0 entry, before the first R0 producer spawn, the orchestrator probes `readSecret("AHREFS_API_KEY", ".env").ok` (key presence only — never the value, never quota), asks the operator once (Ahrefs offered first when the key resolves), and writes `<run_path>/source-choice.json` with `selected_source`, `selected_at`, `ahrefs_key_status`, `reason`, `capabilities_line`. Resumed runs reuse the artifact without re-asking unless the operator deliberately re-gates. Phase list untouched; `interaction-checkpoints.md` not edited (its generic Pre-Phase Validation already authorizes the interaction).
- [x] `r0/sweep-signals.md`: read `source-choice.json` fail-closed (`SOURCE_CHOICE_MISSING`); in Ahrefs mode run the `authority-snapshot` operation before sweep analysis and consume its output; in web-search mode run the doctrine estimate path; stamp per-row `kind`/`source`/`date` and the `## Capabilities` line from `capabilities_line`.
- [x] `r0/extract-keywords.md`: same gate read; in Ahrefs mode run `keyword-surfaces` seeded from harvest/VOC vocabulary and consume its output; provenance stamping as above.
- [x] `r0/synthesize-substrate.md`: consume upstream provenance; carry `kind`/`source`/`date` and the `## Capabilities` record into the substrate outputs; fail closed on missing source choice.
- [x] Producers never embed API calls themselves; the runner is the only Ahrefs surface.

### Step 6 — Docs, index, verification

- [x] `intel-sources.md`: name the operator source gate as the deliberate third doctrine branch (existing `kind`/`source`/`date` vocabulary retained).
- [x] `keyword-opportunity.md`: cost guidance becomes "run keyword-overview only for fields matching-terms lacks".
- [x] `reference-index.md`: rows for the moved client, `ahrefs-pull.ts`, the new leaf, and the new runner.
- [x] `package.json`: add `test:ahrefs-client` (naming after `test:ahrefs-env-runner`).
- [x] Full gate sweep in order: `bun run hooks:typecheck`, `bun run test:ahrefs-env-runner`, `bun run test:ahrefs-client`, `bun run validators:verify-secret-env-index`, `bun run skills:scan`, `bun run docs:audit-drift`.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-07
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract re-verification in the worktree found no findings. Witness diff is exactly one import line with the lane green (25/25, zero assertion edits); all six named gates re-run green; reference-index rows for added/removed files confirmed; no residual `ahrefs-rest` reference beyond the intentionally-untouched mock helper; no silent-degradation path. Residual risk: new v3 select field names are unverifiable offline — the first live pull is the real gate, and failures are loud (strict parsing + HALT), not silent.

#### Fix Checklist
- [x] No required fixes; independent gate re-run and contract check found no blocking or advisory defects.

### Review - Codex

- Last review date: 2026-07-07
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No contract findings. Claude's implementation matches the synthesized plan across the shared client, backlink migration, Journey Strategy runner, source gate docs, index updates, and required verification lane.

#### Fix Checklist
- [x] No required fixes; contract review found no blocking or advisory implementation defects.

## Regression Checklist

- [x] Backlink offline lane (`ahrefs-runner.test.ts`) passes with assertions untouched; file diff is import lines only.
- [x] Backlink operation names, manifest shape, CSV headers, cost reconciliation, and competitor-discovery behavior unchanged.
- [x] `credentials-doctor` still reports remaining units (additive flatten preserves the `/remaining/i`-matched keys).
- [x] Secret-env index verifier passes with `AHREFS_API_KEY` still indexed.
- [x] `bun run hooks:typecheck` clean.
- [x] `bun run skills:scan` passes with the new advertised subroutine.
- [x] `bun run docs:audit-drift` passes after reference-index updates.
- [x] No secret value in any new artifact (`source-choice.json`, `pull-log.json`, pull outputs) or log; API bodies redacted.

## Rollout Notes

- Steps are ordered so the witness proves the shared core (step 2) before any new surface depends on it; execute sequentially, verifying each step's gate before the next.
- Web-search mode must remain fully functional without the key at every step — no step may make the keyless path depend on the runner.
- If `interaction-checkpoints.md` or blueprint structure has drifted at execution time, the gate prose still lands in the blueprint R0 body; do not add a new orchestrator doc.

## Done Means

Any credentialed skill can pull real Ahrefs data through its own subroutine via the shared client; the Journey Strategy audit's R0 phases produce operator-gated, correctly provenance-labeled authority and demand data end to end, with or without the key; and the backlink skill runs unchanged on the shared core with its witness lane green.

## Grounding Anchors

- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts
- .claude/skills/_shared/libraries/secret-env/index.ts
- .claude/skills/test-audit-journey-strategy/SKILL.md
- .claude/skills/test-audit-journey-strategy/subroutines/r0/sweep-signals.md
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md
- .claude/workflow/orchestrator.md
- .claude/workflow/orchestrator/interaction-checkpoints.md
- issues/config.yaml

## Doc/Code Tensions

- **Witness wording vs live imports (resolved):** planning's "offline tests pass unchanged in place" collides with `ahrefs-runner.test.ts` importing `createAhrefsRestClient` from the deleted `ahrefs-rest.ts`. Resolved: assertions/behavior unchanged, import specifiers repointed; witness diff is import lines only.
- **"Move the core" vs composed surface (resolved):** `ahrefs-rest.ts` is not pure transport — it hosts `QueryProfile`-driven pull composition the witness exercises. Resolved: composition moves to skill-local `ahrefs-pull.ts`; transport moves to the shared client.
- **Gate doc home (resolved, diverged from Claude's draft assumption):** the orchestrator doc map's "pre/mid/post phase checkpoints" row suggested `interaction-checkpoints.md` as the gate's home, but the live file is a generic interaction protocol, not a registry of domain gates. Resolved: the blueprint's R0 body prose is the normative home; the generic Pre-Phase Validation protocol already authorizes the interaction; `interaction-checkpoints.md` is not edited.
- **Pull invocation vs handoff contract (resolved):** the SKILL.md handoff input contract has no operation field, so "reachable through handoff.subroutines" alone is under-specified. Resolved: producer leaves invoke the runner as Ahrefs-mode procedure steps; the leaf's own frontmatter declares `operation` for direct targeting; no handoff-contract change.
- `.env.example` unreadable this session (tool permission); `AHREFS_API_KEY` index claim carried seed-asserted with the secret-env verifier as backstop.

## Addendum Log

- 2026-07-07: Scaffold created at issue import; awaiting planning approval.
- 2026-07-07: Review - Codex; checked by Codex; Checker LLM: Codex (GPT-5); clean contract review, merge-ready awaiting operator approval.
- 2026-07-07: Implementation synthesis — both independent positions and both rebuttals merged; six-step execution structure adopted (Codex's extract-then-migrate ordering, Claude's `ahrefs-pull.ts` composition home, additive flatten, `readSecret` probe); Codex's two tightening demands settled (producer-invoked pull steps; blueprint R0 prose as gate home after reading `interaction-checkpoints.md` live). Awaiting operator approval for execution readiness.
- 2026-07-07: Review - Claude; checked by Claude; Checker LLM: Claude Fable 5 (claude-fable-5); clean contract review with independent gate re-run in the worktree; execution and regression checkboxes reconciled from the QA-verified primary-copy state; merge-ready, awaiting operator approval.
