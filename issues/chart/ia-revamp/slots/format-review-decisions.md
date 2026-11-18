# Door A decisions on format reviews B, C, D (slots/format-review-{B,C,D}.md)

Apply to scratchpad leaf-drafts-format/. Tag changed lines with the agreeing slots. Held disagreements go into each affected design.

H1 Pin writer: `plan-keywords.ts` persists an accepted pin to keywords/overrides.yaml when it consumes `--head-terms`, before writing plan.yaml (overrides first, then plan; a rerun converges); merge-office.ts stays a pure splice. The operator decision is recorded once, before grouping and build. (A,C) Held: D (merge-office --head-terms), B (merge-office with a failure contract).
H2 Every check runs before either write; exit 1 leaves both files unchanged where both checks fail before writing (B,D).
H3 An unknown key in groups.yaml reports as GROUPS_INVALID inside checkGroups, so the existing repair step handles it (D Z2).
H4 Each skill's own error callback (object already takes it, KR:69) names its step; no cross-skill file table in the keyword library (D Z9).
H5 Open variant covers every level of ANSWER_SHAPE (outer answer, tasks[].data, rows) and the competition RAW_SHAPE, switched in the same change as strict keys (C D3, D J4).
H6 Pins test: a full multi-office run with pins in two offices plus a targeted change in one; both pins survive (B6).
H7 Competition: planning keeps `isSaved` per read id; report.yaml serves IA and evidence (D Z3). report.yaml gets a declared shape and parser with `built`, used by IA and evidence readers, so criterion 10's refusal has code to run (C D4, D Z4).
H8 Saved read office: from the current plan entry with that read id; a read with no plan entry has unknown office and the pause treats it as an office boundary, never guessing from place. Missing titles: IA reports the read as "no titles" and makes no suggestion from it. (A,B,C) Held: D (same office).
H9 The competition branch is frozen between keyword-intent-geo's merge and the K20 rebase; K20 is the next step after that merge; after the rebase run the strict unknown-key, old saved-read and raw-browser-extra-key cases (B7, C P4).
H10 Page plan: drop `serp`; readers take the query from the read (`reads` list). Keyword page identity becomes a list `pages` (a merged route has two). `services` values equal phrases `service` values (file name without .md), and a criterion checks equality, not only shape. (A,B,C,D: Z5, C D1, C D2)
H11 Brief file name: state the existing rule forming `route-key` from `route` (find it in the wireframe contracts; if none exists, use the IA route with slashes as the folder path) (D Z6).
H12 An operator `prohibited_sections` entry backs a lock drop in the finalize gate (D Z7).
H13 Override key checks: stem keys at the prep gate against IA templates/stems; section ids against the pattern-library section id vocabulary (contracts.md kebab ids), checked when prep/finalize reads overrides, before any change applies; a new halt code is added to the closed halt type; verify-section-traceability stays the backstop for brief-internal references. A required section absent from the evidence is added with source operator and facts-only content. (A,B,C,D: Z8, J2, B2, B3, C P2)
H14 Override shape: `required_sections`, `prohibited_sections`, `required_topics` keyed by stem then section_id; `prohibited_topics` keyed by stem (page-level output per FS1). State this clarifies FS2's "stem then section_id" (B5).
