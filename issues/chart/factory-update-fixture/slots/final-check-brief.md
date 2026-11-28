# Final-shape check brief: factory-update-fixture, fork consumer-fixture-scope, round 1 (A's pick 1a 2a 3a 4a)

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/factory-update-fixture/forks/consumer-fixture-scope.md` sections `## Findings` (only the A E2 line) and `## Taken`. It is A's proposed final shape. Additions beyond `slots/map-merged.md`: (1) the folder name `test/framework-history/` and its `RELEASE_DROPS` entry; (2) `run-fixtures.ts` prints one SKIP line naming the absent folder and counts it as a skip; (3) the moved history-read fixtures skip by name when `PRE_CHANGE_READER` is absent; (4) `test:factory-update-proofs` passes in an unfetched consumer shape, means left to the plan; (5) no structural import guard; (6) transition-single and transition-five move with the class.

Run one focused check: does any of these conflict with code you inspected, a lock in `forks/signposts.md`, or another line of the Taken? Return only concrete conflicts with evidence (path and function), or "none". Keep it short.

Reading rule: read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/factory-update-fixture/slots/final-check-<your slot letter>.md`, then run `hc send t1xr "done <your slot letter>: <your return path>"`.
