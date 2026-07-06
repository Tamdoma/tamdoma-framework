# Implementation Brief

Status: Synthesized — awaiting operator approval to advance to `I-ready`.

## Inherited Intent Snapshot

- Requested change: Two coupled repairs shipped as one issue: (1) `admin-fetchmerge` detects and repairs a consumer checkout whose `origin` points at the canonical framework repo, makes `tamdomasource` pull-only, and the docs route consumers through `/admin-factory-update`; (2) the framework stops tracking anything under `.spec/` — framework-owned content moves to engine homes, `.spec/` is untracked, and the gitignore collapses to one rule.
- Execution outcome sought: A consumer can never push project work to the framework repo, and a framework update can never write into or delete from the consumer's `.spec/` state.
- Why this implementation matters now: The documented install path manufactures the bad remote shape for every consumer, and every update merge ships ~90 framework-tracked files into consumer `.spec/` where conflicts resolve to the framework's version.
- Constraints and exclusions: No server-side enforcement, no git hooks, no new validation infrastructure, no remediation of polluted checkouts. Merge mechanics (`-X theirs`, delta scan, reconciliation gating) unchanged; the conflict-resolution *instruction* gains exactly one `.spec/**` ownership exception.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: the remote guard is prompt-native skill text (no new script), and the registry bootstrap reuses the existing repair lane's upsert/validate/write path rather than adding a new setup action.
- Execution trigger: Operator approves this brief; issue advances to `I-ready`; `implement-issue` executes in the issue worktree.

## Implementation Scope

- `.claude/skills/admin-fetchmerge/SKILL.md`: Step 1 invariant rewrite, Step 2 `.spec/**` carve-out, Step 3 gated push reminder, frontmatter description accuracy pass.
- `.claude/skills/admin-factory-update/SKILL.md`: one composed-behavior descriptive phrase (Step 3, lines 46–48).
- `.claude/docs/getting-started.md`: install and update sections, `.spec/` bullets.
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: absence-tolerant registry read scoped to `runRegistryRepair`; actionable missing-registry halt for `doctor`; `provision_handoff` read site reviewed (stays loud).
- `.claude/skills/dev-cf-workers-setup/subroutines/prep/registry-repair.md`: validate-when-present / bootstrap-when-absent wording.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`: `readDeployAccounts` path constant re-pointed to the engine-owned example.
- `.spec/` relocation: three fixture families moved with `git mv`, deploy-accounts registry moved to the example home, handoff/log residue dispositioned per-file, remainder untracked, `.gitignore` collapsed.
- `.claude/docs/reference-index.md`: rows for touched skills/docs.

## Non-Goals

- No changes to merge mechanics (`-X theirs`, delta scan, reconciliation gating) beyond the one Step 2 instruction sentence.
- No new `setup_action`, no new handoff fields, no seeding consumer registries from the example file.
- No silent registry fabrication in `doctor` or `provision_handoff` — absence stays a loud, directed failure everywhere except the repair bootstrap.
- No commit-count acceptance criterion: the safety property is the ordered-chunk sequencing below, not the number of commits.
- No remediation of already-polluted consumer checkouts or histories.

## Deliverables

- Rewritten `admin-fetchmerge` Step 1/2/3 prose plus trued-up frontmatter description.
- Adjusted `admin-factory-update` Step 3 phrase (no logic change).
- Rewritten `getting-started.md` install/update/`.spec/` sections.
- `deploy-accounts.example.yaml` at `.claude/skills/dev-cf-workers-deploy/data/` (verbatim `git mv` of the tracked registry), `verify-secret-env-index.ts` re-pointed, `setup-core.ts` bootstrap lane + doctor halt, updated `registry-repair.md` subroutine.
- Executed relocation map: satellite-network fixtures → `.claude/workspaces/seo/satellite-network/test/fixtures/`; drip-cadence fixtures → `.claude/skills/write-pbn-drip-cadence/test/fixtures/satellite-network/drip-cadence-fixture/`; 7r-audit pack + `promoted-to.txt` → `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/`; all 19 references across 12 files updated.
- `git ls-files .spec/` empty; `.gitignore` `.spec/` block replaced by a single ignore rule with the real-contract comment.
- Updated `reference-index.md` rows.

## Risks

1. **Stale-brief execution** *(retired by this rewrite)*: this document replaces the placeholder so `implement-issue` never infers steps from the planning brief. Verify at execution start that this brief, not `planning/plan.md`, is the execution contract.
2. **Coverage-expectation break in `framework:verify`**: the example registry's env-var names feed `assertConsumerCoverage` against `LIVE_COVERAGE_EXPECTATIONS` (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:111-116`). Mitigation: move the tracked registry verbatim (`git mv`, no content edits) and run the targeted verifier immediately after Chunk 2, before relocation starts.
3. **Carve-out ordering**: the Step 2 `.spec/**` sentence must land in Chunk 1, before the Chunk 3 untrack — otherwise a partial cherry-pick could re-open the modify/delete deletion window. The issue merges to `main` as one series, so consumers cannot observe the gap; the chunk order additionally makes history bisect safely.
4. **Untrack/gitignore atomicity**: the single `.spec/` ignore rule must land in the same commit as `git rm -r --cached`, or the framework repo shows ~90 deleted-but-unignored paths mid-series.
5. **Rename detection**: `git mv` each fixture family before editing references in the same commit, so consumer merges see renames rather than delete+add.
6. **Drip-cadence write path**: `regenerate-fixture.ts` writes to the fixture path; update the write path as well as the read path and re-run regeneration once to prove it.
7. **Frontmatter drift**: the `admin-fetchmerge` `description` is consumed by skill discovery; the accuracy edit must stay within the existing description style.
8. **Bare-git updaters** (inherited, accepted): consumers updating with raw git get no `.spec/` protection; mitigated only by the Workstream D doc line.
9. **URL-identity false negatives** (inherited, accepted): exotic URL forms slip the canonical match; the non-pushable push URL is the backstop.

## Ordered Execution Structure

Execute as three ordered chunks in the issue worktree. Chunk order is the safety contract; commit boundaries may follow the chunks but commit count is not an acceptance criterion.

### Chunk 1 — Remote guard + docs (Workstreams A–D)

- [x] `admin-fetchmerge` Step 1 rewritten as an invariant check, in this command order (the inspect-then-rename order is load-bearing — adding `tamdomasource` first would make the rename branch unreachable):
  1. State canonical identity once: `https://github.com/Tamdoma/tamdoma-framework` and `git@github.com:Tamdoma/tamdoma-framework`, tolerant of optional `.git` suffix and trailing slash.
  2. Inspect existing remotes against canonical identity.
  3. If `origin` is canonical and `tamdomasource` is absent: announce, `git remote rename origin tamdomasource` (rename carries branch tracking to the renamed remote, where the no-push URL backstops a bare `git push`).
  4. If `origin` is canonical and `tamdomasource` exists: announce, `git remote remove origin` (also clears `branch.<name>.remote`, so a bare push fails).
  5. If `tamdomasource` is still missing: `git remote add tamdomasource https://github.com/Tamdoma/tamdoma-framework.git`.
  6. Unconditionally, every run: `git remote set-url --push tamdomasource no_push://tamdomasource` (pull-only invariant: push fails loudly, fetch works, idempotent).
  7. If `origin` is absent: skippable project-URL prompt; reject and re-prompt on a pasted URL matching canonical identity; on skip, continue with no `origin`.
  8. If a project `origin` is set: re-point the current branch via direct config — `git config branch.<branch>.remote origin` and `git config branch.<branch>.merge refs/heads/<branch>` — never `--set-upstream-to`, which fails against an empty project repo.
- [x] Step 2 conflict instruction gains one sentence: conflicted paths under `.spec/**` keep the local version (`git checkout --ours -- <path>`); all other conflicts keep the existing accept-`tamdomasource` rule.
- [x] Step 3 push reminder emits only when `origin` exists and is non-canonical; suppressed when the operator skipped. The `/admin-factory-update` non-binding reminder stays.
- [x] `admin-fetchmerge` frontmatter description trued up — "prefers upstream on merge conflicts" and "reminds the operator to push" both become inaccurate (`.claude/skills/admin-fetchmerge/SKILL.md:4`).
- [x] `admin-factory-update/SKILL.md:46-48`: composed-behavior phrase adjusted (e.g. "upstream-preferred conflict resolution, with the `.spec/` consumer-preservation exception"); no logic change.
- [x] `getting-started.md`: install = clone + `bun install` + run `/admin-factory-update` once; update section names `/admin-factory-update` and adds the one-line bare-git caveat; `.spec/` bullets rewritten to the post-separation contract (consumer-owned, optionally tracked in the consumer's repo, never touched by framework updates).

### Chunk 2 — Deploy-accounts engine work

- [x] `git mv .spec/shared/infrastructure/deploy-accounts.yaml .claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml` — verbatim, no content edits (env-var names feed coverage; file stores names only, never secrets, per `.gitignore:6`).
- [x] `verify-secret-env-index.ts` `readDeployAccounts` path constant re-pointed to the example path (`verify-secret-env-index.ts:88-90`).
- [x] `setup-core.ts`: absence-tolerant registry read scoped to `runRegistryRepair` only — when the registry file does not exist, start from `{ _schema_version: "1.0.0", accounts: [] }` and proceed through the existing `upsertAccount` → `writeYaml` path (`setup-core.ts:539-543`; `writeYaml` already validates and creates the parent directory, `setup-core.ts:72-76`). No new `setup_action`, no new handoff field, no seeding from the example.
- [x] `setup-core.ts`: `doctor`/`buildReadiness` keeps failing on a missing registry, but with an actionable `SetupHalt` naming `repair_registry` as the bootstrap path instead of a raw ENOENT (`setup-core.ts:466`, `:693-695`).
- [x] `runProvisionHandoff` read site (`setup-core.ts:644`) reviewed: stays loud on absence with the same `repair_registry` pointer — all three read sites (doctor, repair, provision) accounted for; only repair is absence-tolerant.
- [x] `subroutines/prep/registry-repair.md` updated to validate-when-present / bootstrap-when-absent wording.
- [x] Prose check for shipped-copy assumptions: `dev-cf-workers-deploy`, `admin-activate-partner`, `secret-env-operator-setup.md`.
- [x] **Gate:** `bun run validators:verify-secret-env-index` green before Chunk 3 begins (`package.json:54`).

### Chunk 3 — `.spec/` relocation, untrack, gitignore

- [x] Fresh `git ls-files .spec/` enumeration → executed relocation map before any move.
- [x] `git mv` satellite-network blueprint fixtures → `.claude/workspaces/seo/satellite-network/test/fixtures/`; update the 5 references in `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.
- [x] `git mv` drip-cadence fixtures → `.claude/skills/write-pbn-drip-cadence/test/fixtures/satellite-network/drip-cadence-fixture/`; update `test/run-fixture.ts` and `scripts/regenerate-fixture.ts` (read *and* write paths); re-run regeneration once.
- [x] `git mv` 7r-audit pack + `promoted-to.txt` → `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/`; update the `journey-strategy-audit.md` blueprint reference.
- [x] Handoff/log residue dispositioned per-file: grep for verifier/test consumption first; move with the consuming fixture when consumed, otherwise untrack-and-drop.
- [x] `git rm -r --cached` the remainder **and** collapse the `.gitignore` `.spec/` block (lines 1–38) to a single `.spec/` rule with the real-contract comment, in one commit.
- [x] `reference-index.md` rows updated for moved paths and changed skill descriptions.

## Review Addendum

Pending — populated by the check phase.

## Regression Checklist

- [x] Healthy consumer (project `origin`, `tamdomasource` present): passes Step 1 with no writes beyond the pull-only re-assert.
- [x] Fresh-clone scenario: ends with `origin` = project repo (or absent when skipped), `tamdomasource` = canonical and pull-only; `git push tamdomasource <anything>` fails loudly.
- [x] Push reminder never emitted while `origin` is canonical or absent.
- [x] Merge mechanics and factory-update composition untouched beyond the specified prose edits.
- [x] `bun run validators:verify-secret-env-index` green (post-Chunk 2 gate).
- [x] `bun run test:satellite-network-blueprint` green (`package.json:70`) and `bun run hooks:typecheck` green; `bun run framework:verify` green up to `test:mockup-refine`, which fails on a pre-existing fixture-hash mismatch that reproduces identically on the untouched primary checkout (see Addendum Log); `test:lens-connector` (the only script after it) run separately, green.
- [x] `git ls-files .spec/` returns nothing.
- [x] Post-move greps for `.spec/workspaces/seo/fixtures`, `.spec/orchestrator/handoffs`, `.spec/shared/deliverables/audit` return only consumer-runtime mentions; `.spec/shared/infrastructure/deploy-accounts.yaml` mentions refer only to the consumer-owned runtime path.
- [x] Each planning acceptance criterion walked against the rewritten skill text and repo state (all ten hold; the `framework:verify` criterion holds with the documented pre-existing `test:mockup-refine` caveat; see Addendum Log).

## Rollout Notes

- The issue merges to `main` as one series, so consumers can never observe the untrack without the carve-out; chunk order preserves this property under bisect and partial cherry-pick.
- After merge, the first consumer run of `/admin-factory-update` performs the announce-and-fix remote repair; no consumer-side migration steps are required.
- Check phase must verify the actual chunk/commit sequence (carve-out at or before untrack) — named residual risk from planning.

## Done Means

A fresh consumer following the docs, or any existing consumer running the update skills, ends with a pull-only `tamdomasource`, a project-owned (or deliberately absent) `origin`, and a `.spec/` folder the framework repo no longer tracks and updates can never write into or delete from — with `framework:verify` green on the relocated fixtures and the engine-owned example registry.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/skills/admin-fetchmerge/SKILL.md`
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/docs/getting-started.md`
- `.gitignore`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`
- `.claude/skills/dev-cf-workers-setup/subroutines/prep/registry-repair.md`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`
- `package.json`

## Doc/Code Tensions

- `admin-fetchmerge` frontmatter description (`SKILL.md:4`) claims "prefers upstream on merge conflicts" and "reminds the operator to push" — both become inaccurate after Chunk 1; the accuracy pass is scoped in this brief (extends planning's Workstream C, which covered only `admin-factory-update`).
- Planning's Workstream E said "create `deploy-accounts.example.yaml`"; this brief tightens the mechanics to a verbatim `git mv` of the tracked registry because the example's env-var names feed `assertConsumerCoverage` (`verify-secret-env-index.ts:105-118`) — a freshly authored example risks a coverage break.
- Planning enumerated the registry read surface as repair/doctor; the live surface has three read sites including `runProvisionHandoff` (`setup-core.ts:644`) — all three are dispositioned in Chunk 2.
- No other tensions observed during the implementation grounding pass.

## Addendum Log

- Scaffold created during issue import.
- Deviation (implement): the fresh `git ls-files .spec/` enumeration surfaced two fixture families beyond the plan's three — `peer-skill-mocks/` and `teardown-fixture/`, both consumed only by `.claude/skills/admin-pbn-network-teardown/test/run-fixtures.ts`. Relocated both by ownership to `.claude/skills/admin-pbn-network-teardown/test/fixtures/` with path-constant updates.
- Deviation (implement): `.spec/orchestrator/handoffs/satellite-network-blueprint-handoff.json` is consumed by the blueprint test (`validateHandoff`), so it moved with the blueprint fixture family to `.claude/workspaces/seo/satellite-network/test/fixtures/` instead of being untrack-dropped; the other four handoff files and the meta log had no consumers and were untracked in place.
- Deviation (implement): the blueprint test held 9 fixture path references plus 1 handoff reference, not the plan's 5; all 10 updated. Two remaining `.spec/workspaces/seo/deliverables/` references are runtime write targets and stay.
- Deviation (implement): `drip-cadence-fixture` was never tracked (regenerated content), so no `git mv` was possible; the read/write path constants were re-pointed and regeneration re-run at the new home, which produced the fixture tree (now tracked as adds, not renames).
- Deviation (implement): `promoted-to.txt` content was updated to point at the new engine home (`.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/`), which cost rename detection on that single file.
- Deviation (implement): `journey-strategy-audit.md`'s "Gitignore Exception (10s contract note)" prescribed the now-removed `!` idiom; rewritten as a "Reference Pack Home" note pointing future promoted packs at `.claude/workspaces/strategy/reference-packs/`.
- QA repair (implement): QA found `.claude/docs/commands.md` `/admin-fetchmerge` still described existence-only remote setup and unconditional upstream-preferred conflicts; updated to the remote-repair invariant and the `.spec/**` local-preservation exception.
- Decision (implement): the relocated `promoted-to.txt` marker now points at its own directory (the pack's engine home). Kept deliberately: the marker records where the promoted pack lives, and the original workspace→shared forwarding target no longer exists in the framework repo.
- Acceptance walk (implement): all ten planning acceptance criteria walked against the rewritten skill text and repo state — canonical-origin repair end state, loud `no_push://` push failure, gated push reminder, composition-only factory-update change, documented install/update path, healthy-consumer pass-through (idempotent pull-only re-assert and same-value branch-config write are the only writes), `.spec/**` conflict ownership, empty `git ls-files .spec/`, single-rule gitignore, and verify/bootstrap behavior. All hold; the `framework:verify` criterion carries the pre-existing `test:mockup-refine` caveat below.
- Pre-existing failures (implement, all reproduce identically on the untouched primary checkout): (1) drip-cadence smoke halts `STALE_PAGE_INVENTORY` — the fixture's `last_synced_at: 2026-05-10` plus a 30-day threshold against the real clock time-bombed on ~2026-06-09; (2) `test:pbn-network-teardown` halts `CONNECTOR_FAILED` on `cf-workers-delete-mock.ts`, which was never committed (the old `.spec/workspaces/*` ignore rule ate it — the exact failure class this issue removes); (3) `test:mockup-refine` fails a fixture hash inside `framework:verify`. None are caused or worsened by this change; all are out of scope.
- Implementation synthesis: brief rewritten from both independent implementation positions plus both rebuttal addendums. All forks resolved: create-when-absent lane fixed as the scoped `runRegistryRepair` bootstrap (Claude's shape, conceded by Codex); example registry as verbatim `git mv` (Claude's mechanics, conceded by Codex); inspect-then-rename command order made explicit (Codex's clarification); commit-count softened to ordered chunks with sequencing as the contract (Codex's framing); targeted verifiers gate before `framework:verify` (Codex's ordering); frontmatter accuracy pass added (joint).
