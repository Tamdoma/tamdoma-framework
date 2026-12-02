# Brief: satellite-truth leaf review

You are a consultant on chart satellite-truth in /home/ivan/Work/infra/tamdoma/framework. A drafted three leaf contracts from the fork's picks. Review them before they are written to issues/open.

## Read

- Decisions: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/forks/satellite-truth.md, sections `## Taken` and `## Findings`.
- Drafts (each folder holds brief.md, design.md, readiness.yaml; each issue folder holds ISSUE.md):
  - /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/8f8052f2-79d2-4b9b-a3c4-3777d79f90f7/scratchpad/leaves/provider-site-links/provider-site-citations/
  - /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/8f8052f2-79d2-4b9b-a3c4-3777d79f90f7/scratchpad/leaves/audit-ttl-default/audit-ttl-reader/
  - /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/8f8052f2-79d2-4b9b-a3c4-3777d79f90f7/scratchpad/leaves/armed-fetch-trap/trap-armed-evidence/
- Standing design: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md
- Code under /home/ivan/Work/infra/tamdoma/framework/.claude as needed to confirm a point.

## Task

For each leaf, report only concrete problems: a done-criterion that cannot be proven as written or that a wrong implementation could pass, a brief or design line that contradicts `## Taken`, a missing consumer of changed state, a surface named wrongly, or a guess left to the implementer that the fork already settled. For each give the leaf, the line, the evidence (tier, source, date) and the smallest change. Do not re-argue picks. If a leaf has no problem, say so in one line.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/slots/leaf-review-<your slot letter>.md (B writes leaf-review-B.md, C writes leaf-review-C.md). Then run:

hc send t1xr "done <your slot letter>: <absolute return path>"
