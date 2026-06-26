# Planning Brief

Source seed: `issues/open/unify-credential-env.md` (imported portable seed). Sharpened by an
operator planning-grill pass that resolved Forks A-H (see `## Resolved Decisions`).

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
of the root index.

**Decision trigger.** Operator approval. "Done" when exactly one enforced root example
exists, `framework:verify` is green, and the docs no longer contradict the tree.

## Scope

In scope (systemic):

- Promote the root `.env.example` to the single canonical, names-only, secrets-only index of
  the framework's own credential env vars.
- Add one deterministic validator wired into the existing `framework:verify` chain that
  enumerates declared credential env names from the live declaration surfaces and fails on
  drift in either direction against the root `.env.example`.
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
- `.claude/skills/dev-build-astro/kit/pattern-env.example` client-site template (generated
  public-site config, no secrets).
- The `url-indexing-phase` `06s-framework-verify` leaf (separate, verification-only).

## Non-Goals

- Do not introduce a parallel credential-index pattern or a second secret-bearing file.
- Do not commit any secret value to any tracked file; preserve the dispatch-time
  `process.env` resolution and log-time redaction invariant.
- Do not touch the Discord broadcast seam in any way.
- Do not list public analytics IDs, the test fixture `SECRET_ENV_FIXTURE`, the example-only
  `SITE_PASSWORD`, or dynamic per-client ElevenLabs names in the index.

## Deliverables

- An updated root `.env.example` listing every in-scope declared credential env name, empty
  value, and nothing else.
- One validator script (sibling to `validators:verify-secret-env`) under
  `.claude/skills/_shared/libraries/secret-env/scripts/`, plus one `validators:*` entry
  appended to the `framework:verify` chain in `package.json`, plus fixtures proving both
  drift directions and a passing reconciled tree.
- Deletion of `.claude/.env.example` (after the eyeball check below).
- A re-aimed `.claude/docs/secret-env-operator-setup.md`.

## Inputs Reviewed

- Imported seed: `issues/open/unify-credential-env.md`.
- Operator grill answers (Forks A-H), this planning pass.
- Live declaration surfaces and grounding anchors (see `## Grounding Anchors`).

## Findings (grounding pass)

The seed's "three declaration surfaces" model (`resolveSecret(...)` constants, `secret_env`
pack fields, registry `*_env`) undercounts and over-counts the live tree. The grill resolved
every resulting ambiguity:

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
   `TAMDOMA_ELEVENLABS_API_KEY`. Included and enforced (Fork A) - the validator gains a fourth
   declaration surface for it. A dynamic per-client `api_key_env` also exists and CANNOT be
   enumerated statically; it is carved out (Fork E).
6. **Discord webhook names are declared in `issues/config.yaml`** under
   `broadcast.discord.webhook_env` (`DISCORD_WEBHOOK_URL_1/2`). They are the external,
   global `broadcast-issue` skill's routing config. The broadcast seam stays untouched and
   these names stay out of the index (Fork B). The `broadcast-issue` skill itself is absent
   from the repo (global-only); the framework holds only a routing/permission/parse seam.
7. **Validator wiring primitive exists:** `framework:verify` (package.json:50) is a serial
   `bun run ...` chain; `validators:verify-secret-env` (package.json:46) already runs a script
   in `.claude/skills/_shared/libraries/secret-env/scripts/`. The new validator is a sibling
   there, wired as one more `validators:*` entry. No new convention.
8. **Re-aim the doc, do not delete it.** `secret-env-operator-setup.md` is linked from
   `.claude/docs/reference-index.md` and from `dev-cf-workers-deploy`, `dev-cf-workers-setup`,
   and `dev-index-urls`; the `docs:audit-drift` gate inside `framework:verify` would turn a
   deletion into a broken-link failure (Fork H).
9. **Both example files are read-blocked in this environment.** `.claude/settings.json:15-38`
   denies `Read(**/.env.*)` and any Bash command touching `.env*`, so neither the Read tool
   nor `git show` can confirm their contents here. The `.claude/.env.example` deletion (Fork G,
   delete) carries an implementation-time eyeball gate.

## Resolved Decisions

Operator grill (this planning pass) settled all eight forks:

- **A - ElevenLabs: INCLUDE and ENFORCE.** Index lists `TAMDOMA_ELEVENLABS_API_KEY`; validator
  enumerates the voice/Hyperframes surface as a fourth declaration source.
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

### Residual implementation-design item (deferred to the implementation consult)

`TAMDOMA_ELEVENLABS_API_KEY` is resolved by Hyperframes, so there is no `resolveSecret(...)`
literal for the validator to scan. The implementation phase must choose ONE deterministic,
scannable declaration site for it. Recommended lowest-complexity path: a single explicit
declared-name entry co-located with the voice resolver / secret-env library that both the
resolver path and the validator reference, avoiding a parallel pattern and a free-floating
magic constant. This is an execution-shaping detail, not an open planning fork.

## Detailed Checklist

### Workstream 1 - Establish the canonical index

- [ ] Confirm exact current contents of root `.env.example` (operator-provided; read-blocked
      here).
- [ ] Ensure the index lists exactly: `MONKEY_INDEXER_API_KEY`, `AHREFS_API_KEY`,
      `TAMDOMA_ELEVENLABS_API_KEY`, and every live registry `*_env` name
      (`TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`,
      `TAMDOMA_GITHUB_REPO_TOKEN`, plus any optional `build_token_uuid_env`), each with an
      empty value.
- [ ] Assert no public analytics ID, no Discord webhook name, no `SITE_PASSWORD`, no
      `SECRET_ENV_FIXTURE`, and no secret value is present.

### Workstream 2 - Add the deterministic validator

- [ ] Author validator script under `.claude/skills/_shared/libraries/secret-env/scripts/`
      (sibling to `verify-secret-env.ts`).
- [ ] Enumerate declared names from four surfaces: (1) fixed-name `resolveSecret("NAME", ...)`
      literals in non-test source; (2) literal-form `secret_env: "NAME"` in real pack
      manifests; (3) live registry `*_env` values from `deploy-accounts.yaml`; (4) the
      ElevenLabs voice/Hyperframes declaration site chosen in the implementation consult.
- [ ] Exclude test surfaces (`**/*.test.ts`, `**/test/**`, `**/scripts/test/**`, the
      secret-env self-test) and dynamic per-client `api_key_env` names.
- [ ] Implement strict bidirectional 1:1 between the enumerated declared set and the root
      `.env.example` keys; fail on declared-missing-from-example AND example-key-without-consumer.
- [ ] Wire a `validators:*` entry into the `framework:verify` chain in `package.json`.
- [ ] Add fixtures proving both failure directions and a passing reconciled tree.

### Workstream 3 - Remove the redundant example

- [ ] Eyeball `.claude/.env.example` (operator) to confirm it holds only Discord placeholders
      and no unique still-needed framework secret.
- [ ] Migrate any unique still-needed name into the root example first (if found).
- [ ] Delete `.claude/.env.example`.

### Workstream 4 - Re-aim the doc

- [ ] Replace the opening "no committed example" claim in `secret-env-operator-setup.md` with
      a pointer to the root `.env.example` index; preserve transport/redaction guidance.
- [ ] Verify no `docs:audit-drift` broken-link failure.

### Verification / regression

- [ ] `bun run framework:verify` green end-to-end.
- [ ] New validator fails on an injected drift (both directions) and passes on the reconciled
      tree.
- [ ] `validators:verify-secret-env`, `test:index-urls-runner`, `test:ahrefs-env-runner`,
      and `lifecycle.ts --self-test` (broadcast round-trip) still pass.
- [ ] Discord broadcast seam (`issues/config.yaml`, `.claude/settings.json`, `lifecycle.ts`)
      byte-unchanged.

## Acceptance Criteria

- Exactly one committed `.env.example` exists (repo root); `.claude/.env.example` is removed.
- The root `.env.example` lists every in-scope declared credential env name
  (`MONKEY_INDEXER_API_KEY`, `AHREFS_API_KEY`, `TAMDOMA_ELEVENLABS_API_KEY`, live registry
  `*_env` names), empty, and nothing else - no public IDs, no Discord names, no
  `SITE_PASSWORD`, no `SECRET_ENV_FIXTURE`, no values.
- A validator wired into `framework:verify` fails on drift in either direction and passes on
  the reconciled tree, without false-positives on test fixtures or dynamic per-client names.
- `secret-env-operator-setup.md` no longer contradicts the committed example.
- `framework:verify` is green end-to-end.
- The Discord broadcast seam and public analytics sink are unchanged.

## Done Means

One enforced, names-only root `.env.example` is the single framework credential index; the
validator in `framework:verify` keeps it honest in both directions; the second example file
is gone; the operator doc agrees with the tree; and Discord broadcasting is untouched.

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
- .claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- .claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md
- integrations/hyperframes/secret-env.md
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
  path, not by any of the seed's three surfaces. Included and enforced (Fork A).
- **Seed's "three declaration surfaces" mis-counts the live credential set (diverged).** A
  fourth credential mechanism (voice/Hyperframes) names a real secret; `SECRET_ENV_FIXTURE`
  (test fixture) and `SITE_PASSWORD` (example-only) are inside-or-adjacent names with no live
  operator credential and are excluded (Forks C, F).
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
- **Read-blocked example contents (unverified).** Root `.env.example` and `.claude/.env.example`
  cannot be read here (`.claude/settings.json:15-38` denies `.env*` via both Read and Bash).
  Their exact current contents and the `.claude/.env.example` supersession are operator-attested;
  Workstream 3 carries the eyeball gate.

## Addendum Log

- Imported from `issues/open/unify-credential-env.md`; scaffolded at `P-draft`.
- Operator planning-grill pass resolved Forks A-H: ElevenLabs `TAMDOMA_ELEVENLABS_API_KEY`
  included+enforced; Discord excluded and broadcast seam untouched; SITE_PASSWORD excluded;
  registry names read live; strict 1:1 with dynamic-name carve-out; test surfaces skipped;
  `.claude/.env.example` deleted; operator doc re-aimed. One residual execution-design item
  (deterministic declaration site for the ElevenLabs key) deferred to the implementation consult.
