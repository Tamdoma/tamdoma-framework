# Implementation Brief — Merge Skill Efficiency Refactor

## Inherited Intent Snapshot

- **Requested change**: Refactor the four installed copies of `merge-issue` and `tamdoma-merge-issue` under `~/.claude/skills/` and `~/.codex/skills/` for efficiency, internal DRY, precision, and determinism without changing the merge outcome.
- **Execution outcome sought**: Four independently-authored runtime SKILL.md files reshaped fast-path-first with a labelled edge-case tail (eight named D1–D8 recipes), one canonical pin per rule (push, broadcast, no-prompt, finalize-message), dead support scripts removed, surviving helper scripts kept only when the three-condition test holds, two new framework-repo deterministic helpers (`audit-reference-index-drift.ts` and `classify-merge-for-docs-review.ts`) wired into `framework:verify`, one narrow framework-repo replay checker that asserts acceptance criterion #9, the `spawn-lane-mandate` (2026-05-25) transcript and three bounded synthetic fixtures captured at `.claude/workflow/fixtures/tamdoma-merge-issue/`, broken cross-references repaired in the Tamdoma variant, and the Tamdoma variant frontmatter sharpened so a reader of that file alone sees the inherited push, broadcast, and cleanup behaviors. **All framework-repo additions scope to the two `tamdoma-merge-issue` variants only; the base `merge-issue` skill's refactor is entirely local to its install folder — no framework-repo helpers, fixtures, lanes, or tests are invoked from or read by the base skill body.**
- **Why this implementation matters now**: A real merge run (`spawn-lane-mandate`, 2026-05-25) burned measurable operator time and context tokens on situations the skill text did not cover. The seed report enumerates ~37 distinct defects across A–H categories. The four runtime SKILL.md files diverged from each other under the previous parity assumption; future skill-text edits will continue to require four manual edits as the operator-accepted maintenance cost.
- **Constraints and exclusions**: Inherited verbatim from `planning/plan.md`. The operator override locks four independently-authored runtime SKILL.md files — no canonical author-time source, no install or materialization script, no cross-runtime parity check, no generated-runtime header. No new skill capabilities (no new HALT codes, override tokens, audit dimensions, broadcast surfaces). No retroactive sweep of past merges. No change to the `cast-broadcast-framework-update` skill body. No change to `consult-issue`'s materialization contract. No change to the framework's reference-index format. No repo-root `.gitattributes` change. No promotion of surviving helper scripts to primary execution paths. No removal of the variant-specific `## Framework Anchors` and `## Doc/Code Tensions` capture surfaces.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer removing dead scripts over re-purposing them; prefer narrow framework-repo checkers over broad runtime harnesses; prefer activation-gated invocation over silent-no-op guards; prefer recipe-tail labelling over inline edge-case prose.
- **Execution trigger**: Implementation synthesis is complete with both open sub-decisions closed (helpers and fixtures placed in the framework repo) and four real forks resolved against both consultant positions. `merge-audit-remediation` must land first (or carry an operator-signed deferral note in this issue's addendum log) before Workstream C opens.

## Implementation Scope

The execution surface comprises:

1. **Four runtime SKILL.md files** edited in place: base merge-issue (`.claude` and `.codex`), Tamdoma variant (`.claude` and `.codex`). Each is its own independently-authored file; cross-runtime synchronization is operator-manual.
2. **Two new framework-repo deterministic helper scripts** at `.claude/workflow/scripts/audit-reference-index-drift.ts` and `.claude/workflow/scripts/classify-merge-for-docs-review.ts`, both wired into `framework:verify`. **Invoked from the Tamdoma variant SKILL.md only — the base merge-issue skill body does not reference these scripts.**
3. **One narrow framework-repo replay checker** at `.claude/workflow/scripts/check-merge-recipe-coverage.ts` that asserts acceptance criterion #9 against the captured fixtures — small, deterministic, data-driven (not a broad replay harness). **Asserts coverage of the Tamdoma variant SKILL.md body only.**
4. **Four fixture files** at `.claude/workflow/fixtures/tamdoma-merge-issue/` — one captured transcript plus three bounded synthetic cases. **All four fixtures are Tamdoma-variant-scoped test data.**
5. **Per-runtime support cleanup** in each of the four `scripts/` and `kits/` folders: remove `clean-temp-done.ts`, `rename-temp-done.ts`, and `kits/quickref.md`; apply the three-condition test to the five surviving scripts.

Cross-runtime DRY and install machinery are explicitly out of scope per the operator override. **The base `merge-issue` skill's entire refactor surface is local to its two install folders (`~/.claude/skills/merge-issue/` and `~/.codex/skills/merge-issue/`) — no framework-repo dependencies of any kind.**

## Non-Goals

Inherited from `planning/plan.md` verbatim:

- No canonical author-time source. No file outside the four runtime SKILL.md locations is treated as the single source of truth.
- No install or materialization script. Operator edits the four files manually.
- No cross-runtime parity check. `.claude` and `.codex` are allowed to drift; the operator manages sync by hand.
- No generated-runtime header. Runtime files are hand-authored, not generated.
- No edits to consumer-project files; framework-repo additions are limited to `.claude/workflow/scripts/` and `.claude/workflow/fixtures/tamdoma-merge-issue/`.
- No change to `cast-broadcast-framework-update`, `consult-issue`, `check-issue`, or `implement-issue` skill bodies.
- No new merge logic, new HALT codes, new operator-override tokens, new audit dimensions, or new broadcast surfaces.
- No retroactive sweep of past merges. The `spawn-lane-mandate` transcript is evidence, not work.
- No change to the framework's reference-index format.
- No change to repo-root `.gitattributes`. D6 stays local to the skill body's stderr handling.
- No promotion of the five surviving helper scripts to primary execution paths. The three-condition test gates them.
- No broad replay harness. The Phase-7 checker is a narrow recipe-coverage assertion against fixtures, not a re-execution engine.
- No silent-no-op guard pattern for framework-repo-only scripts. Helper invocation is activation-gated; missing helper when activation is positive is a real failure.
- No PR-count policy baked into the execution contract. PR boundaries are an operator choice surfaced under `## Rollout Notes`, not a deliverable.
- **No framework-repo additions that support the base `merge-issue` skill.** All framework-repo artifacts (the two helper scripts, the coverage checker, the four fixtures, the three `package.json` lanes, and the unit-test files) scope to the two `tamdoma-merge-issue` variants only. The base `merge-issue` skill body never invokes a framework-repo path, reads a framework-repo fixture, or depends on a `framework:verify` lane.

## Deliverables

Each deliverable maps back to one or more seed defect IDs (A1–A11, B1–B3, C1–C8, D1–D8, E1–E7, F1–F4, G1–G4, H1–H3) so traceability is intact. Items A and B are out of scope per the operator override.

1. **Reshaped base SKILL.md body** in `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` — fast-path first, edge cases tail, no internal forward pointers, one canonical pin per rule, structured frontmatter naming input shape. Maps to C1–C8, H1–H3.
2. **Reshaped Tamdoma overlay** in `~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/tamdoma-merge-issue/SKILL.md` — variant clauses sharpened, broken `## Locked Text Fragments` pointer removed, frontmatter `description` updated to name the inherited push, broadcast, and cleanup behaviors so a reader of the variant file alone has a complete picture, framework-anchor behavior preserved. Maps to F1–F4.
3. **`.claude/workflow/scripts/audit-reference-index-drift.ts`** (Tamdoma-variant-only) — accepts two git refs (base, head) plus optional path/scope flags. Output: per-row JSON `{change_kind, path, sibling_precedent_row, scriptable_verdict}` where `scriptable_verdict ∈ {inline-repair-eligible, route-back-required, ambiguous}` plus a top-level `unscriptable_reasons` summary for `ambiguous` rows. LLM judgement is bounded to `ambiguous` rows. Maps to D-determinism, the seed's "LLM-evaluated, not scripted" tension. Invoked from the Tamdoma variant SKILL.md only.
4. **`.claude/workflow/scripts/classify-merge-for-docs-review.ts`** (Tamdoma-variant-only) — accepts two git refs. Output: deterministic JSON `{trigger: boolean, reasons: [string]}` from file-path patterns + commit-message scan. Maps to D-determinism. Invoked from the Tamdoma variant SKILL.md only.
5. **`.claude/workflow/scripts/check-merge-recipe-coverage.ts`** (Tamdoma-variant-only) — narrow recipe-coverage checker. Input: a Tamdoma-variant fixture path plus the path of the live Tamdoma variant SKILL.md body. Output: pass/fail per fixture with the list of unmatched operator actions. Asserts each operator action is covered by either a named recipe in the current variant SKILL.md body or by the prescribed happy/conflict sequence. Not a re-execution engine; data-driven assertion only. Does not test the base `merge-issue` skill body.
6. **Eight named edge-case recipes (D1–D8)** in a labelled "Edge cases" tail subsection of each base SKILL.md. Implementation engineer writes platform-safe, exit-status-preserving forms (see `## Risks` and `## Regression Checklist`). D6 is the stderr-filter form, NOT `core.safecrlf=false`, NOT `.gitattributes`. D5 names the two-commit cleanup pattern but defers semantic specifics to `merge-audit-remediation`. Maps to D1–D8.
7. **Removed dead scripts**: `clean-temp-done.ts` and `rename-temp-done.ts` deleted from all four runtime `scripts/` trees. Maps to E1, E2.
8. **Resolved surviving-script disposition** (per-script outcomes pre-decided by synthesis; each carries an explicit invocation clause, explicit inputs, and deterministic output expectation):
   - `resolve-worktree.ts` — keep with no-argument-listing tightening; the merge flow must pass an explicit slug argument.
   - `auto-commit-if-dirty.ts` — keep with pinned finalize-message tightening (aligns with D.3 in planning).
   - `merge-branch.ts` — keep with pre-merge ancestry probing via `git merge-base --is-ancestor` (aligns with D.6 in planning).
   - `list-stale-worktrees.ts` — evaluate against the three-condition test during implementation; default delete unless a named invocation surface is added.
   - `delete-branch.ts` — evaluate against the three-condition test during implementation; default delete. F.3 (safe-delete branch workflow) becomes inline phrasing in `## Merge Workflow` step 6, not a script call.
   - `kits/quickref.md` — remove from all four runtime trees unless a named workflow clause consumes it.
9. **Structured frontmatter on each base SKILL.md** — `name`, `description`, plus an explicit operator-input statement naming the one unstructured slug-or-worktree argument. Variant frontmatter additionally names the inherited push, broadcast, and cleanup behaviors.
10. **Durable regression fixture** at `.claude/workflow/fixtures/tamdoma-merge-issue/spawn-lane-mandate.transcript.md` — single source per the framework-repo placement decision; scoped to the Tamdoma variant because the 2026-05-25 session was a Tamdoma framework merge. Replay contract: every operator action from that session is covered by either a named recipe in the live Tamdoma variant SKILL.md body or by the prescribed happy/conflict sequence (asserted by deliverable #5).
11. **Three bounded synthetic fixtures** at `.claude/workflow/fixtures/tamdoma-merge-issue/clean-ff.transcript.md`, `drift-ambiguity.transcript.md`, `conflict-stop.transcript.md`. All three are Tamdoma-variant-scoped. No fixtures probe `merge-audit-remediation`'s correctness contract. No fixtures test the base `merge-issue` skill body.
12. **Skill-shape invariants** as operator-verified acceptance criteria: line/byte budget (≤ 200 lines or ≤ 14 KB happy-path body) and one-pin-per-rule (push, broadcast, no-prompt, finalize-message each appear exactly once per file). Verified by direct operator inspection plus `grep` counts; not enforced by `framework:verify` because the runtime SKILL.md files live under `~/`, outside the framework repo.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer removing dead scripts over re-purposing them; prefer narrow framework-repo checkers over broad runtime harnesses; prefer activation-gated invocation over silent-no-op guards; prefer recipe-tail labelling over inline edge-case prose.

## Risks

Severity-ordered:

1. **High — stale implementation brief is now rewritten; do not regress.** The placeholder this synthesis replaced still named the now-rejected canonical-source / install / parity / generated-header stack. Any future re-rewrite of this brief must not reintroduce that scope.
2. **High — `merge-audit-remediation` overlap.** Workstream C touches the same merge-skill clauses that `merge-audit-remediation` corrects. Hard dependency: remediation lands first (or carries an operator-signed deferral note in this issue's addendum log). Rebase Workstream C onto the remediated base before applying.
3. **High — D-recipe drafts need hardening, not literal adoption.** Claude's draft recipe texts in `implementation/claude.md` need implementation-time hardening: D6 must not swallow command exit status (no `|| true` paired with `grep -v` that masks failure — preserve `${PIPESTATUS[0]}` or use a process-substitution form that returns the git command's exit code); D7 must use a platform-neutral temp path (`${TMPDIR:-/tmp}/${slug}.patch` is acceptable for `bash`/POSIX shells, but the skill body must document that Windows-host operators using PowerShell substitute `$env:TEMP`); D8 must align with `cast-broadcast-framework-update`'s existing bullet ceiling — read that skill's SKILL.md once during Workstream D and have the recipe reference the cast skill's ceiling rather than restating a number; D2 must not contain an operator-prompt fallback that conflicts with the skill's no-prompt automatic-action posture — instead, keep auto-commit pathway (when `auto-commit-if-dirty.ts` survives the three-condition test) or fail fast with a diagnostic that exits without prompting.
4. **High — activation-gated invocation, not silent-no-op; base skill is framework-repo-free.** Framework-repo helper scripts (`audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`) are invoked from the **Tamdoma variant only**, gated by the variant's existing activation contract (`## Activation And Fallback`): when framework markers (`.claude/docs/reference-index.md` AND `.claude/workflow/orchestrator.md`) are present in the active checkout root, the helper invocation is mandatory and a missing helper script is a real failure that fails verification or routes the issue back; when markers are absent, the variant defers to the base skill and the helper invocation is not in path. **The base merge-issue skill is structurally isolated from the framework repo: no clause in either base SKILL.md (`.claude` or `.codex`) references `.claude/workflow/`, no fixture under `.claude/workflow/fixtures/` is read by a base-skill clause, no `framework:verify` lane validates the base skill body.** A naive `test -f` guard that silently no-ops is rejected — it lets the merge continue as if the audit ran. This operator-locked scope constraint (no framework-repo dependencies in the base skill) is the dual of the operator override (no canonical-source / install / parity machinery): the base skill remains a portable user-skill that runs in any consumer project; framework-repo enhancements live exclusively on the Tamdoma-variant side.
5. **Medium — per-step lockstep cadence across four files.** Implementation engineer applies each C-step to all four runtime SKILL.md files before moving to the next C-step; operator verifies after each C-step rather than after each whole file. The cadence is enforced by the checklist's per-file sub-bullet structure under each C-step entry.
6. **Medium — manual four-file editing drift is now an accepted maintenance cost.** No automated parity gate; future drift surfaces only via direct comparison. The implementation engineer leaves a note in the addendum log confirming that post-merge drift detection is an operator-manual responsibility, not a missing acceptance criterion.
7. **Medium — `framework:verify` scope.** New lanes (`docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`) join `framework:verify` because they validate repo-owned artifacts. They do NOT imply that `framework:verify` validates the four home-directory runtime SKILL.md installs.
8. **Medium — fixture extractability.** The `spawn-lane-mandate` 2026-05-25 transcript may not be cleanly extractable from prior session logs. If extraction fails, the fixture is replaced by a hand-curated synthetic that covers the same friction points (three-way prefix drift, main-moved-mid-session, two-commit cleanup, patch-capture-replay); the replay contract is the operator actions, not the literal transcript bytes.
9. **Medium — fixture placement is a new framework-repo directory.** No existing directory under `.claude/workflow/` carries the `fixtures/` name. The placement decision adds one new directory level. Alternatives (per-skill `kits/` duplicated 4-way; existing per-skill `test/` convention) were considered and rejected by both consultants: the runtime skills sit outside the framework registry so framework-test conventions do not apply, and 4-way duplication of a 38 KB transcript violates the spirit of the operator override (the override forbids parity machinery, not framework-repo single-source placement of test data).
10. **Low — D7 (patch-capture-replay) is grounded in one transcript.** The recipe may not generalize to other hard-reset scenarios. The tail-section text includes an "if this exact recipe does not apply, escalate to the operator" escape clause; the synthetic conflict-stop fixture does not exercise D7, so the test surface is narrow.

## Ordered Execution Structure

Execution is ordered by dependency, not by PR count. PR boundaries are an operator choice (see `## Rollout Notes`). The order below is the workstream landing order; within each workstream, every step that touches the four runtime SKILL.md files applies per-step across all four files before the next step begins (per-step lockstep cadence).

**Step 1 — Gate on `merge-audit-remediation`.** No code change. Confirm the remediation issue has landed (or carries an operator-signed deferral note in this issue's addendum log) before any later step opens. Read `issues/<state>-merge-audit-remediation/planning/plan.md` and `implementation/plan.md` to identify (a) overlapping clauses in the SKILL.md surface, (b) preservation constraints the remediation lays down, and (c) the rebase base for Workstream C. Output: a coordination note in this issue's `## Addendum Log`.

**Step 2 — Author and test the three new framework-repo scripts in isolation.** Write `audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, and `check-merge-recipe-coverage.ts` under `.claude/workflow/scripts/`. Add `package.json` lanes (`docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`) and append all three to `framework:verify`. Author fixture-input tests under `.claude/hooks/tests/` matching the existing convention (precedent: `test-contracts-verify.ts`). At this step the skill body does not yet invoke the scripts; they exist standalone with passing tests. This step can land in parallel with Step 1's remediation gate because it touches `.claude/workflow/` only.

**Step 3 — Surgical hygiene across the four runtime trees.** Three sub-streams applied per-step across all four files:

- **E.1 / E.2** — Delete `clean-temp-done.ts` and `rename-temp-done.ts` from every `~/.claude/skills/{merge-issue,tamdoma-merge-issue}/scripts/` and `~/.codex/skills/{merge-issue,tamdoma-merge-issue}/scripts/` tree.
- **E.4** — Delete `kits/quickref.md` from all four runtime trees unless a named workflow clause consumes it (default: delete).
- **F.1 / F.2 / F.3 / F.4** — Cross-reference fixes. F.1: remove the broken `## Locked Text Fragments` / `### Forbidden-term scan list` pointer in both Tamdoma variants (default removal). F.2: replace the live grill-with-docs URL citation with a local-mirror reference plus `last_verified_at` date stamp. F.3: inline-define the safe-delete branch workflow in `## Merge Workflow` step 6 — proposed phrasing: "run `git branch -d <branch>` when the branch's tip commit is reachable from the merge target; on failure exit with the branch retained and report." F.4: rewrite the base SKILL.md's reference to the variant's `## Anchor Capture Format` so the base does not assume runtime overlay merging (the literal SKILL.md loading surface is one file at a time per `.claude/docs/llm-context.md`).
- **E.3** — Apply the three-condition test outcomes from Deliverable #8: tighten `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts` (each gets a named invocation clause added in Step 4); evaluate `list-stale-worktrees.ts` and `delete-branch.ts` against the test (default delete unless a named invocation surface is added).

**Step 4 — Apply Workstream C internal DRY + reshape to all four files.** Per-step cadence across the four runtime files: apply C.1 to `.claude/skills/merge-issue/SKILL.md`, then to `.codex/skills/merge-issue/SKILL.md`, then to `.claude/skills/tamdoma-merge-issue/SKILL.md`, then to `.codex/skills/tamdoma-merge-issue/SKILL.md`; operator verifies all four; then C.2 across all four with the same verification; continuing through C.9. C.1–C.9 are applied per their respective scope (base vs Tamdoma overlay). C.10 (rebase onto remediated base) is a sanity step that runs once before C.1 begins, confirming the remediation commit is present in each file being reshaped. Each per-file verification is a manual operator read confirming the file still parses as a SKILL.md, frontmatter is intact, and the post-edit body is shorter than the pre-edit body.

**Step 5 — Add the eight D1–D8 named recipes to the "Edge cases" tail of each base SKILL.md.** Implementation engineer writes platform-safe, exit-status-preserving forms per Risk #3. Recipe semantics:

- **D1** (worktree-branch-behind-main) — detect via `git rev-list --count main..HEAD == 0 && git rev-list --count HEAD..main > 0`; resolve by rebasing the worktree branch on main; on rebase failure, escalate with failing files listed.
- **D2** (worktree-branch-dirty-on-entry) — detect via `git status --porcelain` non-empty; resolve by invoking `auto-commit-if-dirty.ts` with the pinned finalize message (keep pathway, no operator-prompt fallback — fail fast with diagnostic if the helper is unavailable).
- **D3** (three-way-prefix-drift) — detect when main checkout, worktree, and staged rename carry three different prefixes for the same slug; resolve by reconciling to the staged rename target (the next-state prefix).
- **D4** (main-moved-mid-session) — detect by re-reading `git rev-parse main` at merge start and comparing to entry value; if different, abort the merge with operator-facing diagnostic and instruct re-entry from a fresh state read.
- **D5** (two-commit-cleanup) — name the pattern in the recipe-tail. Recipe text: "See `merge-audit-remediation` for the cleanup-commit ordering contract; do not author cleanup-commit semantics here."
- **D6** (Windows CRLF stderr noise) — stderr-filter form that preserves exit status. Implementation engineer writes a form that does NOT swallow command failure; recommended approach: route the filtered output through a wrapper that propagates `${PIPESTATUS[0]}` (bash) or uses process substitution. NOT `core.safecrlf=false`. NOT a `.gitattributes` change.
- **D7** (patch-capture-and-replay-across-hard-reset) — capture working-tree uncommitted changes with `git diff > "${TMPDIR:-/tmp}/${slug}.patch"` before reset, then `git apply "${TMPDIR:-/tmp}/${slug}.patch"` after. Recipe documents the Windows/PowerShell equivalent (`$env:TEMP`-based path) in a parenthetical so the recipe is operator-readable on both host platforms.
- **D8** (broadcast-bullet-overflow) — read `~/.claude/skills/cast-broadcast-framework-update/SKILL.md` once during this step to identify the current bullet ceiling; recipe text references the cast skill's ceiling rather than restating a number, and instructs the operator to invoke the cast skill twice rather than truncating mid-bullet. If the cast skill does not pin an explicit ceiling, raise to the operator before writing D8.

**Step 6 — Wire the deterministic scripts into the Tamdoma variant SKILL.md body.** Add invocation clauses for `audit-reference-index-drift.ts` and `classify-merge-for-docs-review.ts` at the appropriate points in each Tamdoma variant SKILL.md: pre-merge audit (post-reshape equivalent of `## Documentation and Index Maintenance`) for `audit-reference-index-drift.ts`; post-merge documentation-review trigger for `classify-merge-for-docs-review.ts`. Invocation is gated by the variant's existing activation contract — when framework markers are present, invocation is mandatory; when absent, the variant defers to the base skill. **The base merge-issue skill (non-variant) does NOT receive these invocation clauses.** The LLM-judgement clause is inlined immediately after each script invocation with the prompt narrowed to "rows the script flagged as `ambiguous`."

**Step 7 — Capture the `spawn-lane-mandate` transcript and three synthetic fixtures.** Write each fixture under `.claude/workflow/fixtures/tamdoma-merge-issue/`. The synthetic-fixture coverage targets: clean FF happy path (variant scenario), reference-index drift ambiguity (variant-only behavior), conflict/stop behavior (variant scenario). Run `bun run docs:check-merge-recipe-coverage` against each fixture, asserting coverage of the **Tamdoma variant SKILL.md body** only; the checker passes when every operator action in the fixture is covered by either a named recipe in the live variant body or by the prescribed happy/conflict sequence. The base `merge-issue` skill body has no fixture coverage check (its acceptance is operator spot-check).

**Step 8 — Operator-verified acceptance criteria sweep.** No code change. Operator reads each of the four runtime SKILL.md files and confirms each acceptance criterion #1 through #13 (see `## Regression Checklist`). Line/byte budget measured directly. One-pin-per-rule verified by `grep` counts. Acceptance #9 verified by `bun run docs:check-merge-recipe-coverage`. Cross-reference repairs verified by `grep` for the broken pointers. Tamdoma frontmatter verified by inspection. On any per-file failure, the implementation engineer applies a sharpening edit and the operator re-verifies that file.

## Review Addendum

- Last review date: 2026-05-25
- Checked by agent: Claude (independent re-check after Codex's QA re-check)
- Checker LLM: Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-merge-skill-efficiency
- Summary: Independent re-check confirms all three prior-pass fix groups are satisfied. `merge-branch.ts` line 46 reports the pre-merge ancestry classification directly (no post-merge override); all four runtime copies byte-identical. `audit-reference-index-drift.ts` `findCoveringDirectoryRow` treats indexed directory rows as descendant coverage with a same-parent-file-rows guard, and a live `main..HEAD` audit returns zero drift. `docs:check-merge-recipe-coverage` lane chains `--self-test` with two real `--fixture-dir`/`--skill` runs against both Tamdoma installs. Hook regression suite is 12/12 (added "audit drift treats indexed directory row as descendant coverage"). Issue is merge-ready.

### Fix Checklist

- [x] Fix merge-type classification in all four global runtime `merge-branch.ts` helpers.
  - [x] Make the pre-merge ancestry probe authoritative for fast-forward/already-contained detection instead of overriding it from the post-merge HEAD parent count.
  - [x] Add or run a regression/smoke case where fast-forwarding to a merge commit and already-contained branches do not report `merge-commit`.
- [x] Fix reference-index drift auditing for indexed directory descendants.
  - [x] Treat an existing `.claude/docs/reference-index.md` directory row as coverage for files below that directory, or add the specific rows required by the intended index model.
  - [x] Add regression coverage for a newly added file under an indexed fixture directory.
  - [x] Verify this issue's four `.claude/workflow/fixtures/tamdoma-merge-issue/*.transcript.md` files no longer appear as unresolved drift when the directory row is present.
- [x] Align `docs:check-merge-recipe-coverage` with the Step 7/Acceptance #10 fixture contract.
  - [x] Make the package lane exercise the captured transcript fixtures against the intended Tamdoma skill body or a repo-owned target that preserves the same operator-action coverage contract.
  - [x] Re-run fixture coverage for both installed Tamdoma runtime SKILL.md files and record the verification.

### Independent Verification Commands Run

- `bun .claude/hooks/tests/test-merge-docs-scripts.ts` — 12 passed, 0 failed
- `bun run docs:check-merge-recipe-coverage` — self-test ok plus all 4 fixtures pass for `.claude` Tamdoma install plus all 4 fixtures pass for `.codex` Tamdoma install
- `bun .claude/workflow/scripts/audit-reference-index-drift.ts main HEAD --repo .` — `{rows: [], unscriptable_reasons: []}` (no drift; the four fixture descendants are now covered by the directory row)
- `bun run hooks:typecheck` — clean
- `diff` of `merge-branch.ts` across all four runtime copies — byte-identical

### Non-Blocking Observation

- The Finding 1 sub-item "Add or run a regression/smoke case" was satisfied by smoke verification, not by a persistent regression test. This is defensible: the four runtime `merge-branch.ts` files live in `~/.claude/skills/` and `~/.codex/skills/`, outside the framework repo, so `framework:verify` cannot reach them even if a test existed. The structural simplicity of the fix (just removing the post-merge override) keeps the risk acceptable without persistent coverage.

## Regression Checklist

After all workstreams land:

1. Each of the four runtime SKILL.md files (base + Tamdoma, `.claude` + `.codex`) has its happy-path body (from `## Canonical Input` through the first edge-case heading) at **≤ 200 lines or ≤ 14 KB**. Edge-case recipes live below the happy-path body in a labelled tail.
2. `audit-reference-index-drift.ts` returns deterministic per-row JSON `{change_kind, path, sibling_precedent_row, scriptable_verdict ∈ {inline-repair-eligible, route-back-required, ambiguous}}`. LLM judgement runs only on `ambiguous` rows.
3. `classify-merge-for-docs-review.ts` returns deterministic JSON `{trigger: boolean, reasons: [string]}`. The Tamdoma variant body invokes it for the post-merge documentation-review trigger.
4. `check-merge-recipe-coverage.ts` returns pass/fail per fixture; failure lists each unmatched operator action.
5. `clean-temp-done.ts`, `rename-temp-done.ts`, and `kits/quickref.md` are absent from all four runtime trees.
6. The five surviving scripts have each been processed: `resolve-worktree.ts` (kept with no-argument-listing tightening), `auto-commit-if-dirty.ts` (kept with pinned finalize message), `merge-branch.ts` (kept with pre-merge ancestry probing), `list-stale-worktrees.ts` (kept with named invocation or deleted), `delete-branch.ts` (kept with named invocation or deleted; F.3 covers the safe-delete inline workflow).
7. The eight named edge-case recipes (D1–D8) appear in a single "Edge cases" tail subsection of each base SKILL.md. D6 is the stderr-filter form preserving exit status. D7 uses a platform-neutral temp path with documented Windows substitution. D8 references the cast skill's bullet ceiling. D2 has no operator-prompt fallback.
8. Push policy, broadcast policy, "do not prompt" guidance, and the finalize message each appear exactly once in each skill body file (one-pin-per-rule).
9. A clean FF + no drift + push + broadcast + worktree-removed + branch-deleted run produces a ≤ 6-line happy-path report. The 14-bullet enumeration is reserved for the failure-mode report.
10. The `spawn-lane-mandate` (2026-05-25) friction transcript is captured at `.claude/workflow/fixtures/tamdoma-merge-issue/spawn-lane-mandate.transcript.md`. `bun run docs:check-merge-recipe-coverage` passes against it (asserting coverage of the Tamdoma variant SKILL.md body).
11. Three bounded synthetic fixtures (clean FF, reference-index drift ambiguity, conflict/stop) are captured under `.claude/workflow/fixtures/tamdoma-merge-issue/`. None overlap `merge-audit-remediation`'s correctness contract. The checker passes against each (Tamdoma variant body only).
12. `merge-audit-remediation` has landed (or an operator-signed deferral note exists in this issue's `## Addendum Log`) before Step 4 begins. This issue's Workstream C is rebased onto the remediated base.
13. The variant's broken `## Locked Text Fragments` cross-reference is removed. The base-references-variant `## Anchor Capture Format` phrasing is repaired. The Tamdoma variant's frontmatter `description` names the inherited push, broadcast, and cleanup behaviors so a reader of the variant alone sees the complete picture.
14. The base merge-issue skill body does NOT invoke framework-repo helper scripts; helper invocation is variant-only and activation-gated.
15. `bun run framework:verify` passes with `docs:audit-drift`, `docs:classify-merge`, and `docs:check-merge-recipe-coverage` lanes appended.
16. `auto-commit-if-dirty.ts` is invoked from D2 with the pinned finalize message. No D2 path prompts the operator for commit-or-stash.
17. **The base `merge-issue` skill is framework-repo-free end-to-end.** Direct verification (each of these must hold for both `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`): `grep '\.claude/workflow/'` returns zero matches; no clause references `.claude/workflow/scripts/`, `.claude/workflow/fixtures/`, `audit-reference-index-drift`, `classify-merge-for-docs-review`, `check-merge-recipe-coverage`, or any `docs:*` package-script lane name. The base skill body runs purely against its local `scripts/` folder and inline shell.

## Rollout Notes

PR cadence is an operator choice, not a contract deliverable. The execution structure above can land as anywhere from one large PR to eight per-step PRs depending on the operator's review preference. The smaller-cadence collapses with the lowest risk:

- **Step 3 + Step 4** combined into one PR: small hygiene plus large reshape in one revertable unit. Loses revert-granularity between hygiene and reshape; gains coordination-window compactness.
- **Step 5 + Step 6** combined into one PR: D-recipes plus script-invocation wiring in the same files. Natural pairing.
- **Step 7 + Step 8** combined into one PR: fixture capture plus operator-verified acceptance sweep. Step 8 has no code change so the PR boundary is artificial.

The default recommendation if no operator preference is stated: separate PRs for Step 1 (coordination note only), Step 2 (framework-repo scripts in isolation), Step 3+4 (runtime hygiene + reshape), Step 5+6 (recipes + variant wiring), Step 7+8 (fixtures + acceptance sweep). Five PRs.

## Done Means

- All sixteen acceptance criteria in `## Regression Checklist` are met.
- All four runtime SKILL.md files have been hand-edited to apply the reshape, the eight D1–D8 recipes, the cross-reference repairs, and the sharpened frontmatter.
- The three new deterministic framework-repo scripts exist at `.claude/workflow/scripts/` and are wired into `framework:verify`.
- The four fixture files exist at `.claude/workflow/fixtures/tamdoma-merge-issue/`.
- The dead `clean-temp-done.ts`, `rename-temp-done.ts`, and `kits/quickref.md` are absent from all four runtime trees.
- The five surviving scripts have each been processed through the three-condition test with the per-script outcomes recorded in Deliverable #8.
- The seed's defect categories A–H are addressed item-by-item with explicit traceback from this brief's checklist back to the seed's defect IDs, excluding the cross-runtime DRY items that are out of scope per the operator override.
- `merge-audit-remediation` has landed (or an operator-signed deferral note exists in this issue's `## Addendum Log`).
- This brief records the resolved determinism boundary, D6 stderr-filter form, D5 deferral, D7 platform-neutral path, D8 cast-skill alignment, D2 no-prompt posture, surviving-scripts disposition, transcript-fixture replay contract, helper-invocation activation gate, and coordination order with `merge-audit-remediation`.

## Addendum Log

- 2026-05-25 — Placeholder file created during issue scaffolding by `tamdoma-consult-issue`. Awaits planning synthesis before becoming execution-grade.
- 2026-05-25 — Claude initial independent implementation position written.
- 2026-05-25 — Codex initial independent implementation position written.
- 2026-05-25 — Claude implementation rebuttal addendum written; responds to Codex's independent implementation position only.
- 2026-05-25 — Codex implementation rebuttal addendum written; responds to Claude's independent implementation position only.
- 2026-05-25 — **Implementation synthesis.** Both open sub-decisions closed by consultant convergence: helpers at `.claude/workflow/scripts/` for Tamdoma-variant-only framework checks (Decision #9), fixtures at `.claude/workflow/fixtures/tamdoma-merge-issue/` for Tamdoma-variant-only replay coverage (Decision #10). Four real forks resolved: (1) PR-count policy dropped from contract per Codex; PR boundaries surfaced as operator choice under `## Rollout Notes`; (2) silent-no-op guard rejected per Codex; helper invocation is variant-only and activation-gated; (3) replay tool narrowed to a data-driven recipe-coverage checker (`check-merge-recipe-coverage.ts`) per Codex's "narrowly targeted verification" boundary, retaining `framework:verify` wiring; (4) D-recipe drafts adopted as semantics but require platform-safe, exit-status-preserving forms during implementation per Codex's hardening points. Convergence adopted: pre-execution brief rewrite, Tamdoma variant frontmatter, nuanced surviving-script disposition (with per-script outcomes recorded in Deliverable #8). Sharpenings adopted from Claude: per-step lockstep cadence, F.3 inline phrasing for safe-delete, D5 deferral text. The placeholder's stale references to canonical-source / install / parity / generated-header scope are removed.
- 2026-05-25 — **Operator scope clarification (mid-synthesis).** Operator confirmed: framework-repo placement is permitted for artifacts that support the two `tamdoma-merge-issue` variants only; the base `merge-issue` skill (in both `.claude` and `.codex` install trees) must be entirely local to its install folder, with no framework-repo dependencies of any kind. The synthesis's Fork-2 resolution (variant-only activation-gated invocation) already enforced this on the helper-invocation surface; the clarification triggered three follow-on changes: (a) locked the fixture directory to `.claude/workflow/fixtures/tamdoma-merge-issue/` so scope is visible in the path; (b) added explicit `(Tamdoma-variant-only)` scope tags on Deliverables #3, #4, #5; (c) added a new Non-Goal locking the constraint and a new Regression Checklist item #17 with `grep`-verifiable proof that the base SKILL.md files contain zero `.claude/workflow/` references.
- 2026-05-25 — **Codex scope-normalization pass.** Rechecked the implementation brief against the operator's placement intent: Tamdoma-related helper scripts, fixtures, checker lanes, and tests may live in the framework repo; non-Tamdoma/base `merge-issue` runtime files and helper scripts stay in the global user-skill install folders with no framework-repo dependency. Normalized the addendum wording so no active generic fixture path remains.
- 2026-05-25 — **Implementation Step 2 partial landing.** Added the three framework-repo deterministic scripts, package lanes, hook regression tests, and reference-index rows for the Tamdoma-variant-only helper surface. QA found two blocking script-contract issues before Step 2 could be accepted: framework-origin renames could be missed when the destination left framework prefixes, and recipe coverage accepted bare `D1`–`D8` mentions outside the named recipe surface. Both were repaired with regression coverage. Verification passed for `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run docs:audit-drift`, `bun run docs:classify-merge`, `bun run docs:check-merge-recipe-coverage`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- 2026-05-25 — **Remediation gate correction.** Main already contains the landed `merge-audit-remediation` commits (`0bb8b2c5`, `f68c8c24`, `6978bd8c`, `5fb442dd`, plus prior historical commits). The stale `issues/P-synth-merge-audit-remediation` folder exists only in this issue worktree because `worktree-merge-skill-efficiency` is behind `main`. Step 3+ is therefore gated on syncing/rebasing this worktree onto `main`, not on waiting for remediation to land.
- 2026-05-25 — **Operator no-rebase override.** Operator chose not to sync/rebase this dirty issue worktree before runtime-skill edits because merge churn could risk losing current Step 2 work. Safety checkpoint `7c2f9fd9` preserves the framework Step 2 changes. Live global skill files in both Claude and Codex installs were verified to contain the `merge-audit-remediation` inline-repair/route-back wording, so Step 3+ proceeds against the global runtime skill folders without treating the stale worktree-local `issues/P-synth-merge-audit-remediation` folder as a live blocker.
- 2026-05-25 — **Implementation completion.** Reshaped the four global runtime SKILL.md files, tightened the three surviving runtime helpers, removed dead runtime support files, added Tamdoma-only transcript fixtures under `.claude/workflow/fixtures/tamdoma-merge-issue/`, registered the fixture directory in the reference index, and repaired QA's conflict-stop coverage false positive. Verification passed for the merge-docs selftests, both Tamdoma fixture-coverage runs, `hooks:typecheck`, and `framework:verify`.
- 2026-05-25 — **Codex QA reviewer pass.** Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Review found one blocking fixture-checker false-positive risk: `conflict-stop.transcript.md` maps failed-merge issue/branch preservation to `happy:cleanup`, and the checker can satisfy that token with unrelated cleanup prose. Active Review Addendum lists the required repair and re-verification.

- 2026-05-25 — **Codex check-issue review.** Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Review found three required fixes before merge: runtime `merge-branch.ts` can misclassify fast-forward/no-op merges as merge commits, `audit-reference-index-drift.ts` false-positives on files below an indexed fixture directory, and `docs:check-merge-recipe-coverage` only runs the checker self-test instead of the captured fixture contract. Issue routed to `C-fix-merge-skill-efficiency`.
- 2026-05-25 — **Independent check-issue pass by Claude (Opus 4.7).** Checked by agent: Claude. Concurs with all three Codex findings. Direct verification: (1) read `~/.claude/skills/merge-issue/scripts/merge-branch.ts` and confirmed line 50 overrides the pre-merge ancestry probe (line 38) with the post-merge HEAD parent count, which misreports the already-contained case when the prior HEAD was itself a merge commit; (2) ran `bun .claude/workflow/scripts/audit-reference-index-drift.ts main HEAD --repo .` and observed all four `.claude/workflow/fixtures/tamdoma-merge-issue/*.transcript.md` files flagged as `inline-repair-eligible` even though the parent directory row exists — verdict surface treats every descendant as needing its own row regardless of the directory row's intended coverage; (3) re-read `package.json` and confirmed the `docs:check-merge-recipe-coverage` lane invokes the script with `--self-test`, not against the captured fixtures and live Tamdoma SKILL.md targets. Active Review Addendum (authored by Codex) accurately captures the required fixes; no edits to its checklist. Concurring verification commands run: `bun .claude/hooks/tests/test-merge-docs-scripts.ts` (11/11 pass — covers script logic, not the lane gap), `bun run hooks:typecheck` (clean), direct fixture-coverage invocations against both Tamdoma installs (all four fixtures pass — the script works; the lane that should invoke it does not). Other regression-checklist items independently verified clean: runtime SKILL.md reshapes within budget (base 111 lines, variant 151), D1–D8 recipes correct, one-pin-per-rule satisfied, base skill framework-repo-free (`grep '\.claude/workflow/'` zero matches in both base files), dead scripts removed from all four runtime trees, fixture content and conflict-stop preservation token correct. Issue remains at `C-fix-merge-skill-efficiency`; no rename applied.
- 2026-05-25 — **Codex QA re-check.** Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Verified the three prior repair groups: all four global `merge-branch.ts` helpers preserve pre-merge ancestry classification in fast-forward-to-merge-commit and already-contained smoke cases, `audit-reference-index-drift.ts` no longer reports indexed fixture descendants as unresolved drift while retaining sibling-backed rows, and `docs:check-merge-recipe-coverage` runs all captured fixtures against both installed Tamdoma SKILL.md bodies. `framework:verify` passed. Active checklist completed and issue advanced to `D-merge-merge-skill-efficiency`.
- 2026-05-25 — **Independent check-issue re-check by Claude (Opus 4.7).** Checked by agent: Claude. Concurs with Codex's QA re-check: all three prior-pass fix groups are verified satisfied. Direct verification: (1) read `~/.claude/skills/merge-issue/scripts/merge-branch.ts` and confirmed the post-merge HEAD-parent-count override is removed (line 46 reports `mergeType` from the pre-merge ancestry probe directly); diffed across all four runtime copies — byte-identical. (2) Read the audit script's new `findCoveringDirectoryRow` helper and the `if (currentRow || findCoveringDirectoryRow(...)) return null;` guard at the added-changekind path; verified the same-parent-file-rows guard correctly preserves the existing fine-grained-indexing pattern (e.g. `.claude/workflow/scripts/` still requires per-file rows). Ran `bun .claude/workflow/scripts/audit-reference-index-drift.ts main HEAD --repo .` and got `{rows: [], unscriptable_reasons: []}` — zero false positives on the four fixture descendants. (3) Read the new package.json lane chain and the script's new `--fixture-dir` + tilde-expanding `--skill` flags; ran `bun run docs:check-merge-recipe-coverage` and confirmed self-test ok plus all four fixtures pass for both Tamdoma installs. Regression coverage updated: hook suite is 12/12 (new test "audit drift treats indexed directory row as descendant coverage"). One non-blocking observation recorded: the merge-branch.ts smoke-vs-persistent-test sub-item was satisfied by smoke, not persistent — acceptable given the script lives outside the framework repo. No state change applied; issue remains at `D-merge-merge-skill-efficiency` per Codex's prior rename. Active Review Addendum refreshed with this independent verification.

## Framework Anchors

### Skills

- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` — base merge-issue skill text; primary refactor target.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` — `.codex` mirror; refactor target.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` — Tamdoma overlay; primary refactor target.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` — Tamdoma `.codex` mirror; refactor target.
- `C:\Users\ijura\.claude\skills\merge-issue\scripts\` — 7 `.ts` files including 2 dead (`clean-temp-done.ts`, `rename-temp-done.ts`); five surviving scripts processed per Deliverable #8.
- `C:\Users\ijura\.claude\skills\merge-issue\kits\quickref.md` — present in all four trees, not invoked; default delete.
- `C:\Users\ijura\.claude\skills\cast-broadcast-framework-update\SKILL.md` — read once during Step 5 for D8 bullet-ceiling alignment; not modified.

### Documentation

- `.claude/docs/reference-index.md` — consulted across all top-level sections during synthesis; primary anchor for the deterministic helpers' input semantics.
- `.claude/docs/framework-overview.md` — grounds "what counts as a framework artifact" for the helper-script and fixture placement decisions.
- `.claude/docs/naming-convention.md` — consulted for skill-file-naming guidance.
- `.claude/docs/validation.md` — grounds the `framework:verify` test surface and the deterministic-gate posture.
- `.claude/docs/llm-context.md` — grounds the SKILL.md loading-surface contract (one file at a time, no runtime include directives); underpins F.4 and the Tamdoma variant frontmatter requirement.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — consulted for the durable SKILL.md shape contract; the structured-frontmatter deliverable conforms.
- `.claude/workflow/orchestrator.md` — consulted to confirm `merge-issue` is operator-invoked, not orchestrator-dispatched.
- `.claude/workflow/scripts/contracts-verify.ts` — host-codebase precedent for new framework-repo deterministic helper placement.
- `.claude/workflow/scripts/generate-skill-deps.ts` — additional host-codebase precedent for `.claude/workflow/scripts/` as the deterministic-helper neighborhood.

### Principles

- `.claude/skills/_principles/principles-meta.md` — grounds the determinism-over-soft-guidance posture for the new helper scripts and the recipe-coverage checker.

### Root Artifacts

- Original seed path `issues/P-draft-merge-skill-efficiency.md` — imported portable seed report; removed from live issue roots before `C-ready`.
- `issues/P-synth-merge-audit-remediation/planning/plan.md` — peer issue addressing correctness contradictions in the same skill; coordination locked: remediation lands first.
- `package.json` — receives three new lanes (`docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`) all appended to `framework:verify`.

## Doc/Code Tensions

- **`## Documentation and Index Maintenance` says "LLM-evaluated, not scripted" while the eligibility tests below it operate on deterministic inputs.** Resolved by `audit-reference-index-drift.ts` in Step 2: the script handles mechanically-derivable rows; LLM judgement runs only on `ambiguous` rows with a narrowed prompt.
- **`## Support Files` advertises scripts the body never invokes.** Resolved by the three-condition test in Step 3 with per-script outcomes pre-decided in Deliverable #8.
- **`## Preserved Legacy Operations` forbids exactly what `scripts/clean-temp-done.ts` and `scripts/rename-temp-done.ts` implement.** Resolved by Step 3.E.1 and E.2.
- **The base skill references "the variant's `## Anchor Capture Format`" as if the two files were merged at load time.** Resolved by Step 3.F.4.
- **The variant references `## Locked Text Fragments` / `### Forbidden-term scan list` — that section is not in the variant's SKILL.md.** Resolved by Step 3.F.1 (default: pointer removed).
- **`## Output Standard` requires 14 enumerated items even on a clean FF.** Resolved by C.6 in Step 4 plus acceptance criterion #9.
- **`## Automatic Actions` resolves a conflict with the framework's "confirm before shared-state actions" guidance, but the resolution lives ~80 lines below the first invocation surface.** Resolved by C.2 + C.7 in Step 4.
- **The seed's Pass 3 acceptance criterion #2 assumed the LLM can dereference a `_shared/tamdoma-framework-anchor.md` include at runtime.** Made moot by the operator override: no shared author-time source means no include question to resolve. The shared anchor block stays inline in each variant runtime SKILL.md and is updated manually across both runtimes when the methodology changes.
- **The Tamdoma variant frontmatter currently does not name the inherited push, broadcast, or cleanup behaviors.** Resolved by Step 4 Deliverable #2 and acceptance criterion #13.
