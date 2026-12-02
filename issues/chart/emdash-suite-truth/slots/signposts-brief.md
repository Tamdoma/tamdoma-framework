# Signposts brief (slots B and C)

You are a consultant to a chart-issues door (seat A, hc terminal t1xr) running under Full autopilot in /home/ivan/Work/infra/tamdoma/framework. This is one short exchange: add the angles the draft signposts below miss. Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when it is the subject of the work. Name sections, never line ranges.

## What the signposts are

Session-wide direction for three charts built from 11 new GitHub reports: ranked priorities, hard limits, and the order of the charts. Each question must change several later picks across the charts and must not be settleable by evidence alone.

## Inputs

- Intake for chart 1, with all seven reports verbatim and A's findings: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/INTAKE.md
- Reports for chart 2 small-contract-fixes: /home/ivan/Work/infra/tamdoma/framework/issues/seeds/949-resolver-drafted-blueprint-go-live.md and /home/ivan/Work/infra/tamdoma/framework/issues/seeds/952-seo-spider-doctor-passes-and-pull.md
- Reports for chart 3 satellite-design-repair: /home/ivan/Work/infra/tamdoma/framework/issues/seeds/950-design-satellite-homepage-step-4-gives-a.md and /home/ivan/Work/infra/tamdoma/framework/issues/seeds/951-live-satellite-site-cannot-get-an.md
- Operator's standing values (verbatim intent): think as a systems thinker (reinforcing and balancing loops, stocks and flows, targets); remove redundancy; never stack code on code; elegant, clear, functional; function over form; reducing complexity is the key.

## Draft signposts (A's)

1. How far does the fix reach? 1a fix every reported defect and close the feedback loop only where these reports show it is open (for example, put the unrun EmDash suites into verify) (recommended) · 1b also close it repo-wide (every test file reached by some verify lane, about 117 unreached by A's rough count) · 1c reported defects only, no lane change. Steers: chart 1 size, whether a guard or runner change is built.
2. When a test and the product disagree, which is truth? 2a the current product contract (kit block-map, label catalogs, schema), unless evidence shows real client data regressed; tests read that source instead of keeping hand-copied arrays (recommended) · 2b the old tests; restore the product. Steers: #942-#946 outcomes.
3. Fix shape: 3a remove the second copy so the two cannot drift (derive from one source) (recommended) · 3b patch the copy that is wrong (update the doc, widen the schema). Steers: #941-#946, #949, #950, #952.
4. Chart order: 4a emdash-suite-truth, then small-contract-fixes, then satellite-design-repair (recommended: red on main and widest blast radius first) · 4b small fixes first. Steers: order only.
5. Live limit: 5a no live outside changes; proofs use local runs, recorded output and read-only calls (recommended) · 5b allow live consumer runs. Steers: needs sheet, grants.
6. Test upkeep: 6a delete a test whose property is gone or duplicated, naming the test that still catches the bug (recommended) · 6b keep and repair every test. Steers: chart 1 scope.

## Your task

Inspect what you need in the repo (package.json verify lanes, the named skill files). Return:

1. Missed angles: each signposts-level question the draft misses, with options, your recommendation and what it steers. Only questions that change several picks across charts.
2. Your pick for each draft question with one-line reason, and any draft question you would remove as immaterial or settleable by evidence.
3. Any fact in A's findings you find wrong, with path evidence.

Keep it under 60 lines.

## Return

Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/slots/signposts-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
