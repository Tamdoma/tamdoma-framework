# Position

The implementation brief is still a scaffold, so the first implementation-plan synthesis must turn the approved planning decision into an execution-grade closeout contract before any `implement-issue` run starts. The implementation should stay read-mostly and evidence-first: derive inventories from live surfaces, record what the tree proves, and only apply tiny Part III-safe repairs when the evidence makes the behavior-preserving case explicit. `.claude/docs/quality-standards.md`

The highest-risk failure mode is not a missed prose polish; it is a closeout that looks green while proving the wrong thing. `framework:verify` is useful but not complete for this leaf because the root script table shows supplemental lanes outside the umbrella, including browser-core, hook-specific, validator, and identity/sync lanes. `package.json`

The reference-index lane must not be satisfied by `docs:audit-drift` alone: the npm alias runs `--self-test`, while the audit script also exposes real `<base-ref> <head-ref>` and `--worktree <slug>` modes that produce row verdicts. `package.json`; `issues/.scripts/audit-reference-index-drift.ts`

The implementation should preserve the planning synthesis's closeout identity correction. Live series state has leaf 18 in `I-draft` and leaf 19 still open in `P-draft`, so wording must say the original 18-leaf polish sweep is complete, not that the series container is closed.

# Recommended Direction

Synthesize the implementation plan around six ordered stages.

Stage 0: closeout preflight. Re-read live series state, `SERIES.md`, `package.json`, and the approved planning brief; confirm the dependency barrier still holds for leaves 1-17 and that leaf 19 remains outside the closeout claim. Use lifecycle state from the control root, not any worktree snapshot, because issue worktrees are implementation roots while the primary checkout owns authoritative lifecycle state. `.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`; `issues/.scripts/lifecycle.ts`

Stage 1: baseline and gate matrix. Build the gate matrix from the live `package.json` script table plus prior-leaf evidence, classify umbrella-covered versus supplemental lanes, then run or explicitly caveat each lane with command, exit code, ref context, and what actually ran. Browser-core stays a separate lane because the root scripts delegate into `.claude/browser-core`, whose package defines its own `test` and `test:integration` commands. `package.json`; `.claude/browser-core/package.json`

Stage 2: reference-index audit. Run `audit-reference-index-drift.ts` in real diff mode or `--worktree` mode, not only the npm self-test alias; repair only rows the script marks `inline-repair-eligible`, and record `route-back-required` or `ambiguous` rows as report findings. `issues/.scripts/audit-reference-index-drift.ts`

Stage 3: frozen-token consistency work. Build the in-leaf frozen-token exclusion filter before any terminology edit, using prior leaf freeze maps, live matcher surfaces, and the Part III freeze list. Keep the sweep read-only until the exclusion list exists. This is an execution discipline, not a new permanent registry. `.claude/docs/quality-standards.md`

Stage 4: targeted reconciliation. Handle the spawn-lane copy-count item as a named lane, not a side quest: test whether each reference remains reachable in every current read context, reduce only where that evidence holds, and use the workflow forbidden-phrase test plus canonicalization-related gates as tripwires. The canonical spawn lane remains the `Agent`/`Task` normalized lane described in the framework docs. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`

Stage 5: closeout report and broadcast. Write `issues/open/polish-framework-quality/CLOSEOUT.md` after the matrix, index, terminology, spot-check, spawn-lane, and deferred-finding evidence exists. Then prepare the broadcast, dry-run first, and send only after the report exists; never print or persist webhook values. `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`

# Risks

- The current implementation plan still says "To be synthesized"; executing from it would skip the actual contract even though the planning brief is detailed.
- A copied gate list can under-run the live suite. The implementation must derive from `package.json` at execution time, then record skipped environment-dependent lanes honestly. `package.json`
- Terminology edits can damage parser contracts if the exclusion filter is late or informal. Machine-parsed rows such as canonical data-source variants are live regex consumers, not ordinary prose. `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- The broadcast can overclaim. The report and message must use "18-leaf polish sweep complete" unless live lifecycle state changes before send.
- A red closeout gate is not automatically in scope to fix. Repair only the one-line, behavior-preserving class; otherwise record and escalate under the closeout report. `.claude/docs/quality-standards.md`

# Simpler Alternative

The smaller path is a report-only closeout: derive the gate matrix, run the real drift audit, write `CLOSEOUT.md`, and broadcast, but do no terminology edits, no spawn-lane reduction, and no stratified spot-check. I do not recommend that as the default because the approved planning brief names those reconciliation lanes as this leaf's unique value. It is a valid operator-approved descope if execution cost becomes the blocking concern.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into a staged execution plan before any implementation work starts.
- [ ] Preserve the planning decision's eight-step order while making command surfaces, artifact outputs, and stop conditions concrete.
- [ ] Require Stage 0 live-state preflight and use the control-root lifecycle state for the closeout identity claim.
- [ ] Generate the gate matrix from `package.json`; include supplemental lanes outside `framework:verify`.
- [ ] Treat browser-core as a separate lane with its own package scripts and environment caveats.
- [ ] Run reference-index drift in real audit mode or worktree mode; do not accept `docs:audit-drift` self-test as the tree audit.
- [ ] Build and record the frozen-token exclusion filter before terminology edits.
- [ ] Make spawn-lane reduction a named evidence-gated lane with workflow and canonicalization tripwires.
- [ ] Record spot-check sample selection before reviewing sampled files.
- [ ] Aggregate deferred findings from both implementation plans and exported evidence artifacts.
- [ ] Write `CLOSEOUT.md` before composing the broadcast.
- [ ] Dry-run the broadcast before sending and keep webhook values out of artifacts and terminal output.

## Rebuttal Addendum

Claude's implementation position improves the execution contract in three material ways, and synthesis should adopt them.

First, the baseline-before-writes matrix is not just extra caution. The planning brief requires inherited identity failures to be reported as leaf-17 regressions, and a final-only gate run cannot distinguish inherited red from self-inflicted red. A baseline run on the untouched closeout tree, followed by a final run after this leaf's repairs, is the smallest evidence structure that supports that attribution. `.claude/docs/quality-standards.md`; `package.json`

Second, Claude correctly caught that my independent position overstated the current `framework:verify` gap. The live script table now routes `framework:verify` through `hooks:verify`, and `hooks:verify` includes `hooks:typecheck`, `hooks:selftest`, and `hooks:parity`; those lanes are umbrella-covered transitively today. The implementation plan should therefore require live derivation plus transitive expansion, not carry forward either consultant's static list. `package.json`

Third, leaf-local `implementation/evidence/` files are a good execution pattern for this closeout. They are not new framework tooling; they are issue artifacts that preserve the gate matrix, baseline/final run facts, exclusion-filter sources, sample draw, and per-fix evidence until `CLOSEOUT.md` can be composed from facts instead of session memory. This fits the planning brief's artifact-backed residue model and the quality standard's parity-per-change discipline. `.claude/docs/quality-standards.md`

I would keep one boundary sharper than Claude's wording: consult artifacts and lifecycle phase writes stay in the primary checkout, and lifecycle state must be read from the control root. If implementation later uses a managed worktree for code edits, the worktree's copied `issues/open/**` state remains an inert snapshot; the closeout plan should phrase execution location in terms of which surface is authoritative for each action, not as a blanket rule that every action must run in one checkout. `.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`; `issues/.scripts/lifecycle.ts`

The synthesis should merge Claude's five-phase shape into the implementation plan: preflight and live derivation, baseline matrix, writes with targeted tripwires, final matrix with baseline diff, then report and broadcast. It should also preserve the planning synthesis's existing safeguards: real drift audit rather than `docs:audit-drift` self-test, frozen-token exclusion before terminology edits, spawn-lane disposition with reachability evidence, deterministic spot-check before review, and dry-run-first broadcast without webhook exposure. `issues/.scripts/audit-reference-index-drift.ts`; `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`; `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`

## Addendum Log

- Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live codebase grounding only; peer implementation file not read (2026-07-05).
- Rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum was not read (2026-07-05).
