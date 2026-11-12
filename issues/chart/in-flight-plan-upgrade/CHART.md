# Chart: in-flight-plan-upgrade

## Destination

A satellite network that was never deployed can be replanned through one supported route, so a fix made after planning reaches it. After the replan its plan files, written pages and built output agree, and the route says what was redone. A network with any deployed site, or an unresolved deploy attempt, is refused whole and left byte-identical. Report #592 (a changed planned domain leaves old hosts in the built page) is delivered here. No converter is built.

Route: lifecycle

## Forks taken

- [Scope](forks/scope.md): 1a a supported replan route before first deploy, proven first by a free test, no converter. 2a live is the whole network: any deployed site or unresolved deploy attempt excludes it. 3a #592 is work of this chart, #583 becomes the session chart topic-theme-fit.
- [Replan contract](forks/replan-contract.md): 1a a free preview lists what changes, the operator starts the replan, then the existing steps redo what changed at their normal size. 2a a replan may change what today's planner picks, shown in the preview, and never a domain. 3b the plan is rebuilt in full, withdrawn links stay out, every other early record of the network is dropped.
- [Address](forks/address.md): A's pick under autopilot. 1a one shared address lookup, ledger first then config, for planner, preview and renderer. 2b the renderer writes the current address into the framework-generated site-owned URLs of the structured data at build, shipped as a new renderer release.
- [Edges](forks/edges.md): A's pick under autopilot. 1a one "is this network live" test: a network that is not live gets the full fresh plan, a live network with update history keeps today's update path, a live network without update history is refused before any write. 2a an interrupted replan is recovered by running it again, judged by meaning.

## Open forks

none

## Fog

none

## Off route

- The 45 frozen renderer folders (41.5 MB): a pin selects executable behavior, not a data shape. Earlier decisions hold (satellite-version-pins, site-package-check). Both slots.
- Deleting the branches that accept old recorded shapes: live networks keep their old records, so the branches stay. Both slots, inventory in slots/map-B.md section 2.
- Report #602 (Cloudflare tokens checked late): not this class.
- A converter per old plan shape and a plan version marker (scope 1b, foreclosed).
- Per-site replan inside a partly deployed network (scope 2b, foreclosed). It needs the operator's scope decision reopened.
- A config edit before first deploy: it halts `CONFIG_HASH_MISMATCH` today and stays that way. The earlier lock keeps config bytes, hashes and seeds (satellite-config-evolution, satellite-current drip-inputs, the #518 correction). The replan route takes code and pool fixes with the config unchanged.
- Report #583 (topics picked without the site's theme): its own chart, topic-theme-fit, on the session's list (scope 3a). A topic fix reaches new plans directly. Bringing it into an already planned network uses this chart's route.
- Whether early repair on a never-deployed site should stop opening cycles once replan works. It reopens the earlier predeploy-repair lock. Recorded only, the operator's to raise.
- Three limits found in the edges fork, recorded only because each would change what blocks (forks/edges.md `## Findings`): no lock between a plan run and a deploy, no stop for a build made from half-written plan files, and the ledger lock has no recovery from a killed writer.
- Report #606 (planned domain availability is first checked at purchase, after all build work), seen at the handoff destination check 2026-11-11: a partial match, recorded only. Its ask is an earlier availability check, which is its own outcome. Its recovery steps (a changed planned name must reach schema.json and the built site) are what this chart's address work removes. Not imported: the operator said no new issues this session.

## Pending steps

none

## Mode record

- mode 2026-11-11T12:35:25Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6e4e833c-9a93-4791-a195-0acdf7e5cd9d.jsonl: handover 2026-11-11T12:35:25Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/door-reset.log: attended next in-flight-plan-upgrade; consultants B t131 fw-slot-b (door-created, recipe codex, gpt-6.1-sol, high; restart it with an empty context before this chart's first exchange); signposts issues/chart/framework-systemic-wins/forks/signposts.md; instructions (1) operator 2026-11-10 door pane t3k, verbatim "Also, make sure to respawn slot b agent (codex).", scope: the session keeps a codex slot B; (2) operator 2026-11-10 and 2026-11-11 door pane t3k, verbatim "elid" after each round and once "elid, dumb it down even more.", scope: wording of operator rounds in this session (A's reading: write every round in the simplest words from the first showing); every other operator answer is in the signposts record's Taken and Needs
- mode 2026-11-11T12:36:20Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9a3a350d-fad3-445b-b716-c563cd22fcb1.jsonl: continue attended (handover 2026-11-11T12:35:25Z)
- mode 2026-11-11T13:32:45Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9a3a350d-fad3-445b-b716-c563cd22fcb1.jsonl: on autopilot (operator answers were given for the signposts, A answers every fork after); handed in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit; consultants B t13z fw-slot-b (door-created, codex, gpt-6.1-sol, high); no new intake is imported, operator words in INTAKE.md `## Source: operator 2026-11-11 autopilot switch-on`

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-11-11 autopilot switch-on`
- consultant: B t13z fw-slot-b (door-created, codex, gpt-6.1-sol, high)
- signposts: operator — original in issues/chart/framework-systemic-wins/forks/signposts.md
- route: lifecycle
- handed off: issue site-address-binding (sources #592): site-address-lookup, renderer-address-binding. Issue predeploy-replan: content-prep-forecast, predeploy-replan-route, replan-walk. Split and handoff review answered by A (two issues, by destination). Slot B's leaf review F1 to F12 (slots/leaf-review-B.md) and final-shape check F13 (slots/final-shape-B.md) are applied. content-prep-forecast was added after F7 as a prerequisite leaf: the preview needs content prep's real answer and no read-only one exists. One held difference, recorded in the route leaf's design: B read "the preview writes nothing" as no temporary write, A decided a scratch directory outside the network that is removed meets it, and B's final-shape check returned no disagreement. `akrogon preflight` exit 0 at origin/main df3d5a85a9, `akrogon status` exit 0 after the writes.
- recorded only: `akrogon status` at handoff shows leaf finding-remedy-records (chart writer-checker-rule-source) in `failed`: "recorder failed before any paid session on the advance-phase manifest admission rule (upstream machinery); one granted invocation consumed". Outside this chart. The operator's to confirm as intake.
- recorded only: main moved from cd21483bd5 to df3d5a85a9 during charting. The test-based proofs P8 to P15 were run again there with the same results (forks/replan-contract.md). The probes P1 to P7 were not.
- usage: chart in-flight-plan-upgrade - operator wait 133.9 min, operator turns 4; A=272096, B=166570 output

Handed off 2026-11-11
