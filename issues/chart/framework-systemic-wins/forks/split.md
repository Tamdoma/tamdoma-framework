# Split into charts

## Question

Q1. Which candidates from the map become charts, and in what order?

- 1a (recommended) W1, W2, W4, W5, W6 in that order, each its own chart. W5 takes the flaky list as its intake. W3 follows Q2.
- 1b The two small ones first (W6, W5), then W1, W2, W4.
- 1c A different set or order, in free text.

Q2. Signpost 6, asked again: networks already built on frozen plans and pinned renderers?

- 2a Fix forward for every existing network. W3 is recorded only.
- 2b (recommended) A network still being built must be able to receive fixes. A live network stays as it is. W3 becomes a chart scoped to networks in flight. The recommendation changed from the signposts round because of the third finding below.
- 2c Every existing network, live ones included, must migrate. W3 becomes a chart at full scope.

Q3. Conflict between "2a" and "n2 yes, outside": which holds?

- 3a (recommended) Outside is allowed for what a win in this repo needs. Other akrogon findings are recorded only.
- 3b Outside findings get their own charts.
- 3c This repo only.

### Carries

- Signposts partial answer 2026-11-09: 1a, 2a, 3a, 4a, 5a with cheap paid tests allowed, 7b.
- Map: slots/map-A.md.

## Findings

- (A) Each candidate has its own observable outcome and no candidate needs another to land first. W1 touches `.claude/hooks`, W2 and W4 touch the satellite content skills, W5 touches the verify runner, W6 touches `_shared/scripts/context-build.ts`.
- (A) W2 and W4 share files in write-satellite-content. File overlap does not order work.
- (A) Chain E fixes were all made for networks in flight last week (issues #523, #524, #543, #546, #547, #574), so 2a would have ruled out six fixes the operator asked for.

## Taken

Operator, 2026-11-10 (door pane t3k), verbatim: "1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed"

- Q1: 1a. W1, W2, W4, W5 and W6 each become their own chart, in that order. W5 takes the flaky list as its intake. Foreclosed: 1b (small ones first), 1c.
- Q2: 2b. A network still being built must be able to receive fixes. A live network stays as it is. W3 becomes a chart scoped to networks in flight. Foreclosed: 2a (fix forward for every existing network), 2c (migrate live networks too).
- Q3: this repo only, in the operator's words. That is 3c with one addition: a finding that needs a change in akrogon is filed there as a seed (seed-issue) and is never charted in this session. Foreclosed: 3a, 3b.

Reason: none stated beyond the picks. Q1 follows signpost 1a.

Binding from the chosen options:

- W1 starts with a free count of real lock timeouts in run logs, before any design is locked. If lost writes are rare, that chart shrinks.
- W3 never rewrites a live network's recorded plan.

Charts, in the order they are taken. W3's place is A's, stated to the operator 2026-11-10 for change: signpost 1a ranks failure classes ahead of run time (W5) and tokens (W6).

1. hook-state-writes (W1)
2. network-distinct-values (W2)
3. writer-checker-rule-source (W4)
4. in-flight-plan-upgrade (W3)
5. unnamed-verify-reds (W5)
6. batch-library-selection (W6)
