# Planning Brief — Merge Skill Efficiency Refactor

## User Intent Snapshot

- **Requested change**: Refactor the four installed copies of `merge-issue` and `tamdoma-merge-issue` under `~/.claude/skills/` and `~/.codex/skills/` to be faster, more precise, better-DRY'd, and more deterministic — without changing the merge outcome. Reshape the skill text, support-file layout, and decision rules; do not change the merge, push, broadcast, conflict-handling, or cleanup behavior of the skill.
- **Outcome sought**: A single source-of-truth shape for the merge-issue skill text where (a) base and Tamdoma overlay are not byte-duplicated, (b) `.claude` and `.codex` installs do not diverge, (c) common edge cases have first-class recipes instead of being LLM-invented per run, (d) audits that can be scripted are scripted (with judgment steps kept honest), (e) the happy path is short and the edge-case path is gated behind explicit triggers.
- **Why this matters now**: A real merge run (`spawn-lane-mandate`, 2026-05-25) burned a measurable amount of operator time and context tokens on situations the skill text did not cover. The four SKILL.md files together carry ~1,162 lines duplicated across two runtimes (`.claude`/`.codex`) and two variants (base/tamdoma); every single-line fix today requires four manually-synchronized edits. The seed report enumerates ~37 distinct defects across A–H categories.
- **Constraints and exclusions**:
  - **No functional change to the happy-path merge outcome.** Merge, push, broadcast, conflict-handling, and cleanup outcomes must remain identical on a clean FF.
  - **No new skill capabilities.** No new merge modes, HALT codes, override tokens, audit dimensions, or broadcast surfaces.
  - **No retroactive sweep of past merges.** The `spawn-lane-mandate` transcript is evidence, not work.
  - **Coordinate with `P-draft-merge-audit-remediation`.** That seed addresses correctness contradictions in the merge skill; this seed addresses efficiency and DRY. They share file surfaces. The two should land in non-overlapping passes with explicit ordering.
  - **No change to the cast-broadcast-framework-update skill.**
  - **No change to `consult-issue`'s materialization contract.** Single-issue path was chosen for this seed; not a series.
  - **No change to the framework's reference-index format.**
  - **No removal of the variant-specific `## Framework Anchors` and `## Doc/Code Tensions` capture surfaces.** Only the duplicated prose explaining them is deduplicated.
- **Decision trigger**: Both consultants have written substantive independent positions plus owned rebuttal addendums, the unresolved forks are explicitly named, and the operator approves a final pass ordering (which fixes group into which pass) and a recommended canonical-install scheme (symlink vs copy-with-checksum).

## Scope

The refactor surface is exactly four installed SKILL.md files plus their sibling `scripts/` and `kits/` folders:

- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` and its `scripts/`, `kits/`.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` and its `scripts/`, `kits/`.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` and its `scripts/`, `kits/`.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` and its `scripts/`, `kits/`.

Plus whatever install-time mechanism is chosen to enforce parity (script under `bin/` or equivalent canonical author-time location). The framework repo `.claude/skills/` author-time location is not modified by this issue unless the chosen install mechanism roots the canonical source there.

## Non-Goals

- Not touching consumer-project files. No file outside a global skill install folder is modified, except for the install/parity-check script and any new author-time canonical sources.
- Not touching the `cast-broadcast-framework-update` skill body even though broadcast guidance appears in two skills.
- Not touching the `consult-issue` flow, the `check-issue` flow, or the `implement-issue` flow.
- Not adding new merge logic, new HALT codes, new operator-override tokens, new audit dimensions, or new broadcast surfaces.
- Not modifying past merge transcripts or re-running past issues.
- Not changing the framework's reference-index format.

## Deliverables

1. **A canonical author-time source for `merge-issue` skill text.** One file the operator edits; `.claude` and `.codex` installs are materialized from it.
2. **A canonical author-time source for `tamdoma-merge-issue` overlay text.** One file the operator edits; the overlay materializes to both runtimes.
3. **A shared anchor block** for the Tamdoma framework-context preamble (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`) usable across all `tamdoma-*` variants. The block is canonical at author time; the install mechanism bakes it into each runtime variant.
4. **An install/parity script** (cross-platform: `.ps1` and `.sh` or a `.ts` runner via Bun) that materializes runtime mirrors from the canonical sources and exits non-zero on drift.
5. **`scripts/audit-reference-index-drift.ts`** — produces a deterministic JSON drift summary from a commit range (input data is deterministic; the eligibility verdict the script returns covers the mechanically-derivable part; LLM judgement is reserved for fields the script cannot decide).
6. **`scripts/classify-merge-for-docs-review.ts`** — returns a deterministic trigger/skip JSON for the file-path patterns the seed enumerated; ambiguous cases route to LLM downstream.
7. **Eight named edge-case recipes (D1–D8)** in a labelled "Edge cases" tail section of the base SKILL.md.
8. **Reshaped base SKILL.md body** — fast-path first, edge cases tail, no internal forward pointers, one canonical pin per rule (push/broadcast/do-not-prompt/finalize-message).
9. **Reshaped Tamdoma overlay** — variant-specific clauses only at author time; full anchor block baked at install time.
10. **Removed dead scripts** — `clean-temp-done.ts` and `rename-temp-done.ts` removed from all four runtime trees.
11. **Resolution for the remaining 5 `scripts/`** — each either wired into the skill body at a named invocation site or removed.
12. **Resolution for `kits/quickref.md`** — either invoked from a workflow clause or removed.
13. **Structured frontmatter on base SKILL.md** — `name`, `description`, plus an explicit operator-input statement (the skill takes one unstructured slug-or-worktree argument).
14. **Sharpened Tamdoma frontmatter description** — names the inherited base behaviors (push, broadcast, cleanup) so a reader who only sees the variant has a complete picture.
15. **Durable test fixture** — capture the `spawn-lane-mandate` (2026-05-25) merge transcript as a regression fixture inside `kits/` so future skill-text changes can be replayed against the catalog of friction points.

## Inputs Reviewed

- `issues/P-draft-merge-skill-efficiency.md` — portable seed report; primary input.
- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` — 272-line base, verified.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` — 309-line Tamdoma overlay, verified.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` — verified byte-identical to `.claude` base via `diff -q`.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` — verified byte-identical to `.claude` Tamdoma via `diff -q`.
- `~/.claude/skills/merge-issue/scripts/` — verified 7 `.ts` files: `auto-commit-if-dirty.ts`, `clean-temp-done.ts`, `delete-branch.ts`, `list-stale-worktrees.ts`, `merge-branch.ts`, `rename-temp-done.ts`, `resolve-worktree.ts`. The same 7 files appear in all three other install trees.
- `~/.claude/skills/merge-issue/kits/quickref.md` — present in all four trees; not invoked from any SKILL.md clause.
- `.claude/docs/reference-index.md` — consulted for framework-doc grounding map; `framework-overview.md`, `naming-convention.md`, `skill-shape-contract.md`, and `validation.md` are the in-bound docs most likely to be touched downstream.
- `.claude/workflow/orchestrator.md` — consulted for runtime-model grounding; the merge-issue skill is operator-invoked, not orchestrator-dispatched, so the orchestrator runbook does not bear on this refactor.
- Sibling issues `issues/P-draft-merge-audit-remediation/` and `issues/P-synth-merge-audit-remediation/` — consulted to confirm scope disjunction. The remediation issue addresses correctness contradictions; this issue addresses efficiency and DRY. They share file surfaces and must coordinate on landing order.

## Inherited Agreements

None. This is a new planning brief.

## Findings

### Verified static-inspection facts

- Base `merge-issue/SKILL.md` is 272 lines. The Tamdoma overlay is 309 lines. `.claude` and `.codex` installs are byte-identical for both base and variant.
- Push policy appears in two sections (`## Merge Workflow` step 6 and `## Automatic Actions`) with overlapping content.
- "Never prompt / do not ask for confirmation" appears in at least three places: the head of `## Automatic Actions`, the push-skip clause, the broadcast-skip clause, and inside `## Merge Workflow` step 6.
- `## Documentation and Index Maintenance` carries the literal label "This step is LLM-evaluated, not scripted" while the eligibility tests below it (`ALL of` / `ANY of` lists) operate on inputs that are themselves deterministic.
- `clean-temp-done.ts` and `rename-temp-done.ts` are installed in all four `scripts/` folders. The skill text explicitly forbids the behavior they implement: "Do not infer or reintroduce any legacy `.temp`, `-DONE`, rename-helper, or temp-folder cleanup workflow."
- `kits/quickref.md` exists in all four trees and is not referenced from any workflow step.
- The variant's `## Framework Context Anchor` paragraph references `## Locked Text Fragments`, `### Forbidden-term scan list` — that section does not exist in the variant's SKILL.md (broken cross-reference per F1).

### Live-evidence facts from the `spawn-lane-mandate` run

- Worktree branch was behind main and dirty. The skill assumed worktree work would be ahead-and-ready.
- Naming drift was three-way (main `P-synth-`, worktree `P-draft-`, both staging to `D-merge-`). The skill's drift recipe covers two-way drift only.
- Main moved mid-session, invalidating the operator's earlier `git rev-parse` reading.
- Operator invented a patch-capture-and-replay flow across a hard reset; none of those steps appears in the skill text.
- Cleanup required two worktree-branch commits and two pushes.

### Key tensions the consultants must resolve

- **Determinism vs LLM judgement boundary.** C1 (pre-merge reference-index drift audit) and C2 (post-merge documentation-review classifier) are flagged in the seed as "scriptable". The raw data inputs are deterministic, but the eligibility verdicts include fields like "Purpose column needs new prose describing the changed file's framework intent" that are not mechanically derivable from `git diff`. The script can output the drift table; the LLM still applies the prose-judgement classifier on rows the script cannot decide. Where exactly the boundary falls is a real fork.
- **Shared-anchor extraction at runtime vs install time.** The seed's Pass 3 acceptance criterion #2 ("variant file is under 100 lines... plus a reference to `_shared/tamdoma-framework-anchor.md`") assumes the LLM at runtime can dereference includes from the SKILL.md surface. It cannot — what the LLM gets is the literal SKILL.md content. The shared anchor must either be (a) baked into each variant at install time (DRY at author-time, runtime stays self-contained) or (b) require the LLM to read an extra file at runtime cost. The chosen mechanism is a real fork.
- **Canonical-install scheme: symlink vs copy + checksum.** Symlinks on NTFS need admin/developer mode; copy + checksum is more portable but requires the install script to be re-run after every edit. Symlinks give zero-step drift prevention but break for some Windows operators. The chosen scheme is a real fork.
- **Pass ordering.** The seed offers four passes (1: internal DRY, 2: determinism scripts, 3: Tamdoma overlay extraction, 4: parity install). They are NOT file-disjoint — Passes 1, 2, and 4 all edit base `SKILL.md` body — and Pass 4's parity guarantee logically depends on Passes 1–3 being done first. Either fix parity first (so subsequent edits are 1x, not 4x) or do internal DRY first (so the parity script mirrors the already-correct file). Both orderings are defensible; the consultants should pick.
- **D6 (Windows CRLF) recipe is partly wrong.** The seed proposes "set `core.safecrlf=false` for the duration." That setting changes how Git treats line endings on a per-repo basis and can introduce real corruption in mixed-checkout scenarios. The right fix is "filter `LF will be replaced by CRLF` warnings from stderr when reading `git` output" or "set `* text=auto` in `.gitattributes` once and stop tracking line-ending churn." The recipe text needs correcting.
- **Acceptance criterion fuzziness.** Acceptance #1 ("≤ 3,000 tokens for happy-path body") uses a model-dependent measure. A deterministic line/byte budget (e.g., "≤ 180 lines" or "≤ 14 KB") is more enforceable.
- **D5 (two-commit cleanup) and the `merge-audit-remediation` issue overlap.** The remediation issue likely also touches the cleanup-commit ordering. Landing this issue's D5 recipe before the remediation issue resolves the same area could thrash. Coordination is required.

## Decision Framing

The synthesis pass must resolve at minimum:

1. **Canonical-install scheme**: symlink (zero-step parity, brittle on NTFS) vs copy + checksum (one-step parity, robust). Recommendation pending consultants.
2. **Shared-anchor mechanism**: install-time bake (runtime self-contained, DRY at author-time only) vs runtime include directive (DRY runs deeper, costs an extra read). Recommendation pending consultants.
3. **Determinism boundary**: where exactly the script's output ends and LLM judgement begins for C1 and C2. Both consultants must pin a clear contract for each script.
4. **Pass ordering**: parity-first vs DRY-first sequencing of the four passes.
5. **D6 recipe correction**: replace the `core.safecrlf=false` advice with the stderr-filter or `.gitattributes` approach.
6. **Acceptance criteria measure**: line/byte budgets vs token budgets for body-size targets.
7. **Coordination ordering with `merge-audit-remediation`**: this issue lands first, that issue lands first, or they land in one merged sequence. Recommendation expected from the synthesis after both consultants weigh in.

## Detailed Checklist

### Workstream A — Canonical install + parity script

- A.1 — Pick the canonical author-time source root. Candidates: `.claude/skills/<name>/` in this repo as the framework's master, or a new `bin/skills-src/` tree. The choice must work on Windows with PowerShell and POSIX with bash.
- A.2 — Author `bin/install-skills.{ps1,sh}` (or a `.ts` Bun runner). Inputs: canonical source. Outputs: written `.claude/skills/<name>/SKILL.md` and `.codex/skills/<name>/SKILL.md` plus their `scripts/` and `kits/` trees.
- A.3 — Author `bin/check-skill-parity.{ps1,sh}` that exits non-zero when runtime mirrors do not match canonical sha256. Wire into `package.json` and into `framework:verify` per the existing test-script convention surfaced in `.claude/docs/validation.md` and `.claude/workflow/scripts/`.
- A.4 — Document the install / parity workflow in the canonical source's frontmatter or a sibling `INSTALL.md` so an operator can re-materialize after editing.
- A.5 — Test: induce a manual drift in one runtime mirror; parity-check returns non-zero with the offending file named.

### Workstream B — Tamdoma shared anchor extraction

- B.1 — Author `tamdoma-framework-anchor.md` (canonical name and location proposed by consultants). Content: the current `## Framework Context Anchor` + `## Activation And Fallback` blocks shared across every `tamdoma-*` variant.
- B.2 — Author each `tamdoma-*` variant's canonical source as: frontmatter + a single-line shared-anchor marker + the variant-specific `## Per-Skill Anchor Map` row + the variant-specific `## Anchor Capture Format` + the variant's `## Base Behavior` reference.
- B.3 — Teach the install script to bake the shared anchor into each variant during materialization. Resulting runtime SKILL.md files contain the full anchor inline; no runtime-include is required.
- B.4 — Verify: install script run produces variant runtime files whose contents the previous (live-anchored) variant could substitute for, modulo the deliberate text reshape changes.

### Workstream C — Base SKILL.md internal DRY + readability

- C.1 — Collapse "do not prompt" restatements into one clause at the head of `## Automatic Actions`.
- C.2 — Move push and broadcast policy entirely into `## Automatic Actions`; `## Merge Workflow` step 6 references it by name.
- C.3 — Replace `## Preserved Legacy Operations` with a single one-line "Legacy `.temp`/`-DONE`/rename-helper/temp-folder cleanup is forbidden."
- C.4 — Compact `## Failure Rule` to a single principle plus 1–2 named exceptions.
- C.5 — Merge the two eligibility lists in `## Documentation and Index Maintenance` into one decision tree.
- C.6 — Add a compact happy-path output block; reserve the 14-bullet enumeration for the failure-mode report.
- C.7 — Reorder: `## Merge Workflow` happy path is the first body section after `## Canonical Input`. Move `## Documentation and Index Maintenance`, `## Stale Managed Cleanup`, `## Failure Rule`, and `## Support Files` into "Edge cases and references" tail.
- C.8 — Inline forward pointers (no "see § below"); make the document forward-only.
- C.9 — Add structured frontmatter (input shape statement; tools or output-type if applicable).

### Workstream D — Determinism and recipes

- D.1 — Author `scripts/audit-reference-index-drift.ts`. Input: base commit + head commit. Output: JSON with `{ status: "skip" | "drift-clean" | "drift-ambiguous", rows: [{ change_kind, path, sibling_precedent_row | null }], unscriptable_reasons: [...] }`. Where `drift-clean` ⇒ the LLM can apply the inline-repair recipe; `drift-ambiguous` ⇒ the LLM must apply the route-back recipe to any row whose `sibling_precedent_row` is null; `skip` ⇒ no `.claude/` adds/renames/removes in the changed-file set.
- D.2 — Author `scripts/classify-merge-for-docs-review.ts`. Input: base commit + head commit. Output: JSON with `{ trigger: boolean, reasons: [string] }` from file-path patterns + commit-message scan. Reasons are deterministic.
- D.3 — Pin the auto-commit "standard finalize message" as a literal template in `## Merge Workflow` step 3.
- D.4 — Pin the slug-vs-worktree-name match rule (e.g., `match := slug == strip_prefix("worktree-", worktree_name)`).
- D.5 — Pin the broadcast bullet ceiling as a binding number with the broadcast script enforcing both bounds.
- D.6 — Replace post-hoc FF detection with pre-merge `git merge-base --is-ancestor` probe.
- D.7 — Replace fuzzy conflict-stop criteria with: stop iff (a) `plan.md` absent or empty, OR (b) conflicted file's blame on both sides is the same commit, OR (c) one side is a pure delete and the other has substantive changes.
- D.8 — Add named edge-case recipes for D1–D8 from the seed, with D6 (Windows CRLF) rewritten to the stderr-filter / `.gitattributes` approach instead of `core.safecrlf=false`.
- D.9 — Wire both new scripts into `framework:verify` with fixture inputs.

### Workstream E — Support-file hygiene

- E.1 — Remove `scripts/clean-temp-done.ts` from all four runtime trees and from the canonical source.
- E.2 — Remove `scripts/rename-temp-done.ts` from all four runtime trees and from the canonical source.
- E.3 — Decide for each of the 5 remaining `scripts/*.ts` files (`resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`, `list-stale-worktrees.ts`, `delete-branch.ts`): wire it into a named workflow clause or remove it. Author a one-line invocation site for each kept script.
- E.4 — Decide for `kits/quickref.md`: invoke it at a named clause or remove it.
- E.5 — Capture the `spawn-lane-mandate` (2026-05-25) friction transcript as a regression fixture (`kits/spawn-lane-mandate.transcript.md` or similar) so future skill-text changes can be replayed against the catalog.

### Workstream F — Cross-reference fixes

- F.1 — Fix the broken `## Locked Text Fragments`, `### Forbidden-term scan list` pointer in the Tamdoma variant — either add the section or remove the reference.
- F.2 — Local-mirror the grill-with-docs methodology (or move the citation to a comment with `last_verified_at` date) so the variant's framework grounding does not depend on a live external URL.
- F.3 — Define the safe-delete branch workflow inline in `## Merge Workflow` step 6 — currently referenced but undefined.
- F.4 — Resolve the base-references-variant phrasing (F4): the base SKILL.md must not reference the variant's `## Anchor Capture Format` as if the two files were merged at load time.

### Workstream G — Coordination with `merge-audit-remediation`

- G.1 — Read the synthesis brief of `issues/P-synth-merge-audit-remediation/planning/plan.md` (already at synth state in main checkout) to identify exact overlap surfaces.
- G.2 — Decide landing order. Recommended preliminary stance: remediation lands first (correctness-critical), then this issue rebases onto the remediated base. The synthesis pass confirms or overrides.
- G.3 — Capture any clauses from remediation that should not be touched by this issue's refactor (e.g., specific conflict-handling phrasing the remediation issue is sharpening).

## Acceptance Criteria

After all workstreams land, the following should hold:

1. Reading the base `merge-issue/SKILL.md` happy-path body (from `## Canonical Input` through the first edge-case heading) is ≤ 200 lines or ≤ 14 KB. Edge-case recipes live below the happy-path body in a labelled tail section.
2. The Tamdoma variant's author-time canonical source is ≤ 100 lines. The materialized runtime file is allowed to be larger because the install bakes the shared anchor.
3. Both `.claude/skills/merge-issue/SKILL.md` and `.codex/skills/merge-issue/SKILL.md` match the canonical author-time source per sha256 (and likewise for the Tamdoma overlay). `bin/check-skill-parity` exits non-zero on any drift and is wired into `framework:verify`.
4. `scripts/audit-reference-index-drift.ts` returns a deterministic JSON verdict. The skill body invokes it instead of running the LLM through the eligibility prose. Ambiguous rows (those the script cannot decide) are explicitly named in the JSON so the LLM judgement step is bounded.
5. `scripts/classify-merge-for-docs-review.ts` returns a deterministic JSON verdict. The skill body invokes it for the post-merge documentation-review trigger.
6. `scripts/clean-temp-done.ts` and `scripts/rename-temp-done.ts` are absent from every install tree and from the canonical source.
7. Every remaining script in `scripts/` is either invoked by name from a workflow clause in the skill body or removed.
8. The eight named edge-case recipes (D1–D8) appear in a single "Edge cases" tail subsection. D6 is the stderr-filter / `.gitattributes` form, not the `core.safecrlf=false` form.
9. Push policy, broadcast policy, and "do not prompt" guidance each appear exactly once in the skill body.
10. A clean FF + no drift + push + broadcast + worktree-removed + branch-deleted run produces a ≤ 6-line happy-path report. The 14-bullet enumeration is reserved for the failure-mode report.
11. The `spawn-lane-mandate` (2026-05-25) friction transcript is captured as a durable fixture and every tool call the operator made in that session is either pre-named in a recipe or is the skill's prescribed sequence.
12. The variant's `## Framework Context Anchor`, `## Activation And Fallback`, and `## Per-Skill Anchor Map` headers come from one canonical shared block at author time; per-runtime materialized files are byte-identical to what the install script produces.

## Done Means

- All four runtime SKILL.md files are produced from the canonical author-time sources by the install script.
- `framework:verify` runs the parity check, the audit script, and the docs-review classifier as gates.
- The seed's defect categories A–H are addressed item-by-item with explicit traceback from the implementation plan's checklist back to the seed's defect IDs.
- The synthesized `plan.md` records the resolved canonical-install scheme, shared-anchor mechanism, determinism boundary, pass ordering, D6 correction, and coordination order with `merge-audit-remediation`.
- Both consultants signed off in their rebuttal addendums; no unresolved fork blocks the synthesis.

## Addendum Log

- 2026-05-25 — Issue imported from `issues/P-draft-merge-skill-efficiency.md` (38,598-byte seed report).
- 2026-05-25 — Single-issue path chosen over series materialization. Four "passes" in the seed are not file-disjoint (Passes 1, 2, 4 all edit base SKILL.md; Pass 3 depends on Pass 1's shape); single-issue treatment is correct.
- 2026-05-25 — Static-inspection facts from seed verified live: base 272 lines, Tamdoma 309 lines, byte-identity `.claude` vs `.codex` confirmed via `diff -q`, 7 scripts present including 2 dead.
- 2026-05-25 — Claude initial planning position written; awaiting Codex initial planning position and the rebuttal round.

## Framework Anchors

### Skills

- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` — base merge-issue skill text; primary refactor target.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` — `.codex` mirror; byte-identical, verified.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` — Tamdoma overlay; primary refactor target.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` — Tamdoma `.codex` mirror; byte-identical, verified.
- `C:\Users\ijura\.claude\skills\merge-issue\scripts\` — 7 `.ts` files including 2 dead (`clean-temp-done.ts`, `rename-temp-done.ts`).
- `C:\Users\ijura\.claude\skills\merge-issue\kits\quickref.md` — present, not invoked.

### Documentation

- `.claude/docs/reference-index.md` — consulted for framework grounding map; the in-bound docs most affected downstream are listed below.
- `.claude/docs/framework-overview.md` — grounds "what counts as a framework artifact"; the global skill install is the framework artifact under refactor.
- `.claude/docs/naming-convention.md` — consulted for skill-file-naming guidance; the canonical author-time location must follow conventions.
- `.claude/docs/validation.md` — consulted for the `framework:verify` test surface; new scripts must hook into the existing verify lane.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — consulted for the durable SKILL.md shape contract; structured frontmatter changes must conform.
- `.claude/workflow/orchestrator.md` — consulted only to confirm `merge-issue` is operator-invoked (not orchestrator-dispatched) and therefore the orchestrator runbook does not bear on this refactor.
- `.claude/workflow/scripts/contracts-verify.ts` — consulted as a model for where new verify-time scripts should be registered.

### Principles

- `.claude/skills/_principles/principles-meta.md` — relevant because this is a meta-skill refactor (refactoring how skills are authored and installed).

### Root Artifacts

- `issues/P-draft-merge-skill-efficiency.md` — the imported portable seed report; primary input.
- `issues/P-synth-merge-audit-remediation/planning/plan.md` — peer issue addressing correctness contradictions in the same skill; coordination required on landing order.
- `package.json` — will be edited to add the install and parity-check scripts to the verify lane.
- `issue-series-structure.md` — consulted to confirm single-issue path is correct (the seed's four passes are not truly file-disjoint per the locked breakdown schema).

## Doc/Code Tensions

- **`## Documentation and Index Maintenance` says "LLM-evaluated, not scripted" while the eligibility tests below it operate on inputs that are themselves deterministic.** The label hides scriptability for the mechanically-derivable rows; what remains LLM-judgement is a narrower slice than the label implies. The refactor must keep the label honest for the residual LLM-judgement work, not pretend the whole step is scriptable.
- **`## Support Files` advertises scripts the body never invokes.** The text says "Use local support resources in this skill folder first," but the body uses inline `git` commands. Either change the body to invoke the scripts, or drop the advertisement.
- **`## Preserved Legacy Operations` forbids exactly what `scripts/clean-temp-done.ts` and `scripts/rename-temp-done.ts` implement.** The forbidden-behavior scripts are shipped with the skill that forbids them. Removing the scripts is the resolution.
- **The base skill references "the variant's `## Anchor Capture Format`".** The base SKILL.md has no variant section at load time — variants are separate files. The cross-reference assumes a load-time overlay that does not happen. Either move the reference out of the base or restructure so the base does the audit unconditionally and the variant only adds capture surfaces.
- **The variant references `## Locked Text Fragments`, `### Forbidden-term scan list` — that section is not in the variant's SKILL.md.** The forbidden-term list lives in the planning artifacts of an unmerged peer issue (`issues/P-draft-planning-grill-gate/planning/plan.md`); referencing it from a globally-installed skill creates a load-time dependency on per-repo issue state.
- **`## Output Standard` requires 14 enumerated items even on a clean FF.** The reporting contract is verbose-only with no happy-path compact form.
- **`## Automatic Actions` resolves a conflict with the framework's "confirm before shared-state actions" guidance, but the resolution lives ~80 lines below the first invocation surface.** The LLM has to defer judgement until it has read most of the file.
- **The seed's Pass 3 acceptance criterion #2 assumes the LLM can dereference a `_shared/tamdoma-framework-anchor.md` include at runtime.** The SKILL.md loading surface does not perform file-include preprocessing. The shared block must be baked into each variant at install time, or the LLM must be explicitly told to read the shared file (with the extra read cost). This tension must be resolved during implementation planning.
