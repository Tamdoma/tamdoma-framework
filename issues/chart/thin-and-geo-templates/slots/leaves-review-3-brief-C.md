# Leaf review 3 and final-shape check, slot C

You review two leaf drafts as the implementer who will build them, and check one batch of corrections. Framework repo: /home/ivan/Work/infra/tamdoma/framework, main at bc8ea67550. Inspect the live code yourself.

## Read

- Drafts (one issue, two leaves): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b90d1075-1be8-4bca-a74c-e380c6b4b437/scratchpad/framing-plus-items/ISSUE.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b90d1075-1be8-4bca-a74c-e380c6b4b437/scratchpad/framing-plus-items/canonical-list-binding/{brief.md,design.md,readiness.yaml}, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b90d1075-1be8-4bca-a74c-e380c6b4b437/scratchpad/framing-plus-items/composition-contract-by-prop/{brief.md,design.md,readiness.yaml}
- The fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/forks/framing-plus-items.md (`## Taken`, Correction 3 is the batch to check, and `## Charting proofs`)
- Lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/forks/seed-818.md `## Taken` ("Fix this in the framework, not only on this site.")
- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/forks/signposts.md `## Taken` (removing over adding, deterministic proofs)
- Process sections, read by name with bounded output: /home/ivan/.claude/skills/chart-issues/assets/shapes.md `## Leaf files` and `## Preflight and validation`; /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (whole file is short).

Reading rule: read process text by named section; locate the section before reading it; batch independent reads in one call with output bounded to those sections; read content you already hold at most once this session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Never read by line range.

## Task

1. Final-shape check of Correction 3: for each bullet, say agree, or disagree with evidence (path, function, observed output).
2. Leaf review: for each leaf, can each done-criterion be met within the leaf's ownership on main as it is now? Name each criterion that cannot, each missing caller or surface, each pre-existing key part with no proof, each cross-leaf promise with no owner, and each shapes.md audit refusal (test file or count in a criterion, guessed numbers, model-choice proxies). Return disagreements only, each with evidence and the smallest fix. No praise, no restatement.

## Return

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/leaves-review-3-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/leaves-review-3-C.md"
