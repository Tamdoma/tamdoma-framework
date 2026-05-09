# Position

The implementation phase is not ready for direct execution from `implementation/plan.md` yet. The current implementation brief is still placeholder scaffolding, while the synthesized planning brief contains the real contract. Codex's implementation position is therefore: do not start writing the Cloudflare purchaser from the placeholder plan; first synthesize `implementation/plan.md` into an execution-grade contract that carries forward the planning decision, then implement behind hard gates.

The inherited planning decision is clear enough to implement once the implementation plan is populated:

- Build a new `.claude/skills/dev-cf-domain-purchase/` skill.
- Keep `disable-model-invocation: true` and `workspace: development`.
- Use the v1 topology where each domain is registered directly on the site's assigned hosting account from `infra.cf_hosting_pool[]`.
- Do not add a central `cf_purchasing_account_*` schema path.
- Use current Cloudflare Registrar surfaces: `domain-check`, `registrations`, `registration-status`, `registrar/registrations`, and paginated `GET /zones`.
- Treat billable registration as an operator-approved smoke-test gate, not as a CI/default behavior.
- Include the read-only `phases/account-status-report` mode, but keep it strictly non-mutating.

Implementation should be sequenced as gated construction, not as one large skill dump. The biggest risk is not code volume; it is accidentally turning guessed Cloudflare behavior into framework contract. The implementation must capture real non-billable response shapes first, then write schemas and connectors against those shapes, then run the named billable smoke test only after operator approval.

# Recommended Direction

Populate `implementation/plan.md` before execution, then implement in this order:

1. **Implementation-plan synthesis gate**
   Rewrite `implementation/plan.md` from the planning brief so it has concrete targets, ordered workstreams, regression checks, and verification commands. This should be the immediate next phase action. The existing implementation plan cannot be used as the execution contract because it still says "Pending" throughout.

2. **Scaffold the skill with the framework's own creator**
   Use `.claude/skills/meta-create-skill/` to generate `.claude/skills/dev-cf-domain-purchase/` from a handoff JSON under `.spec/orchestrator/handoffs/dev-cf-domain-purchase.json`. The handoff must request the final 14-subroutine shape from planning, including `phases/account-status-report` and `connectors/cf-zone-list`. After generation, run `bun run skills:scan --json` before enriching bodies.

3. **Empirical non-billable Cloudflare gate**
   Before connector implementation is treated as locked, run only non-billable Cloudflare calls against an operator-supplied account and record the observed response shapes as fixtures. This gate covers token verification, `domain-check`, zone listing, registrar registration listing, registration-status shape discovery where possible, and zone lookup. If the response shape differs from planning, update the implementation plan before writing around the mismatch.

4. **Typed schemas and pure planning helpers first**
   Add the JSON/data schema files before connector behavior:
   - `data/purchase-log.schema.json`
   - `data/purchase-index.schema.json`
   - `data/operator-supplied-candidates.schema.json`
   - `data/account-status-report.schema.json`
   - `data/noise-domains.json`
   - `data/slug-template-rules.json`

   Then implement deterministic helpers for slug generation, candidate normalization, filtering, approval-matrix shaping, spend-cap calculation, account-status label inference, and artifact shaping. These can be tested without network or billable API calls.

5. **Connectors after schemas**
   Implement connector subroutines with exact boundaries:
   - `connectors/cf-zone-list`: paginated `GET /zones`, shared by preflight and account-status-report.
   - `connectors/cf-registrar-register`: registration POST, lost-response lookup, workflow polling.
   - `connectors/cf-zone-resolve`: auto-zone branch only if empirically proven, explicit-zone branch as default.

   Connector errors should include account id, endpoint, request purpose, status code, and response body. Do not add broad fallback behavior. Retry only the specified API retry classes, then raise the last error with context.

6. **Non-billable modes before billable mode**
   Implement and test:
   - `phases/dry-run-availability`
   - `phases/account-status-report`
   - `validation/preflight`
   - `prep/generate-slug-candidates`
   - `prep/check-availability`
   - `prep/operator-approve`

   These prove the high-risk orchestration shape without registering a domain.

7. **Billable registration gate**
   Add `phases/per-network` and `phases/per-site` registration only after the operator-approved smoke-test prompt is in place. If the operator declines the billable smoke test, the implementation should stop short of "ready" rather than pretending the connector is production-proven.

8. **Cross-leaf coordination last**
   Update the framework surfaces that must understand the new domain phase: network config schema, ledger state `domain_ready`, `08-domain/` filesystem template, Leaf 11 precondition expectations, Leaf 13 reporting consumption, Leaf 16 teardown references, and Leaf 17 orchestration scheduling. These should be minimal, targeted changes tied to the purchaser contract.

# Risks

1. **The implementation brief is currently non-substantive.**
   If execution begins from the placeholder `implementation/plan.md`, two bad outcomes are likely: either the implementer copies the planning brief wholesale without making execution choices, or they improvise code details that should have been agreed in the implementation phase. The fix is to synthesize the implementation plan before coding.

2. **Cloudflare behavior is partly empirical.**
   The planning decision intentionally leaves some behavior behind a verification gate, especially registration workflow shapes and auto-zone behavior. The implementation must not encode a guessed branch as a default contract.

3. **Billable API calls raise the verification bar.**
   A normal test run must not buy domains. CI and local verification should use fixtures/mocks for billable paths. The one real registration belongs behind a named operator-approved smoke-test gate with expected cost shown before the POST.

4. **The account-status-report mode could drift into a crawler.**
   Keep it read-only and bounded: zone list, registrar-list join, deterministic homepage fetch, JSON report, terminal table, cache. No backlink graph, no ownership inference beyond ledger/registrar data, no global account audit mode in v1.

5. **Schema churn can leak into unrelated leaves.**
   The purchaser needs `domain_ready`, `08-domain/`, and config fields, but the implementation should avoid broad Leaf 1/11/13/16/17 rewrites. Make the smallest cross-leaf edits required for those leaves to consume the new artifacts.

6. **Same-account registration must stay invariant.**
   Any implementation path that reintroduces `cf_purchasing_account_*`, cross-account delegation, or transfer-after-purchase contradicts the planning decision and should be rejected.

# Simpler Alternative

The simpler executable slice is to implement the skill scaffold, schemas, deterministic slug generation, availability dry run, and account-status-report first, then stop for review before adding billable registration. That would not satisfy the full issue, but it would retire most structural risk without spending money.

I would use that as an internal milestone, not as the final plan. The full implementation should still include registration, zone resolution, DNS activation verification, ledger advancement, rollback messaging, and the billable smoke-test gate before being marked ready.

# Checklist

## Plan readiness

- [ ] Rewrite `implementation/plan.md` from placeholder into a concrete execution contract.
- [ ] Carry forward the inherited intent snapshot from `planning/plan.md`.
- [ ] Name all target files and generated skill paths.
- [ ] Split execution into non-billable verification, scaffold, schemas/helpers, connectors, phases, cross-leaf coordination, and verification.
- [ ] State explicitly that `cf_purchasing_account_*` is not added.
- [ ] State explicitly that billable registration requires named operator approval.

## Skill scaffold

- [ ] Create `.spec/orchestrator/handoffs/dev-cf-domain-purchase.json`.
- [ ] Generate `.claude/skills/dev-cf-domain-purchase/` through `meta-create-skill`.
- [ ] Verify `SKILL.md` has `disable-model-invocation: true`, `workspace: development`, and the expected allowed tools.
- [ ] Verify 14 subroutine folders exist, including `phases/account-status-report` and `connectors/cf-zone-list`.
- [ ] Run `bun run skills:scan --json`.

## Non-billable API evidence

- [ ] Verify token identity/scope shape.
- [ ] Verify `domain-check` request/response shape.
- [ ] Verify paginated zone-list shape.
- [ ] Verify registrar registrations list shape.
- [ ] Verify zone lookup shape.
- [ ] Record fixtures for connector tests.
- [ ] Update implementation plan if observed shape differs from planning.

## Core implementation

- [ ] Add schema/data files for purchase log, purchase index, operator-supplied candidates, account-status report, noise domains, and slug rules.
- [ ] Implement deterministic slug generation and operator-supplied candidate merge.
- [ ] Implement availability batching and pre-approval filtering.
- [ ] Implement single network-level approval matrix.
- [ ] Implement spend-cap gates.
- [ ] Implement per-account preflight and lock handling.
- [ ] Implement registration connector with workflow polling and lost-response lookup.
- [ ] Implement zone resolution with explicit-zone default.
- [ ] Implement DNS activation verification.
- [ ] Implement dry-run and dry-run-availability behavior with no ledger advancement.
- [ ] Implement account-status-report as read-only.
- [ ] Implement artifact writes and ledger advancement.
- [ ] Implement rollback messaging without refund guarantees.

## Cross-leaf coordination

- [ ] Add required network config fields without central purchasing account fields.
- [ ] Add `domain_ready` to the ledger state model.
- [ ] Add `08-domain/` to the per-site filesystem template.
- [ ] File/update Leaf 11 expectation for `DOMAIN_NOT_READY`.
- [ ] File/update Leaf 13 expectation to consume purchaser artifacts.
- [ ] File/update Leaf 16 teardown expectations.
- [ ] File/update Leaf 17 scheduling expectations.

## Verification

- [ ] Run `bun run skills:scan --json`.
- [ ] Run relevant schema tests for new/changed schemas.
- [ ] Run fixture tests for slug generation, candidate filtering, approval shaping, dry-run outputs, account-status-report, connector response parsing, and ledger update shaping.
- [ ] Run `bun run framework:verify` if the cross-leaf changes touch framework contracts.
- [ ] Run the named operator-approved billable smoke test or leave the implementation not-ready with the declined gate recorded.

## Rebuttal Addendum

Claude's implementation position is directionally useful. It correctly catches the same phase-level blocker Codex called out: `implementation/plan.md` is still placeholder scaffolding and must be synthesized before execution. It also adds several implementation details that should be adopted during synthesis: a persistent empirical-decision artifact, centralized atomic-write/halt/idempotency/concurrency helpers, a fixture taxonomy, a sharpened per-site resume contract, and explicit 4xx/5xx/network-error classes for Cloudflare registration calls.

My rebuttal is that Claude overcorrects in three places and turns some implementation-planning details into premature machinery.

1. **Do not require a spend commitment before non-billable work.**
   Claude proposes an implementation-kickoff AskUserQuestion that halts the whole implementation if the operator will not commit up front to the later billable smoke test. That is too strong. The planning brief already says the named billable smoke-test gate is required before any production-class run and before declaring the connector ready. That gate should stay binding. But non-billable implementation work - scaffold, schemas, deterministic helpers, dry-run availability, account-status-report, mocked connector tests - remains valuable even if the operator is not ready to buy the throwaway domain today. Synthesis should add an early **cost disclosure / readiness note**, not a hard stop on all implementation work. The hard Y/N belongs immediately before the billable registration POST.

2. **Parallel scaffold plus empirical verification is acceptable only as a synthesis option, not an invariant.**
   Claude is right that the meta-create-skill scaffold does not depend on Cloudflare response shapes. The two tracks can run in parallel when an operator test account is available. But the implementation plan should not require parallelism as a correctness property. The important invariant is narrower: no connector body is treated as final until the relevant non-billable evidence or fixture-backed schema exists. Sequential scaffold-first is still safe if the convergence gate blocks connector finalization.

3. **"Connectors first" is not the clean dependency order.**
   Claude says connectors are leaves and should land before prep/validation/phases. That is only partly true. `prep/generate-slug-candidates`, operator-supplied candidate parsing, approval-matrix shaping, spend-cap math, schema validation, and account-status label inference are pure or fixture-driven and can land before live connectors. The better order is:
   - implementation-plan synthesis;
   - scaffold and non-billable evidence;
   - schemas, generated/derived types if adopted, and shared utilities;
   - pure helpers and fixture-backed parsers;
   - connectors;
   - validation and phase orchestration;
   - billable smoke-test gate.

   This keeps low-risk deterministic code moving while Cloudflare evidence is being captured, and it avoids using connector-first as a reason to delay pure testable behavior.

4. **Persistent empirical decisions should exist, but should not contain speculative endpoint promises.**
   I agree with `data/empirical-verification-decisions.json` in principle. It gives the auto-zone branch, registration-status shape, and operator-fallback decisions a durable runtime source. However, the artifact should record only observed/documented decisions and explicit operator-confirmation fallbacks. It should not predeclare a long list of endpoint paths whose existence is still uncertain. Missing or unverified fields should be absent or carry a typed `operator_confirmation_required` decision, not placeholder endpoint strings.

5. **Schema-to-types generation is a maybe, not a must.**
   Claude's schema/type drift concern is real, but adding `json-schema-to-typescript` is a new dependency and a new script surface. The implementation plan should first inspect the repo's existing schema-validation and type-generation patterns. If the framework already has a preferred generator, reuse it. If it does not, use the smallest local approach that keeps schema validation authoritative. Do not add a dependency by default just because it is convenient.

6. **Do not add a 32nd config field from a hypothetical AskUserQuestion render limit yet.**
   Claude revives `domain.operator_approval_max_sites_per_round`. The planning synthesis intentionally kept a single network-level approval round as a core operator-burden reduction. Chunking may become necessary if the actual AskUserQuestion surface cannot handle large matrices, but that is an empirical UI/tooling limit, not yet established. Implementation synthesis should add a verification item for large approval matrices and a follow-up gate if rendering fails. It should not expand the network schema before the limit is proven.

7. **Shared utilities are right; their location should follow generated skill shape.**
   Claude lists the right shared primitive categories: Cloudflare HTTP wrapper, public homepage fetch wrapper, semaphore, atomic write, halt/cleanup, idempotency key. Synthesis should adopt the categories. The final paths should be decided after `meta-create-skill` generates the actual skill shape. If the generated framework pattern prefers `scripts/`, `libraries/`, `kit/`, or a root `_shared/` folder, use that local convention instead of forcing `connectors/_shared/`.

8. **Implementation logging is useful, but keep it in the issue root.**
   Claude proposes `.spec/issues/I-draft-cf-domain-purchaser/implementation-log.md` or the issue root. The active worktree rule makes the answer simpler: keep the implementation log under the active issue root, most likely `implementation/log.md` or a clearly named implementation artifact referenced by `implementation/plan.md`. Do not create a parallel `.spec/issues/...` control point unless the synthesized plan has a concrete consumer for it.

9. **HTML extraction should stay deterministic, but regex-only should be a deliberate risk.**
   Claude's regex extractor is acceptable for v1 if the implementation plan records the limitation and tests common homepage shapes. It should not be framed as inherently sufficient. The report's labels are heuristic, and the output already carries confidence/source fields, so a simple extractor is fine as long as ambiguous or malformed pages degrade to `ambiguous`, `no-link-detected`, or `unreachable` rather than producing confident false labels.

For synthesis, I would merge Claude's useful hardening into Codex's simpler gated structure:

- First rewrite `implementation/plan.md`; that is the current blocking deliverable.
- Add an early operator briefing that discloses future billable smoke-test cost, but do not halt non-billable implementation if the operator is not ready to spend yet.
- Keep the hard billable Y/N immediately before the real registration POST.
- Add persistent empirical decision + fixture artifacts.
- Add shared utility surfaces, but locate them according to the generated skill's conventions.
- Keep pure helpers and schema/fixture tests before connector finalization.
- Defer new config fields and third-party dependencies until repo evidence or tool limits justify them.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal usefully narrows the debate, but it still treats several "good implementation ideas" as if they are already proven requirements. The synthesis should be sharper: adopt the primitives that directly enforce the planning contract, and keep optional machinery behind repo-evidence gates.

1. **The up-front operator briefing should inform, not block.**
   Claude's RA1/F4 says the operator should commit to a funded smoke test before Track 1 begins. I agree the cost should be surfaced at kickoff. I still reject making that a hard halt before non-billable implementation. The planning brief's actual safety property is "no billable POST and no production-ready claim without operator approval." A kickoff disclosure preserves that property. A kickoff hard-stop adds a new failure mode: useful non-billable work cannot proceed because the operator is not ready to purchase today. Synthesis should require a kickoff disclosure plus a hard Y/N immediately before the registration POST.

2. **Parallelism is an optimization, not a contract.**
   Claude's RA15/F1 is right that scaffold generation and non-billable empirical capture can run in parallel. But the implementation plan should specify the dependency gate, not mandate scheduling. The invariant is: direct-authored connector behavior cannot be finalized until both scaffold shape and relevant empirical fixtures exist. Parallel execution is allowed when credentials/operator availability make it practical; sequential execution is equally correct.

3. **Shared utilities should be adopted, but not before the generated shape is known.**
   Claude's RA4/RA5/F2 is mostly correct: shared Cloudflare HTTP, public fetch, semaphore, atomic-write, halt/cleanup, and idempotency utilities should exist. The overreach is pinning exact paths and insisting they land before all non-connector code. `meta-create-skill` should first produce the skill shell; then the implementation plan should place shared modules wherever the generated skill's convention supports them. Pure helpers for slug generation, candidate parsing, spend caps, and approval shaping do not depend on the shared HTTP layer and need not wait for connector utilities.

4. **Schema-to-types generation still needs a repo-evidence gate.**
   Claude's RA3 repeats that `json-schema-to-typescript` should be pinned because drift is possible. I checked the repo: there is no existing `schemas:gen` script or `json-schema-to-typescript` convention; current schema handling is Ajv-based validation and local validators. A new generator may still be worth adding, but it is not the conservative default. Synthesis should require "inspect existing schema/type patterns; reuse an existing pattern if present; otherwise either add a small generator with justification or keep schemas authoritative with typed boundary parsers." That satisfies drift control without adding a dependency by reflex.

5. **The 32nd config field is still not justified without a measured AskUserQuestion limit.**
   Claude's RA10 claims 250 options exceeds practical render limits. That may be true, but the current record does not show a measured framework limit. The planning brief intentionally says one network-level approval round because operator burden is a core issue. The implementation plan should add a stress fixture for a large matrix and define a fallback if the UI fails. It should not add `domain.operator_approval_max_sites_per_round` until the tool limit is observed or already documented in framework code.

6. **The implementation log belongs under the active issue unless a real consumer needs `.spec`.**
   Claude's RA7 argues for `.spec/issues/<slug>/implementation-log.md`. The consult workflow's active-worktree rule makes the issue root the right source of truth for consult artifacts. If execution later needs an orchestrator-readable `.spec` log, the implementation plan can name that consumer. Until then, put the log in `implementation/log.md` or another implementation-scoped file under the issue root and reference it from `implementation/plan.md`.

7. **Version pinning should verify the existing repo engine, not create a per-skill runtime island.**
   Claude's RA8 is right that Bun and `meta-create-skill` versions should be recorded for reproducibility. The repo already has an `engines.bun` field in `package.json`; the implementation plan should record the active Bun version and `meta-create-skill` frontmatter version in the implementation log, then halt on incompatible resume only when the observed version violates the repo engine or changes generated output. It should not create unnecessary per-skill runtime policy.

8. **Fixture taxonomy is good; one-test-per-acceptance-bullet is too rigid.**
   Claude's RA6 fixture layout is useful and should be adopted in spirit. But requiring one integration test per acceptance bullet can create brittle test bookkeeping rather than better coverage. Some acceptance bullets are better covered by unit tests, schema validation, or one combined integration fixture. Synthesis should require traceability from acceptance criteria to verification, not a one-to-one integration-test shape.

9. **Use existing HTML tooling before blessing regex as the default.**
   Claude's RA13 says regex extraction is sufficient for v1 and avoids a DOM dependency. The repo already depends on `node-html-parser` and `parse5`, so avoiding a dependency is not a reason to prefer regex. The better v1 decision is to use existing HTML parsing if it is light enough in the generated skill context; otherwise use a simple regex with explicit risk. Either way, the output must stay heuristic with `label_confidence` and ambiguity handling.

10. **Mock generation is optional unless empirical fixtures prove repetitive drift.**
   Claude's RA14 `mocks:gen` script may be useful, but it is another maintenance surface. The implementation plan should first require captured empirical fixtures plus hand-authored fixture tests. Add `mocks:gen` only if fixture duplication becomes material during implementation.

11. **Claude's stronger points should be carried forward.**
   I agree synthesis should adopt these items: persistent empirical decision artifact; smoke-test response as the second-pass auto-zone decision source; shared halt-with-rename and lockfile release semantics; failed-site resume distinction between active `08-domain/`, forensic `08-domain.failed.*`, and absent state; explicit 5xx/4xx/network-error classes under the no-broad-fallback principle; and per-account Markdown blocks emitted atomically for account-status-report.

Net: Claude's rebuttal improves the implementation plan by naming missing primitives. The remaining risk is overfitting the execution plan to unproven convenience machinery. The merged implementation brief should choose the smallest set of durable controls: plan synthesis first, scaffold plus empirical evidence with a convergence gate, shared utility extraction after generated shape, fixture taxonomy with traceability, operator cost disclosure early, hard billable approval late, and no new config field or dependency until repo/tool evidence justifies it.

## Addendum Log

- 2026-05-08: Added Codex's independent implementation position. Key finding: implementation cannot safely execute from the placeholder `implementation/plan.md`; first synthesize the implementation plan from the planning decision, then implement through non-billable evidence, scaffold/schema/helper work, connector work, billable smoke-test gate, and minimal cross-leaf coordination.
- 2026-05-08: Added Codex's rebuttal to Claude's independent implementation position. Accepted Claude's hardening around implementation-plan synthesis, persistent empirical decisions, shared utilities, fixture taxonomy, resume semantics, and explicit Cloudflare error classes; pushed back on hard up-front spend commitment, mandatory parallelism, connector-first ordering, default schema-to-types dependency, speculative 32nd config field, and off-root implementation-log placement.
- 2026-05-09: Added Codex's rebuttal of Claude's implementation rebuttal. Kept Claude's strongest primitives (persistent empirical decision artifact, shared halt/idempotency/concurrency semantics, fixture taxonomy, resume-state sharpening, explicit HTTP error classes, smoke-test second-pass auto-zone decision), but reaffirmed that up-front spend commitment should be disclosure not a hard halt, parallelism should be allowed not required, schema-to-types generation and mock generation need repo-evidence gates, the 32nd approval-chunk config field needs a measured AskUserQuestion limit, and implementation logging should stay under the active issue root unless a concrete `.spec` consumer exists.
