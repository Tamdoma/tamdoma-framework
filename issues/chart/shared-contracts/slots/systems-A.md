# Systems pass, slot A (2026-10-10, abf845de2)

Method sources: practitioner · Donella Meadows, "Leverage Points: Places to Intervene in a System" (1999) and "Thinking in Systems" (2008): goals, rules and information flows beat parameters. Peter Senge, "The Fifth Discipline" (1990): archetypes Fixes that Fail, Shifting the Burden, Eroding Goals. John Sterman, "Business Dynamics" (2000): delays in feedback cause overshoot and late correction. Model-knowledge of these texts; no search run yet.

## Cross-chart mechanisms (one structure, many charts)

### X1 Proof goal is "fixture passes", not "works on a real host" (balancing loop with wrong target, Eroding Goals)
- Stock: unexercised real-world conditions (paths with spaces/%, FTS tables, subfolder apps, boot-time env, pinned CLI flags, real producer output shapes, real model ideation).
- Inflow: every skill shipped with fixture-only proof. Drain: consumer field reports, weeks later.
- Evidence: #185 preflight/index.ts:137,159 skips whoami under dryRun, so every test is dry; #196 export-raw.sql has no FTS table; #198 fixture `/repo/consumer`; #190 harness paths without spaces; #188 canned-llm-output plus regenerate-fixture.ts, no live path; #184 consumer interface written against its own shape, producer example never fed to it; #200 install-time verify passes in session env.
- Loop: B-loop "suite red -> fix until green" closes on the fixture, so it reports success while the real gap stock grows. Each field bug adds one more fixture (Fixes that Fail) -> pile grows -> verify slows (merge-gate X3).
- Leverage (information flow + rule): proofs bind to reality classes, not bespoke fixtures: (a) consumer tests consume the producer's real example/output (round-trip), (b) a shared hostile-environment matrix (space and % in path, minimal PATH, subfolder app) every script-running skill runs under, (c) dry-run may not skip the step it is meant to validate (a dry run calls the read-only form). Breaks later: matrix runtime cost; needs a pile rule so it replaces, not adds, fixtures.
- Charts: satellite-deploy-truth, satellite-maintenance, emdash-fleet-hosts, test-paths-with-spaces, emdash-convert-fit.

### X2 Producer and consumer hold separate copies of one contract (Shifting the Burden)
- Stock: undeclared contract pairs (writer field vs reader field, declared subroutine vs route, lock vs guard, schema const vs stored data).
- Evidence: #184 dilutors pages[] vs urls; #188 network-root config nobody writes; #183 subroutine declared, no route; #192 lock dropped pins, guard still requires them; #177 registry schema checked in bring-up only; #176 output_dir base read two ways; #180 internal values promoted to handoff inputs; #194 schema const vs frozen data.
- Loop: consumer hits a mismatch -> local patch in consumer (Stopsol #181 #183, seebeyond #196-#200, #195) -> consumer runs, framework never learns -> next update collides (#195 unmatched-overlap). Burden shifts to consumers; the fundamental fix (one contract both sides read) atrophies.
- Leverage (rule): each contract has one owner file read by both writer and reader; contracts:verify cross-checks writer outputs against reader inputs (routes vs declared subroutines, guard rules vs lock-derived frontmatter, handoff inputs vs subroutine-internal values). Breaks later: a large checker that becomes its own maintenance stock; scope it to declared pairs.
- Charts: workers-deploy-run, analytics-apply-declined, satellite-deploy-truth, satellite-maintenance, script-lane-effort.

### X3 Failure found at the most expensive point (feedback delay)
- Evidence: #177 crash after operator checkpoint; #178 fails at build poll after Worker created; #185 only on first real deploy; #201 404 for months; #203 found via Clarity; #207/#212 lint found at 15-35 min serial merge; #209 red run keeps running.
- Loop (R): late failure -> merge bounce -> queue longer -> base drifts further -> more DRIFT bounces (#207: 50-235 commits behind). Sterman: long delays in a correcting loop produce overshoot.
- Leverage (feedback delay): run each check at the earliest point it can fail (prep validates what bring-up needs; seats run what merge would fail on cheaply; merge stops at first red). Breaks later: earlier checks duplicate later ones unless merge_covers and one check list stay in sync.
- Charts: merge-gate, workers-deploy-run, satellite-deploy-truth, storefront-build-quality.

### X4 Site quality lives in consumer commits, not framework rules (knowledge stock leaks)
- Stock: store-specific fixes (Face Med 7 commits) that the next build relearns. Goal of current gates: page builds and matches spec; buyer outcome (tap works, buy button visible, link resolves, image small) unmeasured.
- Leverage (goal): gates measure visitor outcomes on rendered output, not spec conformance. Breaks later: viewport overfit, false fails.
- Charts: storefront-build-quality, product-facts-intake.

## Per chart (short)
- workers-deploy-run: X2 + X3. Root: prep and bring-up each own a partial view of one deploy contract. Leverage: one deploy-input contract validated in prep with bring-up's schema; source-on-remote proof before any Cloudflare write.
- analytics-apply-declined: X2. Root: handoff schema flattens subroutine-internal values into dispatch inputs (validate-handoff-schema.ts:1334 per B); write gate keyed to phase not to declared output. Leverage: separate external inputs from internal state in the manifest model, framework-wide (other skills likely share it).
- satellite-deploy-truth: X1 + X3. Leverage: real served-URL self-check after deploy (GET canonical expects 200); dry run exercises whoami read form.
- satellite-maintenance: X2. Root: frozen policy promises shutdown, schema refuses its data. Leverage: versioned read-only loader as a rule for every frozen-version consumer.
- emdash-convert-fit: X1. Root: converter tested only on current-kit output. Leverage: fit-check as first step, plus real old-site fixture.
- emdash-fleet-hosts: X1. Shared root with test-paths-with-spaces: no hostile-environment matrix.
- test-paths-with-spaces: X1; candidate to merge into a systemic "hostile environment" leaf with emdash-fleet-hosts #198 #200.
- script-lane-effort: X2. Root: lock changed frontmatter, guard reads frontmatter with old rule; no check binds them.
- storefront-build-quality: X4 + X3.
- product-facts-intake: X4.
- merge-gate: X3 + X1 (pile). R1 bounce->queue->drift->bounce. B1 wrong goal: check list frozen at parity/contracts while verify grew (Eroding Goals). R2 field bug -> new suite -> longer verify -> slower merges. Leverage: one check registry where every suite declares its cheapest stage (seat, merge) and cost; merge_covers derived, not hand-kept; fail-fast at merge; timing recorded. Reopens verify-speed "no selector"? Only if stage declaration counts as a selector; recommend asking.

## Grouping proposal
Add one systemic chart, `proof-reality` (X1 + X2 mechanisms): hostile-environment matrix, producer-consumer round-trip rule, dry-run-must-exercise rule. Per-bug charts keep their concrete fixes and consume it. Or fold the rules into each chart's leaves (risks 6 different versions of one rule).
