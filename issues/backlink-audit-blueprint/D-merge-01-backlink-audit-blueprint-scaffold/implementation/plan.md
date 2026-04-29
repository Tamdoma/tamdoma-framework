# Implementation Plan — 01 backlink-audit-blueprint-scaffold

## Inherited Intent Snapshot

**Requested change.** Stand up the empty `backlink-portfolio-audit` blueprint and the empty `test-audit-backlink-portfolio` audit skill so every later sub-issue ([02] through [14]) has a destination to write into.

**Execution outcome sought.** A discoverable blueprint markdown file at `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` with pinned frontmatter, the four-phase shape, per-phase `scope` values, checkpoints exactly on preflight and review, handoff stubs naming the boundary plus a single-line artifact category, and a structural-placeholder `constraints:` section. Plus a peer-shape audit skill folder produced through `meta-create-skill` with the meta-skill's default scaffold preserved as-is and `.gitkeep` files added only where needed to reach top-level parity with `test-audit-technical-seo`. Both produced through `meta-create-blueprint` and `meta-create-skill`, not by hand.

**Why this implementation matters now.** Sub-issues [02] through [14] cannot land if the destination paths do not exist. This is the unblocking step for the entire backlink-audit decomposition.

**Constraints and exclusions.**
- No phase wiring beyond stub handoffs.
- No `subroutines:` declarations on any phase.
- No backlink-specific kit content (patent, data study, humanizer, disavow rules, fixtures, test corpus).
- No deviation from the meta-skills. Hand-rolled blueprint or skill content fails acceptance.
- No edit to `.claude/workspaces/seo/manifest.yaml`. Registration is path + frontmatter + resolver visibility.
- No edits to `technical-seo-audit`, its blueprint, or its skill.
- No edits to consumer-project files outside `.claude/`.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The inherited planning synthesis specifically narrows execution to: invoke each meta-skill exactly once with correct inputs; perform exactly one structural normalization step adding `.gitkeep` files only where needed; forbid everything else.

**Execution trigger.** Planning synthesis approved by user on 2026-04-29. Implementation synthesis pending user approval.

## Implementation scope

In scope:

- Read both meta-skill contracts end to end before any invocation, including the deeper contract files that document side effects and validation gates (`whole-skill-default.md`, `_template.md`, `blueprint.schema.yaml`).
- Read the reference blueprint and peer skill to capture shape templates.
- Read `.claude/hooks/infrastructure/blueprint-resolution.ts` and `admin-select-blueprint` to confirm the resolver scan + frontmatter validation contract.
- Confirm slug uniqueness across **all** workspace packages, not just `seo`, before invoking either meta-skill.
- Confirm Bun is on PATH before invoking either meta-skill.
- Author one `handoff-v1` JSON payload for each meta-skill at any scratch path (no canonical filenames; payloads must be absent from the final tracked diff).
- Invoke `meta-create-skill` first, then `meta-create-blueprint`, so the blueprint's Skill Sufficiency Analysis sees the audit skill as Exists rather than Missing.
- Inspect each meta-skill default output for backlink-specific procedural leakage by principle (no vendor names, no API workflows, no scoring rules, no disavow logic, no fixtures, no data-study procedures); neutralize via line-level deletes or escalate.
- Account for the documented `meta-create-skill` QA rule-pack append at `.claude/skills/test-audit-deliverable/libraries/rules/testing.md`; preserve only if the appended stub is category-generic.
- Add `.gitkeep` files to reach top-level parity with `test-audit-technical-seo`, but only on folders the meta-skill leaves empty.
- Verify the produced blueprint has exactly four phases, no auto-inserted `test-verify` fifth phase, frontmatter exactly matching the pinned contract, and Skill Gap Analysis that does not report `test-audit-backlink-portfolio` as `Status: Missing`.
- Verify discoverability via a direct Bun call into `.claude/hooks/infrastructure/blueprint-resolution.ts` (primary); `admin-select-blueprint` invocation is a secondary smoke test.
- Run `bun run skills:scan --json` as the authority for the generated skill's `workspace:` field; do not hand-edit if scan accepts the default.
- Verify diff-cleanliness via `git --no-pager diff` inspection, accounting for the new blueprint, the new skill folder, the QA rule-pack append at `testing.md`, the meta-skill execution logs, and the targeted `.gitkeep` additions.

Out of scope:

- Any edit to `.claude/workspaces/seo/manifest.yaml`.
- Any backlink-specific procedure, kit content, library code, script logic, or subroutine body.
- Any second invocation of either meta-skill (escalate via Workstream G if first invocation cannot produce the required shape).
- Any hand-edits to the meta-skill default content beyond line-level deletes for leakage neutralization.
- Any commit-cadence decision. The scaffold's acceptance ends at "verified diff + green gates + ready for `check-issue` review." Commit behavior belongs to the surrounding `implement-issue` workflow.

## Non-goals

- Do not edit `.claude/workspaces/seo/manifest.yaml` under any circumstances.
- Do not author backlink-specific content of any kind.
- Do not pre-create kit subfolders that later sub-issues own (`patent-reference/`, `data-studies/`, `humanizer-contract/`, `disavow-rules/`, `fixtures/`, `test-corpus/`).
- Do not invent a parallel manifest key or registry path.
- Do not use a second meta-skill invocation as a workaround. Escalate per Workstream G.
- Do not lock `deliverable-path` shape in the handoff payload. Either omit the field (letting the meta-skill default win) or supply whatever shape the reference blueprint's generated form actually contains. Verify the produced blueprint does not introduce filenames, extensions, schema bodies, or per-issue directory contracts owned by [13] or [14].
- Do not enumerate not-yet-installed later content by name in `prerequisites`. Listing "patent reference, humanizer kit, disavow rules, fixtures" is itself content leakage. Keep `prerequisites` to the new scaffold skill, the `seo` workspace, and the planning root.
- Do not include `[bracket-text]` or `<UPPERCASE_ANGLE>` placeholder tokens anywhere in the handoff payloads. The Placeholder Gate rejects them.

## Deliverables

1. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` produced by `meta-create-blueprint`, with:
   - Frontmatter pinned exactly:
     - `name: backlink-portfolio-audit`
     - `version: "1.0.0"`
     - `type: blueprint`
     - `workspace_package: seo`
     - `workspace_scope: named`
     - `artifact_root: seo/`
     - `planning_root: .spec/workspaces/seo/`
   - Phases pinned exactly (four, no fifth):
     - `backlink-preflight` — skill `test-audit-backlink-portfolio`, scope `setup`, checkpoint `true`
     - `backlink-pull` — skill `test-audit-backlink-portfolio`, scope `pull`, checkpoint `false`
     - `backlink-analysis` — skill `test-audit-backlink-portfolio`, scope `analysis`, checkpoint `false`
     - `backlink-review` — skill `manual`, scope `review`, checkpoint `true` with `actor: user`
   - Handoff stubs at each phase boundary naming a single-line artifact category label (suggested: "phase manifest", "anchor inventory", "domain graph", "review packet"). No filenames, extensions, schema bodies, or rule logic.
   - `constraints:` section as a structural placeholder.
   - No `subroutines:` declarations on any phase.
   - `Skill Gap Analysis` section does not report `test-audit-backlink-portfolio` as `Status: Missing`. Confidence level is diagnostic, not pass/fail.
2. `.claude/workspaces/seo/manifest.yaml` is **unchanged**.
3. `.claude/skills/test-audit-backlink-portfolio/` produced by `meta-create-skill`, with:
   - Meta-skill default whole-skill scaffold preserved as-is: `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, plus any `libraries/*.md` the meta-skill produces.
   - `process-steps` (5–10 items) and `validation-checks` (3+ items) drafted as present-state mechanics only — no executable verbs (no "Execute X phase"), no future-tense gap-naming (no "yet"), no procedure description.
   - `description` (one sentence) describing shape, not procedure.
   - `workspace:` field is whatever the meta-skill default produces; not hand-edited. `bun run skills:scan --json` arbitrates.
   - Top-level layout matches `test-audit-technical-seo`: `SKILL.md`, `docs/`, `kit/`, `libraries/`, `scripts/`, `subroutines/`. `.gitkeep` files added only on folders the meta-skill leaves empty.
4. `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` may carry an appended QA rule-pack stub from `meta-create-skill`'s documented side effect. The stub must remain category-generic (no backlink-specific procedure tokens). Diff inspection accounts for this path.
5. Meta-skill execution logs may land under `.spec/meta/logs/` per default contract. Diff inspection accounts for this path.
6. Handoff-v1 JSON scratch payloads must not appear in the final tracked diff (delete them or place them in a gitignored path).

## Risks

Severity-ordered. Each risk has a concrete mitigation tied to the workstreams below.

1. **Auto-inserted `test-verify` phase from `meta-create-blueprint` Step 4.5.** (Severity: high.) The meta-skill may insert verification sub-phases when it judges output as lossy or fidelity-sensitive. The four-phase shape is a synthesis-locked decision. **Mitigation:** Workstream D explicitly checks phase count after invocation. If a fifth phase appears, escalate via Workstream G — do not paper over the disagreement by accepting it.
2. **Skill input design pre-empts later sub-issues.** (Severity: high.) `process-steps` and `validation-checks` could leak procedural content owned by [02]/[03]/[05]/[11]/[13]. **Mitigation:** Workstream A drafts both arrays as present-state mechanics with no executable verbs and no future-tense gap-naming. Workstream B inspects the generated `SKILL.md` and `kit/quickref.md` for leakage by principle (vendor names, API workflows, scoring rules, disavow logic, fixtures, data-study procedures); the leakage token list (`Ahrefs`, `Majestic`, `Moz`, `Domain Authority`, `Page Authority`, `disavow`, `link velocity`, `link equity`, `outreach`, `link building`, `negative SEO`, `DA/PA`, `toxicity score`) is a recommended scan heuristic that surfaces candidates for human judgment, not an automatic-reject filter.
3. **Meta-skill input drift on the blueprint side.** (Severity: high.) If the handoff-v1 payload's phase, handoff, checkpoint, or prerequisites shape does not match the meta-skill's input contract, invocation halts or produces a malformed blueprint. **Mitigation:** Workstream A reads `meta-create-blueprint/SKILL.md`, `_template.md`, and `blueprint.schema.yaml` end to end before authoring the payload. Workstream D verifies the produced file against the pinned frontmatter contract; if the contract is violated, escalate via Workstream G.
4. **Slug uniqueness halt across all workspace packages.** (Severity: medium.) `meta-create-blueprint` Step 1 halts if the blueprint slug exists in **any** workspace package, not just `seo`. **Mitigation:** Workstream A globs `.claude/workspaces/*/blueprints/backlink-portfolio-audit.md` (cross-package) before invocation.
5. **Generated `workspace:` field rejected by skills:scan.** (Severity: medium.) The peer skill uses `workspace: testing` while the meta-skill prefix convention is `test`; the meta-skill default value may not match what `bun run skills:scan --json` accepts. **Mitigation:** Workstream B does not hand-edit the `workspace:` field. Workstream F runs `bun run skills:scan --json` as the authority. If scan rejects the generated value, escalate via Workstream G as a meta-skill or scan tooling contract issue.
6. **Meta-skill default leakage.** (Severity: medium.) `kit/quickref.md`, the QA rule-pack stub, or any auto-generated content could pre-empt later sub-issues. **Mitigation:** Workstream B reads every produced file and applies the principle filter. Line-level deletes only; broader rewriting triggers Workstream G escalation.
7. **Resolver discoverability gap.** (Severity: medium.) Even with valid frontmatter at the right path, the resolver could fail discovery if frontmatter validation against the workspace manifest's package roots fails. **Mitigation:** Workstream E runs the resolver listing via direct Bun call into `blueprint-resolution.ts` as a verification gate before claiming Workstream D complete; `admin-select-blueprint` is a secondary smoke test.
8. **`bun run skills:scan --json` rejects meta-skill default output.** (Severity: medium.) **Mitigation:** Workstream F runs the scan as a hard verification gate. If meta-skill default output fails the scan, escalate via Workstream G — do not edit around the failure.
9. **Diff scope creep.** (Severity: medium.) `git --no-pager diff` could reveal unintended edits if the meta-skill produces side-effect logs or rule-pack appends in unexpected locations. **Mitigation:** Workstream F's diff inspection includes an explicit acceptance list naming the new blueprint, the new skill folder, the documented QA rule-pack append at `test-audit-deliverable/libraries/rules/testing.md`, meta-skill logs under `.spec/meta/logs/`, and any `.gitkeep` additions. Anything else triggers Workstream G.
10. **Bun unavailable on the implementer's environment.** (Severity: low.) Both meta-skills' Final Verification chains require `bun`. **Mitigation:** Workstream A confirms `bun --version` before either meta-skill runs.
11. **Handoff-v1 JSON payloads pollute the tracked diff.** (Severity: low.) **Mitigation:** Workstream A places payloads at any scratch path (gitignored if such a path exists, or `/tmp/`). Workstream F's `git status` check catches any accidental tracked files.
12. **`subroutines/.gitkeep` interferes with later sub-issue subroutine creation.** (Severity: low.) Issues [04] through [13] populate `subroutines/`. A bare `.gitkeep` should not block `git add` of new files. **Mitigation:** None needed unless a later sub-issue surfaces tooling that refuses to coexist with `.gitkeep` markers.
13. **Cannot escalate cleanly.** (Severity: low.) Workstream G must be honored even when an obvious workaround presents itself. **Mitigation:** Workstream G is an explicit gate; the addendum log records every escalation decision so reviewers can audit it.

## Ordered execution structure

**Workstream A — Pre-work, write nothing to the framework.**

A1. Read `.claude/skills/meta-create-blueprint/SKILL.md` end to end. Capture: required inputs (`name`, `description`, `phases`, `handoffs`, `checkpoints`, `prerequisites`), placement metadata contract (Step 2.1), Skill Sufficiency Analysis behavior (Step 3), frontmatter phase contract (Step 4), auto-`test-verify` insertion behavior (Step 4.5), schema validation target (`blueprint.schema.yaml`), slug uniqueness halt scope (Step 1: any workspace package).
A2. Read `.claude/skills/meta-create-skill/SKILL.md` end to end. Capture: required inputs (`name`, `description`, `output-type`, `process-steps`, `validation-checks`), Universal Rules (every generated skill includes `scripts/.gitkeep` and `kit/quickref.md`), Placeholder Gate, Final Verification chain (`bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`).
A3. Read `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` to capture the QA rule-pack side effect (writes to `.claude/skills/test-audit-deliverable/libraries/rules/[category].md`; for the `test` prefix, this is `testing.md`).
A4. Read `.claude/workspaces/global/blueprints/_template.md` to capture the template `meta-create-blueprint` reads at Step 2 and the shadowed-copy rejection rule.
A5. Read `.claude/schemas/blueprint.schema.yaml` to capture the contract the produced blueprint must satisfy at Step 6.
A6. Read `.claude/workspaces/seo/blueprints/technical-seo-audit.md` for reference frontmatter, phase syntax, handoff syntax, constraints section style. Note that the reference has no `deliverable-path` field on any phase.
A7. Read `.claude/skills/test-audit-technical-seo/SKILL.md` and the directory listing for peer top-level layout.
A8. Read `.claude/workspaces/seo/manifest.yaml`. Confirm shape: package metadata only, no `blueprints:` list.
A9. Read `.claude/hooks/infrastructure/blueprint-resolution.ts` to confirm the resolver scans `.claude/workspaces/*/blueprints/*.md` and validates frontmatter against the workspace manifest's package roots.
A10. Read `.claude/skills/admin-select-blueprint/SKILL.md` to confirm the secondary smoke-test interface.
A11. Glob `.claude/workspaces/*/blueprints/backlink-portfolio-audit.md` (cross-package). Must be empty. If hit, escalate via Workstream G.
A12. Glob `.claude/skills/test-audit-backlink-portfolio`. Must be absent. If hit, escalate via Workstream G.
A13. Confirm `bun --version` returns. If absent, escalate via Workstream G before invoking either meta-skill.
A14. Run `bun run skills:scan --json` as a baseline. Capture the output. Both new audits will be missing from this baseline; that is expected. The meta-skills (`meta-create-blueprint`, `meta-create-skill`) and the peer audit (`test-audit-technical-seo`) must be scan-clean. If any are not, escalate via Workstream G.
A15. Author a `handoff-v1` JSON payload for `meta-create-skill` at any scratch path. Required content:
   - `name: test-audit-backlink-portfolio`
   - `description`: one sentence describing shape (e.g., "Audit skill scaffold dispatching backlink-portfolio audits across setup, pull, analysis, and review phases under the seo workspace."); no procedure naming
   - `output-type: artifact`
   - `process-steps` (5 items, present-state mechanics; no executable verbs, no future tense): suggested wording — "load handoff payload; resolve workspace and audit target", "resolve and validate the requested phase scope against the parent blueprint", "verify no procedure body is required at this scaffold stage", "write log entry acknowledging dispatch", "return DONE without inventing missing kits"
   - `validation-checks` (3 items, structural): suggested wording — "skill folder layout matches `test-audit-technical-seo` at the top level", "all four phase scopes (`setup`, `pull`, `analysis`, `review`) are referenced by the parent blueprint", "no procedure bodies have been authored at this scaffold stage"
   - `outputs.log_path`: a meta-log path under `.spec/meta/logs/create-skill/`
   - `outputs.deliverable_dir`: `.claude/skills/test-audit-backlink-portfolio/`
   Apply the principle filter (no vendor names, no API workflows, no scoring rules, no disavow logic, no fixtures, no data-study procedures) to the drafted arrays before invocation. Substitution of equivalent wording is allowed; the contract is the principle, not the specific phrasing.
A16. Author a `handoff-v1` JSON payload for `meta-create-blueprint` at any scratch path. Required content:
   - `name: backlink-portfolio-audit`
   - `description`: structural one-liner (e.g., "Four-phase backlink portfolio audit scaffold (setup, pull, analysis, review) under the seo workspace; subroutine bodies populated by later sub-issues.")
   - `version: "1.0.0"`
   - `phases` (4 items, no `subroutines:` key on any phase): the four pinned tuples (number, name, skill, scope, checkpoint, optional `actor: user` on review). Do **not** include `deliverable-path` unless the meta-skill rejects the payload without it; if required, supply the least-specific non-placeholder shape that satisfies the schema and verify the produced blueprint does not encode filenames, extensions, schema bodies, or per-issue directory contracts.
   - `handoffs` (3 items): single-line artifact category labels per the planning compromise (suggested: "phase manifest", "anchor inventory", "domain graph"). Validation arrays minimal (suggested: `["category present"]`; if rejected as too thin, expand to `["category present", "boundary acknowledged"]`).
   - `checkpoints` (2 items): one on preflight (system-actor), one on review (user-actor with approve/reject actions).
   - `prerequisites`: skill `test-audit-backlink-portfolio`, workspace `seo`, planning root `.spec/workspaces/seo/`. No external services, no API keys, no fixtures. Do not enumerate not-yet-installed later content by name.
   - Placement metadata: `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.
   - No `[bracket]` or `<UPPERCASE>` placeholder tokens anywhere in the payload.

Exit gate: both meta-skill SKILL.md files plus the deeper contract files read end to end; cross-package slug glob clean; Bun precheck green; baseline `skills:scan` clean; both handoff-v1 payloads drafted at scratch paths; no framework files modified.

**Workstream B — Create the skill first (D-before-B order swap).**

B1. Invoke `meta-create-skill` once with `$ARGUMENTS` pointed at the skill handoff payload from A15.
B2. Verify the produced folder at `.claude/skills/test-audit-backlink-portfolio/`.
B3. Confirm exactly the meta-skill default scaffold landed: `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, plus any `libraries/*.md` the meta-skill produces. The Universal Rule guarantees `SKILL.md`, `kit/quickref.md`, and `scripts/.gitkeep`. Anything else is meta-skill default contract and is preserved as-is.
B4. Read every produced file. Apply the principle filter (no vendor names, no API workflows, no scoring rules, no disavow logic, no fixtures, no data-study procedures). The leakage token list from Risk 2 is a recommended scan heuristic that surfaces candidates; final judgment is human.
B5. Confirm the `workspace:` field on the generated `SKILL.md` is whatever the meta-skill default produced. Do not hand-edit. `bun run skills:scan --json` (Workstream F) is the authority.
B6. Inspect `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` for the documented QA rule-pack append. Confirm the appended stub is category-generic (no backlink-specific procedure tokens). If backlink-specific content appears, neutralize via line-level delete; if neutralization requires more than line-level deletes, escalate via Workstream G.
B7. If any other produced file leaks backlink-specific procedure beyond what line-level deletes can fix, escalate via Workstream G — this is a meta-skill scope problem.

Exit gate: skill folder exists; default scaffold inspected against the principle filter; QA rule-pack append at `testing.md` accounted for and category-generic; any leakage neutralized via line-level deletes; or escalation filed.

**Workstream C — Folder normalization.**

C1. Diff the new skill's top-level listing against `.claude/skills/test-audit-technical-seo/`. Both must show `SKILL.md`, `docs/`, `kit/`, `libraries/`, `scripts/`, `subroutines/` at the top level.
C2. Add `.gitkeep` only to folders the meta-skill leaves empty:
   - `docs/.gitkeep` if `docs/` is otherwise empty.
   - `libraries/.gitkeep` only if the meta-skill did not produce any `libraries/*.md` files.
   - `subroutines/.gitkeep` if `subroutines/` is otherwise empty.
   In the expected default case, this means three `.gitkeep` files. If the meta-skill populates `libraries/` with content, skip the `libraries/.gitkeep`.

Exit gate: top-level layout matches peer; only structurally-needed `.gitkeep` files added (typically 1–3 of them depending on meta-skill default).

**Workstream D — Create the blueprint, after the skill exists.**

D1. Invoke `meta-create-blueprint` once with `$ARGUMENTS` pointed at the blueprint handoff payload from A16.
D2. Verify the produced file at `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
D3. Verify frontmatter exactly matches the pinned contract: `name: backlink-portfolio-audit`, `version: "1.0.0"`, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`. If any field is missing or wrong, escalate via Workstream G.
D4. Verify the produced blueprint contains exactly four phases. If a fifth `test-verify` phase appeared (Step 4.5 auto-insert), escalate via Workstream G — the planning synthesis did not authorize a fifth phase.
D5. Verify each phase's skill, scope, checkpoint, and `actor` values match the pinned tuples; verify `subroutines:` is omitted on every phase (per "A phase that delegates target choice MUST omit the `subroutines:` key entirely").
D6. Verify the `Skill Gap Analysis` section does **not** report `test-audit-backlink-portfolio` as `Status: Missing`, and that the skill is referenced in all three automated phases (preflight, pull, analysis). Confidence level (`High`, `Medium`, `Low`) is diagnostic, not pass/fail. If the skill is reported missing, escalate via Workstream G.
D7. Verify `.claude/workspaces/seo/manifest.yaml` is byte-identical to its pre-implementation HEAD content. If the meta-skill modified the manifest against expectation, escalate via Workstream G.
D8. Verify the produced blueprint does not encode filenames, extensions, schema bodies, or per-issue directory contracts (these are owned by [13] or [14]).

Exit gate: blueprint produced, frontmatter pinned, four phases preserved, gap analysis does not report Missing, manifest unchanged, no later-owned content encoded.

**Workstream E — Verify discoverability.**

E1. Run a direct Bun call into `.claude/hooks/infrastructure/blueprint-resolution.ts` as the primary discoverability check. Confirm `backlink-portfolio-audit` appears in the resolver listing alongside `technical-seo-audit`. If not, debug frontmatter + path; if frontmatter and path are correct and the resolver still cannot find it, escalate via Workstream G.
E2. As a secondary smoke test, invoke `admin-select-blueprint` (or its resolver-backed listing). Confirm the same result.

Exit gate: blueprint resolver-discoverable via the direct Bun call; secondary smoke test agrees.

**Workstream F — Final verification.**

F1. Run `bun run skills:scan --json`. Confirm the new skill is accepted with no errors, and that all baseline skills (including `test-audit-technical-seo` and the meta-skills) still pass. If the meta-skill default output fails the scan, escalate via Workstream G — do not edit around the failure.
F2. Inspect `git --no-pager diff` and `git status --short`. Confirm the diff contains only:
   - The new blueprint file at `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
   - The new skill folder at `.claude/skills/test-audit-backlink-portfolio/`
   - 1–3 `.gitkeep` files (per Workstream C)
   - The QA rule-pack append at `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` (category-generic content only)
   - Any meta-skill execution log under `.spec/meta/logs/` (default contract output, expected and preserved)
F3. Confirm `.claude/workspaces/seo/blueprints/technical-seo-audit.md` and `.claude/skills/test-audit-technical-seo/` are byte-identical to HEAD.
F4. Confirm `.claude/workspaces/seo/manifest.yaml` is byte-identical to HEAD.
F5. Confirm no consumer-project file outside `.claude/` was touched.
F6. Confirm both handoff-v1 JSON scratch payloads are absent from the tracked diff (deleted or in a gitignored path).

Exit gate: all five verification checks green; worktree state is clean and ready for `check-issue` review. Commit cadence is `implement-issue`'s concern, not part of this scaffold's acceptance contract.

**Workstream G — Escalation gate (any phase).**

G1. If `meta-create-blueprint` halts on input validation: fix input first; if it cannot be made to accept the pinned contract, file a separate seed for meta-skill repair.
G2. If `meta-create-blueprint` produces malformed frontmatter: file a separate seed.
G3. If `meta-create-blueprint` inserts an unauthorized `test-verify` fifth phase: file a separate seed.
G4. If `meta-create-blueprint` reports `test-audit-backlink-portfolio` as `Status: Missing` (proving the order swap did not work): file a separate seed.
G5. If `meta-create-skill` produces backlink-specific procedure bodies that cannot be neutralized via line-level deletes: file a separate seed.
G6. If the resolver cannot discover the new blueprint despite valid frontmatter and path: file a separate seed for resolver repair.
G7. If `bun run skills:scan --json` rejects the meta-skill default `workspace:` value or any other default output: file a separate seed for meta-skill or scan-tooling repair.
G8. If a same-slug blueprint already exists in any workspace package: file a separate seed (or reconcile the existing slug first).
G9. In all G cases: do not hand-roll the affected output. Escalation is the contract.

## Review Addendum

- Last review date: 2026-04-29
- Reviewer: Claude (independent `check-issue` pass confirming Codex's prior `check-issue` pass at the user's request)
- Issue state: D-merge-01-backlink-audit-blueprint-scaffold
- Summary: Independent verification of the implementation against the contract found no contract findings. Blueprint frontmatter, phase count, scopes, checkpoints, and Skill Gap Analysis are correct. New skill folder layout matches the peer with three structural `.gitkeep` files. QA rule-pack append at `testing.md` is category-generic. `manifest.yaml`, `technical-seo-audit.md`, and `test-audit-technical-seo/` are byte-identical to HEAD. Resolver discoverability confirmed via direct Bun call into `listAvailableBlueprints()` — `backlink-portfolio-audit` lists alongside `technical-seo-audit`. New skill scans `size: ok` with all shape checks `ok` or `skip` (no `fail`). The remaining `tracker_missing` scanner error for `issues/skill-shape-migration/README.md` is pre-existing environmental state unrelated to this issue's deliverables. Codex's `D-merge` advancement is confirmed.

### Fix Checklist
- [x] No scaffold-source fixes required by this `check-issue` pass.
- [x] Blueprint frontmatter, phase count, phase scopes, checkpoints, and Skill Gap Analysis match the scaffold contract.
- [x] New skill folder is scaffold-only and matches the peer top-level layout with three structural `.gitkeep` files (`docs/`, `libraries/`, `subroutines/`).
- [x] QA rule-pack append at `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` is category-generic (no backlink-specific procedure tokens).
- [x] No backlink-specific procedural leakage in `SKILL.md`, `kit/quickref.md`, or appended QA rule-pack section.
- [x] Resolver lists `backlink-portfolio-audit` alongside `technical-seo-audit`.
- [x] `bun run skills:scan --json` reports the new skill clean; the scanner-level `tracker_missing` for `issues/skill-shape-migration/README.md` is out of scope for this issue and does not gate merge.

## Regression checklist

- [x] `technical-seo-audit` blueprint markdown is byte-identical to its pre-implementation HEAD content.
- [x] `test-audit-technical-seo/` skill is byte-identical to its pre-implementation HEAD content (including all subfiles).
- [x] `.claude/workspaces/seo/manifest.yaml` is byte-identical to its pre-implementation HEAD content.
- [x] No scaffold source file outside `.claude/workspaces/seo/blueprints/`, `.claude/skills/test-audit-backlink-portfolio/`, `.claude/skills/test-audit-deliverable/libraries/rules/testing.md`, and `.spec/meta/logs/` has been modified by this issue. The QA rule-pack append at `testing.md` remains category-generic with no backlink-specific procedure tokens. Active issue workflow files under `issues/backlink-audit-blueprint/` are excluded from this scaffold-source regression gate.
- [x] Existing blueprint resolver discovery for `technical-seo-audit` still works (regression check after the new blueprint is added).
- [ ] `bun run skills:scan --json` passes for all existing skills, not just the new one. Current caveat: normal command exits nonzero because `issues/skill-shape-migration/README.md` is missing in this worktree; JSON output shows no violations, regressions, shape findings, or tracker orphans, and a direct scanner run with a temporary tracker exits 0.
- [x] No consumer-project files outside `.claude/` have been touched.
- [x] The produced blueprint has exactly four phases. No auto-inserted `test-verify` fifth phase.
- [x] The produced blueprint's `Skill Gap Analysis` section does not report `test-audit-backlink-portfolio` as `Status: Missing`. The skill is referenced in all three automated phases (preflight, pull, analysis).
- [x] The skill folder's `workspace:` field is whatever the meta-skill default produced; not hand-edited.
- [x] Both handoff-v1 JSON scratch payloads are absent from the final tracked diff.
- [x] No unresolved `[bracket]` or `<UPPERCASE>` placeholder tokens appear in produced scaffold output. Expected scaffold syntax such as `argument-hint: "[handoff-json-path]"`, YAML arrays, and markdown checkboxes is present and not treated as unresolved placeholder text.

## Rollout notes

- This is a pure additive change. No migration, no flag, no rollback path.
- The new blueprint and skill are inert without sub-issues [02] through [14] populating them. Adding them does not change runtime behavior of any existing audit.
- `admin-select-blueprint` will list `backlink-portfolio-audit` immediately after this issue lands. Users selecting it will get a runnable-but-empty audit (preflight checkpoint blocks until kits exist; later phases dispatch into the empty `test-audit-backlink-portfolio` skill which will no-op or error until subroutines are populated). This is expected behavior for the scaffolding phase.
- Communicate to anyone running SEO audits: a new blueprint named `backlink-portfolio-audit` is now visible, but is not yet functional. Use `technical-seo-audit` for production runs until the full backlink-audit decomposition lands.
- Commit cadence is `implement-issue`'s concern, not this scaffold's contract. The scaffold's acceptance ends at "verified diff + green gates + ready for `check-issue` review."

## Done means

A planner can list available blueprints in the SEO workspace and see `backlink-portfolio-audit` discovered through the resolver (verified via direct Bun call into `blueprint-resolution.ts`). They can `cd` into `.claude/skills/test-audit-backlink-portfolio/` and find the same six-element top-level shape as `test-audit-technical-seo/`. `bun run skills:scan --json` accepts both audit skills with no errors. The produced blueprint has exactly four phases (no auto-inserted fifth) and its Skill Gap Analysis does not report the audit skill as Missing. `git --no-pager diff` against the pre-implementation HEAD shows only the new blueprint file, the new skill folder with meta-skill default content (less any neutralized leakage), 1–3 `.gitkeep` files, the category-generic QA rule-pack append at `test-audit-deliverable/libraries/rules/testing.md`, and meta-skill execution logs under `.spec/meta/logs/`. Every later sub-issue ([02] through [14]) has a stable destination to write into. Nothing else has changed in the framework.

## Addendum log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding.
- 2026-04-29: Implementation plan filled in after planning synthesis was approved by user. Inherited intent, deliverables, risks, and ordered execution structure derived from `../planning/plan.md`. Issue root advanced from `P-synth` to `I-draft`. Awaiting independent implementation positions from both consultants.
- 2026-04-29: Both consultants wrote substantive independent implementation positions plus rebuttal addendums. User then explicitly requested a deeper debate round; both consultants wrote second-round rebuttal addendums responding to the peer's first-round rebuttal. Issue root advanced from `I-draft` to `I-synth`.
- 2026-04-29: Implementation synthesis written. Convergent decisions absorbed: (1) D-before-B execution order — create the skill before the blueprint so `meta-create-blueprint`'s Skill Sufficiency Analysis sees the audit skill as Exists; (2) both meta-skills are handoff-v1 JSON driven via `$ARGUMENTS`, and authoring those payloads at any scratch path is required pre-work; (3) `meta-create-skill` requires `process-steps` (5–10) and `validation-checks` (3+) inputs that the planning brief did not pin, drafted as present-state mechanics with no executable verbs and no future-tense gap-naming. Codex catches absorbed: (4) the documented QA rule-pack side effect at `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` is preserved if category-generic and accounted for in the diff acceptance list; (5) three deeper pre-work reads added (`whole-skill-default.md`, `_template.md`, `blueprint.schema.yaml`); (6) discoverability verification primary path is a direct Bun call into `blueprint-resolution.ts`, with `admin-select-blueprint` as a secondary smoke test; (7) the generated `workspace:` field is left as whatever the meta-skill default produces, with `bun run skills:scan --json` as the authority; (8) leakage detection contract is the principle (no vendor names / API workflows / scoring rules / disavow logic / fixtures / data-study procedures), with the token list demoted to a recommended scan heuristic; (9) Skill Gap Analysis acceptance gate is "not Missing + skill referenced in all three automated phases + resolver-discoverable" rather than exact "Status: Exists, Confidence: High"; (10) `deliverable-path` shape deferred to invocation time (the reference blueprint has no such field on any phase frontmatter entry); (11) commit cadence removed from scaffold acceptance (belongs to `implement-issue`). Claude catches absorbed: (12) auto-`test-verify`-phase risk is an explicit Workstream D phase-count check; (13) cross-package slug-uniqueness halt is an explicit Workstream A glob; (14) Bun precheck is an explicit Workstream A step. No unresolved forks remain. Awaiting user approval to advance from `I-synth` to `I-ready`.
- 2026-04-29: QA review addendum authored by Codex using GPT-5 Codex. No scaffold-source findings found. Normal `bun run skills:scan --json` remains caveated by missing tracker `issues/skill-shape-migration/README.md`; direct scanner run with a temporary tracker exits 0, and the normal JSON report shows the new skill as `ok` with no violations, regressions, or shape findings.
- 2026-04-29: Implementation completed with mandatory QA pass. Issue root advanced from `I-ready` to `C-ready` for independent `check-issue` review; the remaining scanner caveat is recorded in the review addendum and regression checklist.
- 2026-04-29: Check-issue review by Codex using Codex GPT-5 session found no implementation fixes. Issue root advanced from `C-ready` to `D-merge`; the scanner caveat remains documented as pre-existing missing tracker state.
- 2026-04-29: Independent `check-issue` pass by Claude at user request (worktree on branch `worktree-01-backlink-audit-blueprint-scaffold`). Independent verifications: blueprint frontmatter pinned exactly, four phases preserved with no auto-`test-verify` fifth, no `subroutines:` declarations, Skill Gap Analysis reports `Exists | Medium` (not `Missing`) for `test-audit-backlink-portfolio` in all three automated phases; new skill folder has the six-element peer-shape layout with three structural `.gitkeep` files; `SKILL.md` and `kit/quickref.md` contain no backlink-specific vendor names, API workflows, scoring rules, disavow logic, fixtures, or data-study procedures; QA rule-pack append at `test-audit-deliverable/libraries/rules/testing.md` contains only category-generic stubs (Required Deliverables Exist, Execution Log Exists, No Placeholder Text, Handoff Notes Complete); `manifest.yaml`, `technical-seo-audit.md`, and `test-audit-technical-seo/` are byte-identical to HEAD per `git diff`; resolver listing via direct Bun call into `listAvailableBlueprints()` returns `backlink-portfolio-audit` alongside `technical-seo-audit`; `bun run skills:scan --json` reports the new skill `size: ok` with all shape checks `ok` or `skip`, and no violations, regressions, shape findings, or tracker orphans across the catalog; the lone `scanner_errors` entry is the documented pre-existing `tracker_missing` for `issues/skill-shape-migration/README.md`. No findings; `D-merge` confirmed.
