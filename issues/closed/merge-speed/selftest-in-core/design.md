# Design: selftest-in-core

## Binding decisions, verbatim

### stages (chart issues/chart/merge-speed/forks/stages.md)

Operator 2026-10-20: "stages o2". hooks:selftest moves into core's parallel set, and cheap stays the only stage before core. It is a separate leaf after the lanes leaf, kept only if several real merge verifies stay green and get shorter, with every red reported (B's conditions). Reason: the reason for running selftest first (hangs under load) was a Bun defect fixed at the source, and B's conditions catch new random failures.

Foreclosed: keeping selftest before core (O1); running the whole fast stage beside core, which loses the cheap gate; shipping this change together with the lane change.

### gate (same chart, forks/gate.md)

Operator 2026-10-20: "o1". test:browser-owner stays in cheap. Reason: 14 s is small next to a merge red and bounce when the shared browser library breaks. This leaf leaves cheap's contents unchanged.

### red-stop (same chart, forks/red-stop.md)

Operator 2026-10-20: "o1". Every core script keeps running after a red, every failure shown.

### Excluded here

- lanes and waits (forks/lanes.md, forks/waits.md): delivered by rest-lanes. This leaf keeps its four lanes as merged.

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation for this leaf: criteria 1 and 2 are package.json and stage-runner shape properties, proven by the existing verify-alias, playback-lane and root-state-guard tests, which read package.json. Their expectations that name `framework:verify:fast` as cheap plus selftest are updated, each with its reason. Criterion 3 is a cost criterion against a baseline measured on the same host, before and after recorded, with no time cap. Several runs per side are needed because one green run does not show an unchanged flake rate (B). Criterion 4 applies the fix-at-cause rule. No machinery is built.

## Leaf architecture

Owned surfaces: package.json `framework:verify`, `framework:verify:fast` and `framework:verify:core`. Also the expectations naming those scripts in `.claude/hooks/tests/verify-aliases.test.ts`, `.claude/hooks/tests/playback-lane.test.ts` and `.claude/hooks/tests/run-with-root-state-guard.test.ts`.

Stage runner: `.claude/hooks/scripts/run-verify-stages.ts` runs its stages in order and prints `not_run` for stages after a red. Its code is unchanged, and only its arguments change.

Open for the plan: whether `framework:verify:fast` stays as an alias whose only member is cheap, or `framework:verify` names `framework:verify:cheap` directly and the alias is removed. Removal is preferred when only tests name it. A repository search found no consumer outside package.json, these tests and `issues/` chart records.

Load: hooks:selftest runs `bun test --isolate --parallel=8`, so core gains up to 8 test workers next to its browser members. The comparison in criterion 3 measures this. The host has 32 cores.

Checkout guard: `run-with-checkout-guard.ts` snapshots `git status --porcelain --untracked-files=all`, the `.spec` tree and ignored entries before and after selftest. Under core, the other members run while that snapshot is open. A member that writes into the checkout during that window would show as a selftest guard failure. The guard reports snapshot differences (`diffCheckouts`) and child failures (`describeChildFailure`), not which member wrote, so the implementer finds the writer (B). Open for the plan: which core members write inside the checkout, measured at base. A writing member is fixed in its own code under the brief's Repair scope, never in the guard. If that cannot be done within scope, the leaf stops `failed` with the member named (C).

Merge watch: the operator's "kept only if several real merge verifies stay green and get shorter" has two parts. Inside the leaf, criterion 3 runs the full merge verify path three times at the final head, all green, against three base runs (B). After landing, the door reads the next three framework merges' verify logs as a Pending step on main and brings any selftest red or a longer verify to the operator, who decides whether to revert. A leaf cannot observe merges that happen after its own (C).
