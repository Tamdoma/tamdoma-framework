# Promotion layout, blind notes B

Read 2026-10-12 at main HEAD `1b8d3a4373f3a6b898d1634b330a83ac5465a056`. No A notes, merged notes, or current fork Findings read. No outside calls or implementation edits.

References below: `S` = `.claude/skills/test-audit-backlink-portfolio/`, `BP` = `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`. All source paths are relative to `/home/ivan/Work/infra/tamdoma/framework`. `R` means the identity-validated manifest directory, `seo/[site_slug]/backlink-pulls/[run_id]/`.

## Q1. Writer layout or promotion mapping

### 1. Pick, reason and cost

Map the existing canonical source paths to the flat nine-file destination. Copy each source to its destination basename, leaving the run folder intact. The destination remains `.spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/`.

Promotion is the boundary between retained run evidence and the curated prior-state pack. Fixing its reads removes the mismatch without relocating evidence used by analysis and disavow. Cost: promotion must declare exact source-to-destination pairs, and the blueprint's Analysis -> Review handoff must name those source paths. These declarations must pair with writer outputs under the shared-contracts lock, not become a separate registry.

### 2. Rejected options

- Move all nine writers to the run root. This changes three established evidence locations and their readers without changing what later audits need. `analysis/competitor-benchmark.json`, raw CSVs, and framework bookkeeping still require a mixed run folder, so flattening does not remove the inventory problem.
- Copy three aliases into the run root before promotion. That adds duplicate sources which can disagree. Read their canonical paths directly.
- Promote the entire run folder, or accept any file found under it. That leaks disavow and framework state into a deliberately curated pack.

### 3. Evidence

Tier: **better-than-training**, repository code and contracts, read 2026-10-12. Intake #226/#227 reports match the inspected declarations. Current nine-file inventory:

| Destination basename | Current source relative to R | Writer and evidence |
|---|---|---|
| `report-team.md` | `report-team.md` | `S/subroutines/report/render-team-report.md:47`, procedure `:112` |
| `report-client.md` | `report-client.md` | `S/subroutines/report/render-client-report.md:48`, procedure `:108` |
| `findings.json` | `findings.json` | `S/subroutines/analysis/findings-consolidate.md:52`, procedure `:105` |
| `classification.csv` | No declared disk writer | `S/subroutines/analysis/anchor-classification.md:13` declares no outputs_written. Pull-handoff owns the missing writer. |
| `cluster.csv` | No declared disk writer | `S/subroutines/analysis/anchor-cluster-keywords.md:16` declares no outputs_written. Pull-handoff owns the missing writer and required cluster signature. |
| `competitor-benchmark.csv` | `competitor-benchmark.csv` | `S/subroutines/analysis/competitor-benchmark.md:22`, persistence `:121` |
| `diff.json` | `analysis/diff.json` | `S/subroutines/analysis/diff-vs-prior-run.md:25`, caller write `:60` |
| `link-grades.json` | `analysis/link-grades.json` intended run-relative | `S/subroutines/analysis/ahrefs-spam-signals.md:18`, write `:189`. Its declaration currently lacks the full bound run prefix. Make that prefix explicit without relocating the file. |
| `toxic-links-summary.json` | `raw/toxic-links-summary.json` | `S/subroutines/analysis/toxicity-tiering.md:25`, write `:130` |

`S/subroutines/finalize/promote-deliverable.md:72-85` reads a nonexistent manifest run_root, requires every basename at that root, stages copies, snapshots the old target, flips, verifies presence and exclusions, then checks unknown top-level source artifacts. Failures after target changes require rollback. `BP:187` repeats the inaccurate flat-source assertion. Promotion is currently an inline procedure executed by `S/subroutines/phases/whole-skill-review.md:42`, not the smoke helper's implementation.

Disavow ownership is unchanged: `S/subroutines/analysis/disavow-tail-build.md:31-37` writes `R/disavow.txt`, `R/disavow-tld-aggressive.txt`, `R/disavow-cumulative.txt` and manifest metadata. Toxicity writes `R/raw/toxic-links.csv`. `disavow_justification.notes` is a field in `manifest.json`, not another file (`S/subroutines/prep/justification-gate.md:51`). None belongs in the promoted pack.

Later consumers use two separate stores. Future audit diffs resolve the flat shared pack exclusively (`S/subroutines/analysis/diff-vs-prior-run.md:52`, `S/docs/diff-resolution.md:9`). The fixture diff reader checks five prior files, including the classification/cluster CSVs and diff, and computes toxic-tail changes from findings (`S/scripts/verify-diff-fixture.py:12-13,161-195`). That fixture does not prove every nine-file reader contract. Current toxic evidence is explicitly pinned to `raw/toxic-links-summary.json` (`diff-vs-prior-run.md:58,74`). Future cumulative disavow instead reads prior run folders, never shared deliverables (`disavow-tail-build.md:199-220`). Preserve both stores.

Framework bookkeeping is also legitimate source-folder content. `.claude/skills/_shared/scripts/unit-outcomes.ts:17-62` defines persisted per-unit dispositions, revisions, attempts and evidence. `:531-545` derives the store directory from the handoff manifest and opens `unit-outcomes.json.lock` for flock. `:556-558` closes the descriptor without deleting that file. The shared completer invokes evaluation (`.claude/hooks/posttool/skill-completion.ts:212-216`). Phase-outcomes owns these semantics. Promotion should neither relocate nor delete them, and must explicitly exclude both names from source inventory and destination content.

### 4. Pitfalls and what removes them

- **P1: Valid runs still fail inventory checks.** Recognize `analysis/` and `raw/` as non-promoted subtrees, the existing excluded root files, and the two framework bookkeeping names. Retain refusal of unexpected top-level artifacts. Check the source inventory and all required mapped sources before touching the destination, matching systemic-structure Taken 4a.
- **P2: A mapping appears green without real writers.** Resolve classification/cluster ownership through pull-handoff. Proof must use upstream-produced outputs without manually adding missing files or root aliases. `S/scripts/smoke-promotion.ts:314-328` invents run_root, both missing CSVs and the flattened artifacts. It cannot establish this fix. Include bookkeeping coexistence, missing mapped source refusal, unchanged source bytes, rollback, and a second audit consuming the promoted first pack.
- **P3: Layout repair becomes shared lifecycle repair.** This skill copies nine files into its own destination. Phase-lifecycle's promotion-without-git owns framework root renames, forwarding markers and completion recheck. Keep the two ownership boundaries.

### 5. Additional question

Who owns bringing the prior-pack reader declarations into agreement with the nine-file pack? Its prose leaves required prior artifacts unspecified, while the fixture requires five. Settle the actual reads through the existing shared schema work and prove the second-run consumer. Do not infer nine required reads from nine promoted outputs.

## Q2. Manifest directory or stored run_root

### 1. Pick, reason and cost

Derive `R = dirname(manifest_path)` after the existing run-identity boundary verifies its path against recorded site_slug/run_id. Do not add run_root to the manifest. The merged work already makes identity-bound paths the authority. Q2 is now a reader correction rather than a choice of a second independently bound root. Cost: change promote-deliverable's input description and step 1, and align the run-directory wording in affected phase contracts.

### 2. Rejected option

Persist a derived run_root. Even when initially correct, it duplicates a value already determined by manifest location and can become stale when the workspace moves. It adds a writer and consistency obligation without supplying missing identity information. A separately chosen root is already foreclosed by run-identity-binding Taken 1a.

### 3. Evidence

Tier: **better-than-training**, repository code, read 2026-10-12. `S/scripts/init-run-manifest.ts:75-98` records site_slug and run_id but no run_root. `:135-137` constructs the run directory and manifest path from bound identity. `S/scripts/resolve-run-identity.ts:148-162` checks that the manifest lives at `seo/<recorded slug>/backlink-pulls/<recorded run id>/manifest.json`. Its output is identity only. `BP:169,194` requires this resolver before later dispatches. The existing Ahrefs runner already uses `dirname(manifestPath)` (`S/scripts/run-ahrefs.ts:211-213`). The merged work has not supplied the field still demanded by promotion.

### 4. Pitfalls and what removes them

- **P4: dirname accepts the wrong run.** Reuse the existing identity validation before promotion writes. Prove path/record mismatch refuses with the target unchanged, alongside a normal initialized manifest with no run_root. No local slug normalization or alternate root selection.
- **P5: Retry changes identity or overwrites paid evidence.** Preserve explicit resume and the initialized manifest unchanged. This fork needs no new identity minting, migration, or overwrite behavior.

### 5. Additional question

How should automatic prior-disavow discovery recognize and order the new run IDs? `S/scripts/resolve-run-identity.ts:109-112` now mints timestamp-shaped names with a random suffix. `disavow-tail-build.md:213-217` still says to parse folder names as ISO-8601, ignore unparseable names and refuse timestamp ties. That contract does not define parsing the new format. A read-only Bun Date.parse check returned NaN for both the old hyphenated sample and the new suffixed sample. This measures the standard parser only, not the inline worker's behavior. Carry the compatibility gap to its disavow owner and prove a later audit finds an actual prior run without changing identity generation here.
