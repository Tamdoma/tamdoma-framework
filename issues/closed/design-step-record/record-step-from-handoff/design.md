# Design: record-step-from-handoff

## Binding decisions, verbatim

### record-step-input (issues/chart/satellite-design-repair/forks/record-step-input.md)

Question: Should the step-recording command need anything besides the handoff file it records?

Answer (A's pick under Full autopilot, 2026-12-01, not operator words): **1a**. Signpost 5a decided it: a script finds what it needs from its own inputs, and the second copies go. Operator values: remove redundancy. Rejected 1b (keep the flags and fall back to the handoff: three location rules and kept copies), 1c (add `--network` to SKILL.md: patches the doc copy). Consultants: B 1a, C 1a. No standing dissent.

Binding parts: the command is `--handoff <path>` alone; the step, site and revision rules (step: route `network-plan` → plan, skill `write-satellite-content` → display-copy, `inputs.repair` present → repair, else design; site: `work.items[0].unit_id` for every kind; revision: the `-c<cycle>-r<n>` id tail for design and repair, null for plan and display-copy); a typed exit naming a missing handoff field; `DESIGN_LOG_PATH`, `--network`, `--site`, `--revision`, `--step` removed; both workflow callers pass only the handoff; SKILL.md step 4 prints the full `bun` command; tests use producer-shaped handoffs inside a temp git repo.

Correction 2026-12-01, A's: plan rows log `revision: null`, where today they log the plan generation through the callers' `-(\d+)$` match. No reader of the log's `revision` exists outside the two tests. This leaf owns the changed value.

### Session signposts (issues/chart/satellite-design-repair/forks/signposts.md, A's picks)

- 5a: fix at the owning boundary and remove the second copy; a script finds what it needs from its own inputs; a missing required input halts with a typed error where it enters.
- 4a: the current product contract is truth; test fixtures follow the producer's shape.
- 3a: new suites go in `framework:verify:core`, never `cheap`. This leaf adds no suite; its tests live in suites already in core (`test:homepage-design` via `framework:verify:rest-c`, `hooks:selftest`).
- 7a: no live outside changes.
- Excluded: signposts 1, 2, 6, 8 (EmDash lane and chart order) do not apply.

### Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation here: every criterion is mechanical with one right answer, proven by the cheapest real-boundary test, which is running the script as a CLI on producer-shaped handoff files in a temp git repo. The bug fix shows its test failing before (step 4's command exits 2) and passing after. A test does not hand-copy the handoff shape from memory: it builds the handoff the way `design-prep.ts` emits it, or from a recorded `design-prep` output. No model or outside call, no machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts`: argument parse, handoff read, step/site/revision/log-path derivation. The log path is `join(networkArtifactRoot(inputs.network_id), '00-network', 'homepage-design-log.jsonl')`. The effort-evidence, elapsed and cost logic stays as is.
- `.claude/skills/design-satellite-homepage/SKILL.md` `## Phase lane` step 4 (that step only; step order and other steps unchanged).
- `.claude/workflow/scripts/record-homepage-chain.ts` `recordStep` (and its `recordPlantedStep` only if it shares the removed derivation; the planted row it writes directly stays).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` `recordDesignStep`, `recordDesignSteps` and the plan/display-copy `recordStep` calls. The exported `recordDesignSteps` loses its `networkId` parameter when nothing else in it uses the value; `record-design-step-timing.test.ts` then stops passing `'net-test'` and its handoffs carry `inputs.network_id` (B). The site read that builds the `script:record-design-step:<site>` event id stays (B).
- Tests: `.claude/skills/design-satellite-homepage/test/design-step-log.test.ts`, `.claude/hooks/tests/record-design-step-timing.test.ts`.

Interfaces:
- CLI: `bun record-design-step.ts --handoff <path>`. Exit 2: usage. Non-zero with a named field: unreadable handoff or missing field. Exit 1 stays for "no effort-evidence record".
- Log row shape unchanged: `{site, step, revision, total_cost_usd, elapsed_ms, session_id, agent_id, handoff_path}`.

State and consumers:
- Log location: `networkArtifactRoot` → `resolveInRepo` → `detectRepoRoot` (`_shared/libraries/repo-paths/index.ts`), which takes the git top level of the working directory or `CLAUDE_PROJECT_DIR`. Both workflow callers already run the script with the consumer root as cwd. Tests run it with cwd in a temp git repo so nothing lands in the real checkout.
- Plan row `revision` changes from the plan generation to null. Consumers of the design log: `record-homepage-chain.ts` (writes planted rows, asserts rows), the two tests. Open for the plan: confirm no assertion in `record-homepage-chain.ts` or the recorded chain fixtures reads a plan row's `revision`.
- Site row `revision` now comes from the handoff id, not the saved manifest. The two agree after a successful save; after a failed save the log now names the dispatched revision.

Exclusions: `design-prep.ts` handoff shapes (read, not changed); the repair allowance (leaf repair-allowance-per-walk, issue design-repair-per-walk); other SKILL.md steps.
