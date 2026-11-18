# Leaf review, round: serp-wireframing handoff drafts, slot B

You are slot B. Review the six drafted leaves as their implementer would, once.

## Read

- Drafts: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2a6e2c2c-fbec-47a6-aedf-7cd9add6587e/scratchpad/serp-leaves/<leaf>/{brief.md,design.md,readiness.yaml,state.yaml} for leaves trust-facts-record, wireframe-evidence, wireframe-skill-revamp, wireframe-readers-move, seo-planning-narrow, serp-wireframe-e2e. The design's "Binding decisions, verbatim" part is a copy of the fork files; read it in the forks instead: /home/ivan/Work/infra/tamdoma/framework/issues/chart/serp-wireframing/forks/ (sections from Taken to the end), plus the Leaf architecture and Spine sections in each design.
- Upstream contracts these leaves consume: /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/<leaf>/brief.md for business-facts-records, competition-read-skill, ia-skill-revamp.
- The handoff rules: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md and /home/ivan/.claude/skills/chart-issues/assets/shapes.md section "Leaf files". Operator rule: every technical part fits existing framework patterns, no new mechanism.

Reading rule: read process text by named section, locate the section before reading it, batch independent reads in one call with bounded output, and read content you already hold at most once this session. Sections you have not read, content changed since you read it and content lost to compaction stay readable, and a full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Check

1. Each done-criterion can pass inside the leaf's ownership and its blocked-by; none names a test file, assertion or count.
2. Every cross-leaf promise has an owner whose brief or design accepts it; nothing a fork decided is missing from all leaves.
3. Each blocked-by is a real dependency, and each consumed output is named.
4. Grants and inputs cover every paid or outside call a criterion needs.
5. Second-fill items (forks "Second fill 2026-11-15") are reflected correctly.

## Return

Defects only: leaf, criterion or section, what fails, cited file and section, smallest repair. Write "no defects" if none.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/serp-wireframing/slots/leaf-review-B.md
