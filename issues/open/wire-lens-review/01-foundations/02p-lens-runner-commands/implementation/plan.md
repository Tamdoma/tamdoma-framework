# Implementation Plan

Status: Approved for execution (I-ready).

## Inherited Intent Snapshot

- Requested change: four new `bun run integration lens <command>` provisioning surfaces — `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `ensure-review-link` — against the live `/v1` API.
- Execution outcome sought: the Lens runner can take a partner from "project doesn't exist" to "client-ready review link" entirely through guarded, idempotent commands, so leaf 04's `dev-lens-connector` skill can drive provisioning without raw API calls.
- Why this implementation matters now: leaves 04 and 05 compose these commands; nothing downstream can be planned against a surface that does not exist.
- Constraints and exclusions: no R2 credentials in the framework `.env`; upload is leaf 06's; plaintext credentials never land in artifacts, logs, JSON results, or error text (one-time terminal reveals are the sanctioned exception); every write requires `--confirmed-by-user true`; prod-only single profile; no generic runner changes.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Each command is a ~30-line adapter on the shipped partner-key seam.
- Execution trigger: this synthesis approved by the operator and the leaf advanced to I-ready.

## Implementation Scope

- `integrations/lens/shared.ts`: additive boundary parsers and two narrow helpers; no changes to existing exports.
- `integrations/lens/commands/`: four new sibling modules following the `mint-key.ts` command-local partner-exchange pattern.
- `integrations/lens/index.ts` + `integrations/lens/config.yaml`: registration only.
- `integrations/lens/README.md`: command table, per-command requested scopes, credential sets, reveal behavior.
- `integrations/tests/lens.test.ts`: extended coverage.
- Artifacts under `.temp/integrations/lens/` (unscoped base dir; command-created `<project-id>/` subdirectory once the id is known).

## Non-Goals

- No composite provisioning command, runner subcommand grammar, declarative per-command scope model, or new classification lists.
- No `.env` reads/writes by `ensure-project`; no env mutation anywhere.
- No changes to the six existing commands beyond documentation adjacency; their behavior stays byte-stable.
- No upload behavior (leaf 06) and no Lens-side changes.
- No `--project-id` flag on any command — `LENS_PROJECT_ID_PROD` via `getLensProjectId` is the single project-id authority for post-bootstrap commands.
- No `--client-slug` flag — Lens derives `client_slug` server-side from `name`; the create body is `{ name }` only.
- No `--host`/`--mode` flags on `ensure-domain` — the partner `mockup_host` is the only domain this flow registers; `mode` is fixed to `exact`.
- No overwrite lane on `ensure-mockup-host` — see Decision item 3.

## Deliverables

1. Four command modules under `integrations/lens/commands/`: `ensure-project.ts`, `ensure-domain.ts`, `ensure-mockup-host.ts`, `ensure-review-link.ts`.
2. `shared.ts` additions: provisioning response interfaces + parsers; a typed status-aware Lens HTTP error; a `writeLensCommandArtifact` helper.
3. Registration in `index.ts` (`commands` map, `writeCommands`, `credentialTolerantCommands`) and `config.yaml` (`commands:`); `artifactScopedCommands` untouched.
4. README documentation and extended `integrations/tests/lens.test.ts` coverage.
5. Live smoke evidence for all four commands against production Lens.

## Decision (Judge Synthesis)

Both implementation consultants converged on the execution shape: four sibling modules on the shipped seam (`exchangeLensPartnerSession`, `lensRequestJson`, `printLensKeyReveal` — `integrations/lens/shared.ts`), registration in `writeCommands` + `credentialTolerantCommands` with `artifactScopedCommands` untouched (bootstrap-ordering collision with `LENS_PROJECT_ID_PROD` — `integrations/_runner.ts`), command-local partner exchange with per-command minimal scopes, typed boundary parsers, a command-owned artifact helper, `DOMAIN_EXISTS`-code-checked idempotence, normalized-`startUrl` reuse, mint-key-style one-time reveal with plaintext-free JSON, and the openapi re-fetch pre-work gate. The rebuttal round left four forks; all resolve on evidence and explicit concessions:

1. **`ensure-domain` host sourcing — merged (Claude's sourcing, Codex's minimalism).** The command reads `GET /v1/partner` itself and registers `mockup_host` with `mode: exact`, failing with a prerequisite message naming `ensure-mockup-host` when the host is null — the approved plan defines the command as "ensure the partner `mockup_host` is registered as a project domain," so the partner record is the host's source, not a caller flag (Codex partially accepted this in rebuttal). Codex's minimalism wins on flags: no `--host`/`--mode` overrides — no current flow registers non-mockup domains, and Claude offered dropping them as an available simplification. **Recorded scope deviation from the planning brief:** `ensure-domain`'s exchange is `partner.read, domains.read, domains.write` (the partner-key ceiling covers it — `tamdoma-lens/workers/api/src/scopes.ts`).
2. **Project-id source — Claude.** No `--project-id` flag. `ensure-domain` and `ensure-review-link` resolve the id exclusively via `getLensProjectId` reading `LENS_PROJECT_ID_PROD`, exactly like `mint-key`; the bootstrap case is handled by ordering (`ensure-project` prints the id for the paste-into-`.env` lane). Codex's rebuttal did not defend its flag; single authority avoids a second resolution path every caller and test must reason about.
3. **`ensure-mockup-host` overwrite — Codex.** No `--force` flag. The command PATCHes only when the current value is null; when a value exists it reports it and exits non-mutating with a loud message stating the current value. This satisfies both the checklist's "only when absent" and AC 3's "never overwrites without explicit intent." **The correction lane is chosen, not accidental:** a wrong or migrated `mockup_host` is corrected directly in the Lens UI or via a direct authorized `PATCH /v1/partner` outside the runner; if that recurs, an explicit overwrite lane is a named future scope expansion, not a flag smuggled into this leaf.
4. **Error helper shape — Codex (subsuming Claude's wrapper, which Claude pre-adopted).** One typed status-aware Lens HTTP error in `shared.ts` carrying status, API error code, message, route, method, and the non-secret request body — replacing the plain `Error` from `describeHttpError` for provisioning writes. `ensure-domain` catches it narrowly (`status === 409 && code === "DOMAIN_EXISTS"` → idempotent success); every other error propagates with full context, which also delivers the planned `START_URL_NOT_ALLOWED` diagnostics. No "allowed-error → success" request variant.
5. **No dormant `--client-slug` flag — Codex.** Create sends `{ name }`; if the implementation-time openapi re-confirmation shows drift, update this plan before coding rather than shipping a flag for a contract that does not exist.
6. **Sequencing — resolved by this pass.** Codex's "migrate `implementation/plan.md` first" is satisfied by this synthesis; the lifecycle gates I-ready on it.

## Ordered Execution Structure

1. **Pre-work gate**: fetch `GET /v1/schema` → `GET /v1/openapi.json` from production; pin request/response shapes and error codes for project list/create, domains, partner read/patch, and review-links; reconcile any drift into this plan before writing code.
2. **`shared.ts` additions** (additive only; existing exports untouched):
   - Provisioning response interfaces + parsers: `client_slug`-bearing project shape (the existing `parseLensProject` read surface lacks `client_slug`/`partner_id`), project-create response (project + `apiKey` reveal object `{ oneTimeApiKey, keyPrefix, keyLast4, createdAt }` — shaped differently from `LensApiKeyReveal`, so `parseLensApiKeyReveal` is not reused), domain, partner record, review-link.
   - Typed status-aware Lens HTTP error (status, code, message, route, method, non-secret request body) used by the provisioning request path.
   - `writeLensCommandArtifact(artifactDir, command, payload)` writing `<command>.latest.json`, creating and using a `<project-id>/` subdirectory once the payload carries a known project id.
3. **`commands/ensure-project.ts`**: exchange for `projects.read, projects.write`; `GET /v1/projects`, match by `--name` (required flag) or returned `client_slug`; no-op report when found; `POST /v1/projects { name }` when absent; on create, print `printLensKeyReveal(oneTimeApiKey, ...)` plus one plain line instructing the paste of the project id as `LENS_PROJECT_ID_PROD`; result and artifact carry `{ ok, action, created, projectId, clientSlug, keyPrefix, keyLast4 }` — masked metadata only. Never calls `getLensProjectId` as a precondition; never reads or writes `.env`.
4. **`commands/ensure-domain.ts`**: exchange for `partner.read, domains.read, domains.write`; project id via `getLensProjectId`; `GET /v1/partner` for `mockup_host` (prerequisite failure naming `ensure-mockup-host` when null); `POST /v1/projects/:id/domains { host, mode: "exact" }`; catch only the typed 409 `DOMAIN_EXISTS` error as idempotent success; artifact records domain id/host/mode.
5. **`commands/ensure-mockup-host.ts`**: exchange for `partner.read, partner.write`; `--host` required flag; `GET /v1/partner`; PATCH `{ mockup_host }` only when the current value is null; when set, report the current value and exit without mutating; artifact records the partner's `mockup_host`.
6. **`commands/ensure-review-link.ts`**: exchange for `review-links.read, review-links.write`; project id via `getLensProjectId`; `--start-url` required, `--label` optional; `GET /v1/projects/:id/review-links`, reuse an active link whose normalized `startUrl` matches, else `POST` create; `START_URL_NOT_ALLOWED` propagates through the typed error naming the prerequisite commands; artifact records shareable URL + `startUrl`.
7. **Registration**: four imports and `commands` map entries in `index.ts`; append all four to `writeCommands` and `credentialTolerantCommands`; `artifactScopedCommands` unchanged; four `commands:` entries in `config.yaml`.
8. **README**: command table rows, per-command requested scopes (including the recorded `partner.read` deviation on `ensure-domain`), credential sets (partner key for all four), one-time reveal behavior, the paste-into-`.env` lane, and the mockup-host correction lane (Lens UI / direct PATCH).
9. **Tests** (`integrations/tests/lens.test.ts`): see Regression Checklist.
10. **Verification**: `bun run hooks:typecheck`, `bun run hooks:verify`, then live smoke (Rollout Notes).

## Risks

1. **Live-contract drift.** The runner couples directly to `/v1` shapes; the pre-work openapi gate is mandatory before code and again before smoke.
2. **`ensure-project` secret handling.** The create path returns a genuine plaintext one-time key; it must appear in terminal output only — never in result JSON, artifact JSON, README examples, thrown errors, or test snapshots. Tests assert both directions.
3. **Parser drift into existing commands.** Extending `LensProjectResponse` in place would ripple into `project`/`pull`; the new provisioning shapes are parallel additive interfaces, and byte-stability of the six existing commands is asserted in tests.
4. **Faked idempotence.** `ensure-domain` accepts only code-checked `DOMAIN_EXISTS` 409s; `ensure-review-link` compares normalized `startUrl`, not "any active link"; `ensure-project` matches concrete fields and reports the chosen id.
5. **Command ordering.** `ensure-review-link` (and `ensure-domain`) fail before `ensure-mockup-host`/`ensure-project` have run; not a defect — typed errors name the prerequisite command; leaf 04 owns ordering.
6. **Live smoke creates real prod state.** `ensure-project` creates a real project in the production tenancy; smoke uses one operator-confirmed project that becomes the real buildout project or is archived manually afterward.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-05
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code CLI session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Deliverables 1-4 fully comply with the execution contract — the branch change set is exactly the nine plan-scoped files, all recorded decision items and deviations match the code, 32/32 tests pass, and `hooks:typecheck` plus `hooks:verify` were re-run green during this review. Re-check 2026-07-05: Deliverable 5 live smoke completed with operator confirmation and recorded in `implementation/evidence/live-smoke.md`; the mockup-host absent→set lane could not be exercised live (partner value pre-existed) and stays unit-test-covered; a swapped-env incident exposed the project key in error text — `rotate-key` recommended before buildout.

#### Fix Checklist
- [x] Deliverable 5 / Done Means: produce live smoke evidence per Rollout Notes (each write with one operator `--confirmed-by-user true`) and record non-secret evidence in this issue, then re-check.
  - [x] `ensure-project --name <name>` — create once (key revealed once, project id pasted into root `.env`), then run twice more asserting no-op.
  - [x] `ensure-mockup-host --host <host>` — absent → set; second run → non-mutating report. (Live: value pre-existed, so both runs exercised the never-overwrite guard; set lane covered by unit tests — see evidence note.)
  - [x] `ensure-domain` — run twice; second run must succeed via `DOMAIN_EXISTS`.
  - [x] `ensure-review-link --start-url <url>` — run twice; second run must reuse the active link.

Report-only observations (no fix required): the test file's `createContext` fixture `config.commands` still lists six commands — stale but inert, nothing reads it; `LensReviewLink` is interface-only with no parser because the wire shape is already camelCase; `ensure-domain`'s 409-recovery domain-list call slightly exceeds the plan's literal step wording but is required by "artifact records domain id/host/mode" and is covered by its `domains.read` scope (already recorded in Addendum Log).

### Review - Codex

- Last review date: 2026-07-05
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5-based session)
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The code, docs, registration, and local tests satisfy the command contract, but production smoke evidence remains absent while the plan still makes it a deliverable and Done Means requirement.

#### Fix Checklist
- [x] Production smoke evidence is missing for Deliverable 5 / Done Means.
  - [x] Run the Rollout Notes smoke sequence against production Lens with operator confirmation for each write, or record the already-run evidence if it exists.
  - [x] Persist non-secret evidence in this plan or linked artifacts: command names, date, project/domain/review-link identifiers, artifact paths, and confirmation that no one-time plaintext key was persisted.

## Regression Checklist

- [x] Registration: all four commands resolve by exact name; unknown names still fail.
- [x] Write guards: each of the four refuses without `--confirmed-by-user true` (parity with `resolve`).
- [x] Credential tolerance: each performs command-local partner exchange with exactly its Decision-recorded scopes; missing-credential behavior stays graceful per doctor conventions.
- [x] Idempotent no-op paths: existing project → no-op with identical ids and no key material; existing domain → `DOMAIN_EXISTS` success; set `mockup_host` → non-mutating report; matching active review link → reuse.
- [x] Reveal discipline: one-time key present in captured stdout, absent from result JSON, artifact JSON, and error text.
- [x] Artifact shapes: `<command>.latest.json` unscoped pre-id, under `<project-id>/` post-id; no collision with `annotations.latest.{json,md}`.
- [x] Existing six commands byte-stable; existing `shared.ts` exports unchanged.
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` green.
- [x] Secret-env verifier only if any env declaration lane moves (none expected).

## Rollout Notes

Live smoke against production Lens, each write with one operator confirmation:

1. `ensure-project` — create once (key revealed once, id pasted to `.env`), then run twice more asserting no-op.
2. `ensure-mockup-host` — absent → set; set → non-mutating report.
3. `ensure-domain` — run twice; second run must succeed via `DOMAIN_EXISTS`.
4. `ensure-review-link` — run twice; second run must reuse; confirm the shareable URL's `startUrl` is accepted (inside `/<client_slug>/`).

No rollback machinery: commands are additive registrations; reverting the change removes the commands without touching existing surfaces.

## Done Means

All four provisioning commands run against production Lens idempotently and guarded, the one-time create key reveals exactly once to the terminal and never persists, tests and hooks verification pass, and the README documents the commands, scopes (including the `ensure-domain` `partner.read` deviation), and the mockup-host correction lane.

## Grounding Anchors

- `integrations/_runner.ts`
- `integrations/lens/shared.ts`
- `integrations/lens/index.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/commands/mint-key.ts`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`
- `integrations/_internal/errors.ts`
- Sibling repo (current `main`): `tamdoma-lens/workers/api/src/v1Routes.ts`, `tamdoma-lens/workers/api/src/scopes.ts`, `tamdoma-lens/workers/api/src/handlers/{projects,domains,reviewLinks,partnerSelf}.ts`
- Live production contract: `GET /v1/schema` → `GET /v1/openapi.json` (re-fetched at the pre-work gate)

## Doc/Code Tensions

- Recorded deviation from the planning brief: `ensure-domain`'s exchange adds `partner.read` beyond the approved `domains.read, domains.write` pair, because the command sources the host from the partner record per the brief's own Expected Behavior 2; the partner-key ceiling covers it (`tamdoma-lens/workers/api/src/scopes.ts`).
- The planning AC 3 wording "never overwrites without explicit intent" could imply an explicit-intent overwrite lane; this plan resolves it as no overwrite lane in this leaf, with correction happening directly in Lens (UI or authorized PATCH) — chosen, not accidental.
- The create response's `apiKey` object differs in shape from `LensApiKeyReveal` (no `hasActiveKey`); a separate parser is added rather than reusing `parseLensApiKeyReveal` (`integrations/lens/shared.ts`).
- `lensRequestJson` throws a plain `Error` from `describeHttpError` (`integrations/lens/shared.ts:254`), insufficient for code-checked idempotence and `START_URL_NOT_ALLOWED` diagnostics; the typed status-aware error is the recorded gap-filler.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Implementation synthesis written from both independent implementation positions and both rebuttal addendums against the approved planning synthesis; four forks resolved (ensure-domain host sourcing merged with a recorded `partner.read` scope deviation; env-only project id; no mockup-host overwrite lane; typed status-aware error), Codex's error-context helper and no-dormant-flag positions adopted, Claude's single-id-authority and command-owned host sourcing adopted; no user choice outstanding.
- 2026-07-05: Implementation complete with QA pass; pre-work openapi gate re-confirmed the pinned `/v1` shapes with no drift. Two recorded implementation notes: `export` was added to the existing `getProjectIdEnvName` in `shared.ts` so `ensure-project` prints the paste-into-`.env` line without a duplicate env-name resolver, and `ensure-domain`'s 409 `DOMAIN_EXISTS` path additionally lists domains to recover the existing domain id for the artifact (covered by its `domains.read` scope). Live smoke (Deliverable 5 / Rollout Notes) remains for the operator by design — every production write requires one operator confirmation.
- 2026-07-05: Review by Codex (Checker LLM: Codex (GPT-5-based session)) found local implementation and tests clean, but kept the issue in repair because production smoke evidence is still missing from the active artifact trail.
- 2026-07-05: Review by Claude (Checker LLM: Claude Fable 5, claude-fable-5) confirmed Deliverables 1-4 contract-compliant with exactly the nine plan-scoped files changed, re-ran tests (32/32), `hooks:typecheck`, and `hooks:verify` green, and reconciled the stale worktree plan.md snapshot from the control-root copy before reviewing; composed with Codex's open item, the issue moves C-ready -> C-fix on the missing Deliverable 5 live smoke evidence.
- 2026-07-05: Re-check by Claude (Checker LLM: Claude Fable 5, claude-fable-5) after the operator-confirmed live smoke: all four Rollout Notes legs verified against production Lens (project d7e54204 create-then-no-op x2, mockup-host never-overwrite guard x2 with the set lane pre-satisfied, domain register-then-DOMAIN_EXISTS, review-link create-then-reuse), non-secret evidence persisted in `implementation/evidence/live-smoke.md`, both reviewer fix checklists verified-and-checked; one incident recorded (swapped `.env` values echoed the project key into one error message; `rotate-key` recommended) and the temporary worktree `.env` copy flagged for deletion before merge. Composed result merge-ready; issue moves C-fix -> C-ready.
