# Sub-brief 3: parallel job driver and committed prep input (unit U3)

## 1. Goal

Implement plan decisions D6 and D7: the job-(c) trial driver `.claude/scoreboard/bench-parallel.ts` (side-by-side check, fanout, input shape check, `run-trial` CLI) and the committed prep input under `.claude/scoreboard/bench/prep-input/`. You own exactly these paths:

- `.claude/scoreboard/bench-parallel.ts`
- `.claude/scoreboard/bench/prep-input/` (the whole tree)

Edit nothing else. Write and edit no test file: the planned tests exist and are A's. You never launch a real claude session — `run-trial` exists for A's verification, and your tests are the synthetic ones below.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/scoreboard/bench-parallel.test.ts` passes fully (T8, T8b, T9, T10, T10b).
2. `bun run hooks:typecheck` passes.
3. The committed prep input passes your own `checkPrepInputShape` (T10 proves this) and every batch handoff passes the real validator run inside a scratch tree: `bun .claude/hooks/scripts/validate-handoff.ts write-batch <handoff-path>` exit 0.
4. The input is genuinely pre-dispatch: no `.hook-state.json` anywhere, no agent ledger, no written page files, no batch logs.

The locked test `.claude/scoreboard/bench-parallel.test.ts` pins these exports — read it first:

```ts
import { checkSideBySide, computeFanout, checkPrepInputShape, type AgentWindow } from './bench-parallel';

interface AgentWindow { agent: string; firstAssistantTs: string; lastAssistantTs: string }
checkSideBySide(windows: AgentWindow[]): { pass: boolean; failures: string[] }
  // pass when max(firstAssistantTs) < min(lastAssistantTs) across the three agents;
  // failures name the agents (match /agent-/)
computeFanout(windows: AgentWindow[], wallMs: number): number
  // summed (last-first per agent) / wallMs; the test's case is exactly 800/300
checkPrepInputShape(root: string): { ok: boolean; failures: string[] }
  // failures entries; empty array means ok
```

## 3. Read-first list

- `.claude/scoreboard/bench-parallel.test.ts` — the locked test, read first
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-scoreboard/step-bench/plan.md` — decisions D6/D7; binding facts copied below
- `.claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/artifacts/workspaces/website/` — the recording you derive from: `context/writing/hollow-brook/unit-specs/` (specs + `_batch-assignments.yaml` + `internal-links.yaml`), `deliverables/writing/pages/hollow-brook/manifest.yaml`, `orchestrator/handoffs/website-writing-r1-b1.json` (handoff shape reference)
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/unique-pages/business` — the business folder to copy
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/writer-objective.md` — the brief
- `.claude/workflow/scripts/lib/phase-capture.ts` — `writeSpecRoots`, `writeWorkspaceState`, `seedHookState`, `releaseSessionLease`, `validateHandoff`, `PARENT`; the state.md shape
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer`
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, SkillDispatchRecord
- `.claude/workflow/orchestrator/parallel.md` — Round Dispatch Protocol
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `mergeAvailableModels`, `applySessionEnv`, `cleanup` usage pattern
- ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**The prep input layout** (`.claude/scoreboard/bench/prep-input/`): `.spec/` and `.temp/` are gitignored repo-wide, so the tree uses a mapped layout the driver copies back:

```
prep-input/
  spec/shared/business/…                    → consumer /.spec/shared/business/
  spec/workspaces/website/orchestrator/state.md
  spec/workspaces/website/orchestrator/handoffs/<3 batch handoffs>.json
  spec/workspaces/website/context/writing/hollow-brook/unit-specs/{bed-bugs,new-providence-nj,chatham-nj,internal-links}.yaml + _batch-assignments.yaml
  spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
  spec/config.md                            → consumer /.spec/config.md  (from writeSpecRoots shape)
  temp/website-inputs/writer-objective.md   → consumer /.temp/website-inputs/writer-objective.md
```

Unit set: `bed-bugs`, `new-providence-nj`, `chatham-nj` (homepage dropped — it is the closure-minimal prune: bed-bugs links only to the two towns and they link back). Derivation procedure (you execute it directly; it is deterministic and free):

1. Copy the recording's unit-specs, manifest, the business folder, writer-objective.
2. Prune `homepage`: remove its unit-spec file, its manifest row, its `internal-links.yaml` rows (from_slug homepage), and any `internal_links` entries inside other specs pointing at routes of dropped units (check: bed-bugs spec links only to the two towns, so nothing else needs editing — verify, don't assume). Set every surviving manifest unit `status: pending`; drop `total_units` to 3.
3. Rewrite `_batch-assignments.yaml`: `units_per_agent_per_round: 1`, three batches of one unit each, `total_batches: 3`, one round covering all three batch ids.
4. Generate the three batch handoffs with the real generator, never by hand-editing the recorded one: build a scratch dir, symlink the repo's `.claude` into it, materialize the `.spec` tree (specs, manifest, assignments, state.md, config.md), run `bun .claude/skills/_shared/scripts/batch-lane.ts create /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml /.spec/workspaces/website/orchestrator/handoffs website-writing 1 /.temp/website-inputs/writer-objective.md /.spec/workspaces/website/logs/writing/write-batch content-writing write-batch` from the scratch root (absolute consumer-convention paths), collect the three emitted handoff JSONs into the input. Handoff file names are whatever the generator emits — the driver reads them from the input dir, never hardcoded.
5. `state.md`: the `writeWorkspaceState` shape for workspace `website`, blueprint `local-business-website`, phase `content-writing` (copy the exact frontmatter shape from phase-capture.ts, `last_updated` may be the build date).
6. Validate: each handoff through `validate-handoff.ts` inside the scratch tree (acceptance 3).

`checkPrepInputShape(root)` checks, at minimum: the three handoff JSONs parse, each `work.items` has length 1 and the three carry disjoint unit ids covering exactly the manifest's units; `_batch-assignments.yaml` has `units_per_agent_per_round: 1` and 3 single-unit batches; `state.md`, `spec/config.md`, the business folder (`brand/voice.md` present) and `writer-objective.md` exist; every unit spec referenced by handoff items exists; internal-links closure: every `to_route` in `internal-links.yaml` and in spec `internal_links` entries matches a route of a surviving manifest unit; no `.hook-state.json` or `hook-state` file anywhere under root (failure text matches /hook-state/i); no `.md` page files under the deliverables pages dir other than `manifest.yaml`.

**bench-parallel.ts exports and CLI:**

```
checkSideBySide / computeFanout / checkPrepInputShape   (above)
run-trial --evidence-root <dir> --max-budget-usd <n>
```

`run-trial` behavior (mirrors the capture lane): `createReplayConsumer(<evidence-root>/parallel-pages)` → `mergeAvailableModels` + `applySessionEnv` → copy the committed prep input into the consumer per the layout mapping → `writeWorkspaceState` phase `content-writing` (the capture preflight; `writeSpecRoots` only if state/config are absent — the committed copies win) → `seedHookState` → `releaseSessionLease` → `validateHandoff` for each of the three handoffs → launch ONE parent session with `launchSkillSession({ consumer, prompt, model: 'claude-sonnet-5-5', effort: 'high', maxBudgetUsd })` whose prompt instructs: invoke `Skill` with skill `meta-batch-slot-6` and args `/<handoff1 rel>`, `meta-batch-slot-7` with `/<handoff2 rel>`, `meta-batch-slot-8` with `/<handoff3 rel>`, all three in one message, then stop → assert exactly 3 dispatches (loud failure otherwise) → read each dispatch's child transcript, extract first/last assistant timestamps per agent → `checkSideBySide`; when it fails, print the failures to stderr and exit 1 (the loud failure of criterion 4) → compute fanout over wall = max(last) − min(first) → print exactly one stdout line that is a JSON object `{"overlap":"pass","fanout":<n>,"agents":3}` (nothing else on stdout may start with `{` before it) → clean up the consumer/evidence like the capture lane does.

Worktree creation commit (filled by A at launch): `c7edf3877f33f20ffa998af7f6f89be6fa7b0117` — your detached HEAD starts there; your final `git reset --soft` target if you WIP-commit is this commit.

## 5. Do-not, reasons and exceptions

- Do not edit any test file; a wrong or red planned test is a mismatch returned with evidence. Reason: tests are locked; exception: none in your power.
- Do not launch any real claude session, not even one: no grant covers you. `run-trial` is verified to typecheck and by inspection; A runs it. Exception: none.
- Do not hand-author or hand-edit the batch handoffs beyond what `batch-lane create` emits. Reason: schema drift makes the input stale silently; exception: none.
- Do not run `git stash` — shared across worktrees. WIP-commit instead and `git reset --soft <creation commit>` before your final single commit. Reason: A cherry-picks exactly one commit; exception: none.
- No command waiting on a human, no poll/sleep loops, slow commands once in the foreground with adequate timeout; re-express harness denials inside the same grant; never around secrets or `.env`; name no env file on a command line. Reason: no human answers a seat's command; no exception.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps

0. Install dependencies first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree.
1. Read the locked test, the plan, the recording artifacts, batch-lane.ts usage in capture-website.ts, phase-capture.ts. (1)
2. Implement `checkSideBySide`/`computeFanout`/`checkPrepInputShape`; run the synthetic parts of the test (T10 stays red until step 4). (1)
3. Build the prep input by the procedure; validate handoffs (acceptance 3). (3, 4)
4. Implement `run-trial`; typecheck everything. (2)
5. Run the full bench-parallel test file. (1)
6. One commit: bench-parallel.ts + the prep-input tree, no test files.

Advisory size: 1 module + the input tree, under 45 turns.

## 7. Commands

```
akrogon run-check --name u3-bench-parallel -- bun test --isolate ./.claude/scoreboard/bench-parallel.test.ts
akrogon run-check --name u3-typecheck -- bun run hooks:typecheck
```

Plus, once, for handoff validation (acceptance 3): `akrogon run-check --name u3-validate-handoffs -- sh -c 'cd <scratch> && for f in <handoffs>; do bun .claude/hooks/scripts/validate-handoff.ts write-batch "$f" || exit 1; done'` — formulate it with your real paths. Cite the printed `check` lines. Never `akrogon verify`.

## 8. Done-when, evidence and report

Done when both test/typecheck commands exit 0 and the handoff validation exits 0. Return the commit id, check lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
