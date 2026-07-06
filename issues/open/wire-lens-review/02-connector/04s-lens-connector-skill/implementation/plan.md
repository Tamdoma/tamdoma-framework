# Implementation Plan

Status: Synthesized from both implementation consultant positions and rebuttals; awaiting operator approval to execute.

## Inherited Intent Snapshot

- Requested change: build the `dev-lens-connector` skill (five `connectors/*` subroutines, schemas, deterministic scripts, fixtures) plus the §1 boundary amendment — one read-only `partner` integration command — exactly as decided in the approved `planning/plan.md`.
- Execution outcome sought: the orchestrator can spawn one skill that takes a buildout from audited variants to a client-ready review link, keeps the annotation loop moving with durable round artifacts, and closes with a confirmed batch resolve — every Lens byte through the integration runner.
- Why this implementation matters now: leaves 01-03 are merged; nothing composes their primitives into a blueprint-consumable capability until this leaf lands.
- Constraints and exclusions: see `planning/plan.md` `## Constraints And Exclusions`; no blueprint edits (leaf 05), no live upload acceptance (leaf 06), no DNS automation, no secrets in artifacts.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: `partner.ts` is an assembly of existing `shared.ts` helpers; the skill scaffold borrows the deploy precedent's shape without cloning its action-mode machinery; scripts own deterministic transforms only.
- Execution trigger: operator approves this synthesized plan (I-synth → I-ready), then implement-issue runs in the managed issue worktree.

## Implementation Scope

Two surfaces, in dependency order:

1. **Integration boundary amendment (planning §1).** `integrations/lens/commands/partner.ts` — read-only partner-record command. Full registration surface (all five touches are load-bearing; the registry cross-checks declared config commands against module command keys at load time):
   - `integrations/lens/commands/partner.ts` — command-local `exchangeLensPartnerSession(ctx, ['partner.read'])`, `lensProvisioningRequestJson(ctx, token, 'GET', '/partner')`, `parseLensPartner`, artifact via `writeLensCommandArtifact` at the unscoped partner-level residence (`.temp/integrations/lens/partner.latest.json`); return `{ ok: true, action: 'partner', partner }` mirroring `project.ts`. Reuse the read half of `ensure-mockup-host.ts` verbatim with the narrower scope; no new `shared.ts` exports needed.
   - `integrations/lens/index.ts` — `commands` map entry; membership in `credentialTolerantCommands` (doctor runs pre-provisioning before `LENS_PROJECT_API_KEY_PROD` exists and the command owns its partner-key exchange, matching the contract's narrow admission test); explicitly NOT in `writeCommands`; no `--confirmed-by-user` requirement.
   - `integrations/lens/config.yaml` — add `partner` to the declared `commands` list.
   - `integrations/lens/README.md` — command row and scope-table row (`partner` → `partner.read`).
   - `integrations/tests/lens.test.ts` — cases proving `partner.read` scope, `GET /partner`, no mutation verb, no write guard, dispatch without `LENS_PROJECT_API_KEY_PROD` set (credential-tolerant lane), artifact path, and typed `LensHttpError` propagation.
2. **Skill folder.** `.claude/skills/dev-lens-connector/`: `SKILL.md`, `subroutines/connectors/{doctor,provision,publish,pull,resolve}.md`, `data/lens-connector-handoff.schema.json`, `data/review-state.schema.json`, `scripts/` (deterministic only), `fixtures/`, `scripts/verify-connector-fixtures.ts`. Docs registration staged for merge: reference-index rows and the `domain-routing.md` Development row.

## Non-Goals

Inherited from `planning/plan.md` unchanged: no blueprint file edits, no partner YAML shape changes, no integration commands beyond `partner`, no mockup editing, no DNS automation, no client-facing notifications, no composer subroutine or orchestration script. Implementation-specific additions:

- No stale-`.temp` fallback anywhere — if the `partner` command cannot land cleanly, halt and re-open the decision; do not encode a degraded runner bypass (both consultants, planning §1).
- No `run-client-review.ts`-style sequencing script; scripts must never own the client-review sequence or operator pauses.
- No cloning of `dev-cf-workers-deploy`'s `deploy_action` variant machinery, phase aliases, or frontmatter choices beyond what this skill needs — the deploy skill supplies shape and vocabulary, not a full template. The durable requirements are the skill-shape contract's: `## Subroutines` catalog, local planning when `handoff.subroutines` is omitted, exact ordered execution when non-empty, catalog-to-disk surjection, leaf-static subroutines.
- No hook-registered verification gate in this leaf unless the fixture runner already produces a gate-worthy artifact; the grep gate and fixture runner are the verification floor.

## Deliverables

- `integrations/lens/commands/partner.ts` + full five-touch registration + tests (scope list above).
- `dev-lens-connector` SKILL.md: framework frontmatter (`context: fork`, `disable-model-invocation: true`, `user-invocable: true`, Bash in allowed-tools, `argument-hint` for the handoff path), strict handoff validation (`$schema: "handoff-v1"`, required inputs, `outputs.log_path`, no invented defaults), `## Subroutines` catalog with five `connectors/*` rows, exact ordered dispatch of non-empty `handoff.subroutines`, local-planning block mapping client-review-shaped objectives to the ordered doctor→provision→publish trio (halting `INVALID_HANDOFF` when no safe mapping exists), nine-code halt inventory, `DONE / Log:` return contract.
- `data/lens-connector-handoff.schema.json` and `data/review-state.schema.json` with fixtures.
- Scripts (deterministic, single-purpose): `scripts/libraries/connector-halt-codes.ts` (nine codes, one exported map, per the `setup-halt-codes.ts` precedent); `scripts/libraries/review-state.ts` (schema-backed read/write of `_lens-review/session.json` + round artifacts, atomic temp-file+rename writes, whole-file rewrite — no merge sophistication, no crash-recovery policy: a round folder without `publish.json` is reported as a typed incomplete status, never silently repaired); `scripts/generate-gallery.ts` (variants dir → deterministic `index.html`, links every variant, zero widget markup, zero CSP meta); `scripts/probe-mockup-host.ts` (HTTPS GET, TLS/HTTP-layer success any status, classified failure causes — DNS vs TLS vs timeout — feeding `MOCKUP_HOST_UNREACHABLE` details).
- Five subroutine documents carrying the planning §§1-6 contracts verbatim: doctor (partner YAML gate reusing `MISSING_PARTNER_IDENTITY`/`INVALID_PARTNER_IDENTITY`, runner doctor, `partner` read, reachability probe, DNS prompt with exact records + wait state); provision (`ensure-project` → operator id-paste pause modeled as explicit HALT/wait → `ensure-mockup-host` → `ensure-domain` → `mint-key`, per-command env-precondition table, idempotent re-runs); publish (gallery generation → upload composition point behind `UPLOAD_COMMAND_UNAVAILABLE` while leaf 06 is blocked → `ensure-review-link` with gallery `start_url` under `/<client_slug>/` → post-upload identity round-trip — a root 404 proves reachability, never Worker identity → review-state write); pull (runner pull → byte-identical copy into `_lens-review/round-NNN/annotations.json` — refine's parser is strict, no reshaping → report path for refine's `annotations_path` → freshness write); resolve (read-only consumption of leaf 03's `_applied-annotations.json`, single batch confirmation else `RESOLVE_CONFIRMATION_REQUIRED`, N single-id `resolve --id <id> --confirmed-by-user true` dispatches, per-id outcomes, continue-then-HALT naming failed ids).
- `fixtures/` + `scripts/verify-connector-fixtures.ts` covering the eight halt-path fixtures: missing partner YAML, malformed partner YAML, dead mockup host, unprovisioned project, upload unavailable, missing manifest, unconfirmed resolve, partial resolve failure.
- Docs staging: reference-index rows for the skill, subroutines, schemas/scripts worth indexing, and `partner.ts`; `domain-routing.md` Development row (first Lens owner) without disturbing existing rows.

## Judge Synthesis

Both consultants converged from independent positions on the entire structural spine; the rebuttal round produced adoptions, not standoffs. Resolutions:

- **W1 registration surface (Claude incomplete, Codex incomplete, merged complete).** Claude's three-touch list missed `config.yaml` and tests — the registry's load-time cross-check makes both mandatory (Codex, confirmed against `integrations/docs/integration-contract.md`). Codex's list missed `credentialTolerantCommands` — without it the runner refuses `partner` in doctor's pre-provisioning scenario (Claude, conceded by Codex in rebuttal). The merged inventory is the five-touch list in `## Implementation Scope` §1. Codex's rebuttal also pinned the command body to `ensure-mockup-host.ts`'s read half with only `partner.read`, dissolving Claude's open helper-shape item.
- **Deploy precedent as shape, not template (Codex's guardrail adopted).** Claude treated `dev-cf-workers-deploy/SKILL.md` as "the full template"; Codex correctly bounded it — the contract-durable requirements come from `skill-shape-contract.md` and the scanner, and the deploy skill supplies vocabulary for frontmatter, dispatch, and return contract only. Frontmatter `model`/`output-type` are settled at execution by surveying what current `dev-*` skills declare (Claude's own risk 2), not by copying deploy blindly.
- **`review-state.ts` kept with Codex's scope guard.** The helper survives (three subroutines write `session.json`; prose-described writes drift — DRY), with atomic whole-file rewrites (Claude's simpler-alternative cut, adopted) and no recovery policy: partial rounds produce a typed report, the operator decides (Codex).
- **Grep gate stays (Claude's pushback adopted over Codex's deferral).** It is a planning acceptance criterion, one deterministic grep, and catches the highest-severity drift. Heavier hook-registered gates stay deferred per Codex.
- **Fixture-first publish and byte-identical pull (unanimous).** Codex's rebuttal adopted both of Claude's findings; publish's fixture asserts the `UPLOAD_COMMAND_UNAVAILABLE` halt fires, never a mocked upload success.

No open fork remains between the consultant positions.

## Risks

1. **Half-registered `partner` command.** Missing any of the five touches (command file, `index.ts` maps, `config.yaml`, README, tests) breaks the registry cross-check or ships an undocumented surface. Mitigation: the regression checklist enumerates all five; `bun run integrations:verify` and the lens test suite gate the workstream.
2. **Publish plans against leaf 06's undelivered interface.** If the upload command's live shape drifts from its declared interface, publish's fixtures pass while the composition breaks. Mitigation: publish cites the leaf 06 interface as an inherited contract with a named re-verification item owned by leaf 06; the upload step is a composition point behind `UPLOAD_COMMAND_UNAVAILABLE`, not a mocked success.
3. **Skill-shape scanner rejections.** The scanner enforces catalog presence, catalog-to-disk surjection, plural `handoff.subroutines`, singular-field residue, and leaf-static subroutines. Mitigation: run `bun run skills:scan --json` immediately after W2 scaffold, not only at the end.
4. **Windows probe classification.** `probe-mockup-host.ts` must map DNS failures, TLS errors, and timeouts to distinct `MOCKUP_HOST_UNREACHABLE` details under Bun on Windows so the operator DNS prompt is accurate. Mitigation: classify `fetch` failure causes explicitly; fixture-test with an unresolvable hostname.
5. **Re-resolve idempotency is unverifiable until live.** The runner's behavior resolving an already-resolved annotation cannot be fixture-proven. The resolve doc states the expected classification (treat already-resolved as idempotent success pending verification) and marks it for live verification at C-ready.
6. **Frontmatter convention drift.** `model`/`output-type` choices are settled by the dev-* survey at execution start; guessing risks a C-fix round on a mechanical convention.

## Ordered Execution Structure

Run inside the managed issue worktree; consult artifacts stay in the primary checkout.

1. **W1 — `partner` integration command.** All five registration touches per `## Implementation Scope` §1. Verify: `bun test integrations/tests/lens.test.ts`, `bun run integrations:verify`.
2. **W2 — Skill scaffold and schemas** (may proceed in parallel with W1). SKILL.md (survey current `dev-*` frontmatter for `model`/`output-type` first), both schemas, strict handoff validation. Verify: `bun run skills:scan --json` immediately after scaffold.
3. **W3 — Deterministic scripts and halt-code library.** `connector-halt-codes.ts`, `review-state.ts`, `generate-gallery.ts`, `probe-mockup-host.ts`. W3 lands before W4 because the subroutine docs reference the scripts by path.
4. **W4 — The five subroutine documents.** Contracts verbatim from planning §§1-6 per `## Deliverables`. W1 must be landed first because doctor's document cites the `partner` command's output shape.
5. **W5 — Fixtures and verification.** Eight halt-path fixtures + `verify-connector-fixtures.ts`; canonical spawn-lane invocation with a fixture handoff; grep gate (no Lens API URL outside `integrations/lens/`); `bun run skills:scan --json`; `bun run hooks:typecheck`; `bun run hooks:verify`.
6. **W6 — Docs staging.** Reference-index rows and the `domain-routing.md` Development row, staged as merge-time items, verified not to disturb existing rows.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-06
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: All six workstreams verified against the plan contract in the worktree; every verification gate re-run green in this review pass (35 lens tests, `integrations:verify`, `skills:scan` 0 findings, `test:lens-connector` 21/21, grep gate, `hooks:typecheck`). No required fixes.

#### Fix Checklist

No required fixes. Review notes (non-blocking):

- Plan-copy drift: the worktree `implementation/plan.md` was a stale pre-implementation snapshot while the control-root copy carried the QA bookkeeping; reconciled during this review by syncing the control-root content into the worktree before writing this addendum. Root cause is `auto-commit-if-dirty` skipping issue-folder paths — expected behavior, noted for the merge pass.
- The plan `Status:` line still reads "awaiting operator approval to execute"; cosmetic staleness, superseded by the lifecycle state and this addendum.
- Live-verification deferrals stand as named in `## Rollout Notes`: re-resolve idempotency classification (resolve.md Step 3 states the expected classification), Mockups Worker 404 identity header, upload lane end-to-end (leaf 06).

## Regression Checklist

- [x] W1: all five `partner` registration touches present; `partner` absent from `writeCommands`; present in `credentialTolerantCommands`; test proves dispatch without `LENS_PROJECT_API_KEY_PROD`; `bun test integrations/tests/lens.test.ts` and `bun run integrations:verify` pass; existing lens tests unaffected. (QA re-ran both: 35 pass / 0 fail; `integrations: ok`.)
- [x] W2: `skills:scan` passes post-scaffold; handoff schema rejects missing `$schema`/`inputs`/`outputs.log_path`; no `deploy_action` residue. (QA re-ran scan: compliant=69 failures=0; rejection fixtures pass; residue grep clean.)
- [x] W3: gallery output deterministic across runs; probe classifies DNS/TLS/timeout distinctly; `review-state.ts` writes atomically and reports (never repairs) partial rounds; no script sequences subroutines. (QA re-ran fixture runner and read all four scripts.)
- [x] W4: each subroutine carries its halt codes and operator gates verbatim from planning; pull copy is byte-identical; publish upload step halts `UPLOAD_COMMAND_UNAVAILABLE`; resolve refuses without batch confirmation and continues-then-HALTs on partial failure. (QA read all five docs against `## Deliverables`.)
- [x] W5: all eight halt fixtures pass; spawn-lane fixture handoff dispatches correctly and an ordered `subroutines` array executes exactly in order; grep gate clean; `hooks:typecheck` + `hooks:verify` pass. (QA re-ran `test:lens-connector` 21/21, grep gate, and `hooks:typecheck`; `hooks:verify` accepted from the implementation run per review instruction, not re-run; spawn-lane dispatch verified via the handoff fixture + validation gates only — live dispatch was implementation-simulated.)
- [x] W6: reference-index and `domain-routing.md` diffs touch only added rows. (QA read both diffs; `context-loading-coverage.md` gained one auto-regenerated row.)
- [x] Preservation: no changes to `doctor.ts`, `project.ts`, `resolve.ts`, `pull.ts`, or any `ensure-*` command; no `shared.ts` signature changes; leaf 03's refine subroutine and `_applied-annotations.json` untouched; no secrets in any artifact or fixture. (QA verified via worktree diff/status and secret grep over fixtures/data.)

## Rollout Notes

- The `partner` command is additive and read-only; no migration or operator action required at merge.
- Live-verification deferrals carried to C-ready: re-resolve idempotency classification; whether the Mockups Worker's 404 carries an identifying header worth asserting in doctor (needs `tamdoma-lens` Worker source); upload lane end-to-end (owned by leaf 06).
- Docs rows (W6) are merge-time items per the series convention.

## Done Means

The skill folder and the `partner` command exist with all registrations, every subroutine carries its planning contracts and halt codes, the eight halt fixtures plus the spawn-lane fixture pass, the grep gate proves runner-only Lens access, and `integrations:verify`, `skills:scan`, `hooks:typecheck`, and `hooks:verify` all pass.

## Grounding Anchors

- `integrations/docs/integration-contract.md`
- `integrations/lens/config.yaml`
- `integrations/lens/index.ts`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/project.ts`, `integrations/lens/commands/ensure-mockup-host.ts`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`
- `package.json`

## Doc/Code Tensions

- Claude's independent position framed `dev-cf-workers-deploy/SKILL.md` as "the full template"; the skill-shape contract and scanner define the durable requirements, and the deploy file supplies shape/vocabulary only. Resolved in synthesis — no contract divergence on a live surface, a consultant-framing correction.
- Both consultants' registration lists were individually incomplete against `integrations/docs/integration-contract.md` (Claude missed the `config.yaml` declared-commands cross-check; Codex missed the `credentialTolerantCommands` lane doctor requires). The contract itself is consistent; the merged five-touch list resolves it.
- None otherwise observed during the implementation grounding pass.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Implementation synthesis — both independent positions and both rebuttals merged; five-touch `partner` registration (including `credentialTolerantCommands`), deploy-precedent-as-shape guardrail, scoped `review-state.ts`, grep gate retained, fixtures-first publish, byte-identical pull; six ordered workstreams W1-W6. No open fork.
- 2026-07-05: DEVIATION (implementation) — wired the fixture runner as `test:lens-connector` in `package.json` and appended it to `framework:verify`, matching the host convention for fixture runners (`test:mockup-refine` precedent); the plan named the runner but not the wiring. Not a hook-registered gate — the verification-gate deferral in `## Non-Goals` is untouched.
- 2026-07-05: DEVIATION (implementation) — the grep gate matches the Lens API host string `tamdoma-lens-api` rather than the full base URL; hits outside `integrations/lens/` are only `integrations/tests/lens.test.ts` mock fixtures carrying the API's `name` field value (`'tamdoma-lens-api'`), pre-existing and not a runner bypass. Accepted as clean.
- 2026-07-05: DEVIATION (implementation) — frontmatter convention survey (all 8 current `dev-*` skills): `model: opus` (6/8), `output-type: artifact` (7/8), `workspace: development`, allowed-tools without WebFetch (probe/identity fetches run through the skill's own Bun scripts). Adopted `model: opus`, `output-type: artifact`. `user-invocable: true` kept per the plan's cross-cutting contract even though current `dev-*` skills omit it.
- 2026-07-06: QA reviewer pass (agent) — verdict merge-ready with two LOW findings, both fixed: (1) publish Step 1's session-seed fallback via `.temp` `.latest.json` artifacts removed — publish now seeds from the same-invocation provision report (refreshing `mockup_host` via a fresh `partner` dispatch) and HALTs `LENS_RUNNER_COMMAND_FAILED` naming `connectors/provision` when no session source exists; provision Step 6 writes `session.json` whenever `deliverable_dir` is present; (2) the probe's deliberate connection-refused→`dns` classification (Bun-on-Windows NXDOMAIN folding) documented in the script. Post-fix: `test:lens-connector` 21/21, `skills:scan` clean. QA accepted `hooks:verify` and the spawn-lane dispatch simulation from the implementation run's evidence.
- 2026-07-05: Implementation executed in worktree `lens-connector-skill` — W1 five-touch `partner` command (35 lens tests pass, `integrations:verify` ok), W2-W4 skill scaffold + scripts + five subroutine docs (`skills:scan` clean: catalog/surjection/plural/singular/leaf-static all ok), W5 21/21 fixture cases pass incl. the eight halt paths, grep gate clean, `hooks:typecheck` + `hooks:verify` pass, spawn-lane dispatch simulated with the fixture handoff (exact ordered trio dispatch confirmed; invalid handoff halts `INVALID_HANDOFF`), W6 reference-index rows (7 skill rows + `partner.ts` row) and `domain-routing.md` Development row staged as added rows only.
- 2026-07-06: check-issue contract review (agent: Claude, LLM: Claude Fable 5) — clean, no findings. Changed-file inventory matches the deliverable list exactly (32 files, additive-only docs rows); all five W1 registration touches confirmed in the diff; W4 contracts spot-verified against planning §§1-6 (doctor two-tier liveness + DNS wait state, provision id-paste HALT/wait, publish upload composition point + identity round-trip + no-`.temp`-session-seed, pull byte-identical copy, resolve one-confirmation/N-dispatch continue-then-HALT); all three implementation deviations judged defensible against host conventions. Gates re-run this pass: 35/35 lens tests, `integrations:verify` ok, `skills:scan` 0 findings, `test:lens-connector` 21/21, grep gate clean (only pre-existing test-mock name strings), `hooks:typecheck` clean. Verdict: merge-ready, awaiting operator approval; phase held at C-ready (no transition). Worktree plan.md synced from the control-root copy to reconcile snapshot drift before this write.
