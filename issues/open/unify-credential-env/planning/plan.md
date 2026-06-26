# Planning Brief

Source seed: `issues/open/unify-credential-env.md` (imported portable seed). Sharpened by an
operator planning-grill pass that resolved Forks A-H (see `## Resolved Decisions`), then
synthesized from both consultant independent positions, both rebuttal addendums, and one
operator-requested deeper debate round (see `## Judge Synthesis`).

## User Intent Snapshot

**Requested change.** Make the root `.env.example` the single, names-only, secrets-only
index of every credential env var the FRAMEWORK'S OWN code requires an operator to place in
their local `.env`; add one deterministic validator wired into `framework:verify` that keeps
that index in lockstep with every declared credential; remove the redundant second committed
example `.claude/.env.example`; and re-aim `.claude/docs/secret-env-operator-setup.md` so the
framework stops contradicting its own tree.

**Outcome sought.** An operator opens one file to see exactly which framework secret env vars
to set; `framework:verify` fails if a declared credential is missing from (or stale in) that
file; the docs agree that exactly one committed example exists.

**Why this matters now.** A new credentialed skill (`dev-index-urls`, secret
`MONKEY_INDEXER_API_KEY`) landed with no single discoverable home, exposing that the
credential-env convention has no enforced single source and that the live tree already
contradicts its own operator doc.

**Constraints and exclusions.** Secrets-only (public analytics IDs excluded); names only,
never values; the Discord broadcast seam stays exactly as-is and its webhook names stay OUT
of the root index. The index enumerates exactly the framework's declared credential slots (see
`## Decision`, index definition), not adjacent app config.

**Decision trigger.** Operator approval. "Done" when exactly one enforced root example
exists, `framework:verify` is green, and the docs no longer contradict the tree.

## Scope

In scope (systemic):

- Promote the root `.env.example` to the single canonical, names-only, secrets-only index of
  the framework's own credential env vars.
- Add one deterministic validator wired into the existing `framework:verify` chain that
  enumerates declared credential env names from the FIVE live declaration surfaces (see
  `## Decision`) and fails on drift in either direction against the root `.env.example`.
- Remove the redundant `.claude/.env.example` so exactly one committed example exists.
- Re-aim `.claude/docs/secret-env-operator-setup.md` so its "no committed example" claim no
  longer contradicts the committed root example.

Out of scope (local, already-correct, or operator-excluded):

- The operator's local, gitignored `.env` / `.claude/.env` value files (not framework
  artifacts).
- **The Discord broadcast seam** - `issues/config.yaml` `broadcast.discord.webhook_env`,
  the `.claude/settings.json` broadcast permission, and the `parseBroadcast` code/self-tests
  in `issues/.scripts/lifecycle.ts`. Kept exactly as-is for Discord broadcasting (operator
  decision, Fork B). The webhook names `DISCORD_WEBHOOK_URL_1/2` are NOT added to the index
  and the validator does NOT enumerate the broadcast block.
- Public analytics IDs (GTM container ID, GA4 measurement ID): already homed in
  `analytics-config.yaml` -> committed `src/data/analytics.public.json`, deliberately kept
  out of env vars. Never add to `.env.example`.
- **Integration app config** - the `app.*_env` fields on integration configs
  (`ssh_host_env`, `ssh_user_env`, `project_id_env`). These are host/user/project-id config,
  not credential slots, and stay out of the index (Fork I).
- `.claude/skills/dev-build-astro/kit/pattern-env.example` client-site template (generated
  public-site config, no secrets).
- The `url-indexing-phase` `06s-framework-verify` leaf (separate, verification-only).

## Non-Goals

- Do not introduce a parallel credential-index pattern or a second secret-bearing file.
- Do not commit any secret value to any tracked file; preserve the dispatch-time
  `process.env` resolution and log-time redaction invariant.
- Do not touch the Discord broadcast seam in any way.
- Do not list public analytics IDs, the test fixture `SECRET_ENV_FIXTURE`, the example-only
  `SITE_PASSWORD`, dynamic per-client ElevenLabs / integration `api_key_env` names, integration
  `app.*_env` config names (`SEO_SPIDER_SSH_HOST`, `SEO_SPIDER_SSH_USER`, `LENS_PROJECT_ID_*`),
  generic tooling aliases (`GITHUB_TOKEN`, `GH_TOKEN`), runtime names (`BROWSER_CORE_RUNTIME_DIR`),
  or any undeclared registry name (`TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID` while no live account
  declares `build_token_uuid_env`) in the index.
- Do not broaden the validator into a repo-wide `*_env` string scan; use the closed set of
  schema-aware declaration readers in `## Decision`.

## Deliverables

- An updated root `.env.example` listing every in-scope declared credential env name, empty
  value, and nothing else. The declared set today is: `MONKEY_INDEXER_API_KEY`,
  `AHREFS_API_KEY`, `TAMDOMA_ELEVENLABS_API_KEY`, the live registry `*_env` names
  (`TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`,
  plus any optional `build_token_uuid_env` a live account declares), and the active HTTP-runner
  integration credential names (`SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`,
  `LENS_PROJECT_API_KEY_PROD`).
- One validator script (sibling to `validators:verify-secret-env`) under
  `.claude/skills/_shared/libraries/secret-env/scripts/`, plus one `validators:*` entry
  appended to the `framework:verify` chain in `package.json`, plus fixtures proving both
  drift directions and a passing reconciled tree.
- One exported `FRAMEWORK_DEFAULT_SECRET_NAMES` constant in the secret-env library carrying the
  ElevenLabs default, imported by the validator and cited by the voice/Hyperframes docs.
- A short maintenance note co-located with the validator recording the "new credential-resolution
  mechanism => add a reader + a coverage row" contract.
- Deletion of `.claude/.env.example` (after the eyeball check below).
- A re-aimed `.claude/docs/secret-env-operator-setup.md`.

## Inputs Reviewed

- Imported seed: `issues/open/unify-credential-env.md`.
- Operator grill answers (Forks A-H), the planning pass.
- Claude independent position + rebuttal addendum + operator-requested deeper round
  (`planning/claude.md`).
- Codex independent position + rebuttal addendum (`planning/codex.md`).
- Live declaration surfaces and grounding anchors (see `## Grounding Anchors`), including the
  integration HTTP-runner layer confirmed during the rebuttal round.

## Findings (grounding pass)

The seed's "three declaration surfaces" model (`resolveSecret(...)` constants, `secret_env`
pack fields, registry `*_env`) undercounts and over-counts the live tree. The grill plus the
consultant rounds resolved every resulting ambiguity:

1. **Real fixed-name `resolveSecret(...)` credentials are only two:** `MONKEY_INDEXER_API_KEY`
   (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:210`) and
   `AHREFS_API_KEY` (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts:156`).
2. **A third `resolveSecret(...)` literal is a TEST FIXTURE:** `SECRET_ENV_FIXTURE` in
   `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts`. Excluded by
   skipping test surfaces (Fork F).
3. **No real browser-pack manifest declares any `secret_env` name.** `SITE_PASSWORD` is
   docs/tests/schema-only; the `secret_env` surface is currently empty of real instances.
   Excluded until a real pack declares it (Fork C). The validator still scans this surface so
   a future literal-form `secret_env: "NAME"` is covered automatically.
4. **Registry `*_env` names** (`.spec/shared/infrastructure/deploy-accounts.yaml`):
   currently `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`,
   `TAMDOMA_GITHUB_REPO_TOKEN`, plus any optional `build_token_uuid_env` an account sets. Read
   live each run so renames never break the validator (Fork D).
5. **A real framework credential lives OUTSIDE the seed's three surfaces:**
   `TAMDOMA_ELEVENLABS_API_KEY`, resolved by the pitch voice resolver / Hyperframes
   (`.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md`,
   `integrations/hyperframes/secret-env.md`), not via `resolveSecret`/`secret_env`/registry.
   The seed mis-named it "ELEVENLABS_API_KEY"; the real default name is
   `TAMDOMA_ELEVENLABS_API_KEY`. Included and enforced (Fork A). A dynamic per-client
   `api_key_env` also exists and CANNOT be enumerated statically; it is carved out (Fork E).
6. **Discord webhook names are declared in `issues/config.yaml`** under
   `broadcast.discord.webhook_env` (`DISCORD_WEBHOOK_URL_1/2`). They are the external,
   global `broadcast-issue` skill's routing config. The broadcast seam stays untouched and
   these names stay out of the index (Fork B). The `broadcast-issue` skill itself is absent
   from the repo (global-only); the framework holds only a routing/permission/parse seam.
7. **Validator wiring primitive exists:** `framework:verify` (package.json:50) is a serial
   `bun run ...` chain; `validators:verify-secret-env` (package.json:46) already runs a script
   in `.claude/skills/_shared/libraries/secret-env/scripts/`. The new validator is a sibling
   there, wired as one more `validators:*` entry. No new convention. `integrations:verify`,
   `test:ahrefs-env-runner`, and `test:index-urls-runner` are ALREADY in the chain
   (package.json:50), so the only NEW chain entry is the secret-env index validator itself.
8. **Re-aim the doc, do not delete it.** `secret-env-operator-setup.md` is linked from
   `.claude/docs/reference-index.md` and from `dev-cf-workers-deploy`, `dev-cf-workers-setup`,
   and `dev-index-urls`; the `docs:audit-drift` gate inside `framework:verify` would turn a
   deletion into a broken-link failure (Fork H).
9. **Both example files are read-blocked in this environment.** `.claude/settings.json:15-38`
   denies `Read(**/.env.*)` and any Bash command touching `.env*`, so neither the Read tool
   nor `git show` can confirm their contents in the Claude harness. This is a Claude Code
   permission surface, NOT a repository runtime invariant - the Codex harness can read the
   committed examples directly. Resolved as an implementation-runner preflight (Fork J), not a
   `settings.json` change.
10. **A FIFTH declaration surface exists and is framework-owned: active HTTP-runner
    integrations.** Each integration config declares a required credential at
    `profiles.*.credentials.api_key_env`, and the runner hard-fails at dispatch when that env
    var is absent (`integrations/_internal/http-runner/profile.ts:57-61`,
    `integrations/_runner.ts:111-113`). Both `seo-spider` and `lens` are `status: active`,
    `kind: http-runner` (`integrations/seo-spider/config.yaml:3`,
    `integrations/lens/config.yaml:3`), so `SEO_SPIDER_SSH_KEY_PATH`,
    `LENS_PROJECT_API_KEY_LOCAL`, and `LENS_PROJECT_API_KEY_PROD` are genuine framework-required
    credential names. The adjacent `app.*_env` fields (`ssh_host_env`, `ssh_user_env`,
    `project_id_env`) are app config and stay out
    (`integrations/seo-spider/config.yaml:18-19`, `integrations/lens/config.yaml:22-24`). The
    typed loader `loadIntegrationConfig` already parses + validates each config and guarantees
    `credentials.api_key_env` is a non-empty string (`integrations/_internal/config.ts:47,136`).

## Resolved Decisions

Operator grill (planning pass) settled Forks A-H; the consultant rounds added Forks I-J:

- **A - ElevenLabs: INCLUDE and ENFORCE.** Index lists `TAMDOMA_ELEVENLABS_API_KEY`; validator
  enumerates the voice/Hyperframes surface via one shared exported constant.
- **B - Discord webhooks: EXCLUDE from index; seam untouched.** No Discord name in
  `.env.example`; validator does not read the broadcast block; broadcast stays exactly as-is.
- **C - SITE_PASSWORD: EXCLUDE until a real pack declares it.**
- **D - Registry names: READ LIVE each run** from `deploy-accounts.yaml` `*_env` fields.
- **E - Strictness: STRICT 1:1 with carve-out.** Bidirectional exact match over the
  statically-enumerable declared set; dynamic per-client `api_key_env` names are excluded from
  both directions.
- **F - Test fixtures: SKIP TEST SURFACES.** Enumeration ignores `**/*.test.ts`, `**/test/**`,
  `**/scripts/test/**`, and the secret-env library's own self-test script, so
  `SECRET_ENV_FIXTURE` never counts.
- **G - `.claude/.env.example`: DELETE.** `issues/config.yaml` remains the functional
  declaration site for the Discord names, so deleting the placeholder does not affect
  broadcasting. Implementation first eyeballs the file to confirm it holds only the Discord
  placeholders (now intentionally out of the index) and no unique still-needed framework
  secret; migrate any such unique name into the root example before deleting.
- **H - Doc: RE-AIM** `secret-env-operator-setup.md` (replace the "no committed example" claim
  with a pointer to the root index; keep transport/redaction guidance).
- **I - Index definition: DISPATCH-REQUIREMENT, credential slot only.** The index enumerates
  every env var the framework declares as a credential it must resolve at dispatch - regardless
  of whether the value is a secret token or a path to a key - and nothing else. This admits
  `SEO_SPIDER_SSH_KEY_PATH` (a path the runner hard-requires) and excludes integration
  `app.*_env` config. The boundary follows the framework's own type system: the
  `credentials.api_key_env` slot is the credential; `app.*_env` is app config.
- **J - Permission guard: RUNNER PREFLIGHT, not settings churn.** The `.env*` deny in
  `.claude/settings.json` is a Claude-Code permission surface, not a repo invariant. The blocker
  is cleared per-runner before the authoring/deletion steps: the Codex runner needs no action;
  the Claude runner has the operator perform the two edits, or the operator (not the plan)
  grants a temporary scoped allow. The validator is unaffected either way because it reads
  `.env.example` via Bun `fs` inside the spawned process, outside the tool-permission layer.

## Judge Synthesis

Both consultants converged on the same shape: one names-only root index, one validator appended
to the existing `framework:verify` chain, delete the redundant example, re-aim the doc, reuse
existing parsers, read the registry live. The independent positions, one rebuttal round, and one
operator-requested deeper round produced four real decision points; all four resolve on evidence.

### Fork - How many declaration surfaces must the validator enumerate?

Claude's independent position carried four surfaces and named "a credential resolved through a
fifth mechanism" as the central risk. Codex's independent position found exactly that fifth
mechanism: active HTTP-runner integrations whose runner hard-fails on a missing
`profiles.*.credentials.api_key_env` (`integrations/_runner.ts:111-113`). Claude verified it
live and adopted it. **Merged: FIVE surfaces** - `resolveSecret` literals, real `secret_env`
bindings, live registry `*_env`, the ElevenLabs shared constant, and active HTTP-runner
integration credentials. Codex finding the fifth mechanism is empirical proof of the
surface-completeness risk, not a refutation of it.

### Fork - Closed reader list vs. a self-assertion that "discovers" new mechanisms?

Codex's rebuttal sharpened a real limit: a consumer-coverage self-assertion cannot prove an
unknown future mechanism has been discovered; only maintaining the accepted reader list can do
that. Claude's deeper round conceded the epistemic point and reframed. **Merged: both, with a
division of labor.** The closed list of schema-aware readers is the discovery contract; the
coverage self-assertion is a regression guard that fails when a KNOWN consumer's resolution path
moves out from under the readers. Neither alone closes the silent-drift hole, so the validator
ships with a documented maintenance contract: "new credential-resolution mechanism => add a
reader + a coverage row," co-located with the validator. No broad repo-wide `*_env` scan; both
sides reject that.

### Fork - Does the path-typed `SEO_SPIDER_SSH_KEY_PATH` belong in a "secrets-only" index?

This is the one fork neither independent position pinned. The value is a filesystem path to an
SSH key, not a secret string. **Merged: YES, include it (Fork I, dispatch-requirement
definition).** Evidence is decisive and both consultants already include the name: the runner
hard-requires it at dispatch (`integrations/_internal/http-runner/profile.ts:57-61`), and the
framework's own integration type system classifies the `credentials.api_key_env` slot as the
credential while `app.*_env` is app config (`integrations/_internal/types.ts`). The index
follows that existing boundary - so the SSH key path is in, while `ssh_host_env`/`ssh_user_env`/
`project_id_env` stay out. No user escalation: the definition is forced by the live contract.

### Fork - Resolve the `.env*` permission block with a `settings.json` allow, or a preflight?

Claude's independent position offered "operator edit or a narrowly scoped `settings.json`
allow." Codex's rebuttal argued the deny is a Claude-Code surface, not a repo invariant, so a
committed allow is churn only one runner needs. Claude's deeper round moved to Codex's framing.
**Merged: runner preflight (Fork J).** The blocker is real and cleared before the authoring/
deletion steps, per-runner; no committed `settings.json` change is the default. The validator,
reading via Bun `fs`, is unaffected.

On ElevenLabs the two sides agree: one exported `FRAMEWORK_DEFAULT_SECRET_NAMES` constant in the
secret-env library, imported by the validator. Codex correctly noted the voice resolver is a
Markdown subroutine, so it CITES the constant by name rather than importing it; only the TS
validator imports it. There is no TS consumer to import it because the key is resolved through
Hyperframes, not a `resolveSecret` literal.

## Decision

Implement the operator-sharpened shape with the five-surface validator and the two
consultant-round decisions folded in:

1. **One canonical index.** Root `.env.example` lists exactly the declared credential set
   (names only, empty values): `MONKEY_INDEXER_API_KEY`, `AHREFS_API_KEY`,
   `TAMDOMA_ELEVENLABS_API_KEY`, live registry `*_env` names, and active HTTP-runner integration
   credential names (`SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`,
   `LENS_PROJECT_API_KEY_PROD`).
2. **Index definition (Fork I).** The index = every env var the framework declares as a
   credential it must resolve at dispatch, value-type agnostic; integration `app.*_env` config is
   excluded.
3. **One validator, five schema-aware readers**, sibling to `verify-secret-env.ts`, wired as one
   `validators:*` entry in `framework:verify`:
   - `resolveSecret("NAME", ...)` literals in non-test `.ts` via `@babel/parser` +
     `@babel/traverse` (excludes all test surfaces and the secret-env self-test).
   - literal-form `secret_env: "NAME"` via `pack-manifest-shared.ts` helpers, string-form only,
     no-ops cleanly on zero real packs.
   - live registry `*_env` from `deploy-accounts.yaml` through the existing typed read.
   - `TAMDOMA_ELEVENLABS_API_KEY` via the shared `FRAMEWORK_DEFAULT_SECRET_NAMES` constant.
   - active HTTP-runner integration `credentials.api_key_env` via `loadIntegrationConfig`
     (filter `status: active` + `kind: http-runner`), reading live exactly as the runner does.
4. **Strict bidirectional 1:1** between the enumerated declared set and the root `.env.example`
   keys; both drift directions fail. Dynamic per-client `api_key_env` carved out of both
   directions. Stale example names (e.g. `SEO_SPIDER_SSH_HOST`, `BROWSER_CORE_RUNTIME_DIR`,
   `GITHUB_TOKEN`, `GH_TOKEN`, undeclared `TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID`) are removed as
   the AUTOMATIC output of the reverse check, not a hand-curated pass.
5. **Regression guard + maintenance contract.** A consumer-coverage self-assertion fixture
   (each known live consumer reachable through exactly one surface), plus a documented
   "new mechanism => add a reader + a coverage row" note co-located with the validator.
6. **Permission as runner preflight (Fork J).** No committed `settings.json` change by default.
7. **Delete `.claude/.env.example`** after the eyeball gate; **re-aim** (never delete)
   `secret-env-operator-setup.md`.

No open fork remains. The phase is ready for operator approval to begin implementation planning.

## Detailed Checklist

### Workstream 1 - Establish the canonical index

- [ ] Confirm exact current contents of root `.env.example` (read-blocked in the Claude harness;
      resolved by the runner preflight, Fork J).
- [ ] Ensure the index lists exactly the declared credential set, each with an empty value:
      `MONKEY_INDEXER_API_KEY`, `AHREFS_API_KEY`, `TAMDOMA_ELEVENLABS_API_KEY`, the live
      registry `*_env` names (`TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`,
      `TAMDOMA_GITHUB_REPO_TOKEN`, plus any optional `build_token_uuid_env`), and the active
      HTTP-runner integration credential names (`SEO_SPIDER_SSH_KEY_PATH`,
      `LENS_PROJECT_API_KEY_LOCAL`, `LENS_PROJECT_API_KEY_PROD`).
- [ ] Assert no public analytics ID, no Discord webhook name, no integration `app.*_env` config
      name (`SEO_SPIDER_SSH_HOST`, `SEO_SPIDER_SSH_USER`, `LENS_PROJECT_ID_*`), no
      `SITE_PASSWORD`, no `SECRET_ENV_FIXTURE`, no `GITHUB_TOKEN`/`GH_TOKEN`,
      no `BROWSER_CORE_RUNTIME_DIR`, no undeclared `TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID`, and no
      secret value is present.

### Workstream 2 - Add the deterministic validator

- [ ] Author validator script under `.claude/skills/_shared/libraries/secret-env/scripts/`
      (sibling to `verify-secret-env.ts`).
- [ ] Enumerate declared names from FIVE surfaces with schema-aware readers (no repo-wide `*_env`
      glob): (1) fixed-name `resolveSecret("NAME", ...)` literals in non-test source via
      `@babel/parser`/`@babel/traverse`; (2) literal-form `secret_env: "NAME"` via
      `pack-manifest-shared.ts` helpers, string-form only; (3) live registry `*_env` values from
      `deploy-accounts.yaml`; (4) `TAMDOMA_ELEVENLABS_API_KEY` via the shared
      `FRAMEWORK_DEFAULT_SECRET_NAMES` constant; (5) active HTTP-runner integration
      `credentials.api_key_env` via `loadIntegrationConfig` filtered to `status: active` +
      `kind: http-runner`.
- [ ] Exclude test surfaces (`**/*.test.ts`, `**/test/**`, `**/scripts/test/**`, the
      secret-env self-test), integration `app.*_env` config, and dynamic per-client
      `api_key_env` names.
- [ ] Add the exported `FRAMEWORK_DEFAULT_SECRET_NAMES` constant to the secret-env library
      (`.claude/skills/_shared/libraries/secret-env/index.ts`); cite it by name from the
      voice/Hyperframes docs.
- [ ] Implement strict bidirectional 1:1 between the enumerated declared set and the root
      `.env.example` keys; fail on declared-missing-from-example AND example-key-without-consumer.
- [ ] Add a consumer-coverage self-assertion (each known live consumer reachable through exactly
      one surface) and a co-located maintenance note: "new credential-resolution mechanism =>
      add a reader + a coverage row."
- [ ] Wire one `validators:*` entry into the `framework:verify` chain in `package.json` (the only
      new chain entry).
- [ ] Add fixtures proving both failure directions, a passing reconciled tree, and a
      coverage-fails-on-uncovered-consumer case.

### Workstream 3 - Remove the redundant example

- [ ] Clear the runner preflight (Fork J): Codex runner edits directly; Claude runner has the
      operator perform the edit/deletion or grant a temporary scoped allow.
- [ ] Eyeball `.claude/.env.example` to confirm it holds only Discord placeholders and no unique
      still-needed framework secret.
- [ ] Migrate any unique still-needed name into the root example first (if found).
- [ ] Delete `.claude/.env.example`.

### Workstream 4 - Re-aim the doc

- [ ] Replace the opening "no committed example" claim in `secret-env-operator-setup.md` with
      a pointer to the root `.env.example` index; preserve transport/redaction guidance.
- [ ] Verify no `docs:audit-drift` broken-link failure.

### Verification / regression

- [ ] `bun run framework:verify` green end-to-end.
- [ ] New validator fails on an injected drift (both directions) and on an uncovered consumer,
      and passes on the reconciled tree.
- [ ] `validators:verify-secret-env`, `integrations:verify`, `test:index-urls-runner`,
      `test:ahrefs-env-runner`, and `lifecycle.ts --self-test` (broadcast round-trip) still pass
      (all already in the chain).
- [ ] Discord broadcast seam (`issues/config.yaml`, `.claude/settings.json`, `lifecycle.ts`)
      byte-unchanged.

## Acceptance Criteria

- Exactly one committed `.env.example` exists (repo root); `.claude/.env.example` is removed.
- The root `.env.example` lists every in-scope declared credential env name
  (`MONKEY_INDEXER_API_KEY`, `AHREFS_API_KEY`, `TAMDOMA_ELEVENLABS_API_KEY`, live registry
  `*_env` names, and active HTTP-runner integration credential names `SEO_SPIDER_SSH_KEY_PATH`,
  `LENS_PROJECT_API_KEY_LOCAL`, `LENS_PROJECT_API_KEY_PROD`), empty, and nothing else - no
  public IDs, no Discord names, no integration `app.*_env` config, no `SITE_PASSWORD`, no
  `SECRET_ENV_FIXTURE`, no generic tooling aliases, no values.
- A validator wired into `framework:verify` enumerates all five surfaces with schema-aware
  readers, fails on drift in either direction and on an uncovered known consumer, and passes on
  the reconciled tree, without false-positives on test fixtures, integration app config, or
  dynamic per-client names.
- The index definition is the dispatch-requirement rule (Fork I): value-type agnostic, credential
  slot only.
- `secret-env-operator-setup.md` no longer contradicts the committed example.
- `framework:verify` is green end-to-end.
- The Discord broadcast seam and public analytics sink are unchanged.

## Done Means

One enforced, names-only root `.env.example` is the single framework credential index across all
five declaration surfaces; the validator in `framework:verify` keeps it honest in both directions
and fails loudly when a known consumer is uncovered; the second example file is gone; the operator
doc agrees with the tree; and Discord broadcasting is untouched.

## Grounding Anchors

- issues/open/unify-credential-env.md
- issues/config.yaml
- issues/.scripts/lifecycle.ts
- .gitignore
- .claude/settings.json
- .claude/docs/secret-env-operator-setup.md
- .claude/docs/reference-index.md
- .claude/skills/_shared/libraries/secret-env/index.ts
- .claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts
- .claude/hooks/infrastructure/pack-manifest-shared.ts
- .claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- .claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md
- integrations/hyperframes/secret-env.md
- integrations/_runner.ts
- integrations/_internal/config.ts
- integrations/_internal/http-runner/profile.ts
- integrations/_internal/types.ts
- integrations/seo-spider/config.yaml
- integrations/lens/config.yaml
- .spec/shared/infrastructure/deploy-accounts.yaml
- .claude/schemas/browser-pack.schema.yaml
- package.json (framework:verify and validators:* surface)

## Doc/Code Tensions

- **`secret-env-operator-setup.md` vs. the live tree (diverged).** The doc asserts no
  committed framework-root `.env.example`; two committed examples actually exist. Resolution:
  make the root example canonical and re-aim the doc (Fork H).
- **Seed names "ELEVENLABS_API_KEY"; live name is `TAMDOMA_ELEVENLABS_API_KEY` (diverged).**
  Resolved against `resolve-voice-engine.md` and `integrations/hyperframes/secret-env.md`. The
  real default credential is `TAMDOMA_ELEVENLABS_API_KEY`, resolved by the voice/Hyperframes
  path, not by any of the seed's three surfaces. Included and enforced via a shared constant
  the validator imports and the Markdown docs cite (Fork A).
- **Seed's "three declaration surfaces" mis-counts the live credential set (diverged).** The live
  tree has FIVE: the seed's three plus the ElevenLabs voice/Hyperframes default plus active
  HTTP-runner integration credentials. `SECRET_ENV_FIXTURE` (test fixture) and `SITE_PASSWORD`
  (example-only) are inside-or-adjacent names with no live operator credential and are excluded
  (Forks C, F).
- **HTTP-runner integration credentials are a real, framework-owned surface (confirmed).** The
  runner hard-fails on a missing `profiles.*.credentials.api_key_env`
  (`integrations/_internal/http-runner/profile.ts:57-61`, `integrations/_runner.ts:111-113`);
  `seo-spider` and `lens` are `status: active`/`kind: http-runner`. `loadIntegrationConfig`
  guarantees `api_key_env` is a non-empty string (`integrations/_internal/config.ts:47,136`).
  Adjacent `app.*_env` fields are app config, not credentials, and are excluded (Forks I).
- **Path-typed required env var (`SEO_SPIDER_SSH_KEY_PATH`) under a "secrets-only" index
  (resolved).** The value is a filesystem path, not a secret token, but the runner hard-requires
  it and the integration type system classifies it as the credential slot. The index definition
  is value-type agnostic (Fork I): it belongs.
- **Broadcast is a deliberate seam, not redundancy (confirmed).** `broadcast-issue` is
  global-only (absent from the repo), but the framework holds an intentional, tested routing
  (`issues/config.yaml`) + permission (`.claude/settings.json`) + parse/self-test
  (`lifecycle.ts`) seam to it. Operator kept it as-is and excluded its webhook names from the
  index (Fork B).
- **Inherited "no committed `.env.example`" constraint (diverged).** The
  `implement-seo-indexing` seed recorded "do not introduce a committed `.env.example`"; the
  tree already has one. The real invariant is "no committed secret values," which a names-only
  example honors. This issue supersedes that wording.
- **Public-vs-secret boundary (confirmed, not a tension).** GTM/GA4 IDs live in the public
  analytics sink, deliberately out of env vars; confirmed correct and excluded.
- **`.env*` permission deny is a harness surface, not a repo invariant (resolved).** Root
  `.env.example` and `.claude/.env.example` cannot be read in the Claude harness
  (`.claude/settings.json:15-38` denies `.env*` via both Read and Bash); the Codex harness can.
  Resolved as a per-runner preflight (Fork J), not a committed settings change. The validator
  reads via Bun `fs` inside the spawned process and is unaffected.

## Addendum Log

- Imported from `issues/open/unify-credential-env.md`; scaffolded at `P-draft`.
- Operator planning-grill pass resolved Forks A-H: ElevenLabs `TAMDOMA_ELEVENLABS_API_KEY`
  included+enforced; Discord excluded and broadcast seam untouched; SITE_PASSWORD excluded;
  registry names read live; strict 1:1 with dynamic-name carve-out; test surfaces skipped;
  `.claude/.env.example` deleted; operator doc re-aimed.
- Claude + Codex independent positions and rebuttal addendums written; one operator-requested
  deeper debate round (rebuttal-of-rebuttal) followed.
- Planning synthesis: adopted the FIFTH declaration surface (active HTTP-runner integration
  credentials), adding `SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`,
  `LENS_PROJECT_API_KEY_PROD`. Resolved Fork I (index definition = dispatch-requirement, value-type
  agnostic, credential slot only) and Fork J (permission guard = per-runner preflight, no settings
  churn). Validator uses five schema-aware readers (no repo-wide glob), a shared ElevenLabs
  constant, a consumer-coverage regression guard, and a co-located new-mechanism maintenance
  contract. Only new `framework:verify` chain entry is the secret-env index validator;
  `integrations:verify`/`test:ahrefs-env-runner`/`test:index-urls-runner` already run in the chain.
  No open fork remains; phase awaits operator approval to begin implementation planning.
