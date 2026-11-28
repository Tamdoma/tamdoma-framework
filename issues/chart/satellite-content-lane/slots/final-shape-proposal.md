# Final shape proposal: satellite-content-lane (A's autopilot picks, one round per fork)

Picks and binding mechanisms are in each fork's `## Taken`:
- F1 #876 /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/required-facts-landable.md (1a)
- F2 #877 /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/script-outcome-home.md (1a)
- F3 #878 /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/bare-name-exempt.md (1a)
- F4 #879 /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/evidence-fields-rendered.md (1a)
- F5 #880 /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/batch-scratch-dir.md (1a)

Corrections against the merged map (slots/map-merged.md), marked:

- F1 [changed] The network config is a prep input, not a prep write, so the refusal makes the agent narrow the fact; adding a real region to `geography.service_area` is the operator's edit, named in the refusal line (C rebuttal R3 condition).
- F2 [changed] B's 2b without the write-block hook. [new] Facts live only in the sidecar for script-written logs (no frontmatter copy in the log). [new] Every direct `parseLogFacts` reader of a script-written log reads through `readLogFacts`. [new] The sidecar carries the run's handoff id; readers refuse a mismatch.
- F3 [kept] Bare client and provider names only (B); C's #561-forms-everywhere is standing dissent.
- F4 [changed] The hash-command replacement moves into this leaf (B rebuttal), so #880's leaf does not touch write-satellite-batch SKILL.md hash text.
- F5 [changed] Scratch folder `.temp/batch-scratch/<handoff id>/` (gitignored) instead of C's log-dir placement; declared as `outputs.scratch_dir` by `batchHandoffJson`; removed by `batch-lane.ts sync`. [cut] B's Bash guard and SubagentStart announcement: the payload probe was refused (fork `## Charting proofs`), so nothing unproven is handed off.

## Proposed split (five standalone issues, framework repo, no blocked-by)

1. `refuse-unlandable-facts` (#876). Proof: fixture network; a required fact naming an unlisted two-word place makes check-editorial-direction.ts exit non-zero with the noun named; an allowlisted fact passes; prepare-briefs, verify-network and home-display tests pass on the shared builder.
2. `script-outcome-sidecar` (#877). Proof: fixture gate handoff, script-written sidecar, agent-edited log body with residue text: `batch-lane.ts repair` dispatches and skill-completion completes; a FAILED sidecar refuses `GATE_LOG_HALTED`; a sidecar with another handoff id refuses; agent-authored gate logs keep today's halt tests green.
3. `exempt-bare-names` (#878). Proof: two fixture sites with the bare client name in a table cell and a bullet lead-in: no repeat finding; a repeated sentence containing the name still flags.
4. `render-evidence-contract` (#879). Proof: the rendered batch context lists `anchor_judgments` fields from the schema and no stamped field; the hash command prints the hash assembly accepts on the existing assembly fixture; batch-size fit passes.
5. `per-batch-scratch` (#880). Proof: `batchHandoffJson` emits `outputs.scratch_dir` under `.temp/batch-scratch/<id>/`; the rendered worker context names it; `sync` removes it; existing handoff schema and orchestrator-work tests pass.

Each proof stands alone; shared files (write-satellite-batch SKILL.md for 4 and 5, batch-lane.ts for 2 and 5 and the open specs-hold-no-copies leaf) set merge order only.
