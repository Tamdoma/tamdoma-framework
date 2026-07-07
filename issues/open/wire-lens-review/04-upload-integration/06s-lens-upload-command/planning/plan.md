# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `04-upload-integration`
Issue root: `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/`

## User Intent Snapshot

Add the `upload` command to the integrations/lens runner: push a local folder of variant/gallery HTML to the project's `/<client_slug>/` mockup folder through the tamdoma-lens `/v1` upload route.

- Requested change: a guarded `bun run integration lens upload` command consuming the Lens-side upload route, plus live verification of leaf 04's publish lane over it.
- Outcome sought: the full publish path — provision, publish, review link — works end to end against production Lens with real uploaded files.
- Why this matters now: this is the last blocked segment of the wire-lens-review flow; everything else in the series is planned to complete without it.
- Constraints and exclusions: no R2 credentials in the framework `.env`; upload only via the `/v1` route; the route contract is authored in the tamdoma-lens repo (issue in progress on the operator's home machine, not yet pushed).
- Decision trigger: the Lens-side upload route reaches D-merge and is deployed to production.

Status: Blocked
Blocked by: tamdoma-lens upload route not yet merged/deployed (Lens-side issue exists locally on the operator's home machine and is not pushed).
Unblocks when: the Lens-side upload issue is finished, its route is deployed to production, and its contract is discoverable via `GET /v1/openapi.json`.

## Observed Symptom

No runner command can put mockup files into a project's `/<client_slug>/` folder. The Mockups Worker (`tamdoma-lens/workers/mockups`) serves partner mockup folders from R2, but no authenticated write route exists in the production `/v1` surface (verified against `tamdoma-lens/workers/api/src/v1Routes.ts` and the live `GET /v1/openapi.json` during the leaf 02 planning synthesis on 2026-07-05).

## Expected Behavior

`upload` pushes a local folder scoped to `/<client_slug>/`, guarded by `--confirmed-by-user true`, with a machine-readable artifact recording uploaded paths and byte counts. After it lands, leaf 04's publish subroutine is live-verified over it (first-round variants + gallery, loop-round canon republish) with no stale residue from prior rounds.

## Scope Of The Leaf

- `integrations/lens/commands/upload.ts` (new command module).
- `integrations/lens/config.yaml` and `integrations/lens/index.ts` registration (`writeCommands`; credential classification decided by the landed route's auth).
- `integrations/lens/README.md`: upload command row, its scope, and correction of the stale "R2 write tokens are issued outside Lens" statement.
- `integrations/tests/lens.test.ts` extensions.
- Live verification of the leaf 04 publish lane over the real route.

## Non-Goals

- No Lens-side implementation — the route, its auth, and its replacement semantics are tamdoma-lens work.
- No R2 credential handling of any kind.
- No changes to the four ensure commands shipped by leaf 02.
- No client-side diffing or deletion logic to compensate for missing route semantics.

## Deliverables

- The `upload` command module, registered and guarded.
- README and test updates.
- A recorded live end-to-end publish verification (leaf 04 publish → files served by the Mockups Worker → review link opens over them).

## Inputs Reviewed

- Leaf 02 planning synthesis (`01-foundations/02p-lens-runner-commands/planning/plan.md`) — the upload decisions inherited here were settled there on verified evidence.
- Sibling repo `tamdoma-lens` current `main` and the live production openapi (fetched 2026-07-05): no upload route exists yet.

## Findings

- Inherited from the leaf 02 synthesis: the cross-repo requirement that the Lens route must prevent stale files under `/<client_slug>/` (folder replacement or manifest-based deletion) — republished canons must not serve leftover HTML from earlier rounds. This requirement must be carried into the Lens-side issue before it merges.
- If the route nevertheless lands additive-only, an additive `upload` may ship but does not satisfy this leaf's acceptance without an explicit operator-approved scope reduction (operator ruling recorded in this brief).
- The command follows the leaf 02 conventions: single flat command token, write-guarded, unscoped artifact (`upload.latest.json` under `.temp/integrations/lens/`, project subdirectory once the id is known), error envelopes with full request context, boundary translation for response shapes.
- Auth classification is decided by the landed contract: if the route accepts the project key, use the runner-managed exchange; if it requires partner auth, make the command command-local partner-key like the ensures.

## Recommended Direction

Implement `upload` as a thin adapter over the recorded route contract only — enumerate local files, submit per the contract, record results. Pin the contract from `GET /v1/openapi.json` into the implementation plan before writing any code.

## Decision Framing

Settled by the leaf 02 planning synthesis (not re-opened): command name `upload`; write-guard parity; unscoped artifacts; stale-file-prevention as the acceptance bar; operator-ruling escape hatch for additive-only. Open here: request shape (per-file vs manifest vs archive), auth classification, and idempotency/partial-failure semantics — all answered by the landed route contract at pre-work time.

## Detailed Checklist

- [ ] Pre-work gates
  - [ ] Confirm the Lens-side upload issue reached D-merge and the route is deployed; pin path, method, auth, body shape, replacement semantics, and error codes from `GET /v1/openapi.json` into the implementation plan.
  - [ ] Confirm the stale-file-prevention requirement is satisfied by the landed contract; if additive-only, halt for an explicit operator scope ruling before implementation.
- [ ] Command
  - [ ] `upload` module: enumerate the local folder, submit per contract, scope to `/<client_slug>/`; artifact records uploaded paths and byte counts.
  - [ ] Register in `config.yaml` + `index.ts` (`writeCommands`; credential classification per landed auth).
  - [ ] Error envelopes carry request params, response body, status; no plaintext credentials anywhere.
- [ ] Docs and tests
  - [ ] README: command row, scope, credential set; correct the "R2 write tokens issued outside Lens" statement.
  - [ ] Extend `integrations/tests/lens.test.ts`: registration, guard refusal, artifact shape, error surfacing.
- [ ] Verification
  - [ ] Live smoke: upload a fixture folder; files served by the Mockups Worker; no stale residue after a republish.
  - [ ] Live-verify leaf 04's publish subroutine end to end (variants + gallery first round, canon republish loop round, review link opens over the gallery).
  - [ ] Existing commands byte-stable.

## Acceptance Criteria

1. `upload` pushes a fixture folder and the files are served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`.
2. A republish leaves no stale files from the prior round visible (or an explicit operator-approved scope reduction is recorded in this brief).
3. Write refused without `--confirmed-by-user true`; artifact records uploaded paths and byte counts.
4. Leaf 04's publish lane is live-verified over the real route.
5. README documents the command; test extensions pass.

## Constraints And Exclusions

No R2 credentials in the framework `.env`; uploads only via the `/v1` route; plaintext credentials never land in artifacts or logs; prod-only single profile; boundary translation owns field-shape mapping.

## Done Means

A partner's mockup folder can be published and republished entirely through `bun run integration lens upload`, and the full wire-lens-review publish path is live-verified end to end.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`
- `integrations/_runner.ts`
- `integrations/lens/index.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/shared.ts`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`
- Sibling repo: `tamdoma-lens/workers/api/src/handlers/mockups.ts`, `tamdoma-lens/docs/api.md`, `tamdoma-lens/docs/operations.md`, `tamdoma-lens/workers/mockups/src/index.ts`
- Sibling repo: `tamdoma-lens/workers/api/src/v1Routes.ts`, `tamdoma-lens/workers/mockups`, `tamdoma-lens/docs/architecture.md`
- Live production contract: `GET /v1/schema` → `GET /v1/openapi.json`

## Doc/Code Tensions

- The parent seed cites companion seed `tamdoma-lens/issues/open/add-mockup-upload.md`; no such issue exists in the pushed Lens repo — the operator holds it locally on another machine. The stale-file-prevention requirement from the leaf 02 synthesis must be carried into that issue before it merges.
- 2026-07-07 Codex planning grounding: production `GET /v1/openapi.json` now exposes `GET`, `POST`, and `DELETE /v1/projects/{projectId}/mockups`, diverging from the 2026-07-05 route-absent blocker. The landed contract provides list, multipart publish, and per-path delete rather than a single bulk folder-replacement route; planning synthesis must resolve stale-file acceptance against that live contract.
- No upload route exists in `tamdoma-lens/workers/api/src/v1Routes.ts` or the production openapi as of 2026-07-05; every contract detail in this brief marked "per landed contract" is deliberately unpinned until then.

## Addendum Log

- 2026-07-07: Codex independent planning pass captured that the production Lens OpenAPI now exposes the mockups route family; no decision/status rewrite was made in this addendum.

- 2026-07-05: Leaf created by operator-directed series restructure — the `upload` command was split out of leaf 02 (`lens-runner-commands`) into this trailing sequential leaf so the rest of the series can proceed while the Lens-side upload route issue is finished on the operator's home machine.
