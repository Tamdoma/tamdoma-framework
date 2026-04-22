# Design Auth Surface Implementation Brief

Status: Approved
Approved on: 2026-04-22
Approved despite: `implementation/codex.md` contained a substantive
  independent position but still carried only
  `Pending rebuttal addendum.` at approval time. The synthesis
  weighted Claude's independent position, rebuttal, and
  counter-rebuttal against Codex's independent position. The user
  explicitly approved the decision in that state and accepted that
  Codex did not contribute a rebuttal to this implementation phase.

Planning Decision #6 deviation (user-reapproved): the Decision
section below narrows scope against user-approved planning
Decision #6 by deferring the `browser_session.auth_basic` blueprint
shorthand to the follow-on canonical-op issue. The user reapproved
this narrowed scope on 2026-04-22 alongside the overall
implementation synthesis. The shorthand either returns in the
follow-on canonical-op issue or is dropped permanently — that
decision belongs to the follow-on.

## Inherited Intent Snapshot

- Requested change: land the credential-surface decision approved
  in `planning/plan.md` as concrete framework code, schema, docs,
  and tests.
- Execution outcome sought: a shipped credential-transport
  *contract* that makes `auth_basic` ready to drop in as a single
  follow-on issue, without dead-code infrastructure in the tree
  between the two issues.
- Why this implementation matters now: planning resolved the
  credential topology, transport, approval posture, and reviewer
  bar. Implementation turns the subset of that decision that the
  repo can absorb cleanly into enforced schema, validator rules,
  redaction helper, and documentation.
- Constraints and exclusions: do not implement `auth_basic` in
  this issue; do not pick or implement a secret-store backend in
  this issue; do not redesign general pack inputs that are not
  credential-bearing; do not decide request interception or
  network mutation policy.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code when
  safe instead of layering parallel paths.
- Execution trigger: user-approved planning synthesis on
  2026-04-22 plus user-approved implementation synthesis on
  2026-04-22 (one-sided consultant record — Codex independent
  position on file, Codex rebuttal absent — preserved in the
  addendum log).

## Implementation Scope

Ship the credential-binding contract and its validator enforcement
in the pack-manifest spine. Do not ship any code path whose only
live consumer is `auth_basic`; route those into the follow-on
canonical-op issue so issue 09 stays surface-only.

Concrete scope:

1. **Pack schema value-shape.** Add `{ secret_env: "<UPPER_SNAKE>" }`
   and `{ secret_env: { input: "<declared-input>" } }` as recognized
   op-arg value shapes inside `with:` blocks. Do **not** add
   `secret` to the `inputs[]` type enum. Ordinary pack inputs
   remain the business-data lane.
2. **Validator rejection rules.** Extend `validatePackOps()` in
   `.claude/hooks/infrastructure/pack-manifest-shared.ts` so every
   validator that already consumes the shared spine
   (`pack-registry.ts`, `recipe-validator.ts`,
   `run-manifest-validator.ts`, `override-validator.ts`) inherits
   the new rules automatically. In v1 the rules reject
   `{ secret_env }` on every op/field because the allowlist ships
   empty; the rejection machinery is live, the exceptions are not.
3. **Secret-field registry (empty allowlist).** Add
   `.claude/hooks/infrastructure/secret-field-registry.ts`
   exporting `SECRET_FIELD_ALLOWLIST` with no entries in v1 plus
   `isSecretFieldAllowed(op, field)` helper. The follow-on
   canonical-op issue populates this file with
   `auth_basic.password` in the same commit that adds
   `auth_basic` to `CANONICAL_BROWSER_OPS`.
4. **Redaction helper (pure).** Add `redactSecretBindings` pure
   export to `pack-manifest-shared.ts`. Unit-tested in isolation.
   No consumer in issue 09; shipping the helper means any future
   NDJSON emitter routes through it without the follow-on
   reinventing it.
5. **Docs.** Update `.claude/docs/browser-pack-authoring.md` with
   a `## Credential Surface` section;
   `.claude/docs/browser-pack-review.md` with the
   `## Credential Boundary` reviewer bar;
   `.claude/docs/browser-pack-candidates.md` to mark `auth_basic`
   as "surface unblocked by issue 09, op implementation in the
   follow-on canonical-op issue".
6. **Invoke subroutine doc.** Update
   `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
   with the credential-handling contract and a note that
   `pack.start` / `pack.end` NDJSON emissions must route future
   arg logging through `redactSecretBindings`.
7. **Follow-on issue seeds.** Seed
   `issues/P-draft-design-secret-store/` with the standard
   create-flow. Do **not** seed a canonical-op follow-on issue
   here; that is a program-tracker item, not a scope item.
8. **Tracker update.** Update
   `issues/00-browser-platform-tracker.md` to reflect issue 09's
   contract-only scope, the `auth_basic` design-unblock pending
   its own canonical-op issue, and the secret-store follow-on.

## Non-Goals (expanded)

- No `auth_basic` op implementation, no addition to
  `CANONICAL_BROWSER_OPS`.
- No populated entries in `SECRET_FIELD_ALLOWLIST`. Forward
  declarations explicitly excluded.
- No `resolveSecretEnvArg` in `.claude/browser-core/scripts/`.
  Runtime resolution is the follow-on canonical-op issue's work.
- No `BrowserCoreError: missing_secret_env` code. Ships with the
  runtime resolver.
- No `browser_session.auth_basic` blueprint shorthand. Defers to
  the follow-on canonical-op issue (see planning-decision-deviation
  note at top of this brief).
- No framework-verify checkpoint rule in issue 09. The rule would
  have nothing to enforce against with an empty allowlist; ships
  with the first allowlist entry in the follow-on.
- No framework-verify credential-shaped-name lint. Needs an
  op-contract registry that does not exist today; defer until that
  registry lands or until a reviewer pattern proves the lint is
  needed.
- No secret-store backend choice.
- No screenshot / snapshot redaction.
- No request-interception policy (issue 10).
- No broad `inputs.yaml` redesign.
- No changes to `set_geolocation` (issue 05).
- No new op-level DSL keys on the flat-ops contract.
- Do **not** fix the pre-existing drift between the yaml `op:` enum
  (25 ops) and the TS `CANONICAL_BROWSER_OPS` const (22 ops).
  Separate housekeeping concern; flagged in findings.

## Deliverables

- `.claude/schemas/browser-pack.schema.yaml`: expanded `with:`
  description documenting the three accepted value shapes (literal,
  `{ input }`, `{ secret_env }`). No change to the `inputs[]` type
  enum.
- `.claude/hooks/infrastructure/pack-manifest-shared.ts`:
  `SECRET_ENV_NAME_PATTERN`, `PackSecretEnvReference` type,
  `isPackSecretEnvReference` guard, `redactSecretBindings` pure
  export, extended `validatePackOps` with the two rejection rules.
- `.claude/hooks/infrastructure/secret-field-registry.ts`
  (new file, empty allowlist): exports
  `SECRET_FIELD_ALLOWLIST` and `isSecretFieldAllowed`.
- `.claude/hooks/infrastructure/pack-registry.ts`: plumbing update
  to pass declared-input-type info through to `validatePackOps`
  if the `{ secret_env: { input: "<name>" } }` inner-reference
  support is deferred, this plumbing is minimal; see Findings.
- `.claude/docs/browser-pack-authoring.md`: new
  `## Credential Surface` section.
- `.claude/docs/browser-pack-review.md`: new
  `## Credential Boundary` section.
- `.claude/docs/browser-pack-candidates.md`: updated `auth_basic`
  entry.
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`:
  credential-handling and redaction-contract notes.
- Test additions:
  - `.claude/hooks/tests/test-browser-pack-schema.ts` extensions
    for `{ secret_env }` rejection on all ops (empty allowlist)
    and `{ input }` behavior preserved elsewhere.
  - `.claude/hooks/tests/test-secret-env-redactor.ts` (new)
    covering the pure helper.
  - `.claude/hooks/tests/test-secret-field-registry.ts` (new)
    covering the empty-allowlist lookup behavior.
- `issues/P-draft-design-secret-store/` seed with all six
  canonical files, seeded per the standard create-flow.
- `issues/00-browser-platform-tracker.md` updated tracker entry.

## Inputs Reviewed

- `planning/plan.md` — user-approved planning synthesis.
- `implementation/plan.md` (prior version) — seeded from planning.
- `implementation/claude.md` — independent position, rebuttal
  addendum, counter-rebuttal addendum.
- `implementation/codex.md` — substantive independent position;
  rebuttal addendum still `Pending rebuttal addendum.`.
- `.claude/hooks/infrastructure/pack-manifest-shared.ts`.
- `.claude/hooks/infrastructure/pack-registry.ts`.
- `.claude/hooks/infrastructure/recipe-validator.ts` (consumer).
- `.claude/hooks/infrastructure/run-manifest-validator.ts`
  (consumer).
- `.claude/hooks/infrastructure/override-validator.ts` (consumer,
  branches on `declaredInput.type` at line 74).
- `.claude/hooks/infrastructure/phase-actor.ts` (confirmed to
  carry no `browser_session` concept today).
- `.claude/schemas/browser-pack.schema.yaml`.
- `.claude/schemas/blueprint.schema.yaml`.
- `.claude/browser-core/scripts/browser-core.mjs` and sibling
  `cdp-core.mjs`.
- `.claude/docs/browser-pack-authoring.md`,
  `browser-pack-review.md`, `browser-pack-candidates.md`.
- Existing hook-test suite under `.claude/hooks/tests/`.

## Findings

- **Shared validator spine is the right seam.**
  `validatePackOps()` is called by four validators
  (`pack-registry.ts`, `recipe-validator.ts`,
  `run-manifest-validator.ts`, `override-validator.ts`). Adding
  the secret-binding rules there means every validator inherits
  the contract automatically. DRY is preserved by construction.
- **Blueprint parser has no `browser_session` concept.**
  `phase-actor.ts` and `blueprint.schema.yaml` recognize only the
  existing phase fields. Adding the shorthand in issue 09 would
  be a new blueprint capability, not a small schema extension.
- **Canonical ops drift between yaml and TS is pre-existing.**
  Yaml schema lists 25 ops (including `set_viewport`,
  `set_user_agent`, `emulate_device`); TS `CANONICAL_BROWSER_OPS`
  lists 22. Not issue 09's problem; flag for a future housekeeping
  issue.
- **Decision between `{ secret_env: { input: "<name>" } }` support
  now vs. later.** Inner-input references let a caller supply the
  env-var name per invocation, enabling multi-account blueprints.
  The support requires `validatePackOps` to receive declared-input
  types. Claude's revised position says pattern validation moves
  to invocation time (no input-type-plumbing needed at load).
  Codex's position doesn't commit either way. Synthesis decides:
  support the inner-input shape at the schema level, but defer
  its *invocation-time* pattern check to the follow-on canonical-op
  issue, since no op today invokes the resolver. The schema
  guard recognizes the shape; it rejects the binding outright
  because the empty allowlist rejects all `{ secret_env }` in v1.
- **Counter-rebuttal found one process obligation regardless of
  scope.** The blueprint-shorthand deferral is a deviation from
  user-approved planning Decision #6. The plan must flag this and
  require user reapproval before execution starts. This is a
  process finding, not an engineering finding; non-negotiable.

## Judge Synthesis

This synthesis treats Claude's independent position (plus rebuttal
and counter-rebuttal) as one side and Codex's substantive
independent position as the other. Codex's rebuttal addendum is
still pending, so any fork resolution where Codex would plausibly
push back further in a real rebuttal is flagged for refresh.

### Fork 1 — should `secret` be a pack `inputs[]` type?

Claude's original position: add `secret` to the input-type enum;
secret-typed inputs hold env-var names.

Codex's position: do **not** pollute the ordinary `inputs[]`
lane. Four downstream validators (`pack-registry`,
`recipe-validator`, `run-manifest-validator`,
`override-validator`) branch on input type and would absorb a
credential mental model.

Claude's rebuttal: conceded on merit.

Claude's counter-rebuttal: pattern validation at pack-load time
is a real loss; synthesis should recover it at first-invocation
in `invoke/browser-pack` (not at connector layer).

Resolution: **Codex wins**, with the counter-rebuttal's
recovery-note: the schema accepts `{ secret_env: { input: "<name>" } }`
as an op-arg shape; first-invocation validation in
`invoke/browser-pack` checks the referenced input's value against
`SECRET_ENV_NAME_PATTERN`. Error surface is "pack first use,"
not "runtime mid-op." No new input type needed.

### Fork 2 — should the blueprint shorthand ship in issue 09?

Claude's original position: ship `browser_session.auth_basic`
as an additive blueprint field that lowers to pack-level
`{ secret_env }`.

Codex's position: defer. `phase-actor.ts` has no
`browser_session` concept; adding one is a new blueprint
capability, not a pack-schema extension.

Claude's rebuttal: conceded on execution grounds.

Claude's counter-rebuttal: the concession silently deviated from
user-approved planning Decision #6. Process obligation surfaced.

Resolution: **Codex wins on engineering grounds; user reapproval
required.** Narrow the implementation scope to exclude the
shorthand. Flag the deviation in the Addendum Log and require
the user to either reapprove the narrowed scope or direct the
implementation to keep the shorthand in scope (at the cost of
`phase-actor.ts` and `blueprint.schema.yaml` surgery). Execution
must not start until the deviation is acknowledged.

### Fork 3 — should the runtime resolver ship in issue 09?

Claude's original position: ship `resolveSecretEnvArg` as a pure
helper in `.claude/browser-core/scripts/`.

Codex's position: defer. No consumer op exists; integration
testing is not possible in issue 09.

Claude's rebuttal: conceded.

Claude's counter-rebuttal: the follow-on canonical-op issue now
owns the resolver's API design surface; that design discussion
moves out of the broader credential-surface context.

Resolution: **Codex wins.** Defer to the follow-on. The
counter-rebuttal's concern is real but does not overturn the
decision; the follow-on's expanded surface is the correct place
to design the resolver because the op that consumes it is also
there. Note the follow-on's expected scope (op + allowlist entry
+ resolver + `missing_secret_env` + integration tests) in the
rollout notes so the program-tracker captures it.

### Fork 4 — should `SECRET_FIELD_ALLOWLIST` ship empty or with
`auth_basic.password` as a forward declaration?

Claude's rebuttal position: either path is small; synthesis
decides.

Codex's position (implicit via the "do not pretend `auth_basic`
exists" principle): ship empty.

Resolution: **Codex wins.** Ship the allowlist empty. The follow-on
canonical-op issue adds the entry in the same commit that adds
`auth_basic` to `CANONICAL_BROWSER_OPS`. This keeps issue 09
free of any reference to an op that does not exist, consistent
with the resolution of Forks 2 and 3.

### Residual agreements (no fork)

Both sides agree:

- Centralize secret-binding rules in `pack-manifest-shared.ts`.
- Reject `{ input: ... }` on allowlisted secret fields (vacuous in
  v1; live when the follow-on adds the entry).
- Ship the authoring and review docs now.
- Seed the secret-store follow-on issue.
- Update `issues/00-browser-platform-tracker.md`.
- Preserve the flat-ops contract and all existing validator
  behaviors.

## Decision

1. **Schema surface.** Extend
   `.claude/schemas/browser-pack.schema.yaml`'s `with:` description
   to document the three accepted value shapes: literal,
   `{ input: "<declared-input>" }`, and
   `{ secret_env: "<UPPER_SNAKE>" }` or
   `{ secret_env: { input: "<declared-string-input>" } }`. Do not
   touch the `inputs[]` type enum.
2. **Validator primitives.** Add `SECRET_ENV_NAME_PATTERN`,
   `PackSecretEnvReference` type, `isPackSecretEnvReference`
   guard, and `redactSecretBindings` pure helper to
   `pack-manifest-shared.ts`. All four downstream validators
   inherit these via the shared spine without explicit wiring
   beyond what `validatePackOps` already provides.
3. **Secret-field registry (empty).** New file
   `.claude/hooks/infrastructure/secret-field-registry.ts`
   exporting an empty `SECRET_FIELD_ALLOWLIST` and the
   `isSecretFieldAllowed(op, field)` helper. Top-of-file comment
   names the follow-on canonical-op issue as the owner of the
   first entry.
4. **Validator enforcement.** Extend `validatePackOps` with:
   - Reject any `{ secret_env: ... }` binding in `with:` for which
     `isSecretFieldAllowed(op, field)` returns `false` (every case
     in v1, since the allowlist is empty).
   - Reject `{ input: "<name>" }` bindings where
     `isSecretFieldAllowed(op, field)` returns `true` (vacuous in
     v1; activates with the follow-on).
   - Recognize `{ secret_env: { input: "<name>" } }` structurally
     (checks that `<name>` resolves to a declared input). The
     deeper pattern check on the input's value is a v1 deferral:
     it lands in `invoke/browser-pack` when the follow-on adds
     the first consumer.
5. **Redaction helper.** `redactSecretBindings` is exported from
   `pack-manifest-shared.ts` and unit-tested. No production
   call-site in issue 09; documented for future emitters.
6. **Docs.** Update the three browser-pack docs plus the
   invoke-browser-pack subroutine doc. Cross-link the credential
   sections so authoring, review, and subroutine contracts stay
   coherent.
7. **Follow-on issue seeds.** Seed
   `issues/P-draft-design-secret-store/` with the six canonical
   files and the additive-compatibility acceptance criterion.
   Do **not** pre-seed the canonical-op follow-on here; that
   belongs on `issues/00-browser-platform-tracker.md` as a
   tracker note.
8. **Tracker.** Update
   `issues/00-browser-platform-tracker.md`:
   - issue 09 state reflects contract-only scope
   - `auth_basic` is "design unblocked; follow-on canonical-op
     issue owns the first consumer and activates the allowlist"
   - new entry for the secret-store follow-on
9. **Deferred to the canonical-op follow-on.**
   - Adding `auth_basic` to `CANONICAL_BROWSER_OPS` (yaml and TS).
   - Adding `auth_basic.password` to
     `SECRET_FIELD_ALLOWLIST`.
   - `resolveSecretEnvArg` in `.claude/browser-core/scripts/`.
   - `BrowserCoreError: missing_secret_env` code.
   - `browser_session.auth_basic` blueprint shorthand (subject to
     user reapproval; may not come back at all).
   - Framework-verify checkpoint rule.
   - Framework-verify credential-shaped-name lint (needs an
     op-contract registry that does not exist).
   - First-invocation pattern check on
     `{ secret_env: { input: "<name>" } }` in
     `invoke/browser-pack`.
   - End-to-end tests that round-trip a credential through a
     live pack.

## Dependencies

- User reapproval (or overrule) on the Fork 2 deviation from
  planning Decision #6 blocks execution start.
- Secret-store follow-on issue is filed as an acceptance
  criterion.
- Canonical-op follow-on issue is a tracker-level commitment;
  it owns the activation work listed under "Deferred" above.

## Detailed Checklist

### Pre-flight

- [x] User reapproved Fork 2 scope deviation on 2026-04-22;
  blueprint shorthand stays deferred to the follow-on canonical-op
  issue.
- [x] Confirm direct callers of `validatePackOps` are
  `pack-registry.ts`, `recipe-validator.ts`, and
  `run-manifest-validator.ts`; `override-validator.ts` is not a
  direct caller. Search `.claude/hooks` for imports.
- [x] Confirm `invoke/browser-pack.md` NDJSON format is unchanged
  except for the redaction-contract note.

### Workstream 1 — pack-manifest-shared.ts primitives

- [x] Add `SECRET_ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/`.
- [x] Add `PackSecretEnvReference` type union (string form and
  inner-input form).
- [x] Add `isPackSecretEnvReference(value)` type guard with
  pattern check on the string form.
- [x] Add `redactSecretBindings(withMap)` pure export.
- [x] Do not touch `PackInputType`, `VALID_INPUT_TYPES`,
  `coerceInputs`, or `matchesPackInputValue`.
- [x] Unit tests for the new guard and helper.

### Workstream 2 — secret-field-registry.ts

- [x] Create the file with `SECRET_FIELD_ALLOWLIST = {}`.
- [x] Add `isSecretFieldAllowed(op, field)` helper.
- [x] Top-of-file comment naming the follow-on canonical-op issue
  as the owner of the first entry.
- [x] Unit test for the empty-allowlist lookup behavior.

### Workstream 3 — validatePackOps extension

- [x] Add the two rejection rules (see Decision #4).
- [x] Add structural recognition of
  `{ secret_env: { input: "<name>" } }`; assert the referenced
  input exists.
- [x] Preserve existing error messages and error-field paths.
- [x] Add unit tests covering every rejection path; all validators
  inherit the new behavior.

### Workstream 4 — schema yaml

- [x] Expand `ops[].with.description` with the three allowed
  value shapes.
- [x] Do **not** touch the `inputs[]` type enum.
- [ ] Re-run `bun run framework:verify`; confirm no current pack
  fails.

### Workstream 5 — docs

- [x] `.claude/docs/browser-pack-authoring.md`:
  `## Credential Surface` section with:
  - the two accepted `with:` value shapes
  - the empty-allowlist rule and the follow-on pointer
  - the no-secrets-in-files restatement
  - an illustrative example (clearly marked "illustrative until
    the follow-on canonical-op issue activates the first
    allowlist entry")
- [x] `.claude/docs/browser-pack-review.md`:
  `## Credential Boundary` section.
- [x] `.claude/docs/browser-pack-candidates.md`: `auth_basic`
  entry marked "design unblocked by issue 09; implementation
  and activation in the follow-on canonical-op issue".
- [x] Cross-link consistency check.

### Workstream 6 — invoke/browser-pack doc

- [x] Add `## Credential handling` section describing the
  value-shape contract, the future resolver integration point,
  and the `redactSecretBindings` contract for any future
  arg-logging emitter.
- [x] Do not add `missing_secret_env` to the error surface — that
  ships with the resolver.

### Workstream 7 — tests

- [x] Extend `test-browser-pack-schema.ts`:
  - `{ secret_env: "FOO" }` on any op rejected (empty allowlist).
  - `{ secret_env: "foo" }` rejected (lowercase).
  - `{ input: "x" }` still accepted where x is declared.
  - `{ secret_env: { input: "x" } }` structurally valid (input
    declared) but rejected (empty allowlist).
- [x] New `test-secret-env-redactor.ts`.
- [x] New `test-secret-field-registry.ts`.
- [ ] Run full `bun run hooks:verify`; confirm zero regressions.

QA note (2026-04-22): `bun run hooks:verify` and
`bun run framework:verify` still fail only on the pre-existing
`test-browser-pack-schema.ts` enum-drift assertion
(`yaml enum length 25 must equal tuple length 22`).

### Workstream 8 — follow-on issue seed

- [x] Create `issues/P-draft-design-secret-store/` with six
  canonical files.
- [x] Seed `planning/plan.md` per the create-flow with the
  additive-compatibility acceptance criterion.
- [x] Do not invoke consult-issue on the seed; that is a separate
  invocation.

### Workstream 9 — tracker

- [x] Update `issues/00-browser-platform-tracker.md`.

## Review Addendum

- Last review date: 2026-04-22
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5-based session)
- Addendum authored by: Codex
- Issue state: D-merge-09-design-auth-surface
- Summary: No implementation findings remain. The repaired
  `secret_env` enforcement now rejects the malformed extra-key
  shapes that triggered the prior `C-fix`, and the delivered
  contract-only scope still matches the approved plan. Residual
  verification gap is limited to the documented pre-existing
  YAML-vs-TS canonical-op enum drift outside issue 09 scope.

### Fix Checklist
- [x] Prior C-fix finding - malformed `{ secret_env }` mappings
  with extra keys bypassing validator enforcement.
  - [x] Any `with:` value carrying a `secret_env` key now enters
    the reserved credential-binding validation branch.
  - [x] Regression coverage exists for both malformed extra-key
    forms in `test-browser-pack-schema.ts`.
  - [x] `validateManifest` rejects both malformed extra-key forms
    with the intended `{ secret_env } binding must be ...` error.
- [x] Verification recorded for the repaired surface.
  - [x] `bun run hooks:typecheck` passes.
  - [x] `bun .claude/hooks/tests/test-browser-pack-schema.ts`
    passes the repaired malformed-shape cases and still fails only
    on the documented pre-existing enum-drift assertion.
- [x] Residual non-blocker is documented.
  - [x] `bun run hooks:verify` / `bun run framework:verify` remain
    blocked only by the pre-existing 25-vs-22 canonical-op parity
    drift already marked out of scope in this plan.

## Regression Checklist

- [x] Current pack registry remains valid without edits.
- [x] `{ input: "<name>" }` semantics unchanged for all args.
- [x] `browser-core` NDJSON logging format unchanged; no new
  emissions in issue 09.
- [x] `BROWSER_CORE_QUIET=1` parity preserved.
- [x] `set_geolocation` surface unchanged.
- [x] Flat-ops contract unchanged; no new op-level DSL keys.
- [x] `CANONICAL_BROWSER_OPS` unchanged.
- [x] Existing blueprints and phase-actor behavior untouched.
- [ ] Existing framework-verify suite passes.
- [x] Pre-existing yaml-vs-TS ops drift unchanged (explicitly
  out-of-scope).
- [x] Existing pack-authoring docs read coherently after the new
  Credential Surface section is inserted.

## Rollout Notes

- File the secret-store follow-on before this issue closes.
- Update `issues/00-browser-platform-tracker.md` to name the
  canonical-op follow-on as the owner of: adding `auth_basic`
  to `CANONICAL_BROWSER_OPS`, populating
  `SECRET_FIELD_ALLOWLIST`, shipping the runtime resolver, and
  (subject to user reapproval) shipping the blueprint shorthand
  or dropping it permanently.
- No data migration needed.
- No operator communication needed; no user-visible behavior
  change until the follow-on ships.
- If execution discovers a pack or blueprint that already binds
  `{ secret_env }` in the wild (it shouldn't — the shape is not
  documented before this issue), record it in the Review
  Addendum and escalate.

## Done Means

Implementation is done when:

- Every item under Workstreams 1–9 is complete with passing
  tests.
- `bun run hooks:verify` and `bun run framework:verify` are both
  clean.
- `.claude/docs/browser-pack-*.md` documents the credential
  surface consistently and cross-links are intact.
- `issues/P-draft-design-secret-store/` exists with a seeded
  planning brief.
- `issues/00-browser-platform-tracker.md` reflects the
  contract-only scope, the follow-on canonical-op ownership of
  activation, and the secret-store follow-on.
- The user-approved synthesis above governs execution; no residual
  approval gate remains.

## Addendum Log

- Placeholder implementation brief created during issue seeding.
- Inherited-intent snapshot and implementation scope populated
  from the user-approved `planning/plan.md` on 2026-04-22.
- 2026-04-22 — Claude wrote an independent implementation
  position against the current repo (pack-manifest-shared.ts,
  pack-registry.ts, browser-pack and blueprint schemas,
  browser-core scripts, subroutine docs, hook-tests suite). No
  `codex.md` read at that time.
- 2026-04-22 — Codex wrote a substantive independent
  implementation position arguing for a narrower,
  contract-and-guardrails slice centered on
  `pack-manifest-shared.ts`, rejecting the `secret` input-type,
  the blueprint shorthand, and the runtime resolver in issue 09.
- 2026-04-22 — Claude wrote a rebuttal addendum conceding three
  of four real forks on merit, holding ground that the schema
  `{ secret_env }` shape, the validator rejection rules, the
  empty secret-field registry, and the redaction helper must
  still ship in issue 09.
- 2026-04-22 — User requested a rebuttal-of-rebuttal round while
  Codex's rebuttal addendum was still pending. Claude wrote an
  anticipatory counter-rebuttal addendum steelmanning the
  strongest case against his own three concessions; the lasting
  finding was the process obligation on Fork 2.
- 2026-04-22 — User requested a synthesis while Codex's rebuttal
  was still pending. The synthesis treated Codex's independent
  position as one full side and flagged the missing rebuttal.
  Fork resolutions: Codex wins Forks 1–4 on merit; Fork 2's
  resolution was flagged as a deviation from user-approved
  planning Decision #6 requiring user reapproval before execution
  starts.
- 2026-04-22 — User approved the implementation synthesis with
  Codex's rebuttal still absent. The advisory flag was dropped on
  approval; the one-sided-inputs note at the top of this brief is
  preserved for auditability.
- 2026-04-22 — User reapproved the Fork 2 deviation from planning
  Decision #6 on the same approval. The `browser_session.auth_basic`
  blueprint shorthand is removed from issue 09 scope. Its future
  (return in the follow-on canonical-op issue vs. drop
  permanently) is the follow-on's decision.
- 2026-04-22 — Issue root prefix advances from
  `I-draft-09-design-auth-surface` to
  `I-ready-09-design-auth-surface`. Main-checkout sync of the
  rename is deferred to merge-issue time per the existing
  worktree/main reconciliation pattern.
- 2026-04-22 — Review pass by Codex (GPT-5-based session) found
  that malformed `{ secret_env: ... }` mappings with extra keys still
  bypass validator enforcement and are accepted as literals. Review
  state moved to `C-fix-09-design-auth-surface`. Broader verifier runs
  remained blocked only by the documented pre-existing YAML-vs-TS
  canonical-op enum drift.
- 2026-04-22 — C-fix repair landed in `pack-manifest-shared.ts`:
  `hasSecretEnvBindingKey` rewritten as `hasOwnProperty.call` so
  any value carrying a `secret_env` key enters the secret-binding
  enforcement branch, including extra-key malformed mappings. The
  guard-layer unit test in `test-secret-env-redactor.ts` already
  covers the extra-key rejection.
- 2026-04-22 — Re-review pass by Claude confirms the C-fix repair
  closes the finding. Empirical `validateManifest` probes of three
  malformed shapes (string + extra key, input form + extra key,
  inner-input-reference + extra inner key) all reject with the
  `{ secret_env } binding must be ...` shape error.
  `bun run hooks:typecheck` clean. `bun run hooks:selftest`
  reports 50/1 on the browser-pack suite; the sole failure is the
  pre-existing enum-drift assertion, unchanged by this issue and
  explicitly out-of-scope. Issue root prefix advances from
  `C-fix-09-design-auth-surface` to
  `D-merge-09-design-auth-surface`. Main-checkout sync of the
  rename is deferred to merge-issue time per the existing
  worktree/main reconciliation pattern.
- 2026-04-22 - Codex fixed the malformed-`secret_env` validator gap
  by treating any `with:` mapping containing a `secret_env` key as
  reserved syntax and adding regression coverage for both extra-key
  variants. Review state stayed `C-fix-09-design-auth-surface`
  pending re-check.
- 2026-04-22 - Re-review pass by Codex (GPT-5-based session)
  confirms the C-fix repair closes the finding. `bun run
  hooks:typecheck` is clean; direct `validateManifest` probes
  reject both malformed extra-key top-level shapes with the
  intended `{ secret_env } binding must be ...` error; and
  `bun .claude/hooks/tests/test-browser-pack-schema.ts` now
  passes the new malformed-shape regression cases. The only
  remaining red signal is the pre-existing YAML-vs-TS
  canonical-op enum-drift assertion, unchanged by this issue and
  explicitly out of scope. Issue state remains
  `D-merge-09-design-auth-surface`.
