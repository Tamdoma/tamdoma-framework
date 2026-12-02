# What record-design-step takes as input (#950)

## Question

### 1 · Should the step-recording command need anything besides the handoff file it records?

After each design dispatch the orchestrator runs `record-design-step.ts` to log cost and time. The documented command (`.claude/skills/design-satellite-homepage/SKILL.md` `## Phase lane` step 4) fails because it leaves out `--network`. The handoff file the command already receives holds the network id, the site, the revision and the kind of step, and two workflow scripts each copy the code that pulls those out.

Research: better-than-training · `record-design-step.ts` (log path from `--network` or `DESIGN_LOG_PATH`), `design-prep.ts` `planHandoff`/`siteHandoff`/`emitDisplayCopyHandoff` (all carry `inputs.network_id`; site ids end `-c<cycle>-r<revision>`; repair handoffs carry `inputs.repair`), `record-homepage-chain.ts` `recordStep`, `run-satellite-live-replay.ts` `recordDesignStep`, read 2026-12-01 · the handoff already holds every value the flags carry · turned the question from "add the flag" into "drop the flags".

- **1a (recommended)** The command becomes `bun .claude/skills/design-satellite-homepage/scripts/record-design-step.ts --handoff <path>`. The script reads network, site, revision and step from the handoff. `--network`, `--site`, `--revision`, `--step` and `DESIGN_LOG_PATH` go away, and so do the two copied derivations in the workflow scripts. It wins because there is one place that knows these values.
- **1b** Keep the flags; the script falls back to the handoff's network id when `--network` and `DESIGN_LOG_PATH` are missing. Smaller diff, but three log-location rules with an order, and the copied derivations stay.
- **1c** Add `--network <id>` to the SKILL.md line. One line, but it patches the doc copy and the next caller hits the same gap.

```text
1a                          1b
+------------------------+  +------------------------+
| --handoff <path>       |  | --handoff --step       |
|   -> network, site,    |  | --site --revision      |
|      revision, step    |  | [--network|ENV|handoff]|
| callers: path only     |  | callers: derive 3 args |
+------------------------+  +------------------------+
```

Pitfalls avoided: a handoff missing a needed field stops with a typed exit naming that field (done-criterion). Site rows take the revision the handoff dispatched (`-r<n>` in the id), so a dispatch that failed before saving no longer logs the old revision. Plan and display-copy rows log `revision: null`. Tests stop using the env var and run the script inside a temp git repo, which `repo-paths` `detectRepoRoot` already treats as the repo root (both workflow callers already run this way).

Reply `1a`, or a numbered free-text answer.

Challenge check
C first wanted to keep the flags and env var with a precedence order, so synthetic-handoff tests would not break. C withdrew this in its rebuttal: under signpost 4a, test fixtures follow the producer's shape. B first kept `--step` and withdrew it once shown that `inputs.repair` is on the handoff. No disagreement remains.

### Carries

- Signposts 5a, 6a, 4a, 3a, 7a (forks/signposts.md `## Taken`).
- Operator's words: remove redundancy, no code stacked on code (INTAKE.md `## Source: operator door message 2026-12-01`).

## Findings

- Map: slots/map-A.md, map-B.md, map-C.md; merged slots/map-merged.md; rebuttals slots/map-rebuttal-B.md (R1–R5), map-rebuttal-C.md (F950 pitfalls 1–3).
- Step rule (A,B,C): route `network-plan` → plan; skill `write-satellite-content` → display-copy; `inputs.repair` present → repair; else design. Site: `work.items[0].unit_id` for every kind, as both workflow callers log it today (plan logs `network-plan`, display-copy and site units log the site id) (A; C noted the plan unit id).
- Revision rule (B R3, C): today's caller pattern `/-(\d+)$/` never matches site ids (`-c1-r1`), so site rows take the manifest revision only. The dispatched revision is in the id. Parse `-c<n>-r<n>` for design and repair; null for plan and display-copy.
- `DESIGN_LOG_PATH` is set only by `design-step-log.test.ts` and `record-design-step-timing.test.ts` (A,B,C).

## Charting proofs

Free observations, A, 2026-12-01, main 01b06a57e2, bun 1.4.5, identity: local checkout, no secrets.

- P1 · `env -u DESIGN_LOG_PATH bun .claude/skills/design-satellite-homepage/scripts/record-design-step.ts --handoff x.json --step repair --site site-3 --revision 2` → `no log destination: pass --network <id> or set DESIGN_LOG_PATH`, exit 2. Cleanup: none needed. Limits: shows the failure only.
- P2 · `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` → 83 pass. Its assertions pin the plan id `homepage-design-<net>-plan-<n>`, site id `homepage-design-<net>-site-1-c1-r1`, `inputs.repair` on repair handoffs, `network_id` in the fixture handoffs. Cleanup: test temp dirs. Limits: display-copy handoff `inputs.network_id` is read from `emitDisplayCopyHandoff` source, not asserted by a test.
- P3 · `bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` → 2 pass; `bun test ./.claude/hooks/tests/record-design-step-timing.test.ts` → 4 pass. Limits: both set `DESIGN_LOG_PATH`; they show the current contract, not the new one.

## Taken

A's pick under Full autopilot, 2026-12-01, not operator words: **1a**. Signpost 5a decided it: a script finds what it needs from its own inputs, and the second copies go. Operator values: remove redundancy. Rejected 1b (three location rules and kept copies), 1c (patches the doc copy). Consultants: B 1a after R1, C 1a after its rebuttal. No standing dissent.

Binding parts: the command is `--handoff <path>` alone; the step, site and revision rules in Findings; typed exit naming a missing handoff field; `DESIGN_LOG_PATH`, `--network`, `--site`, `--revision`, `--step` removed; both workflow callers pass only the handoff; SKILL.md step 4 prints the full `bun` command; tests use producer-shaped handoffs inside a temp git repo.

Correction 2026-12-01, A's (final-shape check, slots/map-final-check-B.md D5, map-final-check-C.md 3): plan rows log `revision: null`, where today they log the plan generation through the callers' `-(\d+)$` match. No reader of the log's `revision` exists outside the two tests (B). The leaf owns this changed value. No handoff kind is missed (B, C).

Correction 2026-12-01, A's (leaf review, slots/leaves-review-B.md B1–B4, leaves-review-C.md): classification order is route `network-plan`, then skill `write-satellite-content`, then site unit (B4); callers keep reading the site for their own event ids (B1); `recordDesignSteps` drops its unused `networkId` parameter and its test handoffs carry `inputs.network_id` (B3); `record-homepage-chain.ts` is proven by diff and typecheck, since signpost 7a keeps that paid script from running (B2, C).
