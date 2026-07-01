# Position

Independent planning position for `polish-workflow-prose`, written from `planning/plan.md` plus a live scan of `.claude/workflow/**/*.md`. The peer consultant file was not read.

Measured inventory: ~5.85k markdown lines across 38 files. Root: `orchestrator.md` 130 (dispatcher + trigger map at `:64–85`), `patterns.md` 142, `spec.md` 36, `skill-shape-contract.md` 158, `phase-decomposition-rules.md` 34. The `orchestrator/` runbooks carry the weight: `handoff-schema.md` 770 (13 examples; cited by 9 runbooks yet has no internal navigation), `parallel.md` 661, `interaction-checkpoints.md` 518, `input-resolution.md` 410, `halt.md` 279, `invoke-contract.md` 227, `input-manifest.md` 223, `batching.md` 199, `extension-composition.md` 194, `startup.md` 192, plus the smaller guides; `guides/skill-partitioning-migration.md` 226; `templates/state-template.md` 152; `protocols/editorial-justification.md` 68; kit files 371 (`.claude/workflow/`).

The frozen-token map, confirmed live against the matching code — this leaf's hardest constraint set:

- Halt codes matched by hooks: `SPAWN_LANE_UNAVAILABLE`, `PARALLEL_EXECUTION_MANDATE_VIOLATION` (`.claude/hooks/validation/validate-parallel-execution.ts:29`), `MISSING_INPUT`, `NEEDS_CLARIFICATION`, `INVALID_HANDOFF`, `PLAN_PARSE_FAILED`, `BATCH_CONTINUE`/`BATCH_COMPLETE`/`BATCH_FAILED`, `INV_MISSING_ACTIVE_REF` (`.claude/hooks/validation/validate-handoff-schema.ts:808` + tests).
- Operator control tokens with exact regexes: `PROCEED` via `/^PROCEED(?:\s+(B\d+))?[.!]?$/i` (`.claude/hooks/pretool/userprompt-controls.ts:89`), `SPAWN OVERRIDE: NO PROCEED` (`:198`), `CHECKPOINT OVERRIDE: SKIP` (`:180`), `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` (`:210`), `A`/`APPROVE` (`:131`). Any prose that quotes these tokens must quote them byte-exactly.
- Gate names `spawn_gate`/`checkpoint_gate`/`pending_halt`/`parallel_override`/`pending_log_read` (`.claude/hooks/infrastructure/gates.ts:8`); `workflow_state` enum values in `state-template.md:31` (hook-read); the `"$schema": "handoff-v1"` string; the `mode:"delta"` prohibition (`handoff-schema.md:132`); rule IDs and priorities (`skill-invocation-non-canonical` priority 19 in `invoke-contract.md:10` = `engine.ts:30`).
- The 14 frozen HTML anchor IDs in `skill-shape-contract.md:143–158` (amendment-only contract).
- The Phase Contracts vocabulary parsed by `contracts-verify.ts`: the `## Phase Contracts` heading, `### Blocking/Advisory/No Blocking Cross-Phase Contract` subheadings, row fields (`enforced_by`, `blocks_at_kind`, `failure_code`, …) and their allowed values.
- The `## Phase Plan` heading and exactly-one-YAML-block convention (`mini-blueprint-plan.md:12`).

On the brief's Decision-Framing question — load-bearing repetition versus drift-prone duplication — my per-cluster positions:

- The canonical spawn-lane parenthetical appears ~21 times verbatim across 13 files (`orchestrator.md:7`, `:11`; `parallel.md` ×5; `handoff-schema.md` ×3; `input-resolution.md` ×2; `halt.md` ×2; `invoke-contract.md` ×2; plus `patterns.md:113`, `interaction-checkpoints.md:345`, `delegation.md:42`, `compact-boundary-resume.md:32`, `skill-shape-contract.md:54`, and two slightly divergent mini-blueprint variants at `:54`/`:129` that add a tool-surface clause). The brief and its Doc/Code Tensions already defer cross-leaf reduction to leaf 18. Within this leaf, my position: do **not** reduce the count either — 21-site reduction is exactly the restructuring leaf 18 owns, and partial in-leaf reduction would leave the series-wide dedup half-done and harder to reason about. Instead, **normalize the divergent copies to the canonical sentence byte-for-byte** (the two mini-blueprint variants are drifted copies; verify whether their extra tool-surface clause is deliberate before normalizing) and hand leaf 18 a clean, uniform target. This answers the question conservatively: treat all 21 as load-bearing for now, eliminate only the *divergence*.
- "Inline execution is never a permissible fallback" ×4 — safety wording; check `test-workflow-forbidden-phrases.ts` for a match first; if matched, frozen; if not, still keep all four (safety repetition is Part II §5's sanctioned case) and normalize wording.
- Genuinely drift-prone duplication to reference-instead-of-restate: the deliverable-versioning rule paraphrased differently in `invoke-contract.md:185` vs `patterns.md:94` (two paraphrases of one rule = incorrect-documentation hazard; pick the canonical home, reference from the other); the input-path rules table duplicated `handoff-schema.md:188` vs `input-resolution.md:213`; the parallel checkpoint format `parallel.md:170` vs `state-template.md:86` (template is the machine-adjacent copy — it wins); `parallel.md:604–662`'s Phase-Level Decomposition section overlapping `phase-decomposition-rules.md` wholesale.
- One contradiction that is *not* polishable: `batching.md:16` triggers batching at >70K tokens while `:42` declares >30K BLOCKED — these are behavioral numbers in direct tension; token budget figures in `parallel.md:219` vs `batching.md:30` also overlap and differ. Escalate with the evidence; correcting either number silently is a behavior change to orchestration.

Further findings for the plan:

- `interaction-checkpoints.md` has an orphaned severity table (`:57` — referenced from nowhere) and a mandatory-vs-optional tension between `:12` and `:303` given the `:44` "UNIVERSAL RULE" — the tension needs escalation or a documented reading; the orphaned table needs a deletion-test verdict (Decision 4 evidence either way).
- `halt.md` duplicates its H1 as an H2 (`:2`/`:9`) — mechanical fix; `:226`'s "coordinated prose canonical" update instruction is vague *about the very coordination the Non-Goals freeze* — clarify wording without touching the coordinated-triple legs themselves (Non-Goal 3).
- `guides/skill-partitioning-migration.md:175–206` holds canonical unit-spec and manifest schemas referenced from neither the orchestrator trigger map nor `input-manifest.md` — undiscoverable canonical content; adding pointer lines from the trigger map is additive clarity but touches `orchestrator.md`, which the trigger-table Non-Goal constrains (no restructuring that changes when runbooks are read) — a pointer row *addition* changes dispatch surface → escalate or defer. Its 400-line threshold (`:13`) also sits in non-binding tension with `skill-shape-contract.md:28` — record.
- `handoff-schema.md` (770 lines, cited by 9 runbooks, no internal nav) gets the Part II §3 structural pass: a top navigation block and consistent example labeling; its 13 JSON examples are contract illustrations whose field names are frozen.
- Expiring words: "current Claude Code" in all ~21 spawn-lane sites (normalizing copies keeps the phrase — its removal is leaf 18's), "does not currently provide parity" (`orchestrator.md:9`), "until ... parity are proven" (`invoke-contract.md:10`), the "(CC2.x)" title suffix (`handoff-schema.md:1`), and bare issue numbers 02–08 embedded in the durable contract (`skill-shape-contract.md:132`) — each gets the Part II §6 treatment where meaning survives, with contract-frozen instances left and logged.
- Terminology: skill/worker/agent/sub-agent used interchangeably (`parallel.md:262` vs `:127`) — one-term pass aligned to llm-context vocabulary per the brief; `domain-routing.md:11–59` embeds 18 skill-name strings — verify each against the filesystem during the pass (stale names are fact fixes with evidence).

# Recommended Direction

1. Workstream A extracts the frozen-token map by reading the matching code, not by guessing: `test-workflow-forbidden-phrases.ts`, `test-normalize-agent-canonicalization.ts`, `validate-parallel-execution.ts`, `validate-handoff-schema.ts`, `userprompt-controls.ts`, `gates.ts`, `contracts-verify.ts`, `engine.ts`. Baseline `contracts:verify`, `hooks:selftest`, `framework:verify`.
2. Sequence files by contract density: guides/protocols/kit first (fewest frozen tokens) → mid-size runbooks (startup, input-manifest, extension-composition, delegation, domain-routing with the skill-name verification) → the heavy contract runbooks (handoff-schema structural pass, parallel, interaction-checkpoints, invoke-contract, halt) → `orchestrator.md` and `skill-shape-contract.md` last and minimally (dispatcher + amendment-only contract; cosmetic edits only).
3. Execute the dedup verdicts above: normalize spawn-lane divergence without reducing count; reference-instead-of-restate the four drift-prone clusters with the machine-adjacent copy as canonical; keep safety repetition.
4. File the escalations as a batch: batching 70K/30K contradiction, checkpoint mandatory/optional tension, partitioning-guide discoverability (trigger-map addition), and the orphaned severity table's deletion verdict.
5. Part II §9 procedure rewrites (imperative, condition-before-instruction) apply file-by-file with the frozen map open; every quoted control token and halt code is copy-pasted from the map, never retyped.

# Risks

- The forbidden-phrases and canonicalization tests grep prose — a rewrite can break tests without touching any listed halt code because the *matched phrasing* isn't fully enumerated in my map until Workstream A reads those test files. That read comes first; nothing is edited before the map exists.
- The spawn-lane normalization must not accidentally "fix" the two mini-blueprint variants if their extra clause is deliberate role-specific wording; diff-review each divergence before normalizing.
- `orchestrator.md` is read at every session start; even cosmetic edits there have maximal blast radius, and its trigger map is a dispatch surface. Staging it last, minimal, with a full gate run after.
- The coordinated-triple freeze (Non-Goal 3) extends beyond orchestrator.md — normalize.ts's coordination spans legs in other files; the frozen map must mark all legs, not just the orchestrator one.
- Reference-instead-of-restatement changes what an agent sees when a runbook is loaded standalone; each replacement must verify the referenced file is guaranteed loaded (or reachable) in the contexts where the duplicate was previously read — trigger-map adjacency is the test.

# Simpler Alternative

Frozen-map-plus-mechanical-only: build the map, fix mechanical defects (duplicate H1, casing, expiring words), skip procedure rewrites and dedup. Low risk, low value — it leaves the §9 procedure-shape work that is the brief's stated primary lens, and fails Decision 20. Rejected; the density-ordered sequencing plus map-first discipline controls the risk the full pass carries.

# Checklist

- [ ] Workstream A: frozen-token map extracted from the eight matching-code files; all coordinated-triple legs marked; baselines green (`contracts:verify`, `hooks:selftest`, `framework:verify`).
- [ ] Workstream B: per-file Part II §9 pass in density order; spawn-lane copies normalized (divergences diff-reviewed); four drift-prone clusters referenced with machine-adjacent canonicals; safety repetition kept; handoff-schema nav block; terminology one-term pass; domain-routing skill names filesystem-verified; expiring words treated where meaning survives.
- [ ] Escalations filed: batching token-number contradiction; checkpoint mandatory/optional tension; partitioning-guide trigger-map pointer; orphaned severity table verdict.
- [ ] Workstream C: gates green; frozen-token grep-diff empty; trigger-map rows still accurate; parity note per file; deferred findings recorded (cross-leaf spawn-lane reduction → leaf 18, CC2.x/parity expiring phrases left in contract-frozen spots, 400-line threshold tension).

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of .claude/workflow markdown (2026-07-01); rebuttal pending Codex's independent position.
