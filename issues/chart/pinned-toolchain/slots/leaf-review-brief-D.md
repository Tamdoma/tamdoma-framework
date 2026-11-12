# Leaf review, chart pinned-toolchain, slot D

You are slot D, consultant to the chart door (slot A, hc t3k). The forks are taken (forks/bun-install.md and forks/pages-wrangler.md, section Taken) and A approved the split. Review A's draft leaf contracts as the implementer who must build and prove them:

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1bac839f-9e5f-4054-9b98-e1fad6dbb5a4/scratchpad/draft/pinned-toolchain/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1bac839f-9e5f-4054-9b98-e1fad6dbb5a4/scratchpad/draft/pinned-toolchain/updater-install/{brief.md,design.md,readiness.yaml,state.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1bac839f-9e5f-4054-9b98-e1fad6dbb5a4/scratchpad/draft/pinned-toolchain/drop-bun-pin/{brief.md,design.md,readiness.yaml,state.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1bac839f-9e5f-4054-9b98-e1fad6dbb5a4/scratchpad/draft/pinned-toolchain/project-wrangler/{brief.md,design.md,readiness.yaml,state.yaml}

Return only disagreements, each with evidence (tier, source path or command, date). Check: each done-criterion is an observable result the leaf can reach inside its owned surfaces and blocked-by; it names no test file, assertion or test count; every binding decision from Taken has a home or an explicit exclusion; every pre-existing key part rests on a recorded proof (readiness.yaml proofs), not on its limits; nothing needs machinery absent at HEAD 07d7438ba6 (proof H1 says transition-single.fixtures.ts with publishRelease already updates a consumer from a live-tree release with a real npm install); each "Open for the plan" item is a real plan question and not a hidden fork. Do not reopen Taken picks. Under 25 lines, or "none".

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/leaf-review-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/leaf-review-D.md"
