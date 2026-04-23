# Position

This is a doc-only implementation. The approved planning brief
(`planning/plan.md` — "no framework-owned secret store; env-var
lookup at op-dispatch time via a pure-function resolver; three
additive paths reserved for future non-env consumers") explicitly
defers every code, schema, validator, allowlist, and test change to
the canonical-op follow-on. What ships in this issue is strictly:

1. `.claude/docs/secret-env-operator-setup.md` — the new operator
   transport doc.
2. Cross-links from `.claude/docs/browser-pack-authoring.md` and
   `.claude/skills/_shared/subroutines/invoke/browser-pack.md` to
   the new doc.
3. A row in `.claude/docs/reference-index.md` for the new doc.
4. A status-line update in `issues/00-browser-platform-tracker.md`
   that records the approved secret-store decision and links it to
   the canonical-op follow-on.

Nothing in `.claude/schemas/browser-pack.schema.yaml`,
`.claude/hooks/infrastructure/pack-manifest-shared.ts`,
`.claude/hooks/infrastructure/secret-field-registry.ts`, any
`.claude/hooks/tests/` file, or any runtime-facing module moves in
this issue. The allowlist stays empty. The invocation subroutine's
"does not resolve `{ secret_env }` yet" language stays intact — that
language belongs to the canonical-op follow-on to replace, not this
issue.

The planning brief already contains a complete "Implementation brief
seed" checklist for the canonical-op follow-on (under
`planning/plan.md` → "Implementation brief seed"). That seed is the
fifth deliverable; no extra seed file is needed. The tracker update
points at it by reference.

The risk in an approved-plan doc-implementation is scope leak: an
eager author may add "while we're in here" resolver stubs, validator
edits, or test scaffolds that the planning decision explicitly
deferred. The execution-time discipline here is the inverse of a
code issue — the work is to edit exactly four files and stop.

# Recommended Direction

**Ordered execution (six steps):**

**Step 1 — Draft `.claude/docs/secret-env-operator-setup.md`.** New
file. Single, operator-facing, doc-style. Sections (in order):

- `# Secret Env Operator Setup` — one-paragraph purpose.
- `## Scope` — states plainly: the framework owns no secret store;
  the only credential surface the framework provides is the
  `{ secret_env: "NAME" }` binding shape from issue 09, which names
  an environment variable present at op-dispatch time; secret
  transport into the process environment is the operator's
  responsibility.
- `## How Resolution Works` — three-sentence summary: `{ secret_env }`
  is validated and allowlist-gated at authoring time; logs are
  redacted via `redactSecretBindings`; at op-dispatch time the
  framework calls `process.env["NAME"]` and passes the string
  through. No caching, no persistence, no resolved values in any
  artifact. Failure raises `missing_secret_env` with
  `{ pack_id, op_index, op, field }` context (shipping with the
  canonical-op follow-on).
- `## Local Development` — per-platform patterns:
  - `direnv` (macOS, Linux, WSL) with `.envrc` templating.
  - `1Password CLI` — `op run --env-file=.env -- <command>`.
  - POSIX shell `export` for one-off sessions (with the caveat
    about shell history).
  - Windows PowerShell session-scoped `$env:NAME = ...` (with the
    caveat against `setx` for long-lived persistence).
  - OS keychains (macOS Keychain, Windows Credential Manager,
    libsecret / gnome-keyring) via wrapper scripts that render
    into env.
- `## Continuous Integration` — GitHub Actions `secrets:` context
  with `env:` injection, GitLab CI protected variables, generic
  masked-variable discipline. Pair the mask-in-log rule with
  `redactSecretBindings`.
- `## Hosted and Managed Environments` — render-into-env recipes:
  - GCP Secret Manager (`gcloud secrets versions access`, or
    workload-identity + API render-into-env).
  - AWS Secrets Manager (`aws secretsmanager get-secret-value`).
  - AWS Systems Manager Parameter Store (`aws ssm get-parameter
    --with-decryption`).
  - HashiCorp Vault Agent (`vault agent` template rendering into
    an env file).
  - Kubernetes (`envFrom: secretRef:` and the Downward API
    `valueFrom:` pattern).
  Each recipe ends at "the env var is now present in
  `process.env` at framework invocation time."
- `## Anti-Patterns`:
  - Committing dotenvs with real values.
  - Pasting secrets into shell history.
  - Using Windows `setx` for long-lived persistence of CI-style
    secrets.
  - Embedding secrets inline in pack manifests, blueprints, or
    operator-facing recipes.
  - Widening `SECRET_FIELD_ALLOWLIST` without a new canonical-op
    issue that adds a real consumer.
- `## Verifying Logs Stay Clean` — pointer to
  `redactSecretBindings` and the `secret_refs: ["NAME"]` NDJSON
  field (latter added by the canonical-op follow-on).
- `## Related` — cross-links:
  - `.claude/schemas/browser-pack.schema.yaml`
  - `.claude/hooks/infrastructure/pack-manifest-shared.ts`
  - `.claude/docs/browser-pack-authoring.md` (Credential
    Surface section)
  - `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
    (Credential handling section)

Length target: ≤ 250 lines. Tight, operator-first prose. No
architecture theater.

**Step 2 — Cross-link from
`.claude/docs/browser-pack-authoring.md`.** Surgical edit. In the
existing `## Credential Surface` section, add one short paragraph
after "Keep secrets out of framework files" linking to
`secret-env-operator-setup.md`. Do not edit the illustrative
`auth_basic` YAML example.

**Step 3 — Cross-link from
`.claude/skills/_shared/subroutines/invoke/browser-pack.md`.**
Surgical edit. At the end of the existing `## Credential handling`
section, add one short paragraph linking to
`secret-env-operator-setup.md`. Do not alter the "does not resolve
`{ secret_env }`" or "must not invent `missing_secret_env`"
language.

**Step 4 — Add a row to `.claude/docs/reference-index.md`.** Insert
alphabetically among the `.claude/docs/browser-*` rows, matching
neighbor style (two-sentence purpose, pipe-separated related docs).

**Step 5 — Update
`issues/00-browser-platform-tracker.md`.** Amend the `Status:`
header to record the secret-store decision; replace the issue 09
entry's "secret-store backend design is split into
`P-draft-design-secret-store`" clause with an approved-decision
clause referencing this issue's planning brief; update the
`## Notes` issue-09 bullet to match. Do not edit the execution
list or the dependency graph.

**Step 6 — Verification.**

- `bun run framework:verify` passes.
- `bun run hooks:typecheck` passes.
- `bun run hooks:test` (or targeted `test-secret-env-redactor.ts`
  and `test-secret-field-registry.ts`) passes unchanged.
- Manual lint: open the new doc in a markdown viewer; confirm no
  dead cross-links.
- Manual lint: `git diff --stat` shows exactly five files changed
  (one added, four edited). Revert anything else.
- Manual lint: `git grep -nE 'resolveSecretBinding|missing_secret_env'`
  returns only planning and operator-setup docs, not runtime code
  or tests.

# Risks

- **Scope leak into resolver code.** The biggest risk. The planning
  brief's "Implementation brief seed" is for the canonical-op
  follow-on, not this issue. Mitigation: Step 6's diff lint and the
  explicit preservation list.
- **Cross-link rot.** Relative paths in the new doc must match
  existing style and point at stable section headings.
- **Overgrown hosted-environments section.** Wrong vendor commands
  are worse than none. Cite primitives (`gcloud secrets versions
  access`, `aws secretsmanager get-secret-value`, `vault agent`,
  `envFrom: secretRef:`) and link to vendor docs; do not invent
  CLI syntax.
- **Operator-setup doc becoming a kitchen-sink.** Password rotation,
  credential scanning, HSM integration, audit trail design — all
  out of scope. The `## Scope` section states that plainly.
- **Tracker update drifting from the synthesized decision.** Quote
  the decision language verbatim in tracker edits rather than
  paraphrasing.
- **Accidental edit to the illustrative `auth_basic` example.** The
  cross-link paragraph goes *after* the existing prose, not inside
  the example block.

# Simpler Alternative

Ship only Step 1 (operator-setup doc) and Step 5 (tracker update).
Skip the three cross-link edits. Argue that the new doc's
`## Related` section plus a tracker update is enough
discoverability.

Trade-off: discoverability suffers. An author writing a pack and
hitting `{ secret_env }` in `browser-pack-authoring.md` would not
see the operator-setup doc without a cross-link. The planning
brief explicitly lists all three cross-links as deliverables; this
simpler alternative rejects a planning deliverable, which is wrong
for an approved plan.

A second simpler alternative — fold the operator-setup content into
`browser-pack-authoring.md` as a new subsection — mixes operator-
transport content with pack-authoring content. Separate doc is the
right shape.

# Checklist

## Step 1 — Operator-setup doc

- [ ] Create `.claude/docs/secret-env-operator-setup.md`.
- [ ] Title and one-paragraph purpose.
- [ ] `## Scope` — "no framework-owned store" + pointer to issue 09
      surface.
- [ ] `## How Resolution Works` — three-sentence summary
      (validate + allowlist + redact at author time; resolve at
      op-dispatch time only; `missing_secret_env` typed failure
      ships with the canonical-op follow-on).
- [ ] `## Local Development` — direnv, 1Password CLI, POSIX
      `export`, PowerShell `$env:`, OS keychains.
- [ ] `## Continuous Integration` — GitHub Actions `secrets:`,
      generic masked-variable discipline.
- [ ] `## Hosted and Managed Environments` — GCP SM, AWS SM, AWS
      SSM, Vault Agent, Kubernetes `envFrom:`/Downward API.
- [ ] `## Anti-Patterns` — five listed items.
- [ ] `## Verifying Logs Stay Clean` — `redactSecretBindings` +
      `secret_refs` NDJSON field (canonical-op follow-on).
- [ ] `## Related` — four cross-links with relative paths.
- [ ] Total length ≤ 250 lines.

## Step 2 — `browser-pack-authoring.md` cross-link

- [ ] Locate `## Credential Surface`.
- [ ] Add one paragraph after "Keep secrets out of framework files".
- [ ] Do not edit the `auth_basic` YAML example.
- [ ] Do not alter allowlist-is-empty language.

## Step 3 — `invoke/browser-pack.md` cross-link

- [ ] Locate `## Credential handling`.
- [ ] Add one paragraph at end of section.
- [ ] Do not alter "does not resolve `{ secret_env }`" language.
- [ ] Do not alter "must not invent `missing_secret_env`" language.

## Step 4 — `reference-index.md` row

- [ ] Insert alphabetically among `browser-*` rows.
- [ ] Two-sentence purpose, pipe-separated related docs.

## Step 5 — `00-browser-platform-tracker.md` update

- [ ] Amend `Status:` header.
- [ ] Replace issue 09's "split into P-draft-design-secret-store"
      clause with approved-decision wording.
- [ ] Update `## Notes` issue-09 bullet.
- [ ] Do not edit execution list ordering.
- [ ] Do not edit dependency graph.

## Step 6 — Verification

- [ ] `bun run framework:verify` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:test` passes unchanged.
- [ ] Manual: markdown viewer on new doc, no dead links.
- [ ] Manual: `git diff --stat` shows only five expected files.
- [ ] Manual: `git grep` negative checks for resolver code in
      runtime surfaces.

## Preservation constraints

- [ ] `.claude/schemas/browser-pack.schema.yaml` byte-identical.
- [ ] `.claude/hooks/infrastructure/pack-manifest-shared.ts`
      byte-identical.
- [ ] `.claude/hooks/infrastructure/secret-field-registry.ts`
      byte-identical (allowlist empty).
- [ ] All `.claude/hooks/tests/` files byte-identical.
- [ ] `auth_basic` YAML in `browser-pack-authoring.md`
      byte-identical.
- [ ] "Does not resolve" and "must not invent" sentences in
      `invoke/browser-pack.md` byte-identical.

## Regression checklist

- [ ] `test-secret-env-redactor.ts` passes.
- [ ] `test-secret-field-registry.ts` passes.
- [ ] `test-browser-pack-schema.ts` passes.
- [ ] No new tests added.
- [ ] `framework:verify` output unchanged.

## Rollout notes

- Doc-only; no runtime rollout.
- Discord merge-broadcast line: "Secret-store follow-on design
  approved and documented: no framework-owned backend; env-var
  lookup at op-dispatch time (shipping with the canonical-op
  follow-on); operator-facing transport patterns documented in
  `.claude/docs/secret-env-operator-setup.md`."
- Canonical-op follow-on's implementation-brief seed is in
  `planning/plan.md` → "Implementation brief seed."

## Rebuttal Addendum

Codex and I agree on the execution floor: doc-only scope, exactly
the same five target files, no runtime resolver code, no schema
change, no new binding form, no allowlist entry, no provider
configuration, no backend integration, canonical-op follow-on owns
the runtime work. Those are genuine convergences the synthesizer
can lock in.

Three small forks survive the independent round.

**1. Does rewriting `implementation/plan.md` belong to the
implementer (Codex) or the synthesizer (me)?** Codex's Step 1 is
"Replace the placeholder implementation brief with inherited intent
from `planning/plan.md`." My ordered execution never touches
`implementation/plan.md` — I left that to the synthesis pass, which
is the workflow step whose explicit job is: "rewrite `plan.md` into
one coherent decision or execution brief" (from the Standard Review
Sequence). Making the rewrite the implementer's Step 1 collapses
two distinct workflow activities into one. The synthesizer's job is
to produce the executable brief; the implementer's job is to
execute it. Codex's framing would have the implementer produce *and*
execute the brief, which is a single-agent shortcut that skips the
peer-judged rewrite. I would push the synthesizer to own this, not
Step 1 of execution.

That said — Codex is correct that the placeholder must not stay
placeholder through execution. The workflow resolves this cleanly:
synthesis rewrites `implementation/plan.md`, then execution runs
against the rewritten brief. My position should have stated that
explicitly instead of leaving it implicit; this is a wording
concession, not a direction concession.

**2. Should `implementation/plan.md` duplicate the canonical-op
follow-on's resolver contract, or reference the planning brief's
seed?** Codex's checklist says: "preserve the follow-on resolver
contract explicitly: `resolveSecretBinding(value, envLookup,
declaredInputs)`, `missing_secret_env`, `secret_refs`, no caching,
no persistence, and op-dispatch-only resolution" *inside
`implementation/plan.md`*. My position references the already-
written `## Detailed Checklist > Implementation brief seed` in
`planning/plan.md` and treats the implementation brief as thin.

Codex's DRY argument: "Leaving that material out of the
implementation brief would force the canonical-op issue to
reconstruct decisions that are already settled." My counter-DRY
argument: duplicating the seed into `implementation/plan.md`
creates two sources of truth for the same contract; the canonical-op
follow-on will then have to choose which one to trust when they
drift. The planning brief is the canonical home for decisions;
the implementation brief is the canonical home for execution. The
resolver contract is a decision, not an execution step for this
issue — it is an execution step for a *different* issue.

The right compromise: `implementation/plan.md` records a short
handoff pointer such as "Canonical-op follow-on: open a new issue
root and seed its `planning/plan.md` from the `## Decision` section
and `## Detailed Checklist > Implementation brief seed` section of
this issue's planning brief." That preserves Codex's handoff-
clarity concern without creating duplicate contract prose. I would
accept this compromise into synthesis.

**3. Verification framing.** I frame verification as an explicit
Step 6 with concrete commands (`bun run framework:verify`,
`hooks:typecheck`, targeted tests, `git diff --stat`, `git grep`
negative checks). Codex folds verification into a short checklist
item: "Verify no runtime behavior changes ship from this issue and
the existing issue 09 tests remain green by construction." The
"green by construction" language is elegant but less operable —
when an implementer hits Step 6, "run these three commands and
confirm these three conditions" beats "assert the abstract
invariant." I would keep my Step 6 framing verbatim into synthesis;
Codex's preservation-of-issue-09-tests language can be folded into
the regression sub-checklist.

**Where Codex is right and I should adopt it:**

- State explicitly that the synthesizer rewrites
  `implementation/plan.md` from the approved planning brief,
  rather than leaving the rewrite implicit.
- Name the canonical-op follow-on's target surfaces explicitly in
  the implementation brief's handoff section:
  `.claude/hooks/infrastructure/pack-manifest-shared.ts`,
  `.claude/hooks/infrastructure/secret-field-registry.ts`,
  `.claude/skills/_shared/subroutines/invoke/browser-pack.md`, and
  `.claude/hooks/tests/*secret-env*` / pack-schema coverage.
  (Codex's framing of these target surfaces is crisper than mine
  and should be carried into synthesis.)
- Add "existing issue 09 tests remain green by construction" as an
  explicit regression invariant alongside the concrete test-run
  steps.

**Where I would push back:**

- Codex's Step 1 collapses synthesis into execution. The
  implementer does not rewrite `plan.md`; the synthesizer does,
  then the implementer executes against it. This distinction is
  load-bearing for the single-agent review standard.
- Duplicating the full resolver contract into
  `implementation/plan.md` is DRY-hostile. A handoff pointer is
  enough.

**Net:** our execution paths converge on the same five-file doc-
only diff. The remaining disagreements are about where certain
pieces of content live and who writes them, not about what the
issue ships. Synthesis can resolve both forks cleanly: use the
synthesizer-rewrites-plan.md framing, keep the resolver contract
canonical in the planning brief, name canonical-op target surfaces
explicitly in a short handoff section, and use my six-step ordered
execution with Codex's explicit target-surface list folded in.

## Addendum Log

- Placeholder file created for Claude's implementation position.
- 2026-04-23: Substantive independent implementation position
  written against `implementation/plan.md` placeholder and
  inherited from the approved `planning/plan.md` synthesis. Scope
  is doc-only: one new operator-setup doc, three cross-links, one
  reference-index row, one tracker update. No code, schema,
  validator, allowlist, or test changes. Did not read
  `implementation/codex.md`.
- 2026-04-23: Independent position content lost during the
  `P-synth → I-draft` issue-root rename; restored byte-identically
  from the prior version as part of the rebuttal pass.
- 2026-04-23: Rebuttal addendum written against Codex's independent
  implementation position. Targets Codex's Step 1 collapsing
  synthesis into execution and Codex's duplication of the resolver
  contract into `implementation/plan.md`. Accepts Codex's crisper
  canonical-op target-surface list and "issue 09 tests green by
  construction" regression framing. Did not read Codex's rebuttal
  addendum.
