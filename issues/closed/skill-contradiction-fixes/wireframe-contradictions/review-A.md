# Review A: wireframe-contradictions

Base `e612d10ee07104ad28aa51abe8a1a6520b4dad76`, head `b50979ee3` (8 fix commits). Reviewed diff `git diff e612d10ee..HEAD` — 6 files, all inside `.claude/skills/arch-create-wireframe/`, prose-only (no test, fixture or code file touched; no `Test-Change:` trailer owed).

## Verification evidence

- `git diff --name-only e612d10ee..HEAD` → only the six skill files; criterion-3 scope hold confirmed.
- Losing-side greps at head (run by me): `Invoke during Step 6`, `Final Step: Write`, `Step 2: Detect Scope`, `or \`degraded\` (not absent)`, `Section Selection Decisions` in the notes format, `` `prep`, `batch` `` — zero matches. Surviving `Cross-Template Consistency Check` (wireframe-merge.md:53) is a merge step name, not the renamed notes header — coexistence verified.
- `context_loading` targets confirm R11's fix: `definition/section-skeleton`, `patterns/section-referencing`, `finalize/wireframe-merge`, `targeted/apply-change` + `full` bind the three libraries — matches the new quickref sentence.
- `research_status` enum `complete|degraded|domain_only` confirmed at page-section-intelligence.md:297; gate line now accepts all three.
- ia-deliverable.md:106 now points at contracts.md; no residual mapping table under the skill (`grep "Wireframe File"` clean).
- Checks at head (reported by A, spot-trusted against clean diff): parity 17/17, contracts ok, selftest 2196/0, section-traceability all fixtures; base results identical — leaf made nothing worse.

## Findings

- **F1 (Nit):** SKILL.md subroutine table still says `extraction/ia-deliverable` invokes "during Step 2" and `research/page-section-intelligence` "during Step 2.5 ... after IA extraction (Step 2) and before section definition (Step 4)". These numbers resolve correctly against the kit plane (kit owns Steps 2–9, where Step 2 = Read IA Deliverable, Step 4 = Define Section Lists), so they are consistent post-R1, not defects. Deferred: an explicit "step numbers below name kit/process-wireframing.md steps" line would remove the ambiguity; promote to Fix only if a reader misroutes on it.
- **F2 (Nit):** R3/R20 deferred as seeds even though a losing side lives inside the skill (SKILL.md `parallel_notes`). Criterion 3's seed rule blocks the out-of-skill side of the fix, and keeping the stale in-skill claim is a known cost recorded in the report's Seeds section. Promotion path: the leaf that owns `arch-template-build-batch/` should fix both sides.
- **F3 (Nit):** `### Identify Wireframes Needed` now appears in both ia-deliverable.md:106 (pointer) and process-wireframing.md:79 (Step 3), same-name sections describing the same activity in two planes — residual look-alike risk, not a live contradiction since the table is gone.

## AREA.md / docs check

No AREA.md in the diff; `docs/reference-index.md` and `.claude/skills/AREA.md` make no claim these rows contradict — no documented behavior changed beyond the six fixed lines, and the checklist's "no doc affected" statement holds.

## Verdict

ready
