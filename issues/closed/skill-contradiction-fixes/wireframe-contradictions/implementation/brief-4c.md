# Brief 4c (unit U4c): fix rows R6, R9, R11 in ia-deliverable.md, compute-template-batches.md, quickref.md

## 1. Goal

Apply the adjudicated winning sides for rows R6, R9, R11 — one commit per row. Source of truth: `second-agent-result.md`.

## 2. Numbered acceptance criteria

1. `subroutines/extraction/ia-deliverable.md` no longer carries the stale 5-row local-only mapping table; it points to `kit/contracts.md` (the authoritative mapping per `kit/process-wireframing.md`'s designation).
2. `subroutines/prep/compute-template-batches.md` gate accepts `domain_only`: reads "`complete`, `degraded`, or `domain_only` (not absent)".
3. `kit/quickref.md` no longer claims libraries load only on deeper reference; it describes `context_loading` injection (full target plus definition, patterns, merge, targeted subroutine targets).
4. Three commits: `fix(wireframe-row-R6):`, `k4-policy(wireframe-row-R9):`, `k4-policy(wireframe-row-R11):`.
5. `grep -n "or \`degraded\` (not absent)" .claude/skills/arch-create-wireframe/` returns nothing; no other file changes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/second-agent-result.md`
- `.claude/skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md` (~lines 106-130)
- `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` (~line 44)
- `.claude/skills/arch-create-wireframe/kit/quickref.md` (line 12)
- `.claude/skills/arch-create-wireframe/kit/contracts.md` (mapping tables) and `subroutines/research/page-section-intelligence.md` (`research_status` enum) — read-only

## 4. Change list and needed interfaces

Owned paths: the three files above. Prerequisite: U3 (landed).

- R6: replace the "Map template types to wireframe files" 5-row table (ia-deliverable.md, inside `### Identify Wireframes Needed`) with a sentence pointing at the authority, e.g. `Map template types to wireframe files using the authoritative scope tables in \`kit/contracts.md\` (Template-to-Wireframe Mapping).` Keep any surrounding non-table lines (the example table above it at :82-85 and the PLB/SAB notes at :128-129) untouched.
- R9 (k4-policy): `Research status is \`complete\` or \`degraded\` (not absent)` → `Research status is \`complete\`, \`degraded\`, or \`domain_only\` (not absent)`.
- R11 (k4-policy): `Default-loaded context. Load \`libraries/*\` files only when deeper reference is needed.` → a sentence matching `context_loading`: e.g. `Default-loaded context. The three libraries are injected automatically for the definition, patterns, wireframe-merge and targeted subroutines (and the \`full\` target); no manual loading needed.`

## 5. Do-not, reasons and exceptions

- Do not touch files other than the three owned. Sibling workers own SKILL.md, section-referencing.md, kit/process-wireframing.md. Exception: none.
- Do not "fix" the stale fact by retyping the contracts.md tables. Reason: the adjudicated winner is a pointer, not a copy — duplicating creates a new drift surface. Exception: none.
- Do not read `.env`/`.env.*`. Exception: none.
- Disk text differing from quotes → mismatch return. Exception: revised brief.

## 6. Ordered steps

1. R6 edit; commit `fix(wireframe-row-R6): ia-deliverable mapping points at contracts.md authority`.
2. R9 edit; commit `k4-policy(wireframe-row-R9): batch gate accepts domain_only research status`.
3. R11 edit; commit `k4-policy(wireframe-row-R11): quickref matches context_loading injection`.
4. Verify greps; run section-7 command.

Advisory size: 3 files, 3 commits, under 20 turns.

## 7. Commands

```text
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Run once after your commits; `bun install` first if modules are missing.

## 8. Done-when, evidence and report

Three commits, greps pasted, command exit 0, commit IDs returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
