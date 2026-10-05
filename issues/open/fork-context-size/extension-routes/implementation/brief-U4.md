# Sub-brief U4 — Docs rewrite

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/extension-routes-u4` (you run inside it; paths below are relative to it).

## 1. Goal

Plan decision D8. Stop documenting contribution `subroutines`; document that contributions carry `inputs` only and that inserted extension phases resolve subroutines structurally through `route:`. Leaf done-criterion 5.

## 2. Numbered acceptance criteria

1. `.claude/workflow/orchestrator/extension-composition.md` no longer offers contribution `subroutines`; its YAML example uses `inputs` only; contribution validation text names `inputs` merge/collision, not subroutine catalog checks.
2. `.claude/docs/extensions.md` same: `:35`, `:39-45`, `:105` rewritten; the example contribution drops `subroutines:`.
3. `.claude/extensions/fixture-extension-proof/extension.md` claims only what is proven: the review phase resolves `route: invariant-adherence`; the contribution merges `fixture_evidence_path` only; the `[verify/render-coverage, verify/invariant-adherence]` merged-order claim and the `verify/invariant-adherence` contribution citation at :20-22 are removed or corrected.
4. `meta-create-extension` no longer teaches contribution `subroutines`: `write-definition.md:43`, `intent-normalization.md` (:20, :58, :60, :92), `sufficiency-analysis.md` (:52-74, :100), `SKILL.md` (:57, :75, :141, :143 as applicable).
5. `bun run hooks:parity` and `bun run contracts:verify` pass in this worktree (doc checks parse extension.md coverage tables — keep `### Coverage` table structure intact).
6. `grep -rn "contribution.*subroutine\|subroutines.*contribution" .claude/workflow/orchestrator/extension-composition.md .claude/docs/extensions.md` returns nothing that offers the key.

## 3. Read-first list

- `.claude/workflow/orchestrator/extension-composition.md` — lines 50-70 (contribution merge rules + example at ~104-118), :165, :175.
- `.claude/docs/extensions.md` — lines 30-50 (contribution field list + Contribution Merge section) and ~100-110 (illustrative example).
- `.claude/extensions/fixture-extension-proof/extension.md` — :18-22 (subroutine citation paragraph), :62-72 ("Target handoff after contribution merge" block).
- `.claude/skills/meta-create-extension/SKILL.md` and its three subroutine docs listed in criterion 4.
- Pattern to copy for the rewritten rule text: how these same docs describe `inputs` merge (already present; keep that voice and just remove the subroutine half).
- `ponytail.md`: smallest edits, delete over rewrite.

## 4. Change list and needed interfaces

- `extension-composition.md`: remove the "Contributed `subroutines` entries are validated statically…" paragraph (:58) and the "Contribution Validation" subroutine bullets (:62-66); the example contribution loses `subroutines:` (:116); :165 trailing sentence about the contributed `subroutines` entry goes; :175 bullet "- invalid contributed `subroutines` targets" goes. Keep the inputs merge rules and the structural line that `route:` governs dispatch.
- `extensions.md`: :35 → "`target_phase` and may provide `inputs`" (or equivalent); the Contribution Merge section drops the subroutine paragraph (:39-45) keeping the inputs merge; example contribution drops `subroutines:` (:105).
- `fixture-extension-proof/extension.md`: :18-22 rewrite to name the two routes (`fixture-final` resolving `verify/render-coverage`; `invariant-adherence` resolving `verify/invariant-adherence`) with paths existing on disk; :62-72 replace the merged-subroutine-order claim with: the contribution merges `fixture_evidence_path` into `fixture-final-check` inputs; the review phase runs `route: invariant-adherence` independent of the contribution.
- `write-definition.md:43`: "The contribution selected-target field is `subroutines`" → contributions carry `inputs` only (one line).
- `intent-normalization.md`: :20 row — `candidate_target_blueprints` required when the candidate has any contribution (target-phase existence is still validated); :58 → "Include `inputs` only when explicitly needed"; :60 halt block — keep the halt but condition it on contributions existing at all, not `subroutines`; :92 checklist row → contributions name candidate target blueprints.
- `sufficiency-analysis.md`: Step 3 (:52-74) becomes "Validate Contribution Targets": for each contribution, check `target_phase` exists in a named candidate blueprint; drop per-subroutine path checks and the `missing_consumer_subroutine` table row; keep `missing_contribution_target_phase`; update the :100 checklist row.
- `meta-create-extension/SKILL.md`: align the touched sentences with the above (e.g. :57 "Missing consumer subroutines route to…" clause and :143 checklist row); do not rewrite the skill.

Prerequisites landed: none. Owned paths: the seven files above. Shared test resources: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/hooks/**`, `extension.schema.yaml`, any `extension.yaml`, SKILL routes, or `build-verify.md` — other units own those.
- Do not delete the `### Coverage` table or `## Phase Contracts` heading in `fixture-extension-proof/extension.md` — `parseCoverageOnlyPhaseContracts` reads it and a missing table is a blocking finding.
- Do not change `handoff-schema.md`, `skill-shape-contract.md`, `_template.md`, or blueprint files — the default-fallback wording belongs to a different leaf; only `subroutines`-in-contributions claims are in scope.
- Do not claim the contributed-inputs merge is implemented in runtime if you find it is not — docs describe the authoring contract; say "merges" only where the doc already claims it, don't add new runtime claims.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.

Restated: confined to the seven doc files; structural deletions of coverage tables are out; anything else returns a mismatch.

## 6. Ordered steps

1. Read each target file's relevant sections.
2. Edit `extension-composition.md` (criterion 1).
3. Edit `extensions.md` (criterion 2).
4. Edit `fixture-extension-proof/extension.md` (criterion 3); keep Coverage table intact.
5. Edit the four meta-create-extension files (criterion 4).
6. Run the commands; confirm criteria 5-6.
7. Commit only these paths; message: `docs(extensions): drop contribution subroutines, claim route resolution only`.

Advisory size: about 7 files, under 35 turns.

## 7. Commands

Run in this worktree:

```
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run hooks:parity && AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold and the commit exists. Report back: the commit ID and the two command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
