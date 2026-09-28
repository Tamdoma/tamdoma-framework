# Rebuttal C: disputes against map-merged.md

Slot C, 2026-09-28. Every URL below was read today. Repo lines are from main at ccf636557. Agreement is not restated. Items marked "C withdraws" correct a tag the merged map attributes to C.

## Research and framing

### X1. M5, quote "Tuning effort is often a better lever than switching models." (A)
Not on either page it would come from. The effort page (https://platform.claude.com/docs/en/build-with-claude/effort) and the Sonnet 5.5 prompting guide (https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5) say effort "is the main control for how much Claude Sonnet 5.5 thinks" and nothing about switching models. Correction: drop the quotation marks or attach the URL it came from.

### X2. M4, "Anthropic-hosted testimonials favor Sonnet for scoped implementation and simple reviews." (B)
The launch page (https://www.anthropic.com/claude-sonnet-5-5) testimonials compare with Sonnet 5 (CodeRabbit, Slack, Balyasny), with Opus 5 not 5.5 (Base44: "scored level with Opus 5"), or name no model (Epic: "a higher-tier model"). None mentions reviews. Correction: the testimonials are evidence for "better than Sonnet 5", not for "no quality loss vs Opus 5.5", and cannot support any candidate row under the operator bar.

### X3. G2 and the B "high trial" rows for judgment skills (design-create-mockup, design-variant-batch, test-audit-design-impeccable, test-rendered-satellite-batch, arch-create-wireframe, arch-design-landing-wireframe)
The only Opus-parity statement Anthropic makes is effort-bound: "On several benchmarks, Sonnet 5.5 at Max effort even performs comparably to Opus 5.5" and "It complements Opus 5.5 best when running at lower effort settings" (launch page). Max is out of scope by correction 2. Correction: a high trial on these rows starts with no vendor evidence of parity at any allowed effort. Keep them as "keep Opus" rather than "split", and run a trial only if the operator wants to fund a negative result.

### X4. G4 writing start effort, medium (B)
Prompting guide, read today: "Start at high, the default on the Claude API, unless your workload is agentic or latency-sensitive" and "At low and medium, on long agentic tasks, it's more likely to stop and check in with the user before it finishes." A batch writer is a forked worker with no operator to answer a check-in. Correction: writing starts at high. Medium is only a step-down after a paired record at high passes.

## Live surface

### X5. M10 path for inject-context.ts
The file is `.claude/skills/_shared/scripts/inject-context.ts`, not under `.claude/workflow/scripts/` where M8 groups the other scripts. The render function is lines 269 to 291: it strips the worker's frontmatter (line 280) and never reads the worker's `model:`. Substance of M10 stands. Correction: cite the path so a reader of G3 opens the right file.

## Classification

### X6. Lifecycle satellite actions, medium "because they move state and hold operator gates" (B)
The gates are in scripts, not in the model. `admin-satellite-approve/SKILL.md:44-49`: the skill runs `scripts/resolve-gate.ts`, which requires `overall_status: pass`, enforces the evidence TTL, and calls `resolveCheckpointGate`. Line 39: `GATE_INTENT_MISSING` and `GATE_INTENT_MISMATCH` are script refusals. `admin-satellite-decommission/SKILL.md:38` crosses to `admin-satellite-network-decommission` through `handoff-resolver.ts`. The model reads a handoff, runs one script, writes a log. Correction: low. No quality loss is shown by identical script exit codes and log content on a replayed handoff.

### X7. dev-cf-pages-deploy, keep Opus because irreversible (A)
`dev-cf-pages-deploy/SKILL.md:163-186`: every lane is a script run (`run-per-site.ts`, `run-network.ts`, `run-per-pitch.ts`) and "production deployment stays owned by `scripts/deploy-core.ts`" (line 166). The model cannot make the deploy more or less reversible. Correction: low, same evidence as X6.

### X8. dev-cf-workers-deploy, low (C). C withdraws low.
`dev-cf-workers-deploy/SKILL.md:170` `prep/emit-deploy-config` emits `deploy.yaml` and `wrangler.jsonc` from a library lookup (lines 140-142), and line 179 is a DNS cutover behind `confirm_cutover` (lines 116-118). That is config generation, not a script relay. Correction: medium, evidence is a byte-diff of the emitted `wrangler.jsonc` and `deploy.yaml` against the Opus run on the same handoff.

### X9. admin-create-resume-state, low (A,C). C withdraws low.
`admin-create-resume-state/SKILL.md:108-110`: the worker classifies every carried decision by authority (`operator`, `framework`, `judgment`) with authority-specific evidence, then merges live and archived registers with retirement rules. That is judgment over session state, not a script wrapper. Correction: medium, and only after a paired record shows identical `decisions_register` counts and schema validation on the same parked workspace. B's "keep Opus or medium" is closer than A and C.

### X10. arch-define-entity and arch-plan-satellite-network, keep Opus (C). C withdraws.
`arch-define-entity/SKILL.md:73-76` runs `scripts/generate-persona.ts` and the checklist at line 102 says "No LLM calls were made by the skill pipeline". `arch-plan-satellite-network/SKILL.md:43`: "no model judgment on the deterministic path. Both routes are thin wrappers". Correction: low, as B tagged them.

### X11. arch-differentiate-satellite-anatomy, "thin or retired" (B)
Not thin. `SKILL.md:88-104` instructs the model to derive a sha256 seed, draw page-kind counts inside bands, select pool records by seeded search, and build pages, in the prompt. `scripts/generate-sitemap.ts` exists but SKILL.md, process.md and kit never invoke it. Correction: this skill is a model-executed algorithm today, so the effort question is secondary to a correctness one that exists on any model. Keep it out of the first wave until the script is the executor.

### X12. test-check-batch, "mechanical candidate" (A)
`test-check-batch/SKILL.md:47`: "Compose each unit per its injected subroutine and the libraries", and "Never use Bash". The checks are model-composed audit categories for test-audit-deliverable, not script runs. Correction: not mechanical, and pool-coupled in any case. Side with B.

### X13. test-rendered-satellite-batch, "C also lists as medium candidate". C withdraws.
`test-rendered-satellite-batch/SKILL.md:3` and `:49`: the worker "judges every site unit" and reads capture files to "judge P1 and P2". That is visual judgment. Correction: remove the C medium tag. Row is keep Opus per X3.

### X14. design-create-design-system, keep Opus (C). C withdraws.
`design-create-design-system/SKILL.md:115`: "records client-supplied brand facts as production-grade tokens ... It invents no aesthetic", and line 277 defers creative decisions to the mockup skill. Correction: medium as A and B tagged. Evidence for no quality loss is a diff of `tokens.yaml` and `design-system.md` against the Opus run on the same brand inputs, which should be near byte-equal for a recording task.

### X15. design-create-compositions parent, keep Opus (C). C withdraws.
`design-create-compositions/SKILL.md:99-104`: the parent's own subroutines are `prep/page-planner` (classify pages by IA pageType), the two build subroutines, and `finalize/composition-validator`. The classification is bounded by the IA's pageType values and the validator is a mechanical gate. Correction: medium, evidence is the validator passing with the same composition set as the Opus run.

## Net effect on the split table

Rows that stop being split if the corrections above are taken: X6 (low), X7 (low), X8 (medium), X9 (medium), X10 (low), X13 (keep Opus), X14 (medium), X15 (medium). Rows that C moves to the keep-Opus side: X11, X12. Rows where C holds against B: X3, X4.
