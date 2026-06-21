# Planning Brief

Imported seed: `issues/open/r0-intel-method-index-registration.md`

## User Intent Snapshot

**Requested change:** Register the seven `r0-intel-method/` component-library docs in the reference index so `.claude/docs/reference-index.md` carries a covering row for each live doc under `.claude/skills/_shared/libraries/r0-intel-method/`.

**Outcome sought:** `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` returns zero drift rows for the `r0-intel-method/` path.

**Why this matters now:** The `strategy-7r-audit` integration-QA gate (`11s-integration-qa`) is held not-merge-ready on exactly this open drift. Its owning leaf `04p-intel-method` authored these files (commit `79f26710`) but is already at terminal `D-merge`, which the lifecycle makes non-reopenable (`allowedTransitions['D-merge'] = []`). This standalone corrective issue is the operator-approved route to fix the registration in its own domain without violating the `D-merge` invariant.

**Constraints and exclusions:** Touch only the reference-index registration for these seven docs. Do not edit the library docs themselves, the integration-QA leaf, or any merged `strategy-7r-audit` leaf. Verification-only leaves do not patch; this corrective issue is the patch owner.

**Decision trigger:** Re-run the drift audit; zero `r0-intel-method/` rows means done.

## Scope

- Add seven per-file rows to `.claude/docs/reference-index.md`, one for each component doc under `.claude/skills/_shared/libraries/r0-intel-method/`:
  - `brief-intake.md`
  - `harvest-to-saturation.md`
  - `voc-mining.md`
  - `input-distillation.md`
  - `recon.md`
  - `intel-sources.md`
  - `keyword-opportunity.md`
- Place the rows adjacent to the existing `r0-intel-method/INDEX.md` row (reference-index.md line 180), matching the existing pipe-table row format and the sibling-precedent row the audit reports.
- Re-run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` over the configured `indexed_scopes` and confirm zero `r0-intel-method/` rows.
- Re-run `bun run framework:verify` to confirm no framework gate regressed.

## Non-Goals

- Do not edit, move, or re-author any of the seven `r0-intel-method/` component docs or the parent `INDEX.md`.
- Do not alter the existing `INDEX.md` reference-index row (no removal, no conversion to a directory row).
- Do not touch `11s-integration-qa`, `04p-intel-method`, or any other merged `strategy-7r-audit` leaf.
- Do not add a covering `r0-intel-method/` directory row — see `## Doc/Code Tensions`, it does not clear the drift.
- Do not change `audit-reference-index-drift.ts` or `issues/config.yaml` `indexed_scopes`.

## Deliverables

- Seven new reference-index rows in `.claude/docs/reference-index.md`.
- A clean drift-audit run showing zero `r0-intel-method/` rows.
- A green `bun run framework:verify`.

## Inputs Reviewed

- Imported seed: `issues/open/r0-intel-method-index-registration.md`.
- `issues/config.yaml` — `grounding.index` and `indexed_scopes` that drive the audit.
- `issues/.scripts/audit-reference-index-drift.ts` — the live drift logic (`rowForChange`, `findCoveringDirectoryRow`, `findSiblingPrecedent`).
- `.claude/docs/reference-index.md` — live index, lines 164 (`libraries/`) and 180 (`r0-intel-method/INDEX.md`), plus per-file precedent rows 170, 192, 193.
- `.claude/skills/_shared/libraries/r0-intel-method/` — the seven live component docs plus `INDEX.md`.
- Note: the imported seed filename `r0-intel-method-index-registration` was shortened to the three-word issue slug `r0-intel-registration` per the import slug rule.

## Findings

- All seven component docs exist on disk; none has its own reference-index row. Confirmed against the live tree and a targeted grep of the index.
- The parent `r0-intel-method/INDEX.md` already has a reference-index row (line 180) that enumerates the seven docs in its Related Docs column. That enumeration does **not** satisfy the audit's covering check.
- Walking the live audit logic confirms the seed's symptom exactly: for each added component doc, `currentRow` is absent and `findCoveringDirectoryRow` returns `null`, so `rowForChange` emits an `added` drift row. `findSiblingPrecedent` returns the `INDEX.md` row, so each row is `inline-repair-eligible` with `unscriptable_reasons: []`.
- The established per-file convention is real: the seed-cited precedents `7r-journey-canon.md` (line 170), `audience-concept-substrate/audience-concept-substrate.md` (line 192), and `ocean/ocean.md` (line 193) each carry their own row.

## Judge Synthesis

Both consultant positions, both rebuttals, and the operator-requested Round 2 converge with no open fork. The synthesis is mechanical: keep the seven-per-file-row decision and lock the three constraints the debate surfaced.

- **Decision (both sides, twice over):** add exactly seven per-file rows immediately after the `r0-intel-method/INDEX.md` row; reject the directory-row alternative. Two independent grounding passes landed on the same audit contract — `findCoveringDirectoryRow` returns `null` when a same-parent file row exists, and `INDEX.md` is that row (`issues/.scripts/audit-reference-index-drift.ts`).
- **Locked constraint 1 — parser-visible row shape (Claude's emphasis, accepted by Codex).** Each new row's path cell must be backtick-wrapped, because `parseReferenceIndexRows` only reads a pipe line whose trimmed text starts with `` | ` `` (`issues/.scripts/audit-reference-index-drift.ts`). A semantically correct but un-backticked row is invisible to the parser and would leave the gate red. This is promoted from an implicit format note to a named acceptance item.
- **Locked constraint 2 — base/head verification pin (Codex's risk, conceded by Claude).** The drift audit is a diff between two refs; verifying against a stale base or unrelated head can read green for the wrong reason. The verify workstream must run the audit against the actual corrective base/head pair for this issue's branch, not an arbitrary pair.
- **Locked constraint 3 — bounded Related Docs rule (Codex's formulation, adopted by Claude over the looser "judgment call" wording).** Every new row links to the parent `r0-intel-method/INDEX.md`; an individual row adds OCEAN or persuasion-doctrine cross-references only when that specific component doc names or applies the relationship. It must not become a blanket requirement to copy every parent-level cross-reference onto every row. This is safe because the audit gates on path coverage only, not on Related Docs content.

No residual fork remains; the phase is ready to advance on operator approval.

## Decision Framing

- **Fork — one covering directory row vs. seven per-file rows?** The seed offers "or, if preferred, a single covering `r0-intel-method/` directory row." Grounding the audit logic shows the directory-row path does not work: `findCoveringDirectoryRow` returns `null` whenever a same-parent file row exists, and the `INDEX.md` row is exactly such a same-parent file row. A directory row would therefore leave all seven drift rows in place. **Resolved to seven per-file rows.** This is the only option that clears the audit and it matches the cited precedents. No open fork remains.

## Detailed Checklist

### Workstream A — Author the seven rows

- [ ] For each of the seven docs, read its content and write a one-line Purpose cell that honestly describes the component (brief-intake, harvest-to-saturation, voc-mining, input-distillation, recon, intel-sources, keyword-opportunity).
- [ ] Apply the bounded Related Docs rule: every row links to the parent `r0-intel-method/INDEX.md`; add an OCEAN or persuasion-doctrine cross-reference (e.g. the `01p-persuasion-doctrine` brain-layer model or `ocean/ocean.md`) only on a row whose own component doc names or applies that relationship. Do not blanket-copy parent-level cross-references onto every row.
- [ ] Match the exact pipe-table row shape: `` | `<path>` | <purpose> | <related> | ``, with the path cell backtick-wrapped as cell 0 so `parseReferenceIndexRows` recognizes the row (an un-backticked path is invisible to the parser and leaves the gate red).
- [ ] Place the seven rows immediately after the `r0-intel-method/INDEX.md` row (line 180), grouped with their parent.

### Workstream B — Verify

- [ ] Run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` over `indexed_scopes`, using the actual corrective base/head pair for this issue's branch (not a stale base or unrelated head); confirm zero rows whose path starts with `.claude/skills/_shared/libraries/r0-intel-method/`.
- [ ] Run `bun run framework:verify`; confirm no gate regressed.
- [ ] Confirm no unintended edit landed on `INDEX.md`'s row or any unrelated index row (diff review of `reference-index.md`).

## Acceptance Criteria

- The drift audit over `indexed_scopes`, run against the correct corrective base/head pair, reports zero rows for any `r0-intel-method/` path.
- `.claude/docs/reference-index.md` contains exactly seven new rows, one per component doc, in the established format.
- Each new row's path cell is backtick-wrapped so `parseReferenceIndexRows` recognizes it.
- Each new row's Related Docs cell links the parent `r0-intel-method/INDEX.md` and carries only the cross-references its own component doc asserts.
- The pre-existing `INDEX.md` row is unchanged.
- `bun run framework:verify` passes.
- No file outside `.claude/docs/reference-index.md` is modified.

## Done Means

`.claude/docs/reference-index.md` carries one row per `r0-intel-method/` component doc, the drift audit is clean for that path, framework verification is green, and `11s-integration-qa` can re-run its A2 audit to lift its hold.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/audit-reference-index-drift.ts`
- `issues/.scripts/lifecycle.ts`
- `.claude/docs/reference-index.md`
- `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`
- `.claude/skills/_shared/libraries/r0-intel-method/` (seven component docs)

## Doc/Code Tensions

- **Seed alternative "single covering directory row" is not viable against the live audit.** The seed (`## Expected Behavior`, `## Scope`) offers a covering `r0-intel-method/` directory row as an interchangeable option. The live `findCoveringDirectoryRow` in `issues/.scripts/audit-reference-index-drift.ts` returns `null` when `hasSameParentFileRows` is true — i.e. when any non-directory row shares the target's parent directory. The existing `r0-intel-method/INDEX.md` row is such a same-parent file row, so a directory row would be ignored and all seven drift rows would persist. The brief resolves the fork to seven per-file rows and records the directory-row option as rejected. This is the one place the imported seed was challenged and sharpened.
- No other doc-versus-live-surface mismatch was observed during the planning grounding pass.

## Addendum Log

- 2026-06-21 — Imported from seed `issues/open/r0-intel-method-index-registration.md`; slug shortened to `r0-intel-registration`; single-issue path (no series breakdown in seed). Recorded the directory-row-vs-per-file-row tension and resolved the fork to seven per-file rows.
- 2026-06-21 — Planning synthesis: both positions, both rebuttals, and the operator-requested Round 2 fully converged (no open fork). Added `## Judge Synthesis` and locked three constraints into the checklist and acceptance criteria — parser-visible backtick row shape, base/head verification pin, and the bounded Related Docs rule.
