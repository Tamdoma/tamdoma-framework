# Implementation Brief

Source seed: `issues/open/unify-credential-env.md`. Inherits the decided planning brief at
`../planning/plan.md`. This execution brief is the synthesis of both implementation consultant
independent positions plus both owned rebuttal addendums (`implementation/claude.md`,
`implementation/codex.md`). Both consultants converged on the same shape; two residual forks
(validator name, registry-reader shape) resolved on host-codebase evidence with no open user
decision.

## Inherited Intent Snapshot

**Requested change.** Implement one enforced, names-only root `.env.example` credential
index, a `framework:verify`-wired validator that keeps it in lockstep with declared
credentials, removal of the redundant `.claude/.env.example`, and a reconciled operator doc.

**Execution outcome sought.** `framework:verify` green; the validator fails on injected
drift in either direction and on an uncovered known consumer; one committed example file; the
operator doc agrees with the tree.

**Why this implementation matters now.** The credential-env convention has no enforced single
source today, and the live tree contradicts its own doc.

**Constraints and exclusions.** Names only, never values; secrets-only credential slots;
preserve the Discord broadcast routing/permission/parse seam exactly as-is; no parallel
credential-index pattern.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue.
Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every
piece of this work reuses an existing repo primitive; nothing introduces a new convention,
abstraction type, or placement location.

**Execution trigger.** Operator approval to move to `I-ready` and run implement-issue.

## Implementation Scope

Four workstreams, all grounded in the settled planning decision:

1. **Shared constant.** Add one exported `FRAMEWORK_DEFAULT_SECRET_NAMES` object to the
   secret-env library carrying `TAMDOMA_ELEVENLABS_API_KEY`.
2. **Validator + wiring + fixtures.** Author `verify-secret-env-index.ts` sibling to
   `verify-secret-env.ts`, mirroring the `audit-reference-index-drift.ts` architecture; wire one
   `validators:verify-secret-env-index` entry into `framework:verify`.
3. **Index reconcile + redundant-file removal.** Reconcile the root `.env.example` to exactly
   the declared credential set, then delete `.claude/.env.example`.
4. **Doc reconciliation.** Re-aim `.claude/docs/secret-env-operator-setup.md` (never delete it).

## Non-Goals

- No parallel credential-index pattern, no second secret-bearing committed file.
- No committed secret value on any tracked file; preserve dispatch-time `process.env`
  resolution and log-time redaction.
- No change to the Discord broadcast seam (`issues/config.yaml` `broadcast.discord`,
  `.claude/settings.json` broadcast permission, `issues/.scripts/lifecycle.ts parseBroadcast`
  and its self-tests). Byte-unchanged.
- No committed `.claude/settings.json` change for the `.env*` permission block (Fork J).
- No repo-wide `*_env` string scan; only the five closed schema-aware readers.
- No index entry for public analytics IDs, Discord webhook names, integration `app.*_env`
  config, `SITE_PASSWORD`, `SECRET_ENV_FIXTURE`, generic tooling aliases (`GITHUB_TOKEN`,
  `GH_TOKEN`), runtime names (`BROWSER_CORE_RUNTIME_DIR`), or undeclared registry names
  (`TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID` while no live account declares `build_token_uuid_env`).
- No touching the operator's local gitignored `.env` / `.claude/.env` value files.

## Deliverables

- One exported `FRAMEWORK_DEFAULT_SECRET_NAMES` constant (object keyed by semantic name,
  carrying `TAMDOMA_ELEVENLABS_API_KEY`) in
  `.claude/skills/_shared/libraries/secret-env/index.ts`.
- One validator `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
  with a pure drift core, five schema-aware IO-shell readers, and inline self-tests.
- One `validators:verify-secret-env-index` package script appended to the `framework:verify`
  chain (`package.json:50`) — the only new chain entry.
- A reconciled root `.env.example` listing exactly the declared credential set, empty values.
- A short maintenance note co-located with the validator: "new credential-resolution mechanism
  => add a reader + a coverage row."
- Deletion of `.claude/.env.example` (after the eyeball gate).
- A re-aimed `.claude/docs/secret-env-operator-setup.md`.
- A `FRAMEWORK_DEFAULT_SECRET_NAMES` citation by name in the voice/Hyperframes Markdown
  (`.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md`,
  `integrations/hyperframes/secret-env.md`).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove
existing code when safe instead of layering parallel paths. The validator mirrors an existing
validator; each reader sits on an existing primitive; the wiring reuses the existing chain
convention.

## Architecture Decision — mirror `audit-reference-index-drift.ts`

The validator's twin already exists: `issues/.scripts/audit-reference-index-drift.ts` is a
drift validator built as a pure core (`auditReferenceIndexDriftFromInputs`) fed by an IO shell
(`gitDiffEntries` + `fs.readFileSync`), with inline `runSelfTest()` fixtures and local
`assert`/`assertThrows`, wired as exactly one `framework:verify` chain entry
(`docs:audit-drift`, `package.json:12`, body at `audit-reference-index-drift.ts:381-477`). The
new validator mirrors that shape:

- **Pure core:** `computeIndexDrift(declaredNames: Set<string>, exampleKeys: Set<string>): DriftReport`
  plus `assertConsumerCoverage(...)`. No filesystem access; deterministic; the unit the inline
  fixtures exercise.
- **IO shell:** the five readers + the `.env.example` parser feed live data into the pure core,
  exactly as the twin's IO shell feeds `auditReferenceIndexDriftFromInputs`.
- **Inline `runSelfTest()`** with `--self-test`, mirroring
  `audit-reference-index-drift.ts:381-442`. In-process / in-memory fixtures — NOT temp-dir
  fixture roots. Neither sibling validator uses a temp-dir fixture layer: `verify-secret-env.ts`
  self-tests in-process by mutating/restoring `process.env`
  (`verify-secret-env.ts:4-31`), and the twin feeds in-memory inputs to its pure core. The drift
  logic is pure set comparison, so in-memory fixtures cover both directions and the reconciled
  pass; reader correctness (where the completeness risk actually lives) is proven by the
  consumer-coverage self-assertion run against the live tree.
- **One chain entry:** the single `validators:verify-secret-env-index` invocation runs the
  inline self-tests first, then the live reconciliation check, in one process.

## The five readers — each on an existing primitive

1. **`resolveSecret("NAME", ...)` literals** — reuse the `@babel/parser` + `@babel/traverse`
   idiom already in the repo (`@babel/*` are deps, `package.json:73-74`; idiom used in
   `.claude/skills/dev-anonymize-dom/scripts/`). Collect `CallExpression` nodes whose callee is
   `resolveSecret` with a string-literal first argument, over non-test `.ts`. The only two live
   literals are `MONKEY_INDEXER_API_KEY`
   (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:210`) and
   `AHREFS_API_KEY`
   (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts:156`).
   **Exclude the secret-env self-test `verify-secret-env.ts` by explicit path**, not by test-glob
   alone: its `resolveSecret("SECRET_ENV_FIXTURE")` sits directly under `scripts/`, outside any
   `test/` directory (`verify-secret-env.ts:10,20`), so a glob-only exclusion would leak the
   fixture name into the declared set. Also exclude `**/*.test.ts`, `**/test/**`,
   `**/scripts/test/**`.
2. **literal-form `secret_env: "NAME"`** — reuse `isPackSecretEnvReference` and its string branch
   from `.claude/hooks/infrastructure/pack-manifest-shared.ts:124-132`. String-form only;
   input-indirected `{ secret_env: { input: "..." } }` stays dynamic and out of the static index.
   No real pack declares a string-form `secret_env` today, so this reader yields ∅ and is the
   clean zero-instance fixture.
3. **live registry `*_env` (Fork D)** — read `.spec/shared/infrastructure/deploy-accounts.yaml`
   each run, **validate it against its schema**
   (`.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`), then **collect every
   per-account key ending in `_env` by suffix iteration** over the validated raw object — NOT a
   hardcoded named-field list, and NOT via deploy-core's file-private `readRegistry` (which would
   drag deployment behavior into a validator). Today the live account declares
   `cf_account_id_env`/`cf_api_token_env`/`github_token_env` and no `build_token_uuid_env`
   (`deploy-accounts.yaml:4,5,9`), so the suffix read and the four typed
   `DeployAccountsRegistry` fields (`contracts.ts:7,8,12,13`) produce the identical set today; the
   suffix read is what stays drift-proof when a future `*_env` field is added without a code edit
   — the same silent-drift class this issue closes, one layer deeper. Execution pin: a strict
   parse into the typed `DeployAccountsRegistry` only exposes the four named keys, so the generic
   collection must iterate the schema-validated **raw** object's keys, not the typed view.
4. **ElevenLabs default** — import `FRAMEWORK_DEFAULT_SECRET_NAMES` from `../index` and read its
   `TAMDOMA_ELEVENLABS_API_KEY` entry. One TypeScript-owned spelling. The voice resolver is a
   Markdown subroutine, so the docs CITE the constant by name and keep stating the runtime
   fallback order; only the TS validator imports it
   (`.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md`,
   `integrations/hyperframes/secret-env.md`).
5. **active HTTP-runner integration credentials** — reuse the framework's own discovery seam
   `loadRegistry(repoRoot)` then `loadIntegrationConfig` per registry entry, exactly as
   `integrations/verify.ts:39-41` walks integrations and the runner does
   (`integrations/_runner.ts:81`, `integrations/_internal/registry.ts:68`). Do NOT glob
   `integrations/*/config.yaml`: the registry is the authoritative discovery seam, so the
   validator's active-credential view stays byte-identical to the runner's. Filter
   `status === 'active' && kind === 'http-runner'`, collect each profile's
   `credentials.api_key_env` (`integrations/_internal/config.ts:47,136`). Today that enumerates
   `SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`, `LENS_PROJECT_API_KEY_PROD`. Exclude
   `app.*_env` because the type system classifies only `credentials.api_key_env` as the credential
   slot (`integrations/_internal/types.ts:6-9`). Treat `loadRegistry` as discovery / shape
   validation only — do not call integration commands or perform credential resolution. If the
   dynamic-import boundary proves too heavy at implementation time, the smallest safe fallback is
   to factor a shared slug-discovery helper from the registry path, NOT to switch back to an
   unregistered config glob.

## Resolved Forks (from the two rebuttal addendums)

- **Validator name — adopt Codex's `verify-secret-env-index.ts` / `validators:verify-secret-env-index`.**
  Host-codebase fit decides: the script is a sibling of `verify-secret-env.ts` and its package
  entry mirrors `validators:verify-secret-env` (`package.json:46`). The secret-env-family name is
  more aligned with the local library boundary than Claude's independent `verify-credential-index`.
- **Registry reader shape — adopt Claude's `*_env` suffix collection (Fork D) + Codex's
  schema-validate-don't-import-deploy-core.** Settled Fork D requires reading `*_env` fields live
  so renames never break the validator; Codex's boundary point (validate against the schema, read
  as data, don't import deploy-core's private `readRegistry`) is correct and folded in. See reader
  #3 for the raw-object iteration pin.
- **Test architecture — in-process / inline self-tests, not temp-dir fixture roots.** Both
  rebuttals converged: Codex's rebuttal adopted the audit-validator inline-self-test shape,
  dropping its independent "temporary directory fixture roots" idea.
- **Shared constant — object keyed by semantic name** (`FRAMEWORK_DEFAULT_SECRET_NAMES.elevenLabsApiKey`),
  the validator consumes its values as a name set. Trivial pick; both leaned object.
- **Verification cadence — author unwired, prove self-tests, reconcile, wire last; full
  `framework:verify` is the final proof.** Adopt Codex's nuance: targeted checks during the middle
  steps, not a full-chain run after every tiny pure addition.

## Risks

- **R1 (high) — self-test fixture false-positive.** `resolveSecret("SECRET_ENV_FIXTURE")` in
  `verify-secret-env.ts:10,20` is a non-`test/` literal; a test-glob-only exclusion would
  enumerate it and force either a build red or `SECRET_ENV_FIXTURE` into `.env.example`. Smallest
  fix: explicit path-exclude the self-test script in reader #1. Verify with a fixture asserting
  `SECRET_ENV_FIXTURE` is absent from the declared set.
- **R2 (high) — wire-before-reconcile reds the chain.** Appending the chain entry while
  `.env.example` still holds stale names fails `framework:verify` instantly. Smallest fix:
  reconcile first, wire last. Verify by running the script standalone with `bun run` before wiring.
- **R3 (high) — harness write-block stalls the index reconcile and the deletion.**
  `.claude/settings.json:15-38` denies `.env*` writes/deletes in the Claude harness. Smallest fix:
  Fork J preflight — write-capable (Codex) runner or operator applies the index reconcile and the
  `.claude/.env.example` deletion. The validator itself reads via Bun `fs` inside a spawned process
  and is unaffected. Verify both mutations are committed.
- **R4 (med) — registry-discovery divergence.** A config-glob in reader #5 could enumerate a
  `planned`/`disabled`/unregistered integration credential. Smallest fix: reuse `loadRegistry` +
  `loadIntegrationConfig` with the `active`/`http-runner` filter (`integrations/verify.ts:39-41`).
  Verify with a fixture asserting only `seo-spider` and `lens` active credentials enumerate.
- **R5 (med) — doc deletion would red `docs:audit-drift`.** `secret-env-operator-setup.md` is
  linked from `.claude/docs/reference-index.md` and from `dev-cf-workers-deploy`,
  `dev-cf-workers-setup`, `dev-index-urls`; deleting it breaks index links inside `framework:verify`
  (`package.json:12`). Smallest fix: re-aim only (Fork H). Verify `framework:verify` green.
- **R6 (med) — registry over/under-collection.** Iterating named typed fields instead of the
  raw `*_env` suffix would silently miss a future field (defeating Fork D); importing deploy-core
  would drag deployment behavior into the validator. Smallest fix: schema-validate, then iterate
  the raw object's `*_env` keys. Verify with a fixture adding a synthetic `*_env` field and
  asserting it enters the declared set.
- **R7 (low) — ElevenLabs magic string.** Hardcoding `TAMDOMA_ELEVENLABS_API_KEY` in the
  validator instead of importing the shared constant lets validator and docs drift. Smallest fix:
  one exported constant, imported by the validator and cited by name in the docs.

## Ordered Execution Structure

Author everything write-safe first, reconcile under the Fork J preflight, wire last:

1. **Add `FRAMEWORK_DEFAULT_SECRET_NAMES`** to
   `.claude/skills/_shared/libraries/secret-env/index.ts` (pure addition; nothing reds).
2. **Author `verify-secret-env-index.ts`** (pure core + five readers + inline `runSelfTest()` +
   co-located maintenance note); exercise it directly with `bun run` before any wiring — confirm
   it self-tests green and reports the current live drift.
3. **Clear the Fork J preflight**, then **reconcile root `.env.example`** to exactly the declared
   set (empty values).
4. **Append one `validators:verify-secret-env-index`** script and add
   `&& bun run validators:verify-secret-env-index` to the `framework:verify` chain
   (`package.json:50`), beside `validators:verify-secret-env` — last, so the chain only ever sees a
   reconciled tree.
5. **Cite the shared constant** by name in the voice/Hyperframes Markdown.
6. **Eyeball `.claude/.env.example`**, migrate any unique still-needed framework secret name into
   the root example, then **delete `.claude/.env.example`**.
7. **Re-aim `.claude/docs/secret-env-operator-setup.md`** (replace the "no committed example"
   claim with a pointer to the root index; keep transport/redaction guidance).
8. **Run `bun run framework:verify` end-to-end** as the final proof.

### Workstream A — Shared constant (do first; pure addition)

- [ ] Add `export const FRAMEWORK_DEFAULT_SECRET_NAMES` (object keyed by semantic name, carrying
      `elevenLabsApiKey: 'TAMDOMA_ELEVENLABS_API_KEY'`) to
      `.claude/skills/_shared/libraries/secret-env/index.ts`.
- [ ] Confirm `bun run validators:verify-secret-env` still green (nothing consumes the constant
      yet); no full-chain run needed at this step.

### Workstream B — Validator + readers + fixtures (author unwired)

- [ ] Create `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
      mirroring `issues/.scripts/audit-reference-index-drift.ts`: pure `computeIndexDrift` +
      `assertConsumerCoverage` core, IO-shell readers + `.env.example` parser, inline
      `runSelfTest()`, `--self-test` flag, CLI entry.
- [ ] `.env.example` parser: accept names-only `KEY=` entries, ignore comments/blank lines,
      reject any non-empty value with a path-specific diagnostic.
- [ ] Reader #1: babel scan of non-test `.ts` for `resolveSecret("NAME", ...)`; explicit
      path-exclude `verify-secret-env.ts` plus `**/*.test.ts`/`**/test/**`/`**/scripts/test/**`.
- [ ] Reader #2: `isPackSecretEnvReference` string branch via `pack-manifest-shared.ts`; yields ∅
      today.
- [ ] Reader #3: live `*_env` suffix collection from `deploy-accounts.yaml`, schema-validated
      against `deploy-accounts.schema.json`, iterating the validated raw object's keys (no
      deploy-core import, no hardcoded field list).
- [ ] Reader #4: import `FRAMEWORK_DEFAULT_SECRET_NAMES` and read its ElevenLabs entry.
- [ ] Reader #5: `loadRegistry` + `loadIntegrationConfig` filtered to `active`/`http-runner`;
      collect `credentials.api_key_env`; exclude `app.*_env`; discovery/shape-validation only.
- [ ] Strict bidirectional 1:1 between the declared union and `.env.example` keys; dynamic
      per-client `api_key_env` carved out of both directions.
- [ ] Inline in-memory fixtures: declared-missing-from-example, example-key-without-consumer,
      reconciled-pass, uncovered-known-consumer, `SECRET_ENV_FIXTURE`-absent, browser-pack
      dynamic-name exclusion, inactive-integration exclusion, integration app-config exclusion,
      non-empty-example-value rejection, and a synthetic-`*_env`-field-enters-declared-set case.
- [ ] Co-locate a short maintenance note: "new credential-resolution mechanism => add a reader +
      a coverage row."
- [ ] Run the script standalone with `bun run`; confirm self-tests green and it reports the
      current live drift (before any reconcile).

### Workstream C — Reconcile the index, then wire (Fork J preflight first)

- [ ] Clear the Fork J preflight (write-capable runner or operator).
- [ ] Read current root `.env.example`; set it to exactly the declared set, empty values:
      `MONKEY_INDEXER_API_KEY`, `AHREFS_API_KEY`, `TAMDOMA_ELEVENLABS_API_KEY`, live registry
      `*_env` (`TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`,
      `TAMDOMA_GITHUB_REPO_TOKEN`, plus any optional `build_token_uuid_env`),
      `SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`, `LENS_PROJECT_API_KEY_PROD`.
      Stale names (`SEO_SPIDER_SSH_HOST`, `SEO_SPIDER_SSH_USER`, `BROWSER_CORE_RUNTIME_DIR`,
      `GITHUB_TOKEN`, `GH_TOKEN`, undeclared `TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID`) drop out as the
      automatic output of the reverse check, not a hand-curated pass.
- [ ] Append one `validators:verify-secret-env-index` script and add
      `&& bun run validators:verify-secret-env-index` to the `framework:verify` chain
      (`package.json:50`), beside `validators:verify-secret-env`.

### Workstream D — Remove redundant example, re-aim doc

- [ ] Eyeball `.claude/.env.example`; confirm it holds only Discord placeholders and channel-name
      guidance; migrate any unique still-needed framework secret name into the root example first.
- [ ] Delete `.claude/.env.example`.
- [ ] Cite `FRAMEWORK_DEFAULT_SECRET_NAMES` by name in
      `.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md` and
      `integrations/hyperframes/secret-env.md`.
- [ ] Re-aim `.claude/docs/secret-env-operator-setup.md`: replace the "no committed example" claim
      with a pointer to the root index; keep transport/redaction guidance.

## Review Addendum

Pending the C-phase check. The validator's own self-tests plus the consumer-coverage
self-assertion are the in-band regression guard; the C-phase review confirms surface completeness
against the live tree.

## Regression Checklist

- [ ] `bun run framework:verify` green end-to-end.
- [ ] New validator fails on an injected drift in BOTH directions and on an uncovered known
      consumer; passes on the reconciled tree.
- [ ] `validators:verify-secret-env`, `integrations:verify`, `test:ahrefs-env-runner`,
      `test:index-urls-runner`, and `lifecycle.ts --self-test` (broadcast round-trip) still pass
      (all already in the chain, `package.json:50`).
- [ ] Discord broadcast seam (`issues/config.yaml`, `.claude/settings.json`,
      `issues/.scripts/lifecycle.ts`) byte-unchanged.
- [ ] Exactly one committed `.env.example` remains (repo root); `.claude/.env.example` removed.
- [ ] `docs:audit-drift` green after the doc re-aim (no broken-link failure).

## Rollout Notes

- **Runner choice:** prefer running the whole implementation in the write-capable (Codex) harness
  so the two `.env*` mutations (index reconcile + deletion) happen in one place; otherwise the
  operator applies exactly those steps. No committed `.claude/settings.json` change either way
  (Fork J).
- **Wire-last discipline:** the chain entry is appended only after the index is reconciled, so
  `framework:verify` never contains a known-failing step.

## Done Means

One enforced, names-only root `.env.example` is the single framework credential index across all
five declaration surfaces; the `verify-secret-env-index` validator in `framework:verify` keeps it
honest in both directions and fails loudly when a known consumer is uncovered; the second example
file is gone; the operator doc agrees with the tree; and Discord broadcasting is untouched.

## Grounding Anchors

- issues/open/unify-credential-env/planning/plan.md
- package.json (framework:verify chain, validators:verify-secret-env, @babel/* deps)
- issues/.scripts/audit-reference-index-drift.ts
- .claude/skills/_shared/libraries/secret-env/index.ts
- .claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts
- .claude/hooks/infrastructure/pack-manifest-shared.ts
- .claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts
- .claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json
- .spec/shared/infrastructure/deploy-accounts.yaml
- integrations/verify.ts
- integrations/_runner.ts
- integrations/_internal/registry.ts
- integrations/_internal/config.ts
- integrations/_internal/http-runner/profile.ts
- integrations/_internal/types.ts
- integrations/seo-spider/config.yaml
- integrations/lens/config.yaml
- .claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md
- integrations/hyperframes/secret-env.md
- .claude/docs/secret-env-operator-setup.md
- .claude/docs/reference-index.md
- .claude/settings.json
- issues/config.yaml

## Doc/Code Tensions

- **Validator naming (resolved, not a doc tension).** Claude's independent position named the
  script `verify-credential-index.ts`; Codex named it `verify-secret-env-index.ts`. The live
  package convention (`validators:verify-secret-env` -> `verify-secret-env.ts`, `package.json:46`)
  makes the secret-env-family name the host-aligned choice. Synthesis adopts
  `verify-secret-env-index.ts` / `validators:verify-secret-env-index`.
- **Registry reader: typed named fields vs. live `*_env` suffix (resolved).** The typed
  `DeployAccountsRegistry` exposes four named `*_env` keys (`contracts.ts:7,8,12,13`); the live
  account declares three (`deploy-accounts.yaml:4,5,9`). Fork D requires a live `*_env` suffix read
  so renames/new fields never break the validator. Resolution: schema-validate against
  `deploy-accounts.schema.json`, then iterate the validated raw object's `*_env` keys — equal to
  the typed list today, drift-proof tomorrow, without importing deploy-core.
- **`loadRegistry` dynamic-import boundary (confirmed).** `loadRegistry` is the runner's discovery
  seam (`integrations/verify.ts:39-41`, `integrations/_runner.ts:81`,
  `integrations/_internal/registry.ts:68`) and the correct discovery primitive for reader #5;
  treat it as discovery/shape validation only, with a shared slug-discovery helper as the fallback
  if its dynamic imports prove heavy — never an unregistered config glob.
- **Inherited grounding from planning (confirmed).** All planning-phase Doc/Code Tensions remain
  resolved as recorded in `../planning/plan.md`; this implementation pass introduced no new
  doc-versus-live divergence beyond the two naming/reader resolutions above.

## Addendum Log

- Scaffolded with planning import. Implementation detail deferred until planning was approved.
- Implementation synthesis: merged both consultant independent positions and both owned rebuttal
  addendums into one execution brief. Architecture mirrors `audit-reference-index-drift.ts` (pure
  core + IO shell + inline self-tests + one chain entry). Five readers each on an existing
  primitive. Resolved two residual forks on host-codebase evidence: validator name =
  `verify-secret-env-index.ts` / `validators:verify-secret-env-index` (Codex, family fit);
  registry reader = live `*_env` suffix collection schema-validated without importing deploy-core
  (Claude's Fork D correction + Codex's boundary point). Converged on in-process inline self-tests
  (not temp-dir fixture roots), the shared `FRAMEWORK_DEFAULT_SECRET_NAMES` object, reconcile-then-
  wire ordering, and the Fork J runner preflight with no committed `settings.json` change. No open
  fork remains; phase awaits operator approval to begin execution.
