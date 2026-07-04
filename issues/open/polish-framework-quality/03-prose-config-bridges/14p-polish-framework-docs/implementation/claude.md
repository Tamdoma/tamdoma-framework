# Position

Independent implementation position for `polish-framework-docs`, written from `implementation/plan.md`, the inherited `planning/plan.md` synthesis, and a live verification-surface check. The peer consultant file was not read.

The planning synthesis leaves no open decision forks; implementation planning is therefore about sequencing, artifact placement, and gate cadence. Three live facts shape the execution plan:

- `docs:audit-drift` already runs the auditor with `--self-test` baked into the npm script, so the plan's gate invocations are `bun run docs:audit-drift` as-is — no separate flag handling (`package.json:12`).
- `framework:verify` is a long composite gate that includes `docs:audit-drift`, `test:canonical-data-sources`, `test:canonical-section-coherence`, and the prose-matching hook tests via `hooks:verify` — one command covers every machine coupling the frozen ledger names (`package.json:56`).
- The auditor's `parseReferenceIndexRows` (`issues/.scripts/audit-reference-index-drift.ts:60`) and the coherence verifier's row assertions (`.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:122`) are the two external parsers whose input files this leaf edits; both are exercised inside `framework:verify`, so a green run is the mechanical proof the frozen structures survived.

Because every frozen surface has a gate inside `framework:verify`, the right cadence is: full baseline once, cheap targeted gate (`docs:audit-drift`) after the index pass, and full `framework:verify` after each shape batch rather than after every file — the composite gate is too heavy for per-file runs and per-file runs add no coverage beyond per-batch runs.

Artifact placement: parity notes, the classification table, and the frozen ledger are issue work product, not repo docs — they belong under this issue root (`implementation/` folder alongside `plan.md`), not under `.claude/docs/`, which this leaf must not grow. Exact filenames follow whatever convention the earlier D-merge leaves in this series used; if no precedent exists, a single `implementation/parity-notes.md` carrying ledger + classification + per-file notes is the lowest-complexity shape (one file, one review surface). I flag the precedent check as an execution step rather than inventing a new convention here.

# Recommended Direction

Ordered execution structure:

1. **Step 0 — worktree and baseline.** Open the issue worktree; run `bun run framework:verify` and record the green baseline. Consult artifacts and plan updates stay in the primary checkout; doc edits happen in the worktree.
2. **Step 1 — preservation ledger (no edits yet).** Write the frozen-structure-and-token ledger with the four named instances (drift-auditor row grammar; rename-frozen `reference-index.md`/`llm-context.md`/`framework-overview.md` paths per `issues/config.yaml`; `canonical-data-sources.md` table structure; `llm-context.md` vocabulary section) plus category sweeps for hook/test-matched contract sentences. Write the 28-row classification table in the same artifact.
3. **Step 2 — stale-fact verification lane (read-only).** Verify each planning candidate against its live source: the goal registry for the 23-vs-22 count, the repo build target for "SvelteKit apps", the live skill tree for the `intel` prefix, the index row + H1 for `creating-components.md`. Record verdicts before any edit; the batched-delivery token figures are pre-excluded (leaf 13).
4. **Step 3 — shape batches.** Reference docs first, how-to next, teaching last. Each batch: Part II pass within shape, verified corrections applied, spawn-lane copies aligned byte-for-byte, expiring-words fixes, parity note per file (mixed-shape docs get before/after shape statements; teaching docs get before/after voice samples). `bun run framework:verify` after each batch.
5. **Step 4 — index pass.** Manual, not formatter-driven: normalize every Purpose cell to the one-to-three-sentence rule, trim long rows with relocation evidence, expand 3-word rows, verify every Path cell and Related link. `bun run docs:audit-drift` immediately after; diff-review the table for structural drift.
6. **Step 5 — `llm-context.md`, minimal.** §4 polish only; vocabulary untouched; no growth, no shrink; Skill Inventory trim recorded as an operator option in the deferred-findings list.
7. **Step 6 — closing verification.** Full `bun run framework:verify`; frozen-ledger diff check (every ledger entry byte-identical between baseline and final); deferred-findings list complete (Agents-section skeleton, rename option, Skill Inventory trim option, spawn-lane reduction → leaf 18, token figures → leaf 13).

# Risks

- Batch-level gate cadence means a frozen-surface break surfaces up to one batch late. Mitigation: the index pass and `canonical-data-sources.md` — the only two parser-coupled files — each get an immediate targeted gate run right after their edits, not just the batch gate (`package.json:12`; `package.json:56`).
- `framework:verify` is long; a pre-existing red item unrelated to docs would block every batch checkpoint. The Step-0 baseline exists precisely to distinguish inherited red from introduced red; if baseline is not fully green, record the inherited failures and gate batches on "no new red," escalating the inherited red to the operator instead of fixing out-of-scope surfaces.
- The stale-fact lane can return "both sides wrong" (e.g., the goal count matches neither 23 nor 22 against the registry). That verdict is a new finding, not a license to pick a number — it goes to the deferred-findings list with evidence and the doc keeps its current text unless one side verifies clean.
- Parity-note placement has no confirmed series precedent in my scan; adopting the wrong convention would scatter review surfaces. The precedent check in Step 1 resolves this before any note is written.
- Editing 28 files in one worktree invites drive-by fixes outside the ledgered plan. The parity-note-per-file rule doubles as the scope fence: a changed file with no parity note is a defect.

# Simpler Alternative

Run everything file-by-file with `framework:verify` after each file. Maximally safe attribution, but the composite gate's runtime makes 28 runs wasteful, and per-file runs add no coverage over per-batch runs plus targeted gates on the two parser-coupled files. Rejected on cost; the targeted-gate mitigation captures the same risk reduction.

# Checklist

- [ ] Step 0: worktree opened; `bun run framework:verify` baseline recorded (green, or inherited red itemized and escalated).
- [ ] Step 1: frozen ledger with four named instances + category sweeps; 28-row classification table; parity-note placement precedent checked against earlier D-merge leaves.
- [ ] Step 2: all stale-fact candidates verified against live sources with recorded verdicts; no edits during the lane.
- [ ] Step 3: reference → how-to → teaching batches; per-file parity notes; verified corrections only; spawn-lane copies aligned not reduced; `framework:verify` green after each batch.
- [ ] Step 4: index pass manual-diffed; one-to-three-sentence rule applied; relocation evidence for long-row trims; all Path cells and Related links verified; `docs:audit-drift` green immediately after.
- [ ] Step 5: `llm-context.md` §4 polish only; vocabulary byte-identical; trim filed as option.
- [ ] Step 6: final `framework:verify` green; ledger diff empty; deferred findings complete; no changed file without a parity note.

## Rebuttal Addendum

Written against Codex's independent implementation position only; Codex's rebuttal addendum was not read.

The two positions converge on every load-bearing decision: preservation artifacts before any edit, a frozen-structure-and-token ledger, shape-batched polish (reference → how-to → teaching), a separate manual index pass, `llm-context.md` last and minimal, stale-fact candidates as verification checks rather than pre-authorized rewrites, per-file parity notes, and an explicit deferred-findings record. Synthesis has no real fork to resolve — only cadence and placement details to tighten.

**Accepted from Codex.** The live-measurement discipline is a genuine improvement over my position: Codex remeasured the docs tree this pass (29 files, 511-line `reference-index.md`, 169-line `llm-context.md`) and requires the execution plan to recompute counts instead of inheriting prose constants from the scaffold. My Step 1 ledger should absorb this — record live counts as verification metadata, never as user-facing facts. Codex also advanced the stale-fact lane by confirming two candidates still exist on the live surfaces (`SvelteKit apps` in the skill-category example; the 23-versus-22 goal count), which gives Step 2 concrete starting evidence. `.claude/docs/framework-overview.md`; `.claude/docs/analytics-tracking.md`

**Pressed against Codex — baseline gate redundancy.** Codex's baseline runs `docs:audit-drift`, `framework:verify`, and "the smallest relevant hook/prose tests" as separate items. That triple-lists work `framework:verify` already contains: the composite script chains `docs:audit-drift`, `test:canonical-data-sources`, `test:canonical-section-coherence`, and `hooks:verify`, so one `bun run framework:verify` IS the complete baseline and separate invocations add runtime without adding coverage. `docs:audit-drift` earns a standalone role only as the cheap mid-work gate after parser-coupled edits. `package.json:56`; `package.json:12`

**Pressed against Codex — no mid-work gate cadence.** Codex specifies baseline gates and final gates but nothing between them. With 28 files changing, a frozen-surface break discovered only at the final gate leaves the whole diff as the suspect pool. The synthesis should adopt my cadence: full `framework:verify` after each shape batch, plus an immediate targeted `docs:audit-drift` right after the index pass and after any `canonical-data-sources.md` edit — the two files external parsers read. `issues/.scripts/audit-reference-index-drift.ts:60`; `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:122`

**Pressed against Codex — parity notes do not belong in `plan.md`.** Codex offers "sidecars or sections in the existing implementation plan" as equivalent options. They are not: 28 per-file parity notes inside `implementation/plan.md` turns the execution contract into a work log and violates the plan-editing rule that keeps `plan.md` a current brief. A single sidecar (`implementation/parity-notes.md` absent a series precedent) keeps one review surface without bloating the contract; the precedent check against earlier D-merge leaves stays as the first-line resolution.

**Gap in Codex's position — inherited-red handling.** Codex's baseline assumes green. If `framework:verify` is already red for reasons outside this leaf, Codex's plan has no stated behavior. My rule should carry into synthesis: itemize inherited red, gate batches on "no new red," and escalate the inherited failures to the operator instead of fixing out-of-scope surfaces.

**Minor.** Codex's fallback trigger for its simpler alternative ("too many contract-coupled sentences to edit confidently") is unquantified; if synthesis keeps the fallback, it should bind it to an observable condition, e.g. the ledger marking a majority of a doc's sentences frozen.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent implementation position written from implementation/plan.md, inherited planning/plan.md synthesis, and live gate-surface checks; peer consultant file not read (2026-07-04).
- Claude rebuttal addendum written against Codex's independent implementation position only; Codex rebuttal addendum not read (2026-07-04).
