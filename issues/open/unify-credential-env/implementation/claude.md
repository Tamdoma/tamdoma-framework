# Position

Planning is settled and execution-ready; the four workstreams (canonical index, validator +
wiring + fixtures, redundant-file removal, doc reconciliation) carry no open fork. The
implementation question is therefore not *what* but *how to sequence it and what existing shapes
to reuse*. Three implementation facts dominate, all grounded in the live tree:

1. **The validator's twin already exists in the repo.** `issues/.scripts/audit-reference-index-drift.ts`
   is a drift-detecting validator built as a pure, fully-testable core
   (`auditReferenceIndexDriftFromInputs`) fed by an IO shell, with inline `--self-test` fixtures and
   `assert`/`assertThrows` helpers, wired as exactly one `framework:verify` chain entry
   (`docs:audit-drift`, `package.json:12`). The new validator should mirror this shape, not invent a
   parallel one. That single decision satisfies the planning constraint "the only NEW chain entry is
   the secret-env index validator itself" (`planning/plan.md` finding 7) while keeping both the
   diff-engine fixtures and the live tree check inside one invocation.

2. **Execution order is load-bearing.** The root `.env.example` must be reconciled to the true
   declared set *before* the `validators:*` entry is appended to `framework:verify`
   (`package.json:50`). Wire first and the very first chain run reds on drift that has not been fixed
   yet. Reconcile first, wire last.

3. **The `.env*` write-block (Fork J) gates two of the four workstreams.** `.claude/settings.json:15-38`
   denies writing/deleting `.env*` in the Claude harness, so the index reconcile and the
   `.claude/.env.example` deletion must run in a write-capable runner (Codex) or be operator-applied.
   The validator itself is unaffected: like its twin, it reads files through `fs.readFileSync` inside
   a spawned Bun process, outside the tool-permission layer (`issues/.scripts/audit-reference-index-drift.ts:320`).

The smallest-net-complexity path reuses every existing primitive: the babel idiom already in the
repo, the pack-manifest helpers, the typed registry read, the integration registry loader, and the
audit-validator architecture. No new convention, no new abstraction type, no new placement location.

# Recommended Direction

**Validator architecture — mirror `audit-reference-index-drift.ts`.** One `.ts` script sibling to
`verify-secret-env.ts` under `.claude/skills/_shared/libraries/secret-env/scripts/`, split into a
pure core and an IO shell:

- Pure core `computeIndexDrift(declaredNames: Set<string>, exampleKeys: Set<string>): DriftReport`
  plus `assertConsumerCoverage(...)`. No filesystem access; deterministic; the unit the fixtures
  exercise.
- IO shell: the five readers + the `.env.example` parser feed live data into the pure core, exactly
  as the twin's `gitDiffEntries` + `fs.readFileSync` feed `auditReferenceIndexDriftFromInputs`
  (`issues/.scripts/audit-reference-index-drift.ts:444-477`).
- Inline `runSelfTest()` with `--self-test`-style fixtures (both drift directions, reconciled pass,
  uncovered-consumer) using local `assert`/`assertThrows`, mirroring
  `issues/.scripts/audit-reference-index-drift.ts:367-442`.
- The single `framework:verify` entry runs the fixture self-tests **then** the live reconciliation in
  one invocation, so the diff engine is regression-protected and the real tree is enforced in the
  same chain step.

**The five readers, each on an existing primitive:**

1. **`resolveSecret("NAME", ...)` literals** — reuse the `@babel/parser` + `@babel/traverse` idiom
   already present in the repo (`@babel/*` are declared dependencies, `package.json:73-74`, and
   already used by `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` and
   `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`). Collect
   `CallExpression` nodes whose callee is `resolveSecret` with a string-literal first argument over
   non-test `.ts`. The only two live literals are `MONKEY_INDEXER_API_KEY`
   (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:210`) and `AHREFS_API_KEY`
   (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts:156`). **Exclude the
   secret-env self-test `verify-secret-env.ts` by explicit path**, not by test-glob: its
   `resolveSecret("SECRET_ENV_FIXTURE")` lives directly under `scripts/`, outside any `test/` directory
   (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts:10,20`), so glob exclusion
   alone would let the fixture name leak into the declared set.
2. **literal-form `secret_env: "NAME"`** — reuse `isPackSecretEnvReference` and its string branch from
   `.claude/hooks/infrastructure/pack-manifest-shared.ts:124-132`. No real pack declares a string-form
   `secret_env` today, so this reader yields the empty set and is the cleanest zero-instance fixture.
3. **live registry `*_env`** — read `*_env` values from
   `.spec/shared/infrastructure/deploy-accounts.yaml` each run through the existing typed read, so a
   rename never breaks the validator (Fork D).
4. **ElevenLabs default** — add one exported `FRAMEWORK_DEFAULT_SECRET_NAMES` constant (carrying
   `TAMDOMA_ELEVENLABS_API_KEY`) to `.claude/skills/_shared/libraries/secret-env/index.ts`; the
   validator imports it from `../index`; the Markdown voice/Hyperframes surfaces cite it by name
   (`.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md`,
   `integrations/hyperframes/secret-env.md`).
5. **active HTTP-runner integration credentials** — reuse `loadRegistry` + `loadIntegrationConfig`
   exactly as `integrations/verify.ts:39-41` does, then filter `kind === 'http-runner' && status ===
   'active'` and collect each profile's `credentials.api_key_env`
   (`integrations/_internal/config.ts:47,136`). Do **not** glob `integrations/*/config.yaml`: the
   registry is the discovery seam, so the validator's view of active credentials can never diverge from
   the runner's. The adjacent `app.*_env` fields stay out (Fork I) because the type system classifies
   only `credentials.api_key_env` as the credential slot (`integrations/_internal/types.ts:6-9`).

**Ordered execution (green at every commit):**

1. Add `FRAMEWORK_DEFAULT_SECRET_NAMES` to the secret-env library (pure addition, nothing reds).
2. Author the validator (pure core + five readers + inline fixtures); exercise it directly with
   `bun run` before any wiring.
3. Clear the Fork J preflight, then reconcile the root `.env.example` to the declared set.
4. Append the one `validators:verify-credential-index` entry to `framework:verify` (last, so the chain
   only ever sees a reconciled tree).
5. Cite the shared constant from the voice/Hyperframes Markdown.
6. Eyeball `.claude/.env.example`, migrate any unique still-needed name, then delete it.
7. Re-aim `.claude/docs/secret-env-operator-setup.md` (replace the "no committed example" claim with a
   pointer; never delete the file).
8. Run `bun run framework:verify` end-to-end.

**Runner choice:** prefer running the whole implementation in the write-capable (Codex) harness so the
two `.env*` mutations and the deletion happen in one place; otherwise have the operator apply exactly
those steps. No committed `.claude/settings.json` change either way (Fork J).

# Risks

- **R1 (high) — self-test fixture false-positive.** `resolveSecret("SECRET_ENV_FIXTURE")` in
  `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts:10,20` is a non-`test/`
  literal; a test-glob-only exclusion enumerates it, forcing either a build red or `SECRET_ENV_FIXTURE`
  into `.env.example`. Smallest fix: explicit path-exclude the self-test script in reader #1. Verify
  with a fixture asserting `SECRET_ENV_FIXTURE` is absent from the declared set.
- **R2 (high) — wire-before-reconcile reds the chain.** Appending the chain entry while
  `.env.example` still holds stale names (`SEO_SPIDER_SSH_HOST`, `BROWSER_CORE_RUNTIME_DIR`,
  `GITHUB_TOKEN`, etc.) fails `framework:verify` instantly. Smallest fix: reconcile first, wire last.
  Verify by running the script standalone with `bun run` before wiring.
- **R3 (high) — harness write-block stalls workstreams 1 and 3.** `.claude/settings.json:15-38` blocks
  `.env*` writes/deletes in the Claude harness. Smallest fix: Fork J preflight — Codex runner or
  operator applies the index reconcile and the `.claude/.env.example` deletion. Verify both are
  committed.
- **R4 (med) — registry-discovery divergence.** A config-glob in reader #5 could enumerate a
  `planned`/`disabled` or unregistered integration credential. Smallest fix: reuse `loadRegistry` +
  `loadIntegrationConfig` with the `active`/`http-runner` filter (`integrations/verify.ts:39-41`).
  Verify with a fixture asserting only `seo-spider` and `lens` active credentials enumerate.
- **R5 (med) — doc deletion would red `docs:audit-drift`.** `secret-env-operator-setup.md` is linked
  from `.claude/docs/reference-index.md`; deleting it breaks index links inside `framework:verify`
  (`package.json:12`). Smallest fix: re-aim only (Fork H). Verify `framework:verify` green.
- **R6 (low) — ElevenLabs magic string.** Hardcoding `TAMDOMA_ELEVENLABS_API_KEY` in the validator
  instead of importing the shared constant lets the validator and the cited docs drift. Smallest fix:
  one exported constant, imported by the validator and cited by name in the docs. Verify both reference
  the same symbol.

# Simpler Alternative

- **Reader #1 via focused regex instead of babel.** A single pattern
  `/resolveSecret\(\s*["']([A-Z0-9_]+)["']/` over non-test `.ts` covers the only two live call sites,
  both fixed first-argument string literals, and drops the babel surface from this validator. Tradeoff:
  a regex can match the token inside a comment or unrelated string; babel is comment/string-safe.
  Recommendation: keep the planning decision (babel) because `@babel/*` is already a repo dependency and
  already used in `.claude/skills/dev-anonymize-dom/scripts/`, so it adds no new surface and is the more
  robust reader. The regex remains a defensible fallback if babel traversal proves heavy for two sites.
  Either way, still exclude the self-test script by explicit path (R1).
- **Single-runner execution.** Run the entire implementation in the write-capable (Codex) harness so
  Fork J is cleared once, rather than splitting the four workstreams across two runners.

# Checklist

### Workstream A — Shared constant (do first; pure addition)

- [ ] Add `export const FRAMEWORK_DEFAULT_SECRET_NAMES` (carrying `TAMDOMA_ELEVENLABS_API_KEY`) to
      `.claude/skills/_shared/libraries/secret-env/index.ts`.
- [ ] Confirm `bun run validators:verify-secret-env` and `bun run framework:verify` still green (nothing
      consumes the constant yet).

### Workstream B — Validator + readers + fixtures (author unwired)

- [ ] Create `.claude/skills/_shared/libraries/secret-env/scripts/verify-credential-index.ts` mirroring
      `issues/.scripts/audit-reference-index-drift.ts`: pure `computeIndexDrift` + `assertConsumerCoverage`
      core, IO-shell readers, inline `runSelfTest()`, `if (require.main === module)`.
- [ ] Reader #1: babel scan of non-test `.ts` for `resolveSecret("NAME", ...)`; explicit path-exclude
      `verify-secret-env.ts` and `**/*.test.ts`/`**/test/**`/`**/scripts/test/**`.
- [ ] Reader #2: `isPackSecretEnvReference` string branch via `pack-manifest-shared.ts`; yields ∅ today.
- [ ] Reader #3: live `*_env` from `.spec/shared/infrastructure/deploy-accounts.yaml`.
- [ ] Reader #4: import `FRAMEWORK_DEFAULT_SECRET_NAMES`.
- [ ] Reader #5: `loadRegistry` + `loadIntegrationConfig` filtered to `active`/`http-runner`; collect
      `credentials.api_key_env`; exclude `app.*_env`.
- [ ] Strict bidirectional 1:1 between the declared union and `.env.example` keys; dynamic per-client
      `api_key_env` carved out of both directions.
- [ ] Inline fixtures: declared-missing-from-example, example-key-without-consumer, reconciled-pass,
      uncovered-known-consumer, `SECRET_ENV_FIXTURE`-absent.
- [ ] Co-locate a short maintenance note: "new credential-resolution mechanism => add a reader + a
      coverage row."
- [ ] Run the script standalone with `bun run` and confirm it self-tests green and reports current live
      drift (before any reconcile).

### Workstream C — Reconcile the index, then wire (Fork J preflight first)

- [ ] Clear the Fork J preflight (write-capable runner or operator).
- [ ] Read the current root `.env.example`; set it to exactly the declared set, empty values:
      `MONKEY_INDEXER_API_KEY`, `AHREFS_API_KEY`, `TAMDOMA_ELEVENLABS_API_KEY`, live registry `*_env`
      (`TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`, plus any
      optional `build_token_uuid_env`), and `SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`,
      `LENS_PROJECT_API_KEY_PROD`.
- [ ] Append one `validators:verify-credential-index` script and add `&& bun run
      validators:verify-credential-index` to the `framework:verify` chain (`package.json:50`), beside
      `validators:verify-secret-env`.

### Workstream D — Remove redundant example, re-aim doc

- [ ] Eyeball `.claude/.env.example`; migrate any unique still-needed framework secret name into the root
      example; then delete `.claude/.env.example`.
- [ ] Cite `FRAMEWORK_DEFAULT_SECRET_NAMES` by name in
      `.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md` and
      `integrations/hyperframes/secret-env.md`.
- [ ] Re-aim `.claude/docs/secret-env-operator-setup.md`: replace the "no committed example" claim with a
      pointer to the root index; keep transport/redaction guidance.

### Verification / regression

- [ ] `bun run framework:verify` green end-to-end.
- [ ] New validator fails on an injected drift (both directions) and on an uncovered known consumer; passes
      on the reconciled tree.
- [ ] `validators:verify-secret-env`, `integrations:verify`, `test:ahrefs-env-runner`,
      `test:index-urls-runner`, and `lifecycle.ts --self-test` still pass (all already in the chain).
- [ ] Discord broadcast seam (`issues/config.yaml`, `.claude/settings.json`, `issues/.scripts/lifecycle.ts`)
      byte-unchanged.
- [ ] Exactly one committed `.env.example` remains (repo root).

## Rebuttal Addendum

Responding to Codex's independent implementation position. I re-grounded every claim below
against the live surfaces before answering; I did not read Codex's (separately-owned) rebuttal
addendum. The two positions are strongly convergent on shape — sibling validator, five
schema-aware readers, shared ElevenLabs constant, reconcile the root index, delete the second
example, re-aim the doc. Four sharpenings remain, all grounded; none needs the user.

**1. Registry reader (#3): collect by `*_env` suffix (Fork D), not a fixed four-name list — but
adopt Codex's "don't import deploy-core" point.** Codex's reader enumerates four named registry
fields: `cf_account_id_env`, `cf_api_token_env`, optional `build_token_uuid_env`, optional
`github_token_env` (codex independent position, reader #3). Those are exactly the typed fields on
`DeployAccountsRegistry` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:7,8,12,13`),
and the live registry declares three of them today —
`cf_account_id_env`/`cf_api_token_env`/`github_token_env`, no `build_token_uuid_env` set
(`.spec/shared/infrastructure/deploy-accounts.yaml:4,5,9`). So today Codex's named list and Fork
D's generic read produce the *identical* set. The divergence is drift-proofing: Fork D settled on
"read live each run from `deploy-accounts.yaml` `*_env` fields … so renames never break the
validator" (`planning/plan.md` finding 4, Fork D), i.e. collect every per-account key ending in
`_env`. A name-bound reader silently misses a future fifth `*_env` field and requires a manual
edit to notice it — the exact silent-drift pattern this issue exists to close, one layer deeper
inside the registry surface. **Where Codex is right:** do not reach the value through deploy-core's
file-private `readRegistry`; that drags deployment behavior into a validator. Validate the registry
against its schema and read it as data. **Reconciliation:** schema-validate the registry, then
collect names by `*_env` key-suffix iteration over each account object, not a hardcoded four-name
list. Concrete pin for execution: a strict parse into the typed `DeployAccountsRegistry` only
exposes the four named keys, so generic collection must iterate the schema-validated raw object's
keys — that is the choice that honors both Codex's boundary-validation and Fork D's
add-a-field-without-a-code-edit intent.

**2. HTTP-runner reader (#5): discover through `loadRegistry`, not a config-folder glob.** Codex's
reader #5 says "enumerate integration config folders, call `loadIntegrationConfig`" (codex
independent position, reader #5). The folder glob is the weaker discovery mechanism. The
framework's own discovery seam is `loadRegistry(repoRoot)` then `loadIntegrationConfig` per
registry entry — that is exactly how `integrations/verify.ts` walks integrations
(`integrations/verify.ts:39-41`), and the runner discovers the same way
(`integrations/_runner.ts:81`, `integrations/_internal/registry.ts:68`). A folder glob can diverge
from the registry — enumerating an unregistered folder, or missing the registry's authoritative
set — whereas going through `loadRegistry` makes the validator's view of active credentials
byte-identical to the runner's. This is my R4 made concrete: reuse the discovery seam. Codex
applies this same "reuse the existing primitive" principle for `loadIntegrationConfig` and the
deploy-core warning; reader #5 just picked the weaker seam. We already agree on the rest of #5 —
filter `status: active` + `kind: http-runner`, collect `credentials.api_key_env`, exclude
`app.*_env` because the type system classifies only the credential slot as the credential
(`integrations/_internal/types.ts:6-9`).

**3. Execution ordering: reconcile the index BEFORE wiring the chain entry — Codex's checklist
inverts this.** Codex's checklist wires `validators:verify-secret-env-index` into `framework:verify`
(checklist item 7) and only then rewrites the root `.env.example` (checklist item 8). Wiring a
strict bidirectional validator while the example still holds stale names
(`SEO_SPIDER_SSH_HOST`, `BROWSER_CORE_RUNTIME_DIR`, `GITHUB_TOKEN`, undeclared
`TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID`) reds the very next `framework:verify` run. This is not a
cosmetic ordering nit: the reconcile is precisely the Fork-J-blocked step
(`.claude/settings.json:15-38` denies `.env*` writes in the Claude harness), so Codex's order
risks committing a wired-but-red chain whose only fix is the operation that is itself blocked — a
wedged tree. Reverse it: clear the Fork J preflight, reconcile first, append the chain entry last,
so `framework:verify` only ever sees the validator wired against an already-green tree.

**4. Test architecture: keep the in-process / inline self-test idiom, not temp-dir fixture roots.**
Codex proposes "focused pure reader functions and fixture roots built in a temporary directory"
(codex Position). Temp-dir fixture roots are a test pattern neither sibling validator uses:
`verify-secret-env.ts` is an in-process self-test that mutates `process.env`, asserts, and restores
(`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts:4-31`), and the twin
`issues/.scripts/audit-reference-index-drift.ts` feeds in-memory inputs to a pure core via an
inline `runSelfTest()`. Reconciliation that gets equal coverage without the heavier, OS-dependent
fixture layer: a pure `computeIndexDrift(declaredNames, exampleKeys)` core exercised by in-memory
fixtures for both drift directions and the reconciled pass, plus the planning brief's
consumer-coverage self-assertion run against the *live* tree — which is where reader correctness
(the place the completeness risk actually lives) is best proven. Temp-dir fixtures are avoidable
here because the drift logic is pure set comparison and the readers are better proven against the
real tree than against reconstructed files.

**Convergences worth recording so synthesis treats them as settled.** Codex names the secret-env
fixture-script exclusion explicitly ("exclude … the secret-env verifier fixture script"), so we
agree `SECRET_ENV_FIXTURE` must not enter the declared set; I only add the mechanism — exclude it
by explicit path, because it sits directly under `scripts/`, not `scripts/test/`, so a test-glob
alone would leak it (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts:10,20`).
We also align on: validator placement (sibling to `verify-secret-env.ts`), babel for reader #1,
string-form-only `secret_env` via `pack-manifest-shared.ts`, one shared
`FRAMEWORK_DEFAULT_SECRET_NAMES` constant the TS validator imports and the Markdown docs cite,
deletion of `.claude/.env.example`, re-aim (never delete) `secret-env-operator-setup.md`, the
runner-preflight handling of the `.env*` block with no committed `settings.json` change, and no
broad repo-wide `*_env` scan. One trivial, non-fork pick for synthesis: Codex models the shared
constant as an object (`FRAMEWORK_DEFAULT_SECRET_NAMES.elevenLabsApiKey`) and I modeled a flat
readonly string array; the validator consumes the constant's *values* as a name set either way, so
a flat array unions most directly while an object keyed by semantic name reads better — pick one,
it is not a fork.

**Net.** Adopt Codex's schema-validate-don't-import-deploy-core point and its full reader list,
with three corrections grounded in existing decisions and seams: registry reader collects by
`*_env` suffix (Fork D), reader #5 discovers via `loadRegistry` (the runner's seam), and reconcile
precedes wiring (because the reconcile is the Fork-J-blocked step). Keep the repo's in-process /
inline self-test idiom over temp-dir fixture roots. No residual decision needs the user — every
correction resolves against Fork D, the established discovery seam, the load-bearing ordering, and
the existing validator test convention.

## Addendum Log

- Independent implementation position written. Grounds the execution plan in the repo's existing drift
  validator twin (`issues/.scripts/audit-reference-index-drift.ts`): pure testable core + inline
  `--self-test` fixtures + one `framework:verify` chain entry. Keys the five readers to existing
  primitives (babel idiom, `pack-manifest-shared.ts`, typed registry read, `loadRegistry`/
  `loadIntegrationConfig`). Surfaces the confirmed self-test exclusion trap (`SECRET_ENV_FIXTURE` sits
  outside any `test/` dir), the reconcile-before-wire ordering constraint, and the Fork J write-block
  runner split.
- Rebuttal addendum written against Codex's independent implementation position (Codex's owned rebuttal
  not read). Strong convergence on shape. Four grounded sharpenings: (1) registry reader #3 collects by
  `*_env` key-suffix per Fork D rather than Codex's typed four-name list — equal today
  (`deploy-accounts.yaml:4,5,9`, `contracts.ts:7,8,12,13`) but drift-proof for a future field — while
  adopting Codex's "schema-validate, don't import deploy-core's private `readRegistry`" point; (2)
  reader #5 discovers via `loadRegistry` (the runner's seam, `integrations/verify.ts:39-41`,
  `integrations/_runner.ts:81`) not a config-folder glob; (3) reconcile-before-wire, because Codex's
  checklist wires (item 7) before reconciling (item 8) and the reconcile is the Fork-J-blocked step;
  (4) keep the in-process / inline self-test idiom (`verify-secret-env.ts:4-31`, the audit-drift twin)
  over temp-dir fixture roots. No residual fork needs the user.
