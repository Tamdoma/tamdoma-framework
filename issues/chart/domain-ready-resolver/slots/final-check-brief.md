# Final-shape check brief: domain-ready-resolver, fork delegation-check, round 1 (A's pick 1a 2a 3a 4a)

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-ready-resolver/forks/delegation-check.md` section `## Taken`. It is A's proposed final shape. The mechanism and contract additions beyond `slots/map-merged.md` are: (1) the mismatch message names each resolver's set and says a recent nameserver change needs a later rerun; (2) both resolvers awaited, each capped at 5000 ms, every attempt recorded; (3) the `dns` offline call kind is deleted and `redeploy-reconcile.test.ts` updated; (4) the named list of tests deleted as covering only the removed path; (5) the new code name `CF_ZONE_DELEGATION_UNVERIFIED`.

Run one focused check: does any of these conflict with code you inspected, a lock in `forks/signposts.md`, or another line of the Taken? Return only concrete conflicts with evidence (path and function), or "none". Keep it short.

Reading rule: read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-ready-resolver/slots/final-check-<your slot letter>.md`, then run `hc send t1xr "done <your slot letter>: <your return path>"`.
