# Data format map (slot B)

Independent map; do not read other slots' data-format files. Read only; write one file.

Question: issues/chart/ia-revamp/forks/data-format.md (operator words verbatim there).
Context: forks/read-scope.md "Taken" (F1-F13); leaf contracts in issues/open/ia-revamp/* and issues/open/serp-wireframing/* (brief.md, design.md); merged code in .claude/skills/arch-research-keywords/; partly built reader in /home/ivan/.akrogon/worktrees/framework/competition-read-skill (.claude/skills/arch-extract-competition-data/); business records pattern under .claude/skills/admin-add-business-records and existing check scripts. Test client: /home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators (.spec/).

Operator rules: technical parts (scripts, subroutines, skill structure, file formats) follow existing framework patterns and invent no new mechanisms. Never open any env file other than .env.example.

Map, with file:line evidence:
1. Inventory: every file the research/preparation phases write or will write per project (path, format, who writes, who reads), and where keyword groups, keywords, volume, required sections and prohibited sections live today or in the contracts. Note duplicates and disagreements between files.
2. Existing framework format patterns to reuse (YAML+frontmatter state files, records with check scripts, schemas in scripts, etc.) and which one fits.
3. Material forks the operator must decide (one file vs per-phase files, IDs/keys that join groups to pages to sections, where volume lives, how required/prohibited are stated and sourced, hand edits vs script recompute, versioning across projects), each with options, what each breaks or invites later, and your pick.
4. Pitfalls over the work's lifetime (migration of merged keyword output and saved Buffalo reads, leaves already built, hand edits overwritten by reruns).
5. Which leaf contracts change, and whether keyword-intent-geo should wait for this decision before it is built.

Short, coded (F1.. findings, O1.. options, R1.. risks). Write issues/chart/ia-revamp/slots/data-format-map-B.md, then: hc send t1xr "done B: data-format-map-B.md"
