# Design: log-facts-reader

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From log-contract chart fork log-template, Taken
Operator 2026-10-06: Round 22 "1a | 2a".

Reason (recommended, A,B): scripts read machine facts from one structured place, never from prose layout.

- Machine facts live in the existing log frontmatter (skill-log-template.md:1-11): coverage (complete, or residue with named obligations), per-unit results where phase-outcomes requires them, actual local-plan references. Requested route comes from the handoff. Body is free prose.
- One shared reader feeds completion (skill-completion.ts:152, log-coverage.ts) and phase sequence (validate-phase-sequence.ts:321,372). validate-log-route.ts drops the ## Summary heading, Coverage-last and Route-before-Summary rules (:81-129,158-168). It keeps function checks: skill resolves, referenced route and subroutines exist (:147-153,187-215), outcome valid, residue names obligations. Missing or contradictory facts are unresolved with a visible repair request, never treated as complete.
- One facts contract is injected through buildContext (context-build.ts:203-238,278-281,337-345, slot rendering included) and delivered to positional skills and script writers through their own paths (invoke-contract.md:129,133). Templates stop restating it: design-shape-extraction-batch SKILL.md:67-84, composition-slot-audit.md:126-134, the six batch skills and the impeccable phase subroutines in the intake, the skill authoring template.
- In-flight logs in the old format get an explicit conversion boundary.
- Composes with phase-outcomes close-rule, review-outcome, accepted-residue: accepted residue is not complete, no parallel acceptance store.

Foreclosed: body-line facts with a tolerant parser (1b); template-only fixes keeping form HALTs.

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O4a: debate 'no', phase plan.synthesis.

### Explicit exclusions
- log-contract chart fork deliverable-list Taken (verify declared obligations, triage, the visible notice, the A reply) belongs to deliverable-obligations. This leaf only provides the reader those checks consume.
- Unit outcome evaluation, the retry helper, and close/admission rules belong to phase-outcomes (unit-outcome-evaluator, residue-triage, phase-close-obligations). This leaf defines the per-unit fact fields and reads them. It does not judge outcomes.
- Placeholder scanning stays with placeholder-scope.
- Raw residue parsing at `skill-completion.ts:156` is switched to this reader here. split-phase-gates leaves edit the same file for gate binding, which is file overlap only.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Writer and checker share one rule definition:
  - The facts contract is one schema next to the reader.
  - The text injected into worker context is rendered from that schema. No hand-copied second version is kept.
  - The tests keep independent expected facts for each sample log.
- Cheapest sufficient test: the reader is tested at the hook boundary with real log files (the #136 and #142 bodies, a no-Summary log, a contradictory log, an old-format log). The context render is tested through `buildContext` output.
- Pending-write test (B): a first Write and a facts-changing Edit go through `index.ts` as real PreToolUse payloads, so an old disk revision can never stand in for the proposed bytes.
- Prompt change: this leaf changes model-read instructions (the injected contract, and template text removed). So it runs one real worker call through the reader (done-criterion 7), launched with `skipPermissions: false` in the trusted consumer with a Sonnet 5.5 child per the 2.1.292 launcher proof (verifier-boundaries chart) (B) and records it with model, date and capture command. The recording is re-recorded, never hand-patched. No merge depends on a live model run.
- Deleting tests: the `validate-log-route` tests that assert Summary/Coverage placement are deleted because they assert a retired form rule. The function-check tests stay.
- Fail-first: the #136 and #142 logs fail at HEAD and pass after the change.

## Leaf architecture
- Owned surfaces:
  - a new shared reader module under `.claude/hooks/infrastructure/` (it replaces the body parsing in `log-coverage.ts`)
  - `skill-completion.ts` (coverage read)
  - `validate-phase-sequence.ts` (`:321,372`)
  - `validate-log-route.ts`
  - `.claude/workflow/templates/skill-log-template.md`
  - `context-build.ts` contract injection
  - `invoke-contract.md` positional and script-writer delivery
  - the template restatements listed in the Taken
  - the conversion boundary
- Literal interface (B). Field names may be refined in planning, but these meanings are fixed. This is the contract G1 unit-outcome-evaluator and G2 agent-content-extraction consume.
  - `parseLogFacts(content, context) -> LogFacts` (B). Pure. It parses supplied bytes only and never reads disk. A missing or contradictory fact raises a named `UnresolvedLogFacts` error carrying the repair request.
  - `readLogFacts(logPath, context) -> LogFacts` (B). Disk wrapper for post-write consumers. It reads the file and calls `parseLogFacts`, with no logic of its own.
  - `LogFactsContext` (B): `skill`, the requested `route` and its subroutine entries, and the dispatched `unit_ids[]`. All come from the dispatched handoff (`resolveHandoffRouteEntries`, `infrastructure/handoff-route.ts:106-112`, with the handoff found through `pretool/declared-output-window.ts` for the log path). The route is not a log fact.
  - `LogFacts` has these fields:
    - `skill`
    - `outcome`
    - `coverage`: complete, or residue with `obligations[]`
    - `units[]`: `unit_id`, `result` and `outputs[]`. The ids equal the context's `unit_ids[]` exactly (B). Each unit keeps its own result and outputs whatever the coverage is (B). A dispatch without units has empty `unit_ids[]` and empty `units[]` (B).
    - `units[].result` is one of `done`, `failed` or `not_run` (A,B, G1 review F1). `done` means the work was performed and reported, including a review with a negative judgment. `failed` means attempted and not finished. `not_run` means not performed. A worker that skips a dispatched unit lists it as `not_run`, because an omitted id is refused.
    - `units[].findings[]`: the unit's domain findings, empty when there are none (A,B). unit-outcome-evaluator hands them to residue-triage.
    - `inventory[]`: the dynamic output paths the producer declares
    - `local_plans[]`: each id must resolve to a subroutine file of the context's skill (B)
- Callers (B):
  - `validate-log-route.ts` (PreToolUse, `index.ts:107`) calls `parseLogFacts` on the proposed content. For Write that is the tool's content. For Edit it is the post-edit content `index.ts:196-216` already reconstructs.
  - completion (`skill-completion.ts:152-156`, `log-coverage.ts`) and phase sequence (`validate-phase-sequence.ts:321,372`) call `readLogFacts` after the write.
- Dependents rely on this interface:
  - deliverable-obligations reads `units[].outputs` and `inventory[]`.
  - unit-outcome-evaluator reads `units[]`.
  - agent-content-extraction reads worker log facts.
- Not changed: anything in the issue tracker, the deliverable verification logic (deliverable-obligations owns that), the phase-outcomes acceptance store.
- Designed from framework HEAD 09f8b8047. Stopsol's local patches are not ported.
