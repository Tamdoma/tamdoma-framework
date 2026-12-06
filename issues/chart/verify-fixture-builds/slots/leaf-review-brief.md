# Brief: leaf review as implementer (slots B, C, D)

Read the draft leaves as the seat that will implement them:
- /tmp/claude-1000/-home-ivan-Work-infra-akrogon/4dace0c5-aa4d-487d-918e-f0f17e4c4469/scratchpad/drafts/verify-input-cache/ISSUE.md and /tmp/claude-1000/-home-ivan-Work-infra-akrogon/4dace0c5-aa4d-487d-918e-f0f17e4c4469/scratchpad/drafts/verify-input-cache/verify-lane-ledger/{brief.md,design.md,readiness.yaml,state.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-akrogon/4dace0c5-aa4d-487d-918e-f0f17e4c4469/scratchpad/drafts/verify-fixture-builds/ISSUE.md and /tmp/claude-1000/-home-ivan-Work-infra-akrogon/4dace0c5-aa4d-487d-918e-f0f17e4c4469/scratchpad/drafts/verify-fixture-builds/emdash-shared-setup/{brief.md,design.md,readiness.yaml,state.yaml}

Return disagreements only, each with evidence (path or command) and the fix:
- a done-criterion you could not meet inside the leaf's ownership and dependencies, or that names a test file, assertion or test count, or cites a merge_checks command;
- a binding decision missing or misapplied;
- a wrong or missing blocked-by;
- a consumer of changed state the design misses (akrogon log scan, rerun, wiring check, base compare);
- anything that would make the implementer guess.

Reading rule: read process text by named section, batch independent reads, read content you already hold at most once; reads name sections, never line ranges. A section you have not read, content that changed or content lost to compaction stays readable; the full source is allowed when it is the subject of the work.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-fixture-builds/slots/leaf-review-<your letter>.md (B, C or D).
Report step: after writing it, run `hc send t57w "done <your letter>: <return path>"`.
