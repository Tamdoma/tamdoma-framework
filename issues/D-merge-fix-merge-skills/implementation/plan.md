# Implementation Brief — fix-merge-skills

## Inherited Intent Snapshot

**Requested change:** Encode the deterministic five-stage merge routine (NORMALIZE → AUDIT → CLASSIFIED MERGE → DETERMINISTIC FINALIZE → RESIDUE SWEEP) into the `merge-issue` / `tamdoma-merge-issue` global user-skills and their framework-native helpers.

**Execution outcome sought:** F1–F5 each resolve deterministically; merged residue never accumulates; shared registries are never blind-overwritten; the audit cannot be misinvoked; the in-repo merge tests and recipe coverage stay green.

**Why this implementation matters now:** The pending 03p merge and the rest of `pr-blueprint-phasing` will repeat the 02p potholes until this lands.

**Constraints and exclusions:** The four `SKILL.md` files stay byte-identical modulo line endings *per skill name across its two homes* (two pairs, not four-identical — see Implementation Scope); default-keep on any destructive cleanup; no change to build/seed/consult/implement/check flows; minimal diffs; no broad fallbacks.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Planning synthesis approved (`P-synth → I-draft`); both implementation consultant positions + rebuttals complete and synthesized (`I-draft → I-synth`); operator approval of this brief advances `I-synth → I-ready`.

## Implementation Scope

The approved planning `## Decision` is the fixed, decision-bearing scope; no fork is reopened. The implementation risk is **not in the logic** — the five-stage routine and the merged/pending predicate are well-specified — it is in two execution-grade facts that govern the whole build, both established by diffing the live surfaces this phase:

1. **The parity invariant is two pairs, not four-identical.** The two `merge-issue` copies (`~/.claude`, `~/.codex`) are byte-identical; the two `tamdoma-merge-issue` copies are byte-identical; but the base `merge-issue` and the `tamdoma-merge-issue` overlay differ (+62/−22 lines). So "four `SKILL.md` byte-identical modulo line endings" means *per skill name across its two homes*. The overlay is a **superset** of the base prose: base-content recipes (B1–B4) must land in **all four** copies (the overlay carries the base routine too), while overlay-only recipes (B5) land in the two `tamdoma-merge-issue` copies only. Parity is verified as two LF-normalized pairs.

2. **The in-repo test seam is decoupled from the global-skill coverage gate.** `test-merge-docs-scripts.ts` exercises the script pure-cores on inline synthetic strings and never touches `~/` or `issues/`, so all of Workstream A can be fully green before any external skill file is edited. `check-merge-recipe-coverage.ts` resolves `--skill ~/...` against the live home dir, and `package.json`'s `docs:check-merge-recipe-coverage` reads both the `~/.claude` and `~/.codex` `tamdoma-merge-issue` copies, so coverage is a **Workstream-B-completion gate**, not an A gate. Conflating them would block A on B.

Both facts make the load-bearing corollary explicit: because the coverage gate reads only the *tamdoma overlay* copies (both homes) and the new fixtures (A4) name base-content tokens, base-content recipes B1–B4 must be mirrored **into the tamdoma overlay copies** too — not just the base `merge-issue` copies. Conversely the base `merge-issue` copies have **no** live coverage gate, so their B1–B4 prose is verified only by the per-pair LF-normalized parity hash (C2); the mirror is a hard gate for `framework:verify`, not hygiene.

## Non-Goals

Per `planning/plan.md` Non-Goals: no change to seed/consult/implement/check skills or worktree provisioning; no rewrite of `SERIES.md` prose or authorship model (at most a bounded, key-matched state-cell + dangling-path edit on the merged leaf's row); no new abstraction where an existing framework primitive fits; no auto-commit of unattributable foreign work; the cross-skill lifecycle-anchor-map trim stays its own issue.

## Deliverables

1. Hardened `audit-reference-index-drift.ts` with a derived `--worktree <slug>` mode (`base = merge-base(main, worktree-<slug>)`, `head = worktree-<slug>`, `--repo = resolved worktree path`), exposing tested **pure** parsing/planning seams so the exact F2 failure boundary is no longer "shell-only and untested by design." Legacy 3-arg mode retained for `--self-test`.
2. A framework-native classifier `classify-merged-issue-roots.ts` emitting `{path, slug, verdict: merged | pending | unknown, signals}` per the locked predicate, with a pure decision core checking deliverable presence against the **HEAD tree**.
3. The merged-residue sweep + deterministic cleanup-commit contract encoded in the skills, replacing the dangling D5 reference.
4. File-class conflict policy (OWNED → theirs, SHARED-REGISTRY → row-union, SHARED-LOGIC → stop) with `-X theirs` banned.
5. Preflight NORMALIZE rule for a foreign-dirty primary checkout (hard stop with the exact non-interactive remedy command).
6. Updated recipe-coverage tokens, fixtures, regression tests; a reference-index row for the new script; verified per-pair parity; net-subtractive shrink of all four files.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Severity-ordered, each tied to the smallest safe mitigation:

1. **Mirror/parity drift (highest).** Executing the old B6 literally ("all four identical") overwrites the overlay's +62/−22 framework-specific lines and destroys the base/overlay split. Mitigation: the two-pair mirror rule (base-content → all four; overlay-only → two `tamdoma` copies) + per-pair LF-normalized hash (C2) + the pre-edit snapshot (C0).
2. **Predicate false-presence → wrongful delete.** Checking deliverables against the working tree instead of the HEAD tree lets a dirty/untracked `main` file mask an un-merged deliverable and flip PENDING → MERGED — the one path that deletes live work. Mitigation: `git cat-file -e HEAD:<path>` over paths from a tested `parseDeliverablePaths`; UNKNOWN defaults to keep+log, so any residual misread degrades to residue-with-a-log, never deletion.
3. **Audit failure boundary left untested.** The 02p F2 bug was in the CLI/gathering path (unsafe base ref + repo), not the pure drift core; testing only one pure plan helper leaves the actual failure seam unguarded. Mitigation: expose and test pure seams for worktree-list parsing, merge-base argument construction, and repo-root selection, so the new mode proves base/head/repo all derive from one slug; only raw `git` execution stays shell-only.
4. **Coverage-seam conflation.** Treating C1 (reads global `~/` skill) and A5 (inline strings) as one gate blocks Workstream A on B. Mitigation: land and green A on the in-repo seam first; C1 is explicitly a B-completion gate.
5. **Token-vs-D-cap confusion.** New behavior expressed as `D9+` silently fails coverage (`/^D[1-8]$/`); new tokens must live in `KNOWN_COVERAGE` and match the whole skill. Mitigation: no `D9+`; tests assert each new token.
6. **Out-of-repo blast radius.** Workstream B edits are not under this repo's git, so this issue's merge cannot roll them back. Mitigation: treat B as a reviewed manual change with the parity gate as the safety net and the C0 snapshot as the only "diff."

## Ordered Execution Structure

Execute **A → B → C**: Workstream A is in-repo, fully testable, and has no external blast radius; B mirrors prose into the four skill files; C verifies. The classifier (A2) must precede B4 (its caller) and B4 must ship in the same issue so the classifier is never callerless.

### Workstream A — framework-native (this repo)

- [x] **A1. Derived worktree audit mode.** Leave the pure core `auditReferenceIndexDriftFromInputs(...)` untouched in `audit-reference-index-drift.ts`. Add a `--worktree <slug>` branch to `parseArgs` and expose **pure, tested** seams: `buildWorktreeAuditPlan(slug)` → `{ headRef: 'worktree-<slug>', mergeBaseArgs: ['merge-base', 'main', 'worktree-<slug>'] }`; a pure `parseWorktreeList(porcelain)` that maps `git worktree list --porcelain` output to `{ slug → path }`; and pure repo-root selection from that map. A thin shell `resolveWorktreeAuditInputs(slug)` runs `git merge-base` / `git worktree list --porcelain` and reads `reference-index.md` from the resolved tree — only this raw execution stays shell-only, like the existing `gitDiffEntries`. Retain the 3-arg positional mode for `--self-test`. Cover the pure seams in `test-merge-docs-scripts.ts`.
- [x] **A2. Merged/pending classifier.** New `classify-merged-issue-roots.ts`, naming/layout mirroring the sibling `classify-merge-for-docs-review.ts` (pure core + thin git/fs shell + `--self-test`). Pure core `classifyIssueRoot(input)` over plain values (`branchPresent`, `branchIsAncestorOfHead`, `liveWorktreePresent`, `worktreeAheadCount`, `deliverablesPresentInHead`) encoding the locked predicate exactly (MERGED iff `(¬branchPresent ∨ branchIsAncestorOfHead) ∧ ¬(liveWorktreePresent ∧ worktreeAheadCount>0) ∧ deliverablesPresentInHead`; PENDING iff `(liveWorktreePresent ∧ worktreeAheadCount>0) ∨ ¬deliverablesPresentInHead`; else UNKNOWN), plus `classifyRootSeed(...)` for SERIES-parent vs MERGED-orphan. **Deliverable presence is tested against the HEAD tree (`git cat-file -e HEAD:<path>`), never the working tree.** A pure, tested `parseDeliverablePaths(planContent)` extracts declared repo paths; prose deliverables with no parseable path yield UNKNOWN (keep + report), never an inferred-from-name delete. Output stable JSON `{path, slug, verdict, signals}`; no text-only result on machine paths. Add the `reference-index.md` row in the same change.
- [x] **A3. Coverage tokens.** Add to `KNOWN_COVERAGE` (not `D9+`; the `/^D[1-8]$/` cap stays): `normalize:foreign-dirty-stop`, `merge:file-class`, `merge:ban-x-theirs`, `finalize:cleanup-commit`, `sweep:merged-residue`, `series:reconcile`. Each value is a `RegExp[]` (all must match) anchored on durable prose the skill will contain (e.g. `chore(<slug>): remove merged issue folder`, the literal `-X theirs` ban, the residue-sweep wording); non-`D` tokens test the whole skill content.
- [x] **A4. Fixtures.** Add `foreign-dirty-normalize.transcript.md`, `residue-sweep.transcript.md`, and `file-class-conflict.transcript.md` under `.claude/workflow/fixtures/tamdoma-merge-issue/`, following `clean-ff.transcript.md`'s `## Operator Actions` table shape (exact `action | covered_by` headers), `covered_by` cells naming the new tokens. No reference-index rows needed — the directory row already covers descendants.
- [x] **A5. Tests.** Extend `test-merge-docs-scripts.ts`: import the classifier core + `parseDeliverablePaths` + the A1 pure seams; assert merged/pending/unknown/series verdicts and the HEAD-vs-worktree distinction; assert worktree-list parse + merge-base arg construction + repo-root selection; add `checkMergeRecipeCoverageContent` cases for each new token with inline skill+fixture strings. **This seam is green before any external skill file is touched.**
- [x] **A6.** `bun run hooks:typecheck`, then `bun run hooks:verify`.

### Workstream B — global user-skills (×4 files, two pairs)

- [x] **B1. NORMALIZE foreign-dirty stop** with the exact non-interactive remedy command (Fork 6, resolved — no stash script). Base-content → all four copies.
- [x] **B2. File-class conflict table + literal `-X theirs` ban.** Base-content → all four copies.
- [x] **B3. Inline cleanup-commit ordering** (merge commit → optional `docs:` → `chore(<slug>): remove merged issue folder`, each its own commit, in order), replacing the dangling `merge-audit-remediation`/D5 reference. Base-content → all four copies.
- [x] **B4. Classifier-driven RESIDUE SWEEP** — delete only `MERGED` residue, log every `PENDING`/`UNKNOWN` kept. Base-content → all four copies. (Caller for A2; must ship in this issue.)
- [x] **B5. Overlay-only:** pin the audit call to the new `--worktree <slug>` mode; add `reference-index.md` + `SERIES.md` to SHARED-REGISTRY; add the bounded row-keyed `SERIES.md` reconcile (no-op + report on non-unique match). The two `tamdoma-merge-issue` copies only.
- [x] **B6. Mirror discipline (corrected):** base-content edits (B1–B4) → all four copies *including the two tamdoma overlay copies*; overlay-only edits (B5) → the two `tamdoma` copies. Verify each pair byte-identical modulo line endings; **do not** force all four identical.
- [x] **B7. Net-subtractive in the same edit:** delete the absorbed `## Merge Workflow` step 1–2 prose and the D1/D2/D4 edge-case prose folded into NORMALIZE, and drop any wholesale merge-time `reference-index.md` read.

### Workstream C — verification & parity

- [x] **C0. Pre-edit snapshot.** Capture `{byte count, SHA-256}` for each of the four `SKILL.md` files before any B edit. They are outside this repo's git, so this snapshot is the only "diff" available for the net-subtractive claim, and its hashes feed both C2 and C4. One snapshot, three uses.
- [x] **C1.** `check-merge-recipe-coverage.ts --fixture-dir <fixtures> --skill ~/.claude/skills/tamdoma-merge-issue/SKILL.md` (and the `~/.codex` mirror) passes — a B-completion gate.
- [x] **C2. Per-pair parity:** LF-normalize first, then hash once (the constraint is byte-identical *modulo line endings*, so normalize precedes hashing to avoid a spurious CRLF/LF reconcile pass). Assert `merge-issue` claude == codex and `tamdoma-merge-issue` claude == codex.
- [x] **C3.** Dry-run the routine against the 02p incident and the pending 03p merge; confirm each F1–F5 path is deterministic and `PENDING`/`UNKNOWN` roots are kept. (Evidence: `## Addendum Log`, 2026-05-29 repair entry.)
- [x] **C4. Net-subtractive gate:** each file's byte count strictly dropped vs the C0 snapshot **and** each file's SHA-256 changed; recipe coverage + `test-merge-docs-scripts.ts` stay green.

### Contingency slice (genuine-blocker only — not the recommended path)

If execution pressure forces a smaller first slice, ship **A1 + A2 + B3 + B4 + B2** — this gives the classifier a caller (B4), inlines the cleanup contract (B3), and bans the one true data-loss path (B2, the `-X theirs` add/add registry drop = F3), killing **F2/F3/F4**. This is strictly better-targeted than deferring the classifier's caller. But the approved planning `## Decision` locks deterministic handling for **all** of F1–F5, and this slice leaves F1 (foreign-dirty stop) and F5 (`SERIES.md` reconcile) as stops rather than full resolves. So it is a genuine-blocker contingency only; the recommended execution path is the full A→B→C build.

## Review Addendum

- Last review date: 2026-05-29
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: D-merge-fix-merge-skills
- Summary: Corrected re-check finds no remaining contract findings. The prior `framework:verify` failure was not reproducible in the settled state; the isolated failing test and the full gate now pass from the active worktree.

### Fix Checklist

- [x] No required fixes remain for this review pass.
  - [x] Confirmed `.claude/hooks/tests/test-pbn-resume-force-reset.ts` passes in isolation.
  - [x] Confirmed `bun run framework:verify` passes from the active worktree.
  - [x] Confirmed issue state advanced to `D-merge-fix-merge-skills` in both checkouts.

## Regression Checklist

- [x] `bun run hooks:typecheck` green.
- [x] `bun run hooks:verify` green (typecheck + selftest + parity + libraries + mojibake).
- [x] `bun .claude/hooks/tests/test-merge-docs-scripts.ts` green, including the new classifier, A1 pure-seam, and per-token cases.
- [x] `bun run docs:check-merge-recipe-coverage` green against both `tamdoma-merge-issue` homes (B-completion gate).
- [x] `bun run framework:verify` green end-to-end.
- [x] Per-pair LF-normalized parity holds: `merge-issue` claude == codex; `tamdoma-merge-issue` claude == codex.
- [x] All four `SKILL.md` byte counts dropped vs the C0 snapshot and all four SHA-256 hashes changed.
- [x] No regression to D1–D8 behavior, the failure rule (keep issue in `D-merge-...`, keep unmerged branch), the Automatic Actions (push, docs/index, broadcast), or the happy-path 6-line report.
- [x] No deletion of any `PENDING`/`UNKNOWN` issue root or the active series parent seed.

## Rollout Notes

Workstream B edits the four global `SKILL.md` files, which live outside this repo's version control and cannot be rolled back by this issue's merge. Treat B as a reviewed manual change: the C0 `{byte count, SHA-256}` snapshot is the only available "diff," the per-pair parity hash (C2) is the safety net, and the base `merge-issue` copies — which have no live coverage gate — are protected only by that parity hash, so `framework:verify` is not green until both `tamdoma` homes are mirrored.

## Done Means

A re-run of the 02p-style merge (and the pending 03p merge) completes end-to-end without an operator decision on F1–F5, leaves zero merged residue in `main`, never blind-overwrites a shared registry; the framework repo's merge tests + recipe coverage + reference-index drift audit are all green; and each of the four `SKILL.md` files is shorter than before the change.

## Framework Anchors

### Skills

- None framework-native. The merge surfaces under change are **global user-skills** (`~/.claude/skills/{merge-issue,tamdoma-merge-issue}`, `~/.codex/skills/...`), outside this repo and absent from the reference index.

### Documentation

- `.claude/docs/reference-index.md` — rows for `audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, `fixtures/tamdoma-merge-issue/`, `test-merge-docs-scripts.ts`, and `issue-series-structure.md`; the row the new classifier must add in its own change.
- `.claude/docs/validation.md` — the layered, declared-gate validation model (deterministic verification against declared outputs, never inference from working-tree shape) grounding the HEAD-tree deliverable check and the Fork 6 stop resolution.

### Workflow

- `.claude/workflow/scripts/audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`, `git-executor.ts` (live code; cited as evidence). `git-executor.ts` scopes staging to declared `deliverable_paths` and refuses commits on `main`/`master` — the evidence that no non-heuristic ownership signal exists for uncommitted `main` dirt (Fork 6).
- `.claude/workflow/fixtures/tamdoma-merge-issue/` (coverage fixtures).

### Principles

- None read this phase.

### Root Artifacts

- `issue-series-structure.md` — the series materialization contract relevant to the bounded `SERIES.md` reconcile (B5 / Fork 3).

## Doc/Code Tensions

- **"skill" is ambiguous.** Resolved: the merge surfaces under change are **global user-skills**; their helpers (`audit-reference-index-drift.ts`, the new `classify-merged-issue-roots.ts`) are **framework-native workflow scripts**. Only the latter are version-controlled here.
- **"phase" collision.** The five merge **stages** (NORMALIZE/AUDIT/MERGE/FINALIZE/SWEEP) are deliberately not called phases, to avoid collision with framework lifecycle prefixes and blueprint phase folders.
- **D5 dangling contract.** `tamdoma-merge-issue` edge case D5 references `merge-audit-remediation` for cleanup-commit ordering, but no such doc/skill exists on disk; B3 inlines the contract and deletes the reference.
- **`issue-series-structure.md` is indexed but absent in this checkout**, and describes an older flat-seed leaf model while the live series uses nested issue roots. Treat the live nested roots + `SERIES.md` as the concrete evidence for the bounded B5 reconcile; not in scope to fix here.
- **The global merge skills already ship a `scripts/` folder** (`resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`) but no test harness. Resolved (operator, 2026-05-29): operational glue may ship with the skill, but the merged/pending classifier — tested, data-loss-risky decision logic — stays framework-native under `.claude/workflow/scripts/`; the overlay calls it.

## Addendum Log

- 2026-05-29: Implementation scaffold seeded during issue creation. Awaiting planning synthesis approval before implementation consultant passes.
- 2026-05-29: Implementation synthesis pass. Evaluated both independent positions and both owned rebuttal addendums in `implementation/claude.md` and `implementation/codex.md` against the approved sibling `planning/plan.md` decision and the live host surfaces. Both consultants converged on script-first A→B→C ordering, the pure-core/CLI/`--self-test` classifier shape, the `{path,slug,verdict,signals}` JSON, deleting (not patching) D5, the net-subtractive byte gate, the base-self-contained/overlay-delegates split, the two-pair parity model, the HEAD-tree deliverable check + cheap-UNKNOWN, and the decoupled coverage gate. Four real forks resolved on evidence: (1) audit-mode test depth — merged toward Codex (expose tested pure seams for worktree-list parse / merge-base args / repo-root selection, not just one plan helper, because the F2 failure boundary was the gathering path); (2) contingency slice — merged (full F1–F5 build is the recommended path per the locked decision; Claude's A1+A2+B3+B4+B2 is the better-targeted blocker-only fallback because it keeps the classifier's caller and bans the real data-loss path F3); (3) parity-check sequencing — Claude (LF-normalize then hash); (4) snapshot contents — Codex (`{byte count, SHA-256}`, Claude conceded). Rewrote the scaffold into the ordered A→B→C execution contract with corrected two-pair mirror rule (base-content → all four including tamdoma overlay; overlay-only → two tamdoma copies), HEAD-tree predicate, decoupled gates, and `{count, SHA-256}` snapshot feeding C2/C4. No unresolved fork remains; issue advances `I-draft → I-synth`, awaiting operator approval to reach `I-ready`.
- 2026-05-29: Codex review pass (`GPT-5 Codex`) found the classifier shell path reads `issues/<root>/plan.md` instead of the canonical `issues/<root>/implementation/plan.md`, leaving real `D-merge-*` residue unable to reach a provably merged verdict; C3 also remains incomplete. Issue routed `C-ready -> C-fix`.
- 2026-05-29: Claude check-issue pass (`claude-opus-4-8`, operator "double check") independently corroborated the Codex finding — same classifier shell-path defect (`<root>/plan.md` vs canonical `<root>/implementation/plan.md`, confirmed against merged-folder removal commit `adcb7760`). Verified all gates green and two-pair parity intact; added the root-cause note (the classifier shell path resolution is untested — the risk #3 untested-seam gap) and a non-blocking `parseDeliverablePaths` slash-path authoring caveat to the active Review Addendum. No competing checklist created; the issue correctly remains `C-fix`. Both checkouts already in sync at one canonical `C-fix-fix-merge-skills` root (filesystem + staged index agree; the `R`/`RM` against HEAD is rename-vs-HEAD on the uncommitted branch, not a live duplicate), so no rename was applied.
- 2026-05-29: Claude implement-issue pass (`claude-opus-4-8`, operator "fix all findings one by one") repaired both Fix Checklist items. **Code fix:** added a pure `issuePlanCandidates(rootPath)` seam returning `[<root>/implementation/plan.md, <root>/implementation/agreement.md]` (the framework canonical-input model) plus a thin `resolveIssuePlanPath` picker; `gatherIssueRoot` now resolves the plan through it instead of the broken `<root>/plan.md`. `gatherRootSeed` correctly left untouched (it reads the flat seed file, not an implementation plan). The HEAD-tree presence check (`git cat-file -e HEAD:<path>`) and the UNKNOWN-defaults-to-keep guard are unchanged (risk #2 preserved). **Tests:** added one `test-merge-docs-scripts.ts` regression case + a `--self-test` assertion proving the canonical `implementation/plan.md` resolves first and the bare `<root>/plan.md` is no longer a candidate. **C3 dry-run evidence** (reconstructed each incident from the pre-removal parent commit and fed `implementation/plan.md` through the live `parseDeliverablePaths` + HEAD check + `classifyIssueRoot`): (F4) `D-merge-02p-pr-artifact-contracts` (`adcb7760^`) declares 3 slash-path deliverables (`.claude/workspaces/seo/data-led-pr-campaign/README.md` + two schemas), all present in `HEAD`, branch gone -> **FIXED verdict MERGED** (sweepable); the OLD `<root>/plan.md` path read nothing -> UNKNOWN, proving the defect and its fix. `D-merge-01p-pr-blueprint-manifest` (`7c0056a7^`) has **no `## Deliverables` heading** (deliverables expressed as `## Phase Contracts`/`## Acceptance Criteria`), so it parses 0 paths -> **FIXED verdict UNKNOWN (deliverables-unparseable), kept + logged** — the designed fail-safe (A2: no parseable path -> UNKNOWN, never an inferred delete), confirming the non-blocking slash-path/section caveat on real data. Live classifier run keeps the only live root, series parent `pr-blueprint-phasing`, as **PENDING** (series-parent, leaves-non-terminal). Deterministic-across-F1–F5: F1 foreign-dirty stop, F2 slug-derived audit inputs, F3 `-X theirs` ban + file-class table, F5 row-keyed `SERIES.md` reconcile are encoded in the (untouched this pass) Workstream-B skills and validated green by `docs:check-merge-recipe-coverage`; F4 is now functional per the dry-run above. **Gates:** typecheck clean, `test-merge-docs-scripts` 26/0, `docs:check-merge-recipe-coverage` exit 0, `hooks:verify` exit 0, `framework:verify` exit 0; the four external `SKILL.md` files untouched so two-pair parity holds. **QA reviewer:** PASS; Finding 1 (C3 unrecorded) resolved by this entry; Finding 2 (the `existsSync` selection glue is only indirectly tested) accepted as residual risk to keep the pure-string harness convention. Issue advanced `C-fix -> C-ready` in both checkouts; re-check is next.
- 2026-05-29: Codex check-issue pass (`GPT-5 Codex`) rechecked the repaired implementation from the active worktree. Confirmed the classifier now resolves canonical issue plans through `issuePlanCandidates(rootPath)` and `resolveIssuePlanPath`, confirmed the live classifier keeps the active series parent seed as `pending`, and re-ran the focused merge gates successfully (`classify-merged-issue-roots --self-test`, `audit-reference-index-drift --self-test`, `check-merge-recipe-coverage --self-test`, `test-merge-docs-scripts` 26/0, `docs:check-merge-recipe-coverage` 7/7, `hooks:typecheck`, `hooks:verify`, and `diff --check`). However, the plan's full `framework:verify` gate fails in this worktree, and the isolated failing test is `.claude/hooks/tests/test-pbn-resume-force-reset.ts` with `first simultaneous reset should use event index 1`. Issue routed `C-ready -> C-fix` in both checkouts.
- 2026-05-29: Codex corrected re-check pass (`GPT-5 Codex`) reran the contested verification after the parallel checker race settled. `.claude/hooks/tests/test-pbn-resume-force-reset.ts` passes in isolation and `bun run framework:verify` passes end-to-end from the active worktree. The prior failure is recorded as non-reproducible transient verification interference, not an implementation finding. Issue advanced `C-fix -> D-merge` in both checkouts.
- 2026-05-29: Claude check-issue re-review pass (`claude-opus-4-8`) independently corroborates the merge-ready verdict. Verified the repair closes both prior findings: the classifier resolves the canonical `<root>/implementation/plan.md` via the pure `issuePlanCandidates` seam + `resolveIssuePlanPath` (broken `<root>/plan.md` gone; HEAD-tree `git cat-file -e` check + UNKNOWN-keep guard + untouched `gatherRootSeed` all preserved). Reconstructed the 02p incident from `adcb7760^`: plan at the nested `<root>/implementation/plan.md`, 3 slash-path deliverables all present in `HEAD` -> fixed classifier reaches MERGED where the old path read 0 paths -> UNKNOWN; `walkDMergeRoots` reaches the nested series root, so F4 is functional on the real residue shape. All gates green on repeated runs: `hooks:typecheck` clean, `test-merge-docs-scripts` 26/0, classifier `--self-test` ok, `docs:check-merge-recipe-coverage` exit 0, full `framework:verify` exit 0 x2. Isolated the contested failure mechanism: `test-pbn-resume-force-reset.ts` is in the chain via `hooks:selftest` and is green 4/4 here (isolation x2 + full chain x2); the `first simultaneous reset should use event index 1` failure is a stateful PBN force-reset test colliding on `.spec/` event-index files when two agents run `framework:verify` against one worktree at once - issue-unrelated transient, matching Codex's corrected re-check. Operator authorized advancing. End state confirmed: one canonical `D-merge-fix-merge-skills` root in both checkouts (filesystem + staged index agree). Carried non-blocking residual risk: `resolveIssuePlanPath`'s `existsSync` glue is only indirectly tested (substantive decision in the pure-tested seam; real path exercised by the C3 reconstruction).
