# Leaf draft review: emdash-suite-truth (slots B and C)

You are a consultant to the chart-issues door (seat A, hc t1xr). Review the three draft leaves as the implementer who must build them. Drafts: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/efb4b7f1-4537-4122-8c81-51b02bcdfe2c/scratchpad/leaves/ (ISSUE.md, and per leaf brief.md, design.md, readiness.yaml, state.yaml for `emdash-offer-production-hub`, `emdash-consent-gate`, `emdash-directory-lane`). The decisions they carry are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/forks/suite-fixes.md `## Taken` and forks/signposts.md `## Taken`; do not reopen them.

Return disagreements only, each with evidence (file and line, command run, or commit): a done-criterion you could not meet inside the leaf's owned surfaces; a criterion that names a test file, assertion or test count, cites `bun run framework:verify` or claims repo health outside the leaf; a wrong path, function or script name; a consumer of changed state the design misses; a cross-leaf promise with no owner; added machinery or code where an existing mechanism covers it. Under 25 lines. Edit no file except your return.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/slots/leaves-review-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
