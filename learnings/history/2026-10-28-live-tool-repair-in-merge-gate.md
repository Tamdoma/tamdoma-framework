# A review repair that swaps fabricated tool output for live tools puts the cost in every merge

## Case

renderer-package-cutover review-B F2 (2026-10-27) rejected invented lighthouse scores in the satellite chain's audited render. The repair deleted the lighthouse pin so the audit fell back to live lighthouse and blepsis. `chainRunBuild` runs 7 times per merge verify, so merge verify went from a 5.95 min median to 20.5-21.3 min on every run (Tamdoma/tamdoma-framework#456).

## Evidence

- issues/verify-runs.jsonl: 41 green merge runs 2026-10-24..26, median 5.95 min; every merge run from 2026-10-27T02:28Z, 20.5-21.3 min.
- One chain build, measured 2026-10-28 with wrapped binaries: 148.0 s, of which lighthouse 135.9 s and blepsis 11.0 s (issues/chart/merge-verify-time/slots/measure-chain-build-tooltimes.log).
- Leaf `checks` run only the 14.5 s cheap stage, so the leaf that added the cost never ran it; the serial merge lane paid it for every later leaf.

## Learning

When a review rejects fabricated outside-tool output, the repair records one real run and replays it bound to the inputs it measured; it does not make the merge gate run the tool. Count the callers of a helper before adding cost to it. Chart: issues/chart/merge-verify-time/.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/chart-issues/assets/standing-design.md § Standing design lines "A proof with a model or outside stage runs its own scripts" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
