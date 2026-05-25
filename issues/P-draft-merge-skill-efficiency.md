# Seeded Framework Issue

## User Intent Snapshot

- **Requested change**: Refactor the four installed copies of `merge-issue` and `tamdoma-merge-issue` (under `~/.claude/skills/` and `~/.codex/skills/`) to be faster, more precise, better-DRY'd, and more deterministic — without changing functional behavior. The skill should still perform the same merge, push, broadcast, and cleanup steps; only the text, structure, support-file layout, and decision rules inside the skill change.
- **Outcome sought**: A single source-of-truth shape for the merge-issue skill text where (a) base and Tamdoma overlay are not byte-duplicated, (b) `.claude` and `.codex` installs do not diverge, (c) common edge cases have first-class recipes instead of forcing the LLM to invent them, (d) audits that can be scripted are scripted, (e) the happy path is short and the edge-case path is gated behind explicit triggers.
- **Why this matters now**: A real merge run (`spawn-lane-mandate`, 2026-05-25) burned a measurable amount of operator time and context tokens on situations the skill text did not cover: branch-behind-main + dirty + diverged-rename-source, mid-session main movement, soft-reset exposing unrelated scaffold churn, and manual patch-and-replay across a hard reset. The operator-authored retrospective in the same session enumerated ~12 distinct friction points; static inspection of the four SKILL.md files surfaces ~25 more. The four files together carry ~1,170 duplicated lines of skill text across two runtimes (`.claude`/`.codex`) and two variants (base/tamdoma), so every single-line fix today requires four manually-synchronized edits.

## Observed Symptom

When `merge-issue` (or `tamdoma-merge-issue`) is invoked, the LLM produces correct behavior eventually, but with measurable inefficiencies that are reproducible across runs:

- The skill text loaded into context is ~5,500–6,500 tokens per invocation. ~85% of the Tamdoma variant duplicates the base verbatim; ~100% of the `.codex` install duplicates the `.claude` install byte-for-byte.
- Multi-paragraph decisions that could be scripted are LLM-evaluated each run (pre-merge reference-index drift audit, post-merge documentation-review trigger, drift inline-repair vs route-back eligibility).
- Edge cases that fired in one observed run are not covered by any first-class recipe; the LLM invents one in-session, which costs tool calls (e.g., the recent run required `git reset --soft main` → revert → `git diff > patch` → manual file copy → hard reset → patch replay → manual rename reconciliation → commit, none of which appears in the skill text).
- Dead support scripts (`clean-temp-done.ts`, `rename-temp-done.ts`) sit in the `scripts/` folder while the skill text explicitly forbids the behaviors they implement. Six other support scripts are listed in `## Support Files` but never invoked by the skill body.
- The skill body restates several rules in multiple sections (push policy, broadcast policy, failure rule, output standard, automatic-actions clause) without a single canonical pin.
- Reports following the `## Output Standard` enumerate 14 items even on the happy path where 11 of them are trivially "no/skip".

## Expected Behavior

When `merge-issue` (or its Tamdoma variant) is invoked, the LLM should:

- Load a short, fast-path-first skill text that covers the FF-no-drift case in roughly one screen of prose.
- Branch into a labelled edge-case recipe only when a deterministic precondition fires (e.g., "dirty worktree + branch behind main", "rename source diverged", "merge produced conflicts").
- Defer to a scripted audit for any check that operates on `git diff --name-status` plus a row-diff of `reference-index.md`, instead of asking the LLM to re-derive eligibility rules.
- Read the skill text once with no internal pointer to "see § below"; ordering is forward-only.
- Reuse a single shared framework-context preamble across all Tamdoma variants, included by reference, not by copy.
- Reuse a single canonical base skill across both `.claude` and `.codex` installs through whatever installer mechanism is feasible (symlink, build step, or per-runtime header on a shared body).
- Produce a compact happy-path report (≤6 lines for a clean FF) and a verbose report only when something non-trivial occurred.

## Violated Framework Intent

The framework's intent for skills is that they encode load-bearing decision rules deterministically and concisely, with edge cases gated behind explicit triggers. The current `merge-issue` and `tamdoma-merge-issue` skills violate this intent on four axes:

- **Determinism**: rules that depend purely on `git` state (drift detection, FF vs merge-commit choice, prunable filtering) are LLM-evaluated even though they can be scripted.
- **DRY**: identical text appears in up to four files (`.claude` base, `.claude` tamdoma, `.codex` base, `.codex` tamdoma), and the Tamdoma variant carries the base text verbatim instead of overlaying.
- **Precision**: edge-case recipes are missing; fuzzy adjectives ("cleanly", "material drift", "clear sibling precedent") leave the LLM to interpret.
- **Conciseness**: required reading is ~5,500–6,500 tokens per invocation for a workflow whose happy path is "FF, push, broadcast, delete worktree, delete branch."

## Why This Is Framework-Owned

The four SKILL.md files are framework artifacts installed at the user's global skill root. The defect is in the skill text and its support layout, not in any consumer project. The framework owns:

- the canonical body of the merge workflow (base `merge-issue/SKILL.md`)
- the Tamdoma overlay rules (`tamdoma-merge-issue/SKILL.md`)
- the cross-runtime install surface (`.claude/skills/` and `.codex/skills/`)
- the `scripts/` and `kits/` support files alongside each SKILL.md
- the framework-context anchor methodology shared across all `tamdoma-*` variants

No consumer-project file is involved. A consumer never reads these files.

## Broken Systemic Contract

The contract the skill claims to honor (and currently does not):

- **One canonical body, zero duplication.** A skill should exist as one source of truth, with variants overlaying instead of cloning. The current installation has four byte-level copies of the same text.
- **Deterministic rules where possible, LLM judgement where necessary.** The skill explicitly flags one section as "LLM-evaluated, not scripted" — but the section's eligibility rules (`ALL of` / `ANY of` lists) are mechanical filters over `git diff --name-status` output. The judgement label hides scriptability.
- **Fast path is short; edge cases are explicit.** Current skill text describes every case with equal weight; the happy path is interleaved with edge-case clauses.
- **Each rule pinned once.** Push policy, broadcast policy, broadcast-bullet style, failure handling, and the auto-commit message all appear in multiple sections, with minor wording variation between copies.
- **No dead support code.** Scripts in `scripts/` whose behavior the skill text explicitly forbids ("`.temp`, `-DONE`, rename-helper, or temp-folder cleanup") should not be installed alongside the skill.

## Scope Of The Framework Problem

This is an exhaustive enumeration of the specific defects that combine to produce the symptom. Defects are grouped by category and each carries the concrete surface where it lives. Defect IDs are stable across `## Recommended Direction` for tracking.

### A. Bloat and DRY violations (token waste)

- **A1 — `.claude` and `.codex` installs are byte-identical clones.** `merge-issue/SKILL.md` is identical between `~/.claude/skills/` and `~/.codex/skills/`. Same for `tamdoma-merge-issue/SKILL.md`. Total: ~1,170 lines duplicated across four files. Every fix requires four hand-synced edits.
- **A2 — Tamdoma variant duplicates ~85% of base verbatim.** `tamdoma-merge-issue/SKILL.md` is 310 lines. ~270 of those lines are the base merge-issue text reproduced verbatim; only ~45 lines (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`) are variant-specific.
- **A3 — The framework-context preamble is duplicated across every Tamdoma variant.** The same ~1,200-token block (`## Framework Context Anchor` + `## Per-Skill Anchor Map` + `## Activation And Fallback`) appears in every `tamdoma-*` variant (seed, consult, implement, check, merge, explain, app-seed). Six-to-seven copies of nearly identical prose.
- **A4 — `## Per-Skill Anchor Map` lists the full lifecycle map in every variant.** Each variant only needs its own anchor row, but every variant SKILL.md carries all six rows. Reader must skim past five irrelevant rows to find the one that applies.
- **A5 — `## Automatic Actions` restates "do not prompt" in three places.** The opening paragraph, the push-skip clause, and the broadcast-skip clause each independently say "Never prompt, do not ask for confirmation." Plus the same is restated inside `## Merge Workflow` step 6.
- **A6 — Push policy lives in two sections.** `## Merge Workflow` step 6 describes the push behavior. `## Automatic Actions` describes the push behavior again. Same for broadcast.
- **A7 — `## Preserved Legacy Operations` is a redundant index.** Its 8 bullets restate behaviors already covered by `## Merge Workflow`, `## Target Resolution`, and `## Stale Managed Cleanup`. It exists as a guard against regression but reads as duplication.
- **A8 — `## Failure Rule` overlaps with earlier sections.** Several of its 8 bullets restate constraints already pinned in `## Required State`, `## Stale Managed Cleanup`, and the conflict clause of `## Merge Workflow`.
- **A9 — `## Documentation and Index Maintenance` has two overlapping eligibility lists.** The `ALL of` list for inline-repair and the `ANY of` list for route-back are complementary halves of a decision tree, presented as two prose lists with overlapping vocabulary.
- **A10 — `## Output Standard` enumerates 14 happy-path-irrelevant items.** For a clean FF + no drift + push + broadcast + cleanup, 11 of the 14 bullets resolve to "no/skip". No compact happy-path output is provided.
- **A11 — Three required footer lines, each with its own format rules spread across the skill.** `My last operation:` and `Next step:` are defined in `## Output Standard`; the variant's `Grounding:` line is defined back in `## Activation And Fallback` near the top of the file.

### B. Dead and orphan support code

- **B1 — `scripts/clean-temp-done.ts` and `scripts/rename-temp-done.ts` are installed in both base and variant folders.** The skill text explicitly forbids the behavior these scripts implement: `## Preserved Legacy Operations` says "Do not infer or reintroduce any legacy `.temp`, `-DONE`, rename-helper, or temp-folder cleanup workflow from older merge tooling."
- **B2 — Six other scripts are listed in `## Support Files` but never invoked by the skill body.** `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`, `list-stale-worktrees.ts`, `delete-branch.ts` are listed as "support resources". The actual `## Merge Workflow` and `## Stale Managed Cleanup` body never tells the LLM to invoke any of them; it describes shell git commands directly.
- **B3 — `kits/quickref.md` is referenced but its role is unpinned.** Listed as a support file but no workflow step references its content, format, or trigger.

### C. Non-determinism (LLM-evaluated where scriptable)

- **C1 — Pre-merge reference-index drift audit is LLM-evaluated.** `## Documentation and Index Maintenance` says "This step is LLM-evaluated, not scripted." The audit compares `git diff --name-status main..HEAD -- .claude/` (add/rename/remove rows) against a row-level diff of `.claude/docs/reference-index.md` between the same two commits. Both inputs are deterministic. The eligibility tests (`ALL of` / `ANY of`) are mechanical filters over those inputs.
- **C2 — Post-merge documentation-review trigger is LLM-evaluated.** The "Trigger documentation review when" list and the "Skip documentation changes when" list both describe categories derivable from file-path patterns plus commit messages (e.g., `.claude/skills/*/SKILL.md` modified → trigger; `.claude/hooks/tests/**` only → skip).
- **C3 — Inline-repair eligibility uses fuzzy adjectives.** "Clear sibling precedent", "new prose beyond what pattern-matching the sibling precedent produces", "framework-intent decisions" — these are LLM judgement calls. A deterministic rule (e.g., "the new row's columns reuse only Purpose-prose patterns and Related-Docs token sets present in at least one existing sibling row") would be scriptable.
- **C4 — "Standard finalize message" is not pinned.** `## Merge Workflow` step 3 says "auto-commit them with the standard finalize message" but the message format is not in the skill text. Operators have to infer from history (e.g., `feat(<slug>): finalize implementation`).
- **C5 — "Cleanly" in slug matching is fuzzy.** `## Target Resolution` says "If the issue slug and worktree name do not match cleanly, stop". No exact rule for "cleanly" (e.g., "after stripping `worktree-` prefix, slug equality is required").
- **C6 — Broadcast bullet count guidance is non-binding prose.** "Target 4-6 bullets; 3 is the minimum, 8 is a soft editorial ceiling" — only the minimum is enforced downstream by the script. The LLM has to interpret the soft ceiling each run.
- **C7 — FF vs merge-commit detection is described as a post-hoc inspection.** The LLM runs `git merge` and then inspects the result. A deterministic precheck (`git merge-base --is-ancestor main worktree-branch` → FF possible) would set expectations before the merge runs.
- **C8 — Conflict-resolution "stop only when …" criteria are fuzzy.** "No reachable commits explaining intent" and "every candidate resolution would risk a clear semantic regression" are LLM judgement calls with no scriptable signal.

### D. Missing recipes for known edge cases

- **D1 — Worktree branch entirely an ancestor of main + dirty tree.** No recipe. The skill assumes the worktree branch will have commits ahead of main once the auto-commit lands. If the branch is fully behind, the auto-commit lands on a stale base and the subsequent merge is non-FF with conflicts likely. Observed in the `spawn-lane-mandate` run, 2026-05-25.
- **D2 — Three-way rename-source drift.** `## Target Resolution` covers two-way drift between main checkout and worktree filesystem, but not the case where main HEAD has one prefix (e.g., `P-synth-`), worktree HEAD has another (e.g., `P-draft-`), and both are staging to a third (`D-merge-`). Reconciliation by `git mv` doesn't apply because the source path doesn't exist in both heads.
- **D3 — Main moves during the merge session.** The skill assumes `main` is stable between the initial `git status` and the merge. Observed counter-example: between the operator's first inspection and the merge attempt, a new commit appeared on main (auto-staging hook, sibling task, or external commit). No "re-validate rev positions after every destructive op" advisory.
- **D4 — Preserve uncommitted work across a forced reset.** When the worktree state requires a hard reset (e.g., to fast-forward to main), the dirty working tree is lost. No "preserve and replay" sub-recipe; operator must invent patch-capture-and-replay with `/tmp/` files.
- **D5 — Issue-folder cleanup forces a second worktree-branch commit.** After the finalize merge, the skill says to remove the issue folder from the worktree copy before removing the worktree. That removal must be committed on the worktree branch and then fast-forwarded into main with a second push. Not explicitly named in `## Merge Workflow`.
- **D6 — Windows CRLF noise in `git` output.** On Windows the LLM sees 20+ "LF will be replaced by CRLF" warnings on every `git add` / `git diff`. No advisory to filter or set `GIT_OPTIONAL_LOCKS=0` / `* text=auto eol=lf`.
- **D7 — Worktree path unreachable from main checkout.** The skill assumes `git worktree list --porcelain` paths are reachable. If a worktree was removed manually (not via `git worktree remove`), the LLM sees a `prunable` entry and a missing folder. No "probe before relying" step.
- **D8 — Soft-reset on a worktree branch behind a churned main exposes unrelated scaffold diffs.** Observed: `git reset --soft main` made ~25 lines of unrelated staged adds/deletes from other issue scaffolds visible. The skill does not warn that soft-reset is unsafe when main has churned `issues/` between the branch's base and HEAD.

### E. Readability and reading-order

- **E1 — No fast-path / edge-case separation.** Every clause reads as if it applies to every merge. The clean FF + push + broadcast + cleanup case requires the same end-to-end read as a conflict + drift + stale-worktree case.
- **E2 — Internal forward pointers.** `## Merge Workflow` step 6 says "evaluate documentation and reference-index maintenance per `## Documentation and Index Maintenance`." The reader has to anchor below, read, and return.
- **E3 — Tamdoma variant pushes its audit format BEFORE `## Canonical Input`.** Reading flow: framework anchor preamble → variant audit format → base canonical input → base required state → base workflow. The variant's audit format appears before the reader knows what the base workflow expects.
- **E4 — `## Required State` + `## Target Resolution` together are 11 verification steps before the merge action.** Most apply only in edge cases. No "if everything checks out, jump to `## Merge Workflow`" shortcut.
- **E5 — Broadcast `Good:` / `Bad:` examples are inline at the tail of `## Support Files`.** Easy to miss unless the operator reads end-to-end.
- **E6 — Base frontmatter has only `name` and `description`.** No `tools`, `output-type`, `inputs`, `outputs`, `argument-hint` — the file is documentation rather than a structured skill spec. Other skills in the same install (e.g., `cast-broadcast-framework-update/SKILL.md`) have full structured frontmatter.
- **E7 — Tamdoma variant frontmatter description references the base skill behavior implicitly.** A reader who only sees the variant SKILL.md has no compact summary of what the base does; the variant's frontmatter says "Finalize a merge-ready Tamdoma framework issue by auditing the framework's docs/reference-index.md against changed files…" without naming the underlying base behaviors (push, broadcast, cleanup) the variant inherits.

### F. Cross-reference brittleness

- **F1 — `## Locked Text Fragments`, `### Forbidden-term scan list`** is referenced from the Tamdoma variant's `## Framework Context Anchor` paragraph, but that section does not exist in the variant's SKILL.md. The pointer is broken.
- **F2 — External grill-with-docs URL.** The Tamdoma variant cites `https://www.aihero.dev/grill-with-docs` and a GitHub URL. If those move, the methodology grounding has a dead link. Local copy or pinned version would be more robust.
- **F3 — "Safe-delete workflow" referenced but not defined.** The skill text mentions "the safe-delete workflow" for branches. Only `scripts/delete-branch.ts` implements it, and that script is one of the unused support files (B2).
- **F4 — Base skill references "the variant's `## Anchor Capture Format`".** From inside `## Documentation and Index Maintenance` the base text says "the variant's `## Anchor Capture Format` halts merge". But the base SKILL.md has no variant section — the variant overlay is a different file. The phrasing assumes a base+overlay merge that never happens at load time.

### G. Cross-platform parity (`.claude` vs `.codex`)

- **G1 — No shared source.** The two installs are independent file trees. Any change must be applied to both manually.
- **G2 — No symlink, build step, or sync tool.** No installer mechanism enforces parity.
- **G3 — No platform-specific surface.** The skill text never accommodates differences between `.claude` and `.codex` runtimes (different MCP tool surfaces, different agent shapes, different permission models). Either there are no differences (in which case parity should be automated) or there are (in which case the skill text is wrong on at least one platform).
- **G4 — `scripts/` and `kits/` folders are also duplicated under both runtime roots.** Same dead-code (B1) lives in four places.

### H. Operational nits from observed runs

- **H1 — `plan.md` read is unbounded.** Step 1 says "Read the active issue `plan.md`" — but `plan.md` can be 300+ lines of synthesis prose. The merge-relevant tail is the Addendum Log, open blockers, and Done Means; the rest is decision archaeology from earlier phases.
- **H2 — Pre-merge audit cost real reading when the audit was trivially "skip".** The Tamdoma variant's `## Anchor Capture Format` mandates the audit before every merge. When the changed-file set has zero adds/renames/removes, the audit conclusion is "skip" — but the eligibility-rule reading still happens.
- **H3 — Two cleanup commits + two pushes for one merge.** The finalize merge + folder-removal-merge pattern produces two commits on main and two pushes. Could be one commit if the worktree's finalize commit also deletes the issue folder.

## Recommended Direction

The fixes group into four passes that map directly onto the defect categories above. Each pass is file-disjoint from the others and could be carried by an independent leaf if `consult-issue` decides to series-ify this seed. The fixes are functional-behavior-preserving by construction — they refactor text, structure, and decision rules without changing the merge, push, broadcast, or cleanup outcomes.

### Pass 1 — Internal DRY within each SKILL.md (fixes A4–A11, E1–E5)

- Collapse the three "do not prompt" restatements (A5) into one clause at the head of `## Automatic Actions` and remove the duplicate restatements in `## Merge Workflow` step 6 and the skip clauses.
- Move push and broadcast policy entirely into `## Automatic Actions` (A6). `## Merge Workflow` step 6 then reads "Push and broadcast per `## Automatic Actions`."
- Replace `## Preserved Legacy Operations` (A7) with a one-line "Legacy `.temp` / `-DONE` / rename-helper / temp-folder cleanup is forbidden." Keep the dead-code prohibition; drop the redundant feature index.
- Reshape `## Failure Rule` (A8) into a single "When any step fails, leave state in place and continue to the report. Skipping a step is recoverable; partial deletion is not." Drop the 8 overlapping bullets.
- Merge the two eligibility lists in `## Documentation and Index Maintenance` (A9) into one decision tree with named outcomes.
- Add a compact happy-path output block (A10): one line per (issue, merge kind, push, broadcast, cleanup). Reserve the 14-bullet enumeration for the failure-mode report.
- Reorder the skill so `## Merge Workflow` happy path is the first body section after `## Canonical Input`. Move `## Documentation and Index Maintenance`, `## Stale Managed Cleanup`, `## Failure Rule`, and `## Support Files` into a clearly labelled "Edge cases and references" tail. (E1, E3, E4)
- Hoist the broadcast `Good:` / `Bad:` examples (E5) into their own short subsection above `## Output Standard`.
- Replace internal "see § below" pointers (E2) by inlining the referenced content at the call site or by making the workflow a forward-only read.

### Pass 2 — Determinism (fixes C1–C8, plus D1–D8 recipes)

- Provide a scripted pre-merge audit (C1) at `scripts/audit-reference-index-drift.ts`: input = base commit + head commit; output = `{ skipped: true, reason: "no A/R/D in changed files" } | { drifted: true, rows: […] }`. The skill body then says "Run the audit script; act on its output." No more LLM-evaluated eligibility prose.
- Provide a scripted post-merge documentation-review classifier (C2) at `scripts/classify-merge-for-docs-review.ts`: input = commit range; output = `{ trigger: true | false, reasons: […] }`. The skill body reduces to "Run the classifier; if `trigger=true`, enter the review section."
- Pin the auto-commit "standard finalize message" format (C4) as a literal template inside `## Merge Workflow` step 3.
- Pin the slug-vs-worktree-name match rule (C5) as a literal: "match := slug == strip_prefix('worktree-', worktree_name)."
- Pin the broadcast bullet ceiling (C6) as a binding number, with the script enforcing both bounds.
- Replace post-hoc FF detection (C7) with a pre-merge probe: `git merge-base --is-ancestor main worktree-branch && echo "FF expected" || echo "merge commit expected"`.
- Replace fuzzy conflict-stop criteria (C8) with: "Stop and emit the structured failure block if (a) `plan.md` is empty or absent, OR (b) the conflicted file's blame on both sides is the same commit, OR (c) one side is a pure delete and the other has substantive changes the operator must judge."
- Add named recipes for D1 ("dirty + branch behind main"), D2 ("three-way prefix drift"), D3 ("main moved mid-session — re-validate rev positions before any destructive op"), D4 ("preserve and replay across hard reset — capture `git diff HEAD > .merge-issue/wip.patch` and `git diff HEAD --name-only | xargs -I {} cp {} .merge-issue/wip-files/{}` before reset; replay after"), D5 ("two-commit cleanup pattern"), D6 ("Windows CRLF — set `core.safecrlf=false` for the duration or filter `LF will be replaced by CRLF` from `git` stderr"), D7 ("`prunable` worktree path unreachable — `test -d <path> || treat as already-pruned`"), D8 ("soft-reset noise — never soft-reset onto a main that has churned `issues/` since the branch base").

### Pass 3 — Tamdoma overlay extracted to shared file (fixes A2, A3, A4, F1–F4)

- Extract `## Framework Context Anchor`, `## Per-Skill Anchor Map` (per-variant row only), `## Activation And Fallback`, and the seed-grill-gate methodology block into one shared file: `_shared/tamdoma-framework-anchor.md`.
- Each `tamdoma-*/SKILL.md` becomes a thin overlay: frontmatter + one-line preamble referencing the shared anchor file + the variant-specific clauses (`## Anchor Capture Format` for merge, etc.) + a `## Base Behavior` clause that says "Inherit all behavior from `../merge-issue/SKILL.md` except where overridden in this overlay."
- Fix the broken `## Locked Text Fragments` pointer (F1) by either adding the section or removing the reference.
- Local-mirror the grill-with-docs methodology (F2) under `_shared/grill-with-docs.md` with the source URL preserved in a comment.
- Define the safe-delete workflow (F3) inline in `## Merge Workflow` step 6 or in `_shared/git-recipes.md`.
- Resolve the base-references-variant phrasing (F4): the base skill should not reference variant sections; either move the "variant supplies pre-merge audit" gating into the variant overlay's documentation block, or restructure so the base does the audit unconditionally and the variant only adds the `## Framework Anchors` / `## Doc/Code Tensions` capture.

### Pass 4 — `.claude` / `.codex` parity (fixes G1–G4, plus E6, E7)

- Pick one canonical install path (the skill source-of-truth). Make the other runtime install a generated mirror or symlink.
- Provide a small install script (`bin/install-skills.{sh,ps1}`) that materializes the mirror after any change to the canonical install. The script should fail loudly if the two trees drift.
- Add structured frontmatter (E6) to the base merge-issue: `tools`, `output-type`, `argument-hint`, and either `inputs`/`outputs` declarations or an explicit note that this skill takes only an unstructured slug argument.
- Tighten the Tamdoma variant frontmatter description (E7) to name the base behaviors the variant inherits, not just the variant-only audit. Example: "Tamdoma framework issues: same merge/push/broadcast/cleanup as `merge-issue`, plus a mandatory pre-merge `.claude/docs/reference-index.md` drift audit."
- Remove the two dead support scripts (B1) from all four `scripts/` folders.
- Audit the remaining `scripts/` files: either wire them into the workflow body so they get invoked, or remove them. Pick one — they should not sit unused (B2, B3).

## Acceptance Criteria

After all four passes land, the following should hold:

1. Reading the base `merge-issue/SKILL.md` end-to-end loads no more than ~3,000 tokens for the happy-path body. Edge-case recipes are below the happy-path body in a labelled tail section.
2. Reading the Tamdoma variant `tamdoma-merge-issue/SKILL.md` loads only the variant-specific clauses plus a reference to `_shared/tamdoma-framework-anchor.md`. The variant file is under 100 lines.
3. Pre-merge reference-index audit returns its skip/drift verdict via `scripts/audit-reference-index-drift.ts`, not via LLM-evaluated eligibility prose. The audit script's `--dry-run` mode prints its verdict and reasons.
4. Post-merge documentation-review trigger returns its trigger/skip verdict via `scripts/classify-merge-for-docs-review.ts`. The classifier script's `--dry-run` mode prints its verdict and reasons.
5. `.claude/skills/merge-issue/SKILL.md` and `.codex/skills/merge-issue/SKILL.md` are either the same file (symlink) or generated from one canonical source. A drift-check script exits non-zero when they diverge. Same for the Tamdoma variant.
6. `scripts/clean-temp-done.ts` and `scripts/rename-temp-done.ts` are not present in any of the four `scripts/` folders.
7. Every remaining script in `scripts/` is invoked from at least one step in the skill body.
8. The eight named edge-case recipes (D1–D8) appear in a single "Edge cases" subsection with a one-paragraph recipe each.
9. Push policy, broadcast policy, and "do not prompt" guidance each appear exactly once in the skill body.
10. A clean FF + no drift + push + broadcast + worktree-removed + branch-deleted run produces a ≤6-line happy-path report. The 14-bullet enumeration is the failure-mode report only.
11. The merge skill's recipe coverage is verified by replaying the `spawn-lane-mandate` (2026-05-25) merge transcript against the new skill text: every tool call the operator made in that session is either pre-named in a recipe or is the skill's prescribed sequence.

## Constraints And Exclusions

- **No functional change.** The merge, push, broadcast, conflict-handling, cleanup, and reporting behaviors of the skill must remain unchanged in outcome. Only text, structure, decision rules (LLM-vs-script), and support layout change.
- **No new skill capability.** Do not add new merge modes, new HALT codes, new operator-override tokens, new audit dimensions, or new broadcast surfaces. This is a refactor, not a feature.
- **No retroactive sweep of past merge transcripts.** The `spawn-lane-mandate` run is referenced as evidence; the work does not include re-running or re-merging past issues.
- **No coupling to `P-draft-merge-audit-remediation`.** That seed addresses contradictions in the merge skill's correctness contract. This seed addresses efficiency and DRY. The two issues may share file surfaces but their changes should be authored in non-overlapping passes; coordination is required if they land in the same window.
- **No change to the cast-broadcast-framework-update skill.** The broadcast bullet count and style guidance live in two places (this skill and the broadcast skill) — that's covered by Pass 1 inside this skill, not by editing the downstream broadcast skill.
- **No change to `consult-issue`'s materialization contract.** This seed is single-issue. If `consult-issue` decides to series-ify it across the four passes, the breakdown is `consult-issue`'s decision, not pre-authored here.
- **No change to the framework's reference-index format.** The audit script reads the existing format; format changes would be a separate issue.
- **No removal of the variant-specific `## Framework Anchors` and `## Doc/Code Tensions` capture surfaces.** Those are durable issue-artifact contracts established by the Tamdoma seed/consult/check/merge chain; this seed only deduplicates the prose that explains them.

## Sanitized Evidence Summary

- **Static inspection of installed skills (2026-05-25):**
  - `~/.claude/skills/merge-issue/SKILL.md`: 273 lines, ~5,500 tokens.
  - `~/.codex/skills/merge-issue/SKILL.md`: byte-identical to `.claude` version (`diff -q` returns no differences).
  - `~/.claude/skills/tamdoma-merge-issue/SKILL.md`: 310 lines. Lines 47–310 are byte-identical to base lines 10–273; lines 10–46 are the variant-specific anchor preamble.
  - `~/.codex/skills/tamdoma-merge-issue/SKILL.md`: byte-identical to `.claude` Tamdoma version.
  - Total duplicated text across the four files: ~1,170 lines.
  - `scripts/` folder (in all four installs) contains 7 .ts files, of which 5 are listed in the skill's `## Support Files` block and 2 (`clean-temp-done.ts`, `rename-temp-done.ts`) are not — those 2 implement behavior the skill text explicitly forbids.
  - `kits/quickref.md` exists in all four installs but is not referenced from any workflow step.

- **Observed merge run friction (`spawn-lane-mandate`, 2026-05-25):**
  - Worktree branch was 0 commits ahead of main, 5 commits behind, with a dirty working tree. The skill assumed worktree work would be ahead-and-ready.
  - Naming drift was three-way: main HEAD at `P-synth-spawn-lane-mandate`, worktree HEAD at `P-draft-spawn-lane-mandate`, both staging→`D-merge-spawn-lane-mandate`. The skill's drift recipe covers two-way drift only.
  - A new commit appeared on main mid-session (auto-staged renames committed externally), invalidating the operator's earlier `git rev-parse` reading and forcing a second status pass.
  - Operator invented a patch-and-replay flow: `git diff HEAD > /tmp/patch`, `cp` of six issue files to `/tmp/`, hard reset, `git apply`, restore issue files from `/tmp/`, then `git add -A && git commit`. None of these steps appears in the skill text.
  - Cleanup required two worktree-branch commits and two pushes: one for the finalize, one for the issue-folder removal.
  - Final report carried 14 enumerated items even though 11 resolved to trivial answers ("no", "skip", "not detected").

## Framework Context Anchors

### Skills

- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` — base merge-issue skill text; primary source-of-truth read.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` — `.codex` mirror; verified byte-identical to `.claude` version.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` — Tamdoma variant; verified ~85% duplicate of base.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` — Tamdoma `.codex` mirror; verified byte-identical to `.claude` version.
- `C:\Users\ijura\.claude\skills\merge-issue\scripts\` — listed 7 .ts files; only 5 are referenced from the skill body and 0 are actually invoked.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\scripts\` — same set as the base, also unused.

### Documentation

- `.claude/docs/framework-overview.md` — consulted for framework-intent grounding on what counts as a framework contract; the seed's framework-owned claim binds to the global skill installation as the framework artifact under analysis.
- `.claude/docs/architecture.md` — not consulted in this pass; the defect is in skill text, not in framework architecture.

### Workflow

- `.claude/workflow/orchestrator.md` — not consulted; the defect is in a skill, not in the orchestrator's runbook.

### Principles

- None consulted. The defect is in skill-text shape and DRY, not in category-level standards.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation/` — consulted to confirm scope disjunction; that seed addresses correctness contradictions in the merge skill, this one addresses efficiency and DRY. The two should land in non-overlapping passes.
- Operator retrospective in conversation immediately preceding this seed (2026-05-25) — enumerated 12 friction points from the `spawn-lane-mandate` run; carried forward into the symptom evidence and the edge-case recipe catalog (D1–D8).

## Doc/Code Tensions

- **`## Support Files` lists scripts the skill body never invokes.** The skill claims "Use local support resources in this skill folder first," but the actual workflow body uses inline `git` commands and never invokes `scripts/resolve-worktree.ts`, `scripts/auto-commit-if-dirty.ts`, `scripts/merge-branch.ts`, `scripts/list-stale-worktrees.ts`, or `scripts/delete-branch.ts`. Either the scripts should be invoked from the skill body, or they should not be advertised as the first-choice resource.
- **`## Preserved Legacy Operations` explicitly forbids the behavior implemented by `scripts/clean-temp-done.ts` and `scripts/rename-temp-done.ts`.** The skill text says "Do not infer or reintroduce any legacy `.temp`, `-DONE`, rename-helper, or temp-folder cleanup workflow" while the same skill folder ships those exact scripts. Either remove the scripts or remove the prohibition.
- **The base skill's `## Documentation and Index Maintenance` references "the variant's `## Anchor Capture Format`".** The base SKILL.md has no variant — variants are separate files at separate paths. The cross-reference assumes a load-time overlay that does not exist.
- **The Tamdoma variant's `## Framework Context Anchor` references `## Locked Text Fragments`, `### Forbidden-term scan list`.** That section is not present in the variant's SKILL.md. The forbidden-term list lives in the planning artifacts of an unmerged peer issue (`issues/P-draft-planning-grill-gate/planning/plan.md`); referencing it from a globally-installed skill creates a load-time dependency on per-repo issue state.
- **`## Documentation and Index Maintenance` is labelled "LLM-evaluated, not scripted" but its eligibility tests are mechanical.** The `ALL of` and `ANY of` lists operate on `git diff --name-status` add/rename/remove rows and on row-level diffs of `.claude/docs/reference-index.md`. Both inputs are deterministic; the label hides scriptability.
- **`## Output Standard` requires 14 enumerated items even when 11 resolve to trivial answers.** No happy-path compact output is provided. The skill's reporting contract is verbose-only.
- **Base skill says push and broadcast are unconditionally automatic; the same skill's first 30 lines invoke the framework's standard "confirm before shared-state actions" guidance.** The conflict is resolved by `## Automatic Actions` ("This skill contract supersedes …"), but the resolution lives ~80 lines below the first invocation surface, requiring the LLM to defer judgement until it has read most of the file.
