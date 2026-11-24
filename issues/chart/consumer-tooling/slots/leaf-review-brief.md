# Leaf review: consumer-tooling

You are a consultant slot (B or C; letter in the prompt). You never write outside your return file.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

Draft leaf tree (not yet written to issues/open): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/57411343-1dbf-4ddb-8c65-36d9d2acf22d/scratchpad/consumer-tooling
(EPIC.md, two ISSUE.md, three leaves list-crawl, wrangler-self-install, no-auto-install, each with brief.md, design.md, readiness.yaml, state.yaml).

Read the briefs and leaf architecture as the implementer would, against the code at HEAD. Report only concrete defects:
1. a done-criterion that cannot be met within the leaf's owned surfaces, or that names a test count or claims repo health outside the leaf;
2. a binding decision (forks' `## Taken`, already in each design) with no home in a brief or no explicit exclusion;
3. a claim about the code that is wrong (path, function, behaviour);
4. a cross-leaf conflict (the two tool-installs leaves are meant to be independent: check whether one breaks the other's proof, e.g. root `bunfig.toml` auto=disable vs. `project-wrangler.fixtures.ts`);
5. a key part of a criterion with no proof record in readiness.yaml.

Each defect: evidence (path and section, or your own probe in a scratch folder) and the smallest fix. Write "none" for a leaf with no defect.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/leaf-review-X.md, then run: `hc send t1xr "done X: /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/leaf-review-X.md"`.
