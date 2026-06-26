# Position

The plan's shape is correct and low-complexity: one names-only root index, one validator
appended to the existing `framework:verify` chain (package.json:50), delete the redundant
example, re-aim the doc. It reuses existing primitives and adds no parallel pattern, which is
the right call - `validators:verify-secret-env` (package.json:46) already establishes the
"validator script under `.claude/skills/_shared/libraries/secret-env/scripts/`, wired as a
`validators:*` entry" convention, and the new validator should be a sibling there.

My position is that the planning decisions are sound but the issue's real difficulty is
concentrated in two places the brief should not let implementation underestimate:

1. **The validator is only as good as the completeness of its declaration-surface list.**
   The issue exists because a credential (`MONKEY_INDEXER_API_KEY`) drifted silently; the
   ElevenLabs finding proves the framework already resolves a secret through a *fourth*
   mechanism outside the seed's three surfaces
   (`.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md`,
   `integrations/hyperframes/secret-env.md`). A validator that enumerates a fixed list of
   surfaces will silently fail to demand any future credential resolved through a *fifth*
   mechanism - re-creating the exact silent-drift hole this issue is meant to close, just one
   layer deeper. The forward check cannot catch what it does not enumerate.

2. **The harness permission guard blocks the very file operations the issue requires.**
   `.claude/settings.json:15-38` denies `Read`, `Edit`, and `Write` on `**/.env.*` and any
   `Bash` command whose text contains `.env` (`Bash(* .env*)`, `Bash(*\.env*)`,
   `Bash(*/.env*)`). `.env.example` and `.claude/.env.example` both match `**/.env.*`. So an
   implementing agent cannot edit the root `.env.example`, cannot delete `.claude/.env.example`
   (any `rm`/`git rm` path contains `/.env`), and cannot read either file to diff it. This is
   not a planning blocker, but it is a hard execution blocker that the implementation plan must
   resolve up front rather than discover mid-run.

Everything else (Forks B-H) is settled and I agree with the resolutions.

# Recommended Direction

1. **Enumerate with the codebase's existing parsers, not bespoke regex.**
   - `resolveSecret("NAME", ...)` literals: scan non-test `.ts` with `@babel/parser` +
     `@babel/traverse` (already dependencies, package.json:73-74, and already the parsing
     approach used by `verify-astro-architecture.js`). An AST scan avoids matching the literal
     inside comments/strings and avoids the `SECRET_ENV_FIXTURE` self-test by excluding
     `**/*.test.ts`, `**/test/**`, `**/scripts/test/**`, and the secret-env library's own
     `scripts/` (Fork F).
   - `secret_env: "NAME"` literal form: reuse the typed helper
     `isPackSecretEnvReference` in `.claude/hooks/infrastructure/pack-manifest-shared.ts`
     rather than re-implementing the binding shape; only the string form is a fixed secret
     name, the `{ input: ... }` form names a caller input and must be skipped
     (`.claude/schemas/browser-pack.schema.yaml:133`). Zero real packs exist today, so this
     surface must no-op cleanly on absence, not throw.
   - Registry `*_env`: read `.spec/shared/infrastructure/deploy-accounts.yaml` through the
     same typed config read the deploy skills already use, and collect every per-account field
     whose key ends in `_env` (Fork D), so `build_token_uuid_env` and future fields are covered
     without code edits.

2. **Give the ElevenLabs name ONE shared declaration site, not a magic constant.** Export a
   single small constant from the secret-env library (e.g. a
   `FRAMEWORK_DEFAULT_SECRET_NAMES = ["TAMDOMA_ELEVENLABS_API_KEY"]`) that the validator
   imports as its fourth surface, and reference that same constant from the voice-resolution
   path/doc so the resolver and the validator cannot drift apart
   (`.claude/skills/_shared/libraries/secret-env/index.ts` is the natural home, beside
   `resolveSecret`). This keeps the "fourth surface" honest and DRY instead of a hardcoded
   string buried in the validator.

3. **Add a coverage self-assertion so a new resolution mechanism is loud.** The validator's
   own fixtures should include an assertion that each known live consumer
   (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:210`,
   `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts:156`, the
   ElevenLabs constant) is reachable through exactly one enumerated surface. This converts the
   "what if a fifth mechanism appears" risk into a test that fails when a credential consumer
   is not covered by any surface.

4. **Front-load the permission reality in the implementation plan.** The implementation phase
   must either (a) have the operator perform the `.env.example` edit and the
   `.claude/.env.example` deletion, or (b) add a narrowly scoped `allow` for exactly those two
   paths to `.claude/settings.json`. The validator itself reads `.env.example` via Bun `fs`
   inside the spawned process, which is unaffected by the tool-permission deny rules, so only
   the authoring/deletion steps need the carve-out.

5. **Re-aim, never delete, the doc** (`.claude/docs/secret-env-operator-setup.md`) - it is
   linked from `.claude/docs/reference-index.md` and from the cf-workers and dev-index-urls
   skills, and `docs:audit-drift` inside `framework:verify` would fail on a broken link
   (Fork H). The smallest safe edit is the opening "no committed example" sentence.

# Risks

Severity-ordered:

1. **(High) Surface-completeness illusion.** The validator can pass while a credential
   resolved through an un-enumerated mechanism is missing from the index - the original bug,
   re-created. Smallest mitigation: Recommended-Direction item 3 (consumer-coverage
   self-assertion). Verification: a fixture that adds a fake credential through a non-enumerated
   path and asserts the coverage check fails.
2. **(High) Permission guard blocks the file ops.** Implementation stalls when Edit/Write on
   `.env.example` and deletion of `.claude/.env.example` are denied (settings.json:15-38).
   Mitigation: item 4, resolved before execution starts. Verification: confirm the chosen path
   (operator edit or scoped allow) actually lets the two files change.
3. **(Medium) ElevenLabs has no scannable code site.** A hardcoded constant in the validator
   silently diverges from the resolver if the default key is ever renamed. Mitigation: item 2
   (one shared constant). Verification: the resolver path and validator both reference the same
   export.
4. **(Medium) Reverse-check false failures on intentionally-excluded names.** If the index or
   the validator accidentally includes a Discord name, `SITE_PASSWORD`, a public ID, or a test
   fixture, strict 1:1 will fail. Mitigation: the index allowlist and the test-surface
   exclusion are explicit (Forks B, C, F). Verification: a fixture with each excluded name
   present in the example asserts a failure, and a clean tree asserts a pass.
5. **(Low) Read-blocked authoring.** The exact current contents of both example files are
   unverifiable here; the `.claude/.env.example` eyeball gate (Fork G) depends on the operator.
   Mitigation: Workstream 3 gate. Verification: operator confirmation captured before deletion.
6. **(Low) Broadcast seam regression.** A careless validator that reads the broadcast block, or
   a stray edit to `lifecycle.ts`, would break the kept-as-is seam. Mitigation: the validator
   must not touch `broadcast.*` (Fork B). Verification: `lifecycle.ts --self-test` broadcast
   round-trip stays green and the seam files are byte-unchanged.

# Simpler Alternative

If wiring the ElevenLabs fourth surface and the AST scan prove disproportionate to the
payoff, the smaller version that still satisfies the operator's decisions is: keep the three
mechanical surfaces (non-test `resolveSecret` literals via AST, literal `secret_env`, live
registry `*_env`) and treat the small set of non-scannable framework-default names as a single
explicit `FRAMEWORK_DEFAULT_SECRET_NAMES` constant the validator folds into its declared set
(currently just `TAMDOMA_ELEVENLABS_API_KEY`). This drops Recommended-Direction item 3's
self-assertion and accepts that adding a new bespoke resolver requires a human to extend the
constant. It is lower fidelity - it trusts a human to keep the constant current - but it still
delivers a single enforced index and strict bidirectional checking, and it is meaningfully
less code. I would accept this only if item 2's shared-constant placement is still honored, so
the resolver and validator do not drift; I would not accept dropping the bidirectional check
or the test-surface exclusion.

# Checklist

- [ ] Validator script authored as a sibling under
      `.claude/skills/_shared/libraries/secret-env/scripts/`, wired as a `validators:*` entry
      in the `framework:verify` chain (package.json:50).
- [ ] `resolveSecret` enumeration uses `@babel/parser`/`@babel/traverse`, excludes all test
      surfaces and the secret-env self-test, and yields exactly `MONKEY_INDEXER_API_KEY` +
      `AHREFS_API_KEY` today.
- [ ] `secret_env` enumeration reuses `pack-manifest-shared.ts` helpers, string-form only,
      no-ops on zero packs.
- [ ] Registry enumeration reads `deploy-accounts.yaml` live, collecting every `*_env` field.
- [ ] `TAMDOMA_ELEVENLABS_API_KEY` enumerated via a single shared `secret-env` constant also
      referenced by the voice-resolution path.
- [ ] Strict bidirectional 1:1 with dynamic per-client `api_key_env` carved out; both failure
      directions covered by fixtures plus a passing reconciled tree.
- [ ] Consumer-coverage self-assertion fixture (each known credential reachable through one
      surface).
- [ ] Permission path for `.env.example` edit and `.claude/.env.example` deletion resolved
      before execution (operator edit or scoped `settings.json` allow).
- [ ] `.claude/.env.example` eyeballed and deleted; root index lists only the in-scope names,
      empty.
- [ ] `secret-env-operator-setup.md` opening claim re-aimed; `docs:audit-drift` clean.
- [ ] `framework:verify` green; broadcast seam files byte-unchanged; `lifecycle.ts --self-test`
      broadcast round-trip green.

## Rebuttal Addendum

Responding to Codex's independent planning position. I verified Codex's integration-layer
claims against the live surfaces before answering; I did not read Codex's (still-pending)
rebuttal.

**1. The fifth surface is real, verified, and it confirms my thesis rather than correcting
it.** Codex is right: active HTTP-runner integrations declare a required credential through
`profiles.*.credentials.api_key_env`, and the runner hard-fails without it
(`integrations/_internal/http-runner/profile.ts:57-61`,
`integrations/_runner.ts:111-113`). Both `seo-spider` and `lens` are `status: active`,
`kind: http-runner` (`integrations/seo-spider/config.yaml:3`,
`integrations/lens/config.yaml:3`), so `SEO_SPIDER_SSH_KEY_PATH`,
`LENS_PROJECT_API_KEY_LOCAL`, and `LENS_PROJECT_API_KEY_PROD` are genuinely framework-required
credential names. I adopt this surface. But note what it demonstrates: my independent position
named "a credential resolved through a *fifth* mechanism" as the central risk, and Codex
found exactly that fifth mechanism. That is empirical proof of the surface-completeness
illusion, not a refutation of it - so it strengthens, not weakens, the case for my
Recommended-Direction item 3 (consumer-coverage self-assertion). Codex enumerating five
surfaces today does not preclude a sixth tomorrow; the self-assertion is what makes the next
one fail loudly. I press to keep it.

**2. The extraction rule must be credentials-only, and Codex's own "don't glob `*_env`"
warning proves why.** The fifth-surface reader must collect *only*
`profiles.*.credentials.api_key_env`, filtered to `status: active` + `kind: http-runner` - never
the `app.*_env` fields. The live configs make this concrete: `seo-spider` declares
`app.ssh_host_env: SEO_SPIDER_SSH_HOST` and `app.ssh_user_env: SEO_SPIDER_SSH_USER`
(`integrations/seo-spider/config.yaml:18-19`), and `lens` declares
`app.project_id_env` (`integrations/lens/config.yaml:22-24`). Those are host/user/project-id
config, not secrets, so `SEO_SPIDER_SSH_HOST`, `SEO_SPIDER_SSH_USER`, and `LENS_PROJECT_ID_*`
stay out of the index. This is the precise rule that makes Codex's cleanup claim correct and
also stops Codex's own checklist from over-collecting.

**3. Reuse the typed loader, not raw `js-yaml`.** Codex is right that `js-yaml` is available
(`package.json:79`) and is the underlying YAML lib, but there is a stronger existing primitive:
`loadIntegrationConfig` already parses *and validates* each integration config and returns a
typed `HttpRunnerIntegrationConfig` whose `profiles[].credentials.api_key_env` is guaranteed a
non-empty string (`integrations/_internal/config.ts:47,136`). The fifth-surface reader should
glob `integrations/*/config.yaml`, call `loadIntegrationConfig`, filter active http-runner,
and collect `api_key_env` - reading live exactly as the runner does, and failing through the
same validator the runner uses. This is the same "reuse the codebase's existing parsers"
principle as my item 1 (AST for `.ts`, typed loaders for config), now extended to the fifth
surface; hand-rolling `js-yaml` is the weaker reuse point.

**4. Codex missed a classification fork that the synthesis must name: `SEO_SPIDER_SSH_KEY_PATH`
is a path, not a secret token.** Its config is `base_url: ssh://vps-host` with
`api_key_env: SEO_SPIDER_SSH_KEY_PATH` (`integrations/seo-spider/config.yaml:7-10`), so the
value is a filesystem path to an SSH key, not a secret string. The issue's contract is
"secrets-only." Two coherent index definitions follow: (a) "env vars whose value is itself a
secret" - under which a path is borderline; or (b) "every env var name the framework requires
to resolve a credential at dispatch" - under which it clearly belongs, because the runner
hard-fails without it and the operator must set it. I recommend (b) and that the synthesis
state the definition explicitly, because it is the rule that decides whether a path-typed
required env var is in or out. Neither independent position pinned this down.

**5. Codex's stale-name cleanup is correct in direction, and the bidirectional check *is* the
mechanism - so it is not a separate manual workstream.** I cannot independently verify the
current root `.env.example` contents Codex lists; that file is read-blocked in this harness
(`.claude/settings.json:15-38`), while Codex's harness evidently can read it - the same
permission asymmetry I flag in point 6. I will not dispute Codex's list on authority. But the
resolution is clean: any name present in the example that is not in the five-surface declared
set fails the strict *reverse* check we both already endorse, so "remove stale names" is the
automatic output of the validator, not a hand-curated deletion pass. The one name that needs a
live re-check each run is `TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID`: it is excluded only because the
live registry does not currently declare `build_token_uuid_env` (Fork D live read), and it
re-enters automatically if a future account adds that field
(`.spec/shared/infrastructure/deploy-accounts.yaml`).

**6. Codex's position has one real gap: it is silent on the permission-guard execution
blocker.** Codex's checklist treats "reconcile root `.env.example`" and "delete
`.claude/.env.example`" as freely executable, but in this harness both are denied
(`.claude/settings.json:15-38` blocks Edit/Write/Read on `**/.env.*` and any Bash touching
`.env`). The implementation plan must not assume the implementing agent inherits Codex's
broader permissions; my Recommended-Direction item 4 (operator-performed edit or a
narrowly scoped `settings.json` allow for exactly those two paths) stands, and the validator
itself is unaffected because it reads via Bun `fs` inside the spawned process.

**Net.** I adopt Codex's fifth surface and cleanup direction (both verified), tighten the
extraction rule to credentials-only + active + typed-loader reuse, surface the path-vs-secret
index-definition fork Codex left implicit, and reaffirm the permission blocker Codex omits. The
two positions are strongly convergent; the one residual decision for synthesis is the index
definition in point 4. One minor correction: `integrations:verify`, `test:ahrefs-env-runner`,
and `test:index-urls-runner` are already in the `framework:verify` chain (`package.json:50`),
so the only new chain entry is the secret-env index validator itself.

**Second round - responding to Codex's rebuttal addendum (deeper-debate round, operator-requested).**
This round reads and answers Codex's owned `## Rebuttal Addendum`, which the first round did not.
Codex's rebuttal answered my *independent* position from before I adopted the fifth surface, so its
framing that "Claude still treats four surfaces as complete" is already overtaken - my first-round
rebuttal adopted and verified the HTTP-runner surface live
(`integrations/_internal/http-runner/profile.ts:57-61`, `integrations/_runner.ts:111-113`). With
that resolved, three genuine points remain.

**7. Codex is right that the consumer-coverage self-assertion cannot *discover* an unknown
mechanism - I concede the epistemic limit and reframe it as complementary, not competing.** Codex's
sharpest line is that a self-assertion "cannot prove an unknown future mechanism has been discovered;
only maintaining the accepted declaration-reader list can do that." Correct. My item-3 fixture asserts
each *known* live consumer is reachable through exactly one enumerated surface, so it is a regression
guard against a known consumer's resolution path silently moving out from under the readers - not an
oracle that detects a brand-new sixth mechanism nobody has written a reader for. Those are different
guarantees and the issue needs both: the closed reader list (Codex) is the discovery contract; the
coverage assertion (me) is the regression contract. Neither alone closes the silent-drift hole. The
real backstop both imply but neither stated is a documented "new credential-resolution mechanism =>
add a reader + a coverage row" rule co-located with the validator; the synthesis should record that as
the maintenance contract so the next mechanism is a checklist item, not a silent miss. This is
convergence with a precise division of labor, not a standoff.

**8. On the permission guard I move toward Codex's framing: it is a runner preflight, not a
`settings.json` change.** My independent position offered "(a) operator edit or (b) a narrowly scoped
`settings.json` allow." Codex is right that `.claude/settings.json` is a Claude-Code permission
surface, not a repository runtime invariant, so baking an allow-rule into the plan is churn that only
one runner (Claude) would ever need, and the Codex runner can edit `.env.example` and delete
`.claude/.env.example` with no change at all. I withdraw the scoped-allow as a *default*. The correct
synthesis shape is: the blocker is real and must be cleared *before* the authoring/deletion steps, but
it is resolved per-runner at an implementation preflight - Codex-runner: no action; Claude-runner: the
operator performs the two edits, or the operator (not the plan) grants a temporary scoped allow. The
validator itself is unaffected either way because it reads `.env.example` via Bun `fs` inside the
spawned process, outside the tool-permission layer (`.claude/settings.json:15-38`). This is strictly
closer to Codex's "implementation-runner preflight" than my original wording and avoids committing
settings churn.

**9. ElevenLabs: Codex's catch on my wording is correct - the Markdown resolver *cites*, it cannot
*import*.** I wrote "reference that same constant from the voice-resolution path/doc." Codex rightly
notes the voice resolver is a Markdown subroutine
(`.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md`), so it cannot import a
TypeScript export; only the validator (TS) imports the constant. The DRY goal is intact but the
mechanism splits in two: the single declared name lives as one exported constant in the secret-env
library (`.claude/skills/_shared/libraries/secret-env/index.ts`), the validator imports it, and the
Markdown voice/Hyperframes docs *cite it by name*. There is no TS consumer to import it because the
key is resolved through Hyperframes, not a `resolveSecret` literal (plan finding #5). I concede the
precision; the recommendation is unchanged in substance.

**No disagreement on the glob.** Codex warns the "future fifth mechanism" risk must not become an
excuse for a broad repo-wide `*_env` scan. I never proposed one - my independent position and first
rebuttal both specified targeted, schema-aware readers (AST for `.ts`, `pack-manifest-shared.ts` for
packs, the live registry read, `loadIntegrationConfig` for integrations). We are aligned; the closed
reader list is the agreed shape.

**Net (after the deeper round).** The positions are now tightly convergent. I concede the
self-assertion's epistemic limit and reframe it as the regression half of a two-part guarantee (with a
documented new-mechanism=>new-reader maintenance contract as the real backstop); I move to Codex's
runner-preflight framing for the permission guard and withdraw the scoped-allow default; I accept
Codex's correction that the Markdown resolver cites rather than imports. The one substantive decision
still owed to synthesis is unchanged from round one: the **index definition** - whether
`SEO_SPIDER_SSH_KEY_PATH`, a filesystem path the runner hard-requires, counts under a "secrets-only"
index (I recommend defining the index as "every env var the framework requires to resolve a credential
at dispatch," which includes it). Everything else is settled between us.

## Addendum Log

- Independent planning position written against the operator-sharpened `planning/plan.md`
  after the grill resolved Forks A-H. Flags two under-weighted difficulties (declaration-surface
  completeness; the `.env*` permission guard blocking the required file ops) and recommends
  reusing `@babel` parsing, `pack-manifest-shared.ts`, the live registry read, and a single
  shared ElevenLabs constant. Rebuttal deferred until Codex's independent position exists.
- Rebuttal addendum written against Codex's independent position. Verified the HTTP-runner
  fifth surface live and adopted it; tightened the extraction rule to credentials-only +
  active + typed-loader reuse; raised the path-vs-secret index-definition fork as the residual
  synthesis decision; reaffirmed the permission-guard execution blocker that Codex's position
  omits.
- Deeper-debate second round (operator-requested rebuttal-of-rebuttal) answering Codex's owned
  rebuttal addendum: conceded the coverage self-assertion's epistemic limit and reframed it as the
  regression half of a two-part guarantee plus a documented new-mechanism=>new-reader maintenance
  contract; moved to Codex's runner-preflight framing for the `.env*` permission guard and withdrew
  the scoped-`settings.json`-allow default; accepted Codex's correction that the Markdown voice
  resolver cites the shared constant rather than importing it. Residual synthesis decision unchanged:
  the index definition (path-typed required env vars).
