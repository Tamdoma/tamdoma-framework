# Leaf review brief (slots B and C)

The operator approved the handoff of three leaves (issue `lean-scoreboard`). Review each draft as the implementer who must build it. Drafts (one final version per leaf):

- /tmp/claude-1000/s/100808698628/scratchpad/handoff/lean-scoreboard/ISSUE.md
- /tmp/claude-1000/s/100808698628/scratchpad/handoff/lean-scoreboard/<leaf>/{brief.md, design.md, readiness.yaml, state.yaml} for block-ledger-codes, stop-census, step-bench

Return only disagreements, each with evidence (path, command output) and the smallest fix: a done-criterion you cannot fulfil inside the leaf's ownership and dependencies; a criterion that names a test file, assertion, test count or a session count, or rests on a count standing in for a model's choice without the operator's words; a binding decision missing or wrongly excluded; a wrong fact about the code (paths, functions, flags, fields); a missing `Open for the plan:` where existing code's preconditions change; a cross-leaf promise with no owner; a wrong `blocked-by`. Do not restyle wording. "none" if none.

The forks behind the drafts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/forks/{bench,false-stop,readers}.md (sections `## Taken` and the class table).

Reading rule: read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Read-only; change no file except your return; no paid calls.

Return: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/slots/leaf-review-<your slot letter>.md
Then run: hc send t4vv "done <your slot letter>: <return path>"
