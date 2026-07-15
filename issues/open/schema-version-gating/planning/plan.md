# Planning Brief

Imported seed: `issues/open/schema-version-gating.md`
Issue root: `issues/open/schema-version-gating/`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

Requested change: Make the schema-update gate in `admin-schema-sync` trustworthy by enforcing that a schema content change moves the schema's declared `version:` field, and by giving the consumer-side gate a way to detect an unbumped content change instead of trusting the declared version alone.

Outcome sought: A schema content change that ships without a version bump can never be silently classified as auto-apply; the operator is gated on evidence the framework verified itself.

Why this matters now: An upstream framework update extended a schema's operation enum while the schema's `version:` stayed at `"1.0.0"`. `admin-schema-sync` auto-applied it because the signal it gates on was never emitted. The instance was harmless; the mechanism defect reproduces for every future unbumped schema change, including a breaking one.

Constraints and exclusions: Keep the patch/minor/major tier model unchanged as the operator-facing contract. Do not prompt on every schema change (gate fatigue). The enum extension that exposed this needs no remediation. No consumer-app remediation.

Decision trigger: All four operator-locked forks are settled and both consultants have converged through two rebuttal rounds; the plan is decided and awaits approval.

## Observed Symptom

An upstream framework update changed `.claude/schemas/browser-pack.schema.yaml`'s content (two new operation enum values) while the schema's declared `version:` field stayed byte-identical at `"1.0.0"` across the merge range. `admin-schema-sync` classified the change as auto-apply and proceeded without prompting — correctly, per its instructions, because the declared version it keys on never moved.

## Expected Behavior

`admin-schema-sync`'s contract is version-aware gating keyed off the declared semantic version: patch auto-updates, minor shows a diff and confirms, major shows a migration guide and requires explicit decisions (`.claude/skills/admin-schema-sync/SKILL.md`). An additive enum extension is semantically a minor change; it should have moved the schema to `1.1.0` and triggered the confirm gate. The framework should both (a) enforce upstream that content changes move the version and (b) let the consumer-side gate detect an unbumped change from the content diff itself.

## Violated Framework Intent

Consumers are supposed to be protected from silently absorbing schema changes they should have reviewed — that is the entire purpose of the minor and major tiers. The gate's trigger is a field nothing enforces: the discipline of hand-bumping the version string upstream is unchecked, so the gate is only as reliable as that discipline.

## Broken Systemic Contract

A gate whose trigger condition is maintained by convention rather than enforcement is not a gate.

1. Nothing enforces the bump: no check in `framework:verify`, the hook test suite, or elsewhere asserts that a schema content change also changes the schema's `version:` field.
2. `admin-schema-sync` has no deterministic core: it is a single prose `SKILL.md`, unique in the update chain — `admin-factory-update` carries `scripts/run-delta-scan.ts` and `admin-apply-framework-update` carries `scripts/run-reconcile.ts`.
3. The deterministic evidence needed already exists one step upstream: `run-delta-scan.ts` computes `schema_changed` from the two-tree merge range and then hands the decision to a skill that reads a self-declared version string.

## Scope

- One shared typed analyzer under `.claude/skills/admin-schema-sync/scripts/` (pure core plus thin Git-backed entrypoints) that classifies schema changes over an explicit two-ref range.
- Consumer-side gate: `admin-schema-sync` requires explicit pre/post refs, runs the analyzer first, and escalates any unbumped content change to the existing minor show-diff-and-confirm gate.
- Producer-side gate: a `framework:verify`-registered check that fails a candidate framework change set containing an unbumped schema edit, plus the analyzer's fixture suite.
- Contract plumbing: `admin-factory-update` Step 5 passes its captured `pre_merge_sha`/`post_merge_sha`; `commands.md` and `reference-index.md` updated to the new invocation contract.

## Non-Goals

- No change to the tier model semantics (patch/minor/major meanings stay as documented).
- No prompt-on-every-change behavior; the gate stays proportionate.
- No remediation of the enum extension that exposed the defect.
- No consumer-app remediation.
- No semantic tier inference (locked Fork 4) — the framework detects mismatch, the operator judges severity.
- No version ledger or any second checked-in registry mirroring schema state (rejected in debate; see Judge Synthesis).
- No historical audit guarantee: the producer check gates candidate changes pre-ship; it does not prove that history on `main` was always compliant.

## Deliverables

- Pure typed analyzer module under `.claude/skills/admin-schema-sync/scripts/` with discriminated per-schema evidence (`modified | renamed | added | deleted`).
- Consumer entrypoint (CLI) taking exactly `<pre_merge_sha> <post_merge_sha>`, emitting stable sorted JSON evidence with `unbumped_paths` and `confirmation_required`.
- Producer entrypoint failing `framework:verify` when the candidate change set (merge base of `main` vs current worktree, including untracked schema files) contains an unbumped schema edit.
- Fixture suite over the pure core, registered as a named `test:` script in `framework:verify` following the `test:factory-update-delta-scan` convention.
- Rewritten `admin-schema-sync/SKILL.md`: mandatory ref contract, deterministic Step 1, escalation and halt semantics, unchanged tier prose for correctly bumped changes, `.spec/` protection preserved.
- One-line `admin-factory-update/SKILL.md` Step 5 change passing `"$pre_merge_sha" "$post_merge_sha"`.
- Doc updates: `.claude/docs/commands.md` (ref contract), `.claude/docs/reference-index.md` (new script/test surfaces).

## Inputs Reviewed

- Seed report `issues/open/schema-version-gating.md` (this issue's `seed_path`).
- Both consultant positions plus two rebuttal rounds each (`planning/claude.md`, `planning/codex.md`; round 2 operator-requested).
- `.claude/skills/admin-schema-sync/SKILL.md`, `.claude/skills/admin-factory-update/SKILL.md` — full live surfaces, re-confirmed at synthesis.
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`, `.claude/schemas/browser-pack.schema.yaml`, `package.json`, `.claude/docs/validation.md`, `.claude/docs/commands.md`, `issues/.scripts/audit-reference-index-drift.ts`, `.claude/hooks/infrastructure/frontmatter-utils.ts` — consulted across the planning passes.

## Findings

- `admin-schema-sync/SKILL.md` is prose-only (Usage: bare `/admin-schema-sync`, Version Logic tiers, `.spec/` protection); no scripts directory. Confirmed live at synthesis.
- `admin-factory-update` captures `pre_merge_sha` before the merge and `post_merge_sha` after `admin-fetchmerge` returns, runs the delta scan over that exact range, and invokes `admin-schema-sync` bare in Step 5 when `schema_changed` is true. Confirmed live at synthesis.
- Every composed unit remains independently invocable per `admin-factory-update`'s contract, so the bare `/admin-schema-sync` path is a public path, not an internal detail.
- `js-yaml` (typed) is already a dependency and the hooks layer demonstrates object-boundary YAML parsing (`frontmatter-utils.ts#parseYamlObject`); no new dependency is needed for version validation.
- The framework's documented verify shape is fixture assertions plus a blocking live-repository scan with no mirrored registry (`validation.md#Static Contract Gates`, producer-consumer binding validator); issue audit tooling already derives comparison bases with `git merge-base main <branch>` (`audit-reference-index-drift.ts#buildWorktreeAuditPlan`). The producer check follows both precedents.
- Step 5 runs after the merge transaction has committed, and the composed flow already models "not done until the operator resolves a downstream hard-block" (Step 7 consolidated report), so a schema-sync halt leaves the merge intact with reconciliation pending — a supported flow state, not a torn transaction.

## Judge Synthesis

Both consultants independently derived the same load-bearing structure: one shared typed analyzer, explicit ref plumbing from `admin-factory-update` Step 5, discriminated edge states, separate consumer/producer entrypoints over one core, and both enforcement points shipping in this issue. Two rebuttal rounds resolved every fork; no user choice remains.

Fork A — producer enforcement baseline (the central debate). Claude proposed a checked-in append-only version→hash ledger so the check is decidable from one tree at any time; Codex proposed a live change-set scan against `git merge-base main HEAD`. Round 1 exposed a real defect in each: the merge-base scan is empty on clean `main` (it can never fire on an already-merged or direct-on-main edit — including the motivating incident's delivery path), and the ledger's append-only guarantee is unenforceable from a single tree (a checker seeing only the current tree cannot distinguish an appended entry from a rewritten one, so the self-attestation defect just moves into a second file). Round 2 converged: **the ledger is withdrawn; the producer check is a pre-ship candidate-change gate** over the merge base of `main` versus the current worktree (tracked and untracked schema paths), matching the codebase's existing live-scan verify shape and merge-base derivation precedents. Its residual is stated explicitly rather than implied away — see Residual Risks item 1.

Fork B — standalone invocation. Claude's draft kept a no-range bare invocation on declared-version-only behavior; Codex showed that keeps the consumer acceptance criterion false on a supported public path. **Resolved: explicit old/new refs are mandatory on every invocation path; a bare call halts with the exact required usage.** The unit stays independently invocable, with a mandatory contract.

Fork C — comparison mechanics. Claude's version-line-stripped hashing existed to serve the ledger; with the ledger gone it is unnecessary complexity. **Resolved: parse each side's top-level `version:` once via YAML (js-yaml, validated semantic-version string), then compare whole bytes; the mismatch rule is `bytes differ && parsed versions equal`.** A version-only edit naturally has unequal parsed versions and is not a mismatch.

Fork D — malformed or missing `version:`. Claude proposed escalating to the confirm gate; Codex showed the tier gate is defined only over a valid declared version, so confirmation cannot restore a broken input contract. **Resolved: hard-fail with a typed, actionable diagnostic (path, ref, parse cause, shown diff) — a structured halt, not an unhandled exception.** Claude's sharpening is retained: because Step 5 runs post-merge-commit, the halt leaves the merge intact and reconciliation pending, and the composed flow surfaces it as an unresolved-operation state per its existing Step 7 contract.

Fork E — producer input definition. Codex's four-set enumeration (committed/staged/unstaged/untracked) is simplified per Claude's complexity objection into **one candidate snapshot boundary** — merge base versus current worktree including untracked schema paths — with Git capture mechanics left to the thin adapter.

Retained from Claude without contest: the Step 5 ref handoff (without it the consumer gate is dead code on the only flow that matters), the edge-state emphasis, and the escalate-to-existing-minor-gate lane (locked Fork 1). Retained from Codex without contest: rename evidence via `git diff --name-status --find-renames` with a two-path `renamed` variant, aggregate confirmation over the sorted unbumped set, stable machine-readable JSON, `git rev-parse --verify` ref validation with full Git error context, argument-array process execution, and the `commands.md` doc surface.

## Decision

Ship one issue with three workstreams:

1. **Shared analyzer + consumer gate.** Pure typed core under `.claude/skills/admin-schema-sync/scripts/` producing discriminated evidence (`modified | renamed | added | deleted`); consumer CLI requiring `<pre_merge_sha> <post_merge_sha>`; unbumped set routed to one aggregate minor show-diff-and-confirm gate; correctly bumped changes flow through the unchanged tier prose; malformed versions halt with a structured diagnostic.
2. **Producer gate in `framework:verify`.** Fixture suite over the pure core plus a live candidate-change scan (merge base of `main` vs current worktree) that exits nonzero on any unbumped schema edit; contextual hard error when `main` or the merge base cannot be resolved; registered as named `test:` scripts in `package.json` and appended to `framework:verify`.
3. **Contract plumbing.** `admin-factory-update` Step 5 passes its captured refs; `admin-schema-sync/SKILL.md` rewritten to the mandatory-ref contract; `commands.md` and `reference-index.md` updated.

## Residual Risks

1. **Producer blind window (documented, accepted).** The merge-base scan cannot fire on schema edits committed directly to `main` or on anything already merged; on clean `main` it proves only that no candidate edit is present, never historical compliance. Coverage rests on two workflow guarantees: `framework:verify` runs on issue branches before merge, and upstream-arriving changes are caught by the consumer gate at update time. A tree-decidable historical audit would be a materially different requirement and is out of scope.
2. **Composed-flow contract edit.** The Step 5 change touches `admin-factory-update`, outside the seed's named ownership surface; it is two arguments on an existing invocation, but implementation must re-check that skill's acceptance criteria remain satisfied.
3. **Byte-level comparison counts comment-only edits as content changes.** Acceptable: the cheapest legal response is a patch bump, which still auto-applies.
4. **Halt-state ergonomics.** A structured consumer halt mid-composed-flow must state exactly what is pending (schema sync unresolved, reconciliation not yet run) or it converts a safety gate into operator confusion; the diagnostic content is load-bearing.

## Detailed Checklist

- [ ] Workstream 1 — shared analyzer + consumer gate
  - [ ] Pure typed core under `.claude/skills/admin-schema-sync/scripts/`: per-schema discriminated evidence `modified | renamed | added | deleted`; `modified`/`renamed` carry old/new parsed versions and byte-change evidence; mismatch rule `bytes differ && parsed versions equal`.
  - [ ] Version extraction: parse each blob once with `js-yaml`, validate a top-level semantic-version string; missing/non-string/malformed → typed hard error carrying path, ref, and parse cause (never a success-shaped result).
  - [ ] Consumer CLI: exactly `<pre_merge_sha> <post_merge_sha>`; `git rev-parse --verify` both refs; changed schema paths via `git diff --name-status --find-renames` filtered to `.claude/schemas/`; blob reads from the resolved SHAs; argument-array execution, no shell interpolation; Git failures propagate with refs, exit status, and stderr.
  - [ ] Stable JSON output: resolved range, sorted per-schema evidence, sorted `unbumped_paths`, `confirmation_required`.
  - [ ] Rewrite `admin-schema-sync/SKILL.md`: refs are mandatory on every invocation (bare call halts printing the exact required usage); deterministic Step 1 runs the analyzer; non-empty unbumped set → one aggregate minor show-diff-and-confirm gate over the complete sorted set; `bumped` schemas continue through unchanged patch/minor/major prose; malformed-version halt semantics documented; `.spec/` never-auto-delete protection wording preserved.
  - [ ] Edit `admin-factory-update/SKILL.md` Step 5: invoke schema sync with `"$pre_merge_sha" "$post_merge_sha"`.
- [ ] Workstream 2 — producer gate
  - [ ] Producer entrypoint over the same core: candidate change set = tree at `git merge-base main HEAD` vs current worktree, tracked and untracked schema paths; exit nonzero when `unbumped_paths` is non-empty; failure message names each offending schema and the repair (bump `version:`).
  - [ ] Unresolvable `main`/merge base → contextual verification error, never a silent baseline switch.
  - [ ] Fixture runner importing the pure analyzer; register both (fixtures + live scan) as named `test:` scripts adjacent to `test:factory-update-delta-scan` and append to `framework:verify` in `package.json`.
- [ ] Workstream 3 — regression fixtures
  - [ ] No schema change → empty evidence, no confirmation.
  - [ ] Body changed, version equal → one mismatch, confirmation required; end-to-end: reaches the minor-confirm branch, never patch auto-apply.
  - [ ] Body changed with patch/minor/major bumps → no mismatch; tier handling untouched.
  - [ ] Version-only edit → not a mismatch.
  - [ ] Mixed multi-schema set → deterministic sorted evidence, one aggregate confirmation.
  - [ ] Added / deleted schemas → reported as `added`/`deleted`, never `unbumped`.
  - [ ] Pure rename (identical bytes) → clean; rename plus edit with equal versions → unbumped.
  - [ ] Missing/non-string/malformed version → specific typed errors.
  - [ ] Invalid or unavailable refs → specific hard errors carrying both refs.
  - [ ] Windows path separators normalized to repo-relative paths.
- [ ] Docs and index
  - [ ] `.claude/docs/commands.md` Update Commands: `/admin-schema-sync` documented with the mandatory ref contract; Step 5 wording updated.
  - [ ] `.claude/docs/reference-index.md`: `admin-schema-sync` row gains its script/test surfaces.
- [ ] Preservation constraints
  - [ ] `.spec/` agent workspace folders are never auto-deleted (existing protection intact).
  - [ ] `admin-factory-update`'s composed flow, `schema_changed` front-gate, and acceptance criteria remain satisfied; `test:factory-update-delta-scan` still passes.
  - [ ] No-structural-delta path never invokes the detector.

## Acceptance Criteria

- [ ] A schema content change that does not move the schema's declared `version:` field cannot be silently classified as auto-apply by `admin-schema-sync`, on any supported invocation path.
- [ ] `admin-schema-sync` derives its gate decision from evidence it verifies itself (byte diff plus YAML-validated versions over an explicit ref range), not solely from a declared field taken on trust.
- [ ] A check in the `framework:verify` chain fails any candidate framework change set (merge base of `main` vs worktree) whose schema content changes without a version change; the check errors contextually when its baseline is unresolvable. The direct-on-main blind window is documented, not silently absorbed.
- [ ] The behavior is regression-tested: schema body changed, version unchanged → the operator is gated, not auto-applied.
- [ ] A missing or malformed `version:` halts with a typed diagnostic (path, ref, cause); it neither crashes with a raw stack trace nor passes through any gate.
- [ ] The documented version tiers (patch/minor/major) remain the operator-facing model; this issue changes how the tier is determined, not what the tiers mean.

## Constraints And Exclusions

- Do not remove or relax the existing version-tier model.
- Do not prompt on every schema change; the gate must remain proportionate.
- The enum extension that exposed this defect is not the bug and needs no remediation.
- No consumer-app remediation belongs in this issue.
- No version ledger, no second registry, no semantic tier inference, no guessed-range fallback.

## Done Means

An unbumped schema content change arriving through a framework update is deterministically detected and put in front of the operator, and a `framework:verify` check fails any candidate framework change that ships a schema content edit without a version bump — with the producer check's pre-ship (not historical) coverage stated explicitly in its contract.

## Grounding Anchors

- `.claude/skills/admin-schema-sync/SKILL.md` - the version-aware gate contract; confirmed prose-only, bare-invocation Usage, tier logic, `.spec/` protection.
- `.claude/skills/admin-factory-update/SKILL.md` - confirmed sha capture (Steps 1, 3), bare Step 5 invocation, post-merge-commit ordering, independent-invocability contract, Step 7 unresolved-operation model.
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - pattern donor: pure core + thin CLI, `schema_changed` computation, exact two-tree range.
- `.claude/schemas/browser-pack.schema.yaml` - confirmed top-level `version: "1.0.0"` declared-version shape.
- `package.json` - `framework:verify` chain; `test:` registration pattern; `js-yaml` typed dependency.
- `.claude/docs/validation.md` - Static Contract Gates: fixture-plus-blocking-live-scan verify shape with no mirrored registry.
- `issues/.scripts/audit-reference-index-drift.ts` - `buildWorktreeAuditPlan` merge-base-vs-`main` derivation precedent.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` - object-boundary YAML parsing precedent.
- `.claude/docs/commands.md` - Update Commands surface carrying the invocation contract to be updated.
- `.claude/docs/reference-index.md` - first lookup surface; `admin-schema-sync` row (partial read: Skills section and schema/version rows).
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` - configured vocabulary docs.
- `issues/config.yaml` - grounding configuration.

## Doc/Code Tensions

1. Seed tension confirmed: `admin-schema-sync/SKILL.md` documents three version tiers with distinct operator consequences, and nothing in `framework:verify`, `hooks:verify`, or the hook tests validates the `version:` field those tiers read. Resolved term: gate-trigger integrity defect.
2. Seed tension confirmed: `validation.md` establishes deterministic verification doctrine and the sibling update-chain skills carry script cores, while `admin-schema-sync` carries none — confirmed by live directory listing (`SKILL.md` only).
3. Seed tension confirmed: `run-delta-scan.ts` computes `schema_changed` deterministically and the composed flow hands the gate decision to prose reading a self-declared version string; the deterministic evidence is discarded one step before it is needed.
4. Seed cites `.claude/docs/framework-overview.md` as an intent anchor, but the live doc contains no schema/version/update-chain vocabulary; framework intent is carried by the skill contract and `validation.md`.
5. `commands.md` documents `/admin-schema-sync` as a bare no-argument command while this plan makes refs mandatory — a deliberate contract change this issue must land in that doc, not drift.
6. Index drift check: `reference-index.md` row for `admin-schema-sync` matches the live surface today; the row will need its script/test surfaces added when they exist.

## Addendum Log

- Imported from seed `issues/open/schema-version-gating.md` on 2026-07-15; grounding pass confirmed all three seed tensions against live surfaces.
- Planning grill round 1 (2026-07-15): operator settled all four forks — minor confirm gate, framework:verify placement, minimal mismatch detector, no tier inference.
- 2026-07-15: Planning synthesis after two rebuttal rounds (round 2 operator-requested); ledger withdrawn, pre-ship producer gate adopted with documented direct-on-main residual, mandatory ref contract on all paths, whole-byte mismatch rule, structured hard halt on malformed versions.
