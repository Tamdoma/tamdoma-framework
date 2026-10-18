# Design: check-defect-statements

## Binding decisions, verbatim
Source chart: issues/chart/agent-latitude (CHART.md, INTAKE.md, no GitHub identity). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 2026-10-16 at main 1f2201dea, and the plan locates each place by function name.

Exclusions for this leaf: check retirement 1.1, 1.2, 1.4 and 1.5 belong to block-ledger; 3 is akrogon work (Tamdoma/akrogon#95) and a chart Pending step; 4.1 belongs to outcome-delivery and 4.2 to output-dirs-after-admission. Admission items other than 1.2 belong to new-rules-pilot; 1.2 is copied because each kept check enters retirement with the defect it prevents.

### Fork: Check retirement (issues/chart/agent-latitude/forks/check-retirement.md), items 1 (lead and 1.3), 2

#### Taken
2026-10-16, operator: "1a | 2a | 3a |" (after one plain re-explanation).
1. 1a: record blocks automatically; judge them later; no presence check for the defect sentence (A,B; C held 1b).
   3. Each blocking check states, where it already lives (rule file, gate entry, coverage kind table, test name), the concrete outcome it prevents and one valid variation it must accept. No registry, no comment grammar, no presence check: a missing or empty statement is a review finding. Reason: this chart adds no blocking check without a recorded defect, and "prevents problems" passes a presence check (A,B).
   Foreclosed: 1b a mechanical presence check for the defect sentence.
2. 2a: the operator decides every change to what blocks; nothing changes by itself (A,B; C held 2b).
   1. A review starts on any of: a confirmed block on valid work, a replaced boundary, a removed guarded path, or a quarterly listing of checks with no block line for a quarter (exposure shown where known, otherwise "unmeasured"). "Probation" means queued investigation; the check keeps blocking until the operator decides. An overdue review produces a proposed change, never an effective one.
   2. Outcomes: keep; demote to a note at the one live review step that uses it; retire, deleting the check with its exclusive tests while a behavior case stays in the surviving owner when the defect is still possible.
   3. Protection checks (identity, target, approval, secrets, destructive or public effects) are defined by the behavior they guard, never by an annotation, are never listed for quiet, and are kept while a known-bad case is still refused.
   4. Reason: Tricorder (ICSE 2015) requires near-zero false blocks for build-breaking checks and puts noisy analyzers on probation decided by people; the SRE book (2017) lists rarely exercised alerting for removal about once a quarter. The manual outflow never ran because blocks were never recorded; 1a fixes that. Contradiction shown to the operator: Google's flaky-test tooling quarantines automatically with a human-owned bug (C, Google Testing Blog 2016-05-27).
   Foreclosed: 2b automatic demotion when a presented check is not renewed.
Carries satisfied: [admission](admission.md) Taken 1a's kept checks enter retirement through 1.3 here; [file shapes](file-shapes.md) Taken 3a reopens a closed shape on ledger evidence through 1.4 here.

### Fork: Admission (issues/chart/agent-latitude/forks/admission.md), item 1.2 only

#### Taken
2026-10-16, operator: "1a | 2a | 3a | 4a" (after one plain re-explanation).
1. 1a: thin admission on the receiving procedure's own contract (A,B,C after rebuttals).
   2. Kept unchanged in both pilot arms: lease, pending reconcile, effort pin, host-version floor, resume and retired dispatch, DONE-log collision, output paths and the declared-output window, slot claim, checkpoint and user-phase gates, phase sequence, browser-path policy, operator invariants, dispatch-time fit (context build and page budget), the skill-side identity, target and approval checks (`deploy-core.ts:2155-2172`, `setup-core.ts:622-625`), and the `deploy_action` pin (enum check `validate-handoff-schema.ts:972-975`, test `validate-handoff-schema.test.ts:4302-4320` stays green; removing the flatten must not widen a route's pin to the skill-wide action set).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- The leaf changes statements, not behavior. No test is added: check retirement 1.3 forecloses a presence check (1b), and the statements are judged by the reviewer against the report's list (criterion 1).
- Criterion 3 is proven by the diff (statements only) and by the gate runner still loading each edited gate file, which the existing gate tests and `checks` already exercise.
- No machinery is added.

## Leaf architecture
Inventory at 4eb9edec6 (door Explore 2026-10-16, spot-checked):
- Enforcement rules: 11 files in `.claude/hooks/infrastructure/enforcement/rules/` (`browser-path-policy`, `checkpoint-gate`, `context-embed`, `handoff-schema`, `manifest-enforcement`, `parallel-execution`, `pending-halt`, `pending-log-read`, `phase-sequence`, `user-phase-gate`, `verification-gate-failure`). The `Rule` interface (`.claude/hooks/types/index.ts`) has `id`, `appliesTo` and `run`, and each file's purpose sits in a header comment. The statement goes in the header comment as plain text.
- Non-engine block sites: `runAdmission` and `main` in `.claude/hooks/pretool/pretool-skill.ts`, `main` in `pretool-read.ts` and `pretool-bash-lease.ts`, and `preWriteValidation` in `.claude/hooks/index.ts`. The statement goes beside each refusal. Invalid hook input and fail-closed error exits are one check each.
- Gate entries: 38 blocking entries in five files (`dev-build-astro` 15, `dev-build-emdash` 16, `dev-create-pitch` 3, `arch-create-analytics-config` 2, `design-create-design-system` 2), each with `id`, `routes`, `blocking`, `script`, `args`, `description`, `timeout_ms`, under `"$schema": "verification-gates-v1"`.
- Finding kinds: 23 members of `CoverageFindingKind` in `.claude/hooks/infrastructure/phase-contracts-coverage.ts`, 5 emitted there and 18 through `makeCoverageFinding` in `.claude/workflow/scripts/contracts-verify.ts`.
- Repository-invariant tests: listed by the plan from the `checks` commands (`framework:verify:cheap`).

Consumers of the changed state:
- The gate runner reads `verification-gates.json` (`skill-completion.ts` and its gate runner). Open for the plan: whether the `verification-gates-v1` shape accepts a new field or the statement goes into `description`; no new field is added if the loader or a schema would reject it.
- contracts-verify reports and the hook output may print rule descriptions. A header comment changes no output.

Exclusions:
- The handoff validator's individual refusal codes in `.claude/hooks/validation/validate-handoff-schema.ts` (over a hundred sites) are covered here by the one `handoff-schema` rule statement. new-rules-pilot rewrites admission and states the defect of each admission check it keeps or adds.
- `pending-log-read` (removed by outcome-delivery). `pending-halt` is included, because its removal in new-rules-pilot depends on the pilot bar.
- Block lines (block-ledger); review and retirement decisions (operator, check retirement 2).

Open for the plan:
- Which tests in the `checks` commands are repository invariants rather than product behavior tests, named with their file and test name.
