# Design Secret Store Implementation Brief

## Inherited Intent Snapshot

- Requested change: execute the approved planning decision
  (`planning/plan.md` — "no framework-owned secret-store backend;
  `{ secret_env: "NAME" }` means env-var name; env-var lookup at
  op-dispatch time via a pure-function resolver; three additive
  paths reserved for future non-env consumers") as a doc-and-
  handoff-only issue.
- Execution outcome sought: ship exactly one new operator-facing
  doc, three cross-links, one reference-index row, and one tracker
  update — with the canonical-op follow-on starting from a clear
  map of target surfaces rather than a scavenger hunt.
- Why this implementation matters now: issue 09 is `C-ready` with
  the binding shape, validator, redactor, and empty allowlist
  shipped; the canonical-op follow-on needs the secret-store
  question closed before it can activate the first allowlist entry
  (`auth_basic` or equivalent).
- Constraints and exclusions: no runtime resolver code, no
  allowlist entry, no schema change, no new binding form, no
  provider-selection configuration, no backend integration, no new
  or modified tests.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code when
  safe instead of layering parallel paths. For this doc-only issue
  the discipline is inverted — the work is to edit exactly five
  files and stop.
- Execution trigger: approval of this synthesized implementation
  brief.

## Implementation Scope

- Author `.claude/docs/secret-env-operator-setup.md` as the single
  operator-facing doc for secret-transport patterns.
- Add three cross-links from the existing authoring, invocation,
  and reference-index surfaces to the new doc.
- Update `issues/00-browser-platform-tracker.md` to record the
  approved secret-store decision and the ownership split with the
  canonical-op follow-on.
- Preserve every issue 09 runtime, schema, validator, allowlist,
  and test surface byte-identical through this issue.
- Leave behind an explicit handoff section naming the canonical-op
  follow-on's target surfaces with a pointer back to the planning
  brief's canonical resolver-contract seed.

## Non-Goals

- Do not implement `resolveSecretBinding`, `missing_secret_env`,
  the `secret_refs` NDJSON field, or any other runtime resolver
  code.
- Do not add any entry to `SECRET_FIELD_ALLOWLIST`.
- Do not modify `.claude/schemas/browser-pack.schema.yaml`.
- Do not modify `.claude/hooks/infrastructure/pack-manifest-shared.ts`,
  `.claude/hooks/infrastructure/secret-field-registry.ts`, or any
  file under `.claude/hooks/tests/`.
- Do not add, remove, or modify any test.
- Do not alter the illustrative `auth_basic` YAML example in
  `.claude/docs/browser-pack-authoring.md`.
- Do not alter the "does not resolve `{ secret_env }`" or "must
  not invent `missing_secret_env`" language in
  `.claude/skills/_shared/subroutines/invoke/browser-pack.md`.
- Do not implement `auth_basic` or any credentialed canonical op.
- Do not introduce a `SecretResolver` plugin interface, provider
  registry, or cloud-manager integration.
- Do not add a blueprint shorthand or new pack input type.
- Do not widen the operator-setup doc into password rotation,
  credential scanning, HSM integration, or audit-trail design.

## Deliverables

- `.claude/docs/secret-env-operator-setup.md` (new, ≤ 250 lines).
- One short paragraph inserted into `.claude/docs/browser-pack-authoring.md`
  under `## Credential Surface`.
- One short paragraph inserted into `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
  at the end of `## Credential handling`.
- One alphabetically-inserted row in `.claude/docs/reference-index.md`.
- Status-line and issue-09 notes updated in
  `issues/00-browser-platform-tracker.md`.
- This synthesized implementation brief (`implementation/plan.md`),
  carrying the ordered execution steps and the canonical-op
  follow-on handoff section.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue.
Reuse, reshape, or remove existing code when safe instead of
layering parallel paths. For this doc-only issue: edit exactly
five files, match existing doc style, and revert anything a
diff-stat shows outside the five expected paths.

## Risks

- **Scope leak into resolver code.** The planning brief's
  "Implementation brief seed" is for the canonical-op follow-on,
  not this issue. An eager implementer may treat that seed as the
  execution contract for this issue. Mitigation: the diff-stat
  check in Step 6 and the explicit preservation-constraints
  sub-checklist below.
- **Cross-link rot from future file moves.** If any of the four
  target files later move, cross-links must move with them.
  Mitigation: use relative paths matching existing style; keep
  the new doc's section headings stable so incoming links do not
  break.
- **Overgrown hosted-environments section in the new doc.** Wrong
  vendor commands are worse than none. Mitigation: cite vendor
  primitives (`gcloud secrets versions access`,
  `aws secretsmanager get-secret-value`, `vault agent`,
  `envFrom: secretRef:`) and link to vendor docs; do not invent
  CLI syntax.
- **Operator-setup doc becoming a kitchen-sink.** Password
  rotation, credential scanning, HSM integration, audit trail
  design — all out of scope. Mitigation: the doc's `## Scope`
  section states that plainly.
- **Tracker update drifting from the synthesized planning
  decision.** Mitigation: quote the planning decision verbatim in
  tracker edits rather than paraphrasing.
- **Accidental edit to the illustrative `auth_basic` YAML in
  `browser-pack-authoring.md`.** Mitigation: the cross-link
  paragraph added in Step 3 goes after the existing prose, not
  inside the example block.

## Ordered Execution Structure

**Step 1 — Create `.claude/docs/secret-env-operator-setup.md`.**

New file. Operator-facing, doc-style, ≤ 250 lines. Sections (in
order):

- `# Secret Env Operator Setup` — one-paragraph purpose.
- `## Scope` — states plainly: the framework owns no secret store;
  the only credential surface is `{ secret_env: "NAME" }` from
  issue 09, which names an environment variable present at
  op-dispatch time; secret transport into the process environment
  is operator-owned.
- `## How Resolution Works` — three sentences: `{ secret_env }` is
  validated and allowlist-gated at authoring time; logs are
  redacted via `redactSecretBindings`; at op-dispatch time the
  framework calls `process.env["NAME"]` and passes the resolved
  string through, with `missing_secret_env` raised when absent
  (shipping with the canonical-op follow-on, not this issue). No
  caching, no persistence, no resolved values in any artifact.
- `## Local Development` — per-platform patterns, each with one
  "what it is / when to reach for it" note:
  - `direnv` (macOS, Linux, WSL) with `.envrc`.
  - `1Password CLI` — `op run --env-file=.env -- <command>`.
  - POSIX shell `export` for one-off sessions (with the shell-
    history caveat).
  - Windows PowerShell session-scoped `$env:NAME = ...` (with the
    anti-pattern note about `setx` for long-lived persistence).
  - OS keychains (macOS Keychain, Windows Credential Manager,
    libsecret / gnome-keyring) via wrapper scripts that render
    into env.
- `## Continuous Integration` — GitHub Actions `secrets:` context
  with `env:` injection, GitLab CI protected variables, generic
  masked-variable discipline. Pair the mask-in-log rule with
  `redactSecretBindings`.
- `## Hosted and Managed Environments` — render-into-env recipes
  for the five most-likely targets, each ending at "the env var is
  now present in `process.env` at framework invocation time":
  - GCP Secret Manager (`gcloud secrets versions access`, or
    workload-identity + API render-into-env).
  - AWS Secrets Manager (`aws secretsmanager get-secret-value`).
  - AWS Systems Manager Parameter Store (`aws ssm get-parameter
    --with-decryption`).
  - HashiCorp Vault Agent (`vault agent` template rendering into
    an env file).
  - Kubernetes (`envFrom: secretRef:` and the Downward API
    `valueFrom:` pattern).
- `## Anti-Patterns` — five items:
  - Committing dotenvs with real values.
  - Pasting secrets into shell history.
  - Using Windows `setx` for long-lived persistence of CI-style
    secrets.
  - Embedding secrets inline in pack manifests, blueprints, or
    operator-facing recipes.
  - Widening `SECRET_FIELD_ALLOWLIST` without a new canonical-op
    issue that adds a real consumer.
- `## Verifying Logs Stay Clean` — pointer to
  `redactSecretBindings` in
  `.claude/hooks/infrastructure/pack-manifest-shared.ts`; note
  that NDJSON will carry a `secret_refs: ["NAME"]` field (names
  only, added by the canonical-op follow-on).
- `## Related` — bulleted cross-links with relative paths:
  - `../schemas/browser-pack.schema.yaml`
  - `../hooks/infrastructure/pack-manifest-shared.ts`
  - `browser-pack-authoring.md` (Credential Surface section)
  - `../skills/_shared/subroutines/invoke/browser-pack.md`
    (Credential handling section)

Discipline: tight, operator-first prose. No architecture theater.
No forward-looking "we may someday…" claims beyond the three
reserved paths already documented in `planning/plan.md`.

**Step 2 — Cross-link from
`.claude/docs/browser-pack-authoring.md`.**

Surgical edit. Locate the existing `## Credential Surface` section.
After the existing "Keep secrets out of framework files" prose,
add one short paragraph:

> Operator setup patterns for local development, CI, and hosted
> environments — including platform-specific env hygiene,
> render-into-env recipes, and anti-patterns — live in
> [Secret Env Operator Setup](secret-env-operator-setup.md). The
> framework does not own a secret-store backend; secret transport
> into the process environment is operator-managed.

Do not rewrite surrounding prose. Do not alter the illustrative
`auth_basic` YAML example. Do not alter the "empty allowlist" or
"until the follow-on canonical-op issue ships the first allowlist
entry" language.

**Step 3 — Cross-link from
`.claude/skills/_shared/subroutines/invoke/browser-pack.md`.**

Surgical edit. Locate the existing `## Credential handling`
section. At the end of that section, add one short paragraph:

> Operator-facing secret-transport patterns — `direnv`, 1Password
> CLI `op run`, OS keychains, GCP/AWS/Vault render-into-env flows,
> Kubernetes env injection — are documented in
> [Secret Env Operator Setup](../../../docs/secret-env-operator-setup.md).
> The framework reads `process.env` at op-dispatch time; it does
> not own a secret store.

Do not alter the "this subroutine still performs only the existing
caller-input substitution" language. Do not alter the "must not
invent `missing_secret_env`" language. Both belong to the
canonical-op follow-on to replace.

**Step 4 — Add a row to `.claude/docs/reference-index.md`.**

Insert alphabetically among the `.claude/docs/browser-*` rows
(after `browser-project-overlays.md`). Match neighbor style: two-
sentence purpose, pipe-separated related docs.

```
| `.claude/docs/secret-env-operator-setup.md` | Operator-owned secret-transport patterns for local, CI, and hosted environments. Pairs with the issue 09 `{ secret_env }` binding surface; framework owns no store. | `.claude/docs/browser-pack-authoring.md`; `.claude/skills/_shared/subroutines/invoke/browser-pack.md` |
```

**Step 5 — Update
`issues/00-browser-platform-tracker.md`.**

Three surgical edits:

- Amend the `Status:` header (line ~3) to add the clause:
  `secret-store follow-on design approved (no framework-owned
  backend; env-var lookup at op-dispatch time); canonical-op
  follow-on owns activation`.
- Rewrite the issue 09 entry's trailing clause (currently reads
  "secret-store backend design is split into
  `P-draft-design-secret-store`") to an approved-decision clause
  pointing at this issue's planning brief and naming the canonical-
  op follow-on as the activation owner.
- Update the `## Notes` issue-09 bullet (currently says the store
  design is "separate") to match the approved-posture wording.

Do not reorder the execution list. Do not edit the dependency
graph. Do not edit any other issue's entry.

**Step 6 — Verification.**

Run, in order:

- `bun run framework:verify` — must pass unchanged (no schema or
  hook edits landed).
- `bun run hooks:typecheck` — must pass unchanged.
- `bun run hooks:test` (or the targeted
  `test-secret-env-redactor.ts`, `test-secret-field-registry.ts`,
  and `test-browser-pack-schema.ts`) — must pass unchanged. No
  test source was modified.
- Manual: open the new doc in a markdown viewer; confirm no dead
  cross-links.
- Manual: `git diff --stat` shows exactly five files changed (one
  added, four edited). If any other file appears in the diff,
  revert it — it is scope leak.
- Manual: `git grep -nE 'resolveSecretBinding|missing_secret_env|secret_refs'`
  returns hits only in `planning/plan.md`,
  `implementation/plan.md`, `.claude/docs/secret-env-operator-setup.md`,
  and consultant `claude.md`/`codex.md` files — never in
  `pack-manifest-shared.ts`, `secret-field-registry.ts`,
  `invoke/browser-pack.md`, or any file under
  `.claude/hooks/tests/`.

## Preservation Constraints

- [x] `.claude/schemas/browser-pack.schema.yaml` byte-identical.
- [x] `.claude/hooks/infrastructure/pack-manifest-shared.ts`
      byte-identical.
- [x] `.claude/hooks/infrastructure/secret-field-registry.ts`
      byte-identical (`SECRET_FIELD_ALLOWLIST` remains empty).
- [x] All files under `.claude/hooks/tests/` byte-identical.
- [x] Illustrative `auth_basic` YAML in
      `.claude/docs/browser-pack-authoring.md` byte-identical.
- [x] "Does not resolve `{ secret_env }`" and "must not invent
      `missing_secret_env`" sentences in
      `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
      byte-identical.
- [ ] Issue 09 tests (`test-secret-env-redactor.ts`,
      `test-secret-field-registry.ts`,
      `test-browser-pack-schema.ts`) remain green by construction
      — this issue does not touch any test source or runtime file
      those tests exercise.

## Regression Checklist

- [ ] `bun run framework:verify` exits 0 with output byte-identical
      to the pre-issue baseline (doc additions should not change
      verifier output).
- [x] `bun run hooks:typecheck` exits 0.
- [ ] `bun run hooks:test` exits 0. No new tests were added.
- [ ] Existing issue 09 test coverage - `test-secret-env-redactor.ts`,
      `test-secret-field-registry.ts`,
      `test-browser-pack-schema.ts` - passes unchanged.
- [ ] `git diff --stat` shows exactly five files changed.
- [ ] `git grep` negative checks confirm no resolver code, no
      `missing_secret_env` error, and no allowlist entry landed
      in runtime surfaces.
- [ ] Manual link-resolution lint: every cross-link in the new
      operator-setup doc, the two paragraph inserts, and the
      reference-index row resolves from its on-disk location.

## Canonical-Op Follow-on Handoff

The canonical-op follow-on issue (not this one) activates the
first live `SECRET_FIELD_ALLOWLIST` entry and implements runtime
resolution. When that issue opens, its `planning/plan.md` should
seed from:

- `planning/plan.md` → `## Decision` section (the five-point
  normative rule: env lookup, `{ input: "..." }` indirection,
  `missing_secret_env` with `{ pack_id, op_index, op, field }`
  context, memory-only resolved values, op-dispatch-time only).
- `planning/plan.md` → `## Detailed Checklist` → "Implementation
  brief seed" sub-section (resolver helper signature, NDJSON
  field, regression coverage, explicit no-go list).

Canonical-op follow-on target surfaces (read-only reference for
that future issue; this issue does not touch these):

- `.claude/hooks/infrastructure/pack-manifest-shared.ts` — add
  `resolveSecretBinding(value, envLookup, declaredInputs)` pure
  function. Existing validator and redactor stay untouched.
- `.claude/hooks/infrastructure/secret-field-registry.ts` — add
  the first live allowlist entry for the first credentialed op.
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md` —
  replace "does not resolve `{ secret_env }`" language with the
  activation rule; add the `secret_refs: ["NAME"]` NDJSON field
  to `pack.start`.
- `.claude/hooks/tests/` — add targeted resolver tests
  (present-env, missing-env, invalid-input-indirection,
  redactor-still-clean, `secret_refs`-names-only).
- `.claude/schemas/browser-pack.schema.yaml` — no change expected.
  Preserved byte-identical.

The resolver contract, error-code shape, NDJSON field name, and
no-caching / no-persistence invariants remain canonical in
`planning/plan.md`. This section is a file-map for the next
issue's opening scan, not a second source of truth for the
contract itself.

## Rollout Notes

- Doc-only rollout. Once merged, authors see the new cross-links
  on next read; no runtime behavior changes.
- Discord merge-broadcast line (for `merge-issue`): "Secret-store
  follow-on design approved and documented: no framework-owned
  backend; env-var lookup at op-dispatch time (shipping with the
  canonical-op follow-on); operator-facing transport patterns
  documented in `.claude/docs/secret-env-operator-setup.md`."
- No migration. No backfill. No feature flag.
- Issue root is now `D-merge-design-secret-store`; next phase is
  `merge-issue`.

## Review Addendum

- Last review date: 2026-04-23
- Checked by agent: Claude (independent re-check concurring with prior
  Codex pass)
- Checker LLM: claude-opus-4-7[1m] session
- Issue state: D-merge-design-secret-store
- Summary: Independent re-check confirms merge-readiness. Codex's prior
  C-fix findings are both resolved on disk (reference-index row at
  line 90 immediately after `browser-project-overlays.md`; tracker uses
  prose-only phrasing with no phase-prefixed issue-folder paths in the
  status header, issue 09 entry, or Notes bullet). All five
  implementation surfaces match the execution contract; preservation
  constraints are byte-identical; `hooks:typecheck` passes; no runtime,
  schema, validator, allowlist, or test source was touched. The
  `test-browser-pack-schema.ts` enum-parity failure remains preexisting
  baseline state outside this issue's scope.

### Fix Checklist
- [x] Move the `.claude/docs/secret-env-operator-setup.md` row in
      `.claude/docs/reference-index.md` into the browser-doc cluster
      immediately after `.claude/docs/browser-project-overlays.md`,
      matching Step 4 of this brief.
  - [x] Keep the same purpose text and related-doc links after moving it.
  - [x] Independently verified: row is at line 90 of reference-index.md,
        directly following the `browser-project-overlays.md` row at
        line 89.
- [x] Replace phase-prefixed issue-folder path references in
      `issues/00-browser-platform-tracker.md` with durable wording that
      records the approved decision without pointing at
      `issues/C-*` / `issues/D-*` workflow paths.
  - [x] Update the issue 09 entry at the current planning-brief
        reference.
  - [x] Update the `## Notes` issue 09 bullet at the current
        planning-brief reference.
  - [x] Re-check that the tracker still names the approved posture and
        the canonical-op follow-on activation owner after those links are
        removed.
  - [x] Independently verified: grep for `design-secret-store` in
        `issues/00-browser-platform-tracker.md` returns no hits;
        status header, issue 09 entry, and Notes bullet all carry the
        approved-posture prose without a prefixed path.
- [x] Contract re-check against the execution plan — all five surfaces
      present and correct, preservation constraints byte-identical,
      no scope leak into runtime code.
- [x] No remaining contract fixes from either review pass.

### Accepted Verification Gaps (Not Implementation Defects)

- `bun run framework:verify` continues to fail at baseline because
  `.claude/hooks/tests/test-browser-pack-schema.ts` reports
  `yaml enum length 25 must equal tuple length 22`. This predates
  this issue and is caused by an unrelated canonical-ops tuple drift;
  recommend a separate issue against that schema-parity mismatch.
- `bun run hooks:test` script is not defined in this repo; targeted
  `test-secret-env-redactor.ts` and `test-secret-field-registry.ts`
  runs were the brief's documented fallback.
- `git diff --stat` includes issue-folder rename state from the
  consult workflow; the five implementation surfaces themselves are
  correctly constrained.
- The plan's Step 6 `git grep` regex for `missing_secret_env`
  overlaps with the "must not invent `missing_secret_env`" sentence
  that the Preservation Constraints require to stay byte-identical
  in `invoke/browser-pack.md`. The implementer correctly preserved
  the sentence; the grep rule is an intra-plan contradiction flagged
  for future planning hygiene, not a repair item.

## Done Means

The issue is done when:

- The five expected file changes (one added, four edited) exist
  on disk with the content described in Steps 1-5.
- All verification commands in Step 6 pass cleanly.
- The preservation-constraints sub-checklist is fully checked.
- The regression-checklist is fully checked.
- `git diff --stat` against main shows only the five expected
  paths.
- The canonical-op follow-on issue, when opened, can read this
  brief's handoff section plus `planning/plan.md` and start
  without reopening the secret-store question.

## Addendum Log

- Placeholder implementation brief created during issue seeding.
- 2026-04-23: Claude's independent implementation position
  written.
- 2026-04-23: Codex's independent implementation position written.
- 2026-04-23: Both owned rebuttal addendums written; one user-
  requested deep-debate round.
- 2026-04-23: Implementation synthesis judged both positions plus
  both rebuttal rounds. Both consultants fully converged on the
  same five-file doc-only diff. Synthesis adopts Claude's six-step
  ordered execution, keeps the resolver contract canonical in
  `planning/plan.md`, adds a compact handoff section with
  canonical-op target surfaces (per Codex's rebuttal concession),
  and carries the "issue 09 tests green by construction"
  invariant as an explicit regression item. Issue root advances
  to `I-synth-design-secret-store` pending user approval.
- 2026-04-23: User approved execution by invoking `implement-issue`.
  Issue root advanced to `I-ready-design-secret-store` for execution,
  the five planned implementation surfaces were updated, degraded
  self-QA recorded the current repo-baseline verification gaps without
  broadening scope, and the issue advanced to
  `C-ready-design-secret-store` for independent review.
- 2026-04-23: Codex check-issue review (Checker LLM: GPT-5 Codex
  session). Renamed the issue root from `C-ready-design-secret-store` to
  `C-fix-design-secret-store`. Findings: the
  `.claude/docs/reference-index.md` row was inserted outside the planned
  browser-doc cluster, and `issues/00-browser-platform-tracker.md`
  points at a phase-prefixed issue folder path that is not durable
  across the normal merge cleanup flow. Confirmed no runtime/schema/
  allowlist scope leak and re-ran `hooks:typecheck`,
  `test-secret-env-redactor.ts`, and `test-secret-field-registry.ts`;
  `test-browser-pack-schema.ts` still shows the unchanged repo-baseline
  enum-parity failure.
- 2026-04-23: Codex check-issue re-review (Checker LLM: GPT-5 Codex
  session). Renamed the issue root from `C-fix-design-secret-store` to
  `D-merge-design-secret-store`. Confirmed the reference-index row now
  sits in the planned browser-doc cluster and the tracker now records the
  approved decision without phase-prefixed issue-folder links. Re-ran
  `hooks:typecheck`, `test-secret-env-redactor.ts`, and
  `test-secret-field-registry.ts`; `test-browser-pack-schema.ts` still
  shows the unchanged repo-baseline enum-parity failure.
- 2026-04-23: Claude check-issue independent re-check (Checker LLM:
  claude-opus-4-7[1m]). Concurs with Codex's D-merge determination.
  Re-verified on disk: operator-setup doc (126 lines, all required
  sections, correct cross-links); `browser-pack-authoring.md`
  cross-link inserted after "Keep secrets out of framework files"
  with `auth_basic` YAML untouched; `invoke/browser-pack.md`
  cross-link at end of `## Credential handling` with "does not
  resolve" / "must not invent `missing_secret_env`" sentences
  preserved; reference-index row at line 90 (immediately after
  `browser-project-overlays.md`); tracker uses prose-only phrasing
  with no phase-prefixed paths. `hooks:typecheck` re-run clean.
  No new findings. Issue root stays at `D-merge-design-secret-store`.
