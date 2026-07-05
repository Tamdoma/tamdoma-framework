# Position

The approved planning synthesis leaves almost nothing architecturally open: four verb-first commands (`ensure-project`, `ensure-domain`, `ensure-mockup-host`, `ensure-review-link`), all in `writeCommands` and `credentialTolerantCommands`, command-local partner exchange with per-command minimal scopes, unscoped artifacts, Lens-owned `client_slug`, reveal convention for the create-path one-time project key. The implementation question is purely mechanical: how each ~30-line module maps onto the shipped seam. The seam is fully sufficient — `exchangeLensPartnerSession(ctx, scopes)` handles auth, `lensRequestJson` already supports method + JSON body for the POST/PATCH calls, `printLensKeyReveal(key, envVar)` handles the create-path reveal, and the runner hands every unscoped command `artifactDir` at the integration base path (`integrations/lens/shared.ts`, `integrations/_runner.ts`). No new helper stack is needed.

Two boundary gaps do need small additions in `shared.ts`: the existing `LensProjectResponse`/`parseLensProject` pair covers only the read surface (`id`, `name`, `primary_host`, `open_count`) and lacks `client_slug`/`partner_id`/`mockup_host`, and the create response's `apiKey` object (`oneTimeApiKey`, `keyPrefix`, `keyLast4`, `createdAt`) is shaped differently from `LensApiKeyReveal` (no `hasActiveKey`), so `parseLensApiKeyReveal` cannot be reused as-is (`integrations/lens/shared.ts`). New parsers, same boundary-translation convention.

# Recommended Direction

**Input flags (the one surface planning left implicit).** Commands receive parsed `--flags` via ctx args, same as `resolve`'s `--confirmed-by-user` (`integrations/_runner.ts`):

- `ensure-project --name <project name>`: lookup key and create payload. Optional `--client-slug` only if the openapi re-confirmation shows create accepts it (today it does not — omit the flag).
- `ensure-domain`: no required flag. Read `GET /v1/partner` for `mockup_host` (scope `partner.read` added to its exchange) and register that host with `mode: exact`; fail with a clear error naming `ensure-mockup-host` when `mockup_host` is null. Optional `--host`/`--mode` overrides for non-mockup domains.
- `ensure-mockup-host --host <host>`: required flag; refuse to overwrite a non-null existing value unless `--force true` is also passed (matching the planning AC "never overwrites without explicit intent").
- `ensure-review-link --start-url <url>` with optional `--label`: leaf 04 computes the gallery URL; this command matches/reuses by normalized `startUrl`, else creates.

**Project id resolution.** `ensure-project` never reads `LENS_PROJECT_ID_PROD`; it resolves by listing (`GET /v1/projects`, match on `--name` or returned `client_slug`). The other three run after the operator pastes the id and reuse `getLensProjectId` exactly like `mint-key` (`integrations/lens/commands/mint-key.ts`) — one id authority in `.env`, no parallel discovery path.

**`ensure-project` create path.** `POST /v1/projects { name }` → print `printLensKeyReveal(apiKey.oneTimeApiKey, ctx.apiKeyEnv!)` plus one plain line instructing the paste of the project id as `LENS_PROJECT_ID_PROD`; result JSON carries `{ ok, action, created, projectId, clientSlug, keyPrefix, keyLast4 }` — masked key metadata only, never the plaintext.

**Module order.** (1) `shared.ts` additions: provisioning response interfaces + parsers (`client_slug`-bearing project shape, create reveal, domain, partner, review-link) and a small `writeLensCommandArtifact(artifactDir, command, payload)` helper writing `<command>.latest.json`; (2) the four command modules; (3) registration in `index.ts` (`commands` map, `writeCommands`, `credentialTolerantCommands`) and `config.yaml` `commands:`; (4) README; (5) tests; (6) `bun run hooks:typecheck` + `bun run hooks:verify`; (7) live smoke.

**Scopes per exchange** (from the approved plan, plus `partner.read` for `ensure-domain`'s host read): `ensure-project` → `projects.read, projects.write`; `ensure-domain` → `partner.read, domains.read, domains.write`; `ensure-mockup-host` → `partner.read, partner.write`; `ensure-review-link` → `review-links.read, review-links.write`.

**Idempotency mapping.** `ensure-domain` catches only the `409 DOMAIN_EXISTS` error signature and converts it to success; `lensRequestJson` throws on non-ok, so either a `try` scoped to that one call inspecting the described error, or a variant request helper returning status — prefer the narrowest change: a `lensRequestJsonAllowing(status, code)` wrapper in `shared.ts` rather than broad catch blocks in command modules.

# Risks

1. **Existing read-surface parsers drift.** Extending `LensProjectResponse` in place would ripple into `project`/`pull`; adding a parallel provisioning-shape interface avoids regression but must not duplicate field mapping. Mitigation: a superset response interface consumed only by the new parsers; existing exports untouched; byte-stability of the six existing commands asserted in tests (`integrations/lens/shared.ts`).
2. **`ensure-domain`'s partner read couples two resources.** Reading `GET /v1/partner` inside `ensure-domain` makes it depend on partner state. Accepted deliberately: the planning brief defines the command as "ensure the partner `mockup_host` is registered as a project domain," so the coupling is the requirement; the `--host` override keeps the general case open.
3. **`START_URL_NOT_ALLOWED` ordering.** `ensure-review-link` fails if run before `ensure-domain`/`ensure-mockup-host`. Not a defect — surface the Lens error with full context and name the prerequisite commands in the message; leaf 04 owns ordering.
4. **Reveal-path test coverage.** The one-time key must appear in terminal output and never in the result object or artifact; a test must assert both directions (present in stdout capture, absent from JSON), mirroring however `integrations/tests/lens.test.ts` covers `mint-key` today.
5. **Live smoke against prod creates real state.** `ensure-project` live verification creates a real project in the production tenancy. Mitigation: one fixture-named project, exercised once with operator confirmation, then archived via `PATCH { archived: true }` manually or left as the operator's real buildout project if timing allows.

# Simpler Alternative

Skip the `shared.ts` artifact helper and let each command inline its `fs.writeFile`. Rejected: four identical write blocks is exactly the duplication `writeLensArtifacts` already avoids for pull; a 10-line shared helper is the smaller net change. A genuinely available simplification: `ensure-domain` without the `--host`/`--mode` overrides (mockup-host lane only) — acceptable if the consult prefers minimalism, since no current flow registers non-mockup domains through the runner.

# Checklist

- [ ] Pre-work: re-confirm production openapi (`GET /v1/schema` → `/v1/openapi.json`); pin create/list/patch/domains/partner/review-link request/response shapes and error codes into this plan's execution section.
- [ ] `shared.ts`: provisioning response interfaces + parsers; `lensRequestJsonAllowing` (or equivalent narrow 409 handling); `writeLensCommandArtifact`; no changes to existing exports.
- [ ] `commands/ensure-project.ts`: list→match→create; reveal via `printLensKeyReveal`; paste instructions for key + project id; artifact `ensure-project.latest.json` with id + `client_slug`.
- [ ] `commands/ensure-domain.ts`: partner `mockup_host` read; `POST` domain `mode: exact`; `DOMAIN_EXISTS` → idempotent success; artifact records domain id/host/mode.
- [ ] `commands/ensure-mockup-host.ts`: read-then-guarded-PATCH; `--host` required; refuse overwrite without `--force true`; artifact records host.
- [ ] `commands/ensure-review-link.ts`: list→match by `startUrl`→reuse, else create; artifact records shareable URL + `startUrl`.
- [ ] `index.ts`: four imports; `commands` map entries; append to `writeCommands` and `credentialTolerantCommands`; `config.yaml`: four `commands:` entries.
- [ ] README: command table rows, per-command requested scopes, credential-set notes (partner key required for all four).
- [ ] Tests in `integrations/tests/lens.test.ts`: registration/exact-match; guard refusal without `--confirmed-by-user true`; partner-exchange scope assertions; idempotent no-op paths; reveal in stdout but never in result/artifact; artifact shapes; existing-command byte-stability.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green.
- [ ] Live smoke: `ensure-project` (create once, no-op twice), `ensure-domain` twice, `ensure-mockup-host` (absent→set, set→refuse), `ensure-review-link` twice — each write with one operator confirmation.

## Rebuttal Addendum

Codex's independent position and mine agree on nearly all of the execution shape: four sibling modules on the shipped seam, registration in `commands`/`writeCommands`/`credentialTolerantCommands` with `artifactScopedCommands` untouched, command-local partner exchange per approved scopes, typed boundary parsers in `shared.ts`, a small command-owned artifact helper instead of runner scoping changes, `DOMAIN_EXISTS`-code-checked idempotence, normalized-`startUrl` reuse, mint-key-style one-time reveal with plaintext-free JSON, and the openapi re-fetch pre-work gate. The rebuttal targets the four places we genuinely differ.

1. **`ensure-domain` host sourcing: Codex's explicit `{ host, mode }` flags push the command's defining behavior up to the skill layer.** The approved plan defines the command as "ensure the partner `mockup_host` is registered as a project domain" — the host's default source is the partner record, not a caller-supplied flag (`issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md` Expected Behavior 2). Codex's flag-only shape would force leaf 04's provision subroutine to read the partner record itself and thread the host through, recreating in the skill what the command was defined to own. My position reads `GET /v1/partner` inside the command (with `--host`/`--mode` as overrides), which honestly costs one deviation the synthesis must record: `partner.read` joins `ensure-domain`'s exchange beyond the approved `domains.read, domains.write` pair (`tamdoma-lens/workers/api/src/scopes.ts` confirms the partner ceiling covers it). One extra read scope inside the command is a smaller contract change than relocating the command's core behavior into leaf 04.

2. **Project-id source: Codex's "explicit flag or an already-known env value" creates the dual-path resolution planning already rejected.** The shipped precedent is a single id authority — `getLensProjectId` reading `LENS_PROJECT_ID_PROD`, exactly as `mint-key` consumes it (`integrations/lens/commands/mint-key.ts`, `integrations/lens/shared.ts`). A `--project-id` flag is a second source that every test and every caller must now reason about, and nothing in the approved plan asks for it — the bootstrap case is handled by ordering (`ensure-project` prints the id for the paste-into-`.env` lane; the other three run after). Env-only for `ensure-domain`, `ensure-mockup-host` semantics aside, and `ensure-review-link`; no flag.

3. **`ensure-mockup-host` overwrite semantics: Codex's report-without-overwriting is the letter of the checklist; my `--force true` lane is the letter of the acceptance criterion.** The approved checklist says PATCH "only when absent," while AC 3 says "never overwrites an existing value without explicit intent" — wording that implies an explicit-intent lane exists (`planning/plan.md` Detailed Checklist vs Acceptance Criteria 3). Codex's shape means a wrong or migrated host can only be corrected outside the runner entirely; the `--force true` flag is a two-line addition that satisfies AC 3's wording without weakening the default refusal. If the synthesis prefers strict minimalism, Codex's no-overwrite shape is acceptable — but then the plan must state where an existing value gets corrected (Lens UI or a follow-up), so the gap is chosen, not accidental.

4. **Sequencing framing: migrating `implementation/plan.md` is the synthesis pass's job, not a repair task this consult must schedule.** Codex leads with "first synthesize `implementation/plan.md`" and carries it as its top risk. The substance is right — the execution brief is still scaffold text and implement-issue must never run against it — but this is not a defect to repair out-of-band: the implementation synthesis pass that follows these rebuttals rewrites `implementation/plan.md` as its defined output, and the leaf cannot reach `I-ready` before that happens (lifecycle gate, `issues/.scripts/lifecycle.ts`). Treating the scaffold as a standing risk is fine; treating it as a separate pre-step would add a sequencing artifact the lifecycle already enforces.

One adoption rather than a dispute: Codex's focused error-context wrapper — wrapping route, method, and non-secret request body around provisioning write failures — is a better-specified version of my "surface the Lens error with full context" and composes with my `lensRequestJsonAllowing(status, code)` idempotence wrapper; both belong in `shared.ts` as narrow helpers (`integrations/lens/shared.ts`, `integrations/_internal/errors.ts`). And one calibration: Codex's artifact helper writing under a command-created `<project-id>/` subdirectory once the id is known matches my helper exactly — synthesis should record it as agreed, not as a fork.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Independent implementation position written from the approved planning synthesis and the live runner/shared/command surfaces after the upload-split restructure.
- 2026-07-05: Rebuttal addendum written against Codex's independent implementation position; four material differences, one adoption, and one convergence calibration recorded.
