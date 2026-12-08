# Review A — site-build-spine-trim, initial review

Base: `dcc8bc9d3f8118d3924095424c6a702f0eece432`. Reviewed head: `8164b77ccc` (verify receipt head `29e1f6b71f` + trailer-only citation commit, no content change). Diff: 156 files, +2072/−8008 — 6 test files modified, 125 fixture files deleted, transcripts stripped.

## Verification evidence

Re-run confirmations by this seat on the reviewed head:

- `bun run hooks:typecheck` — exit 0 (schema/composition fixture trees are tsconfig-included; deletions kept it green).
- Trimmed spine green state, deletion-run reader greens, planted-red logs and junit before/after evidence read from `implementation/check-*.log` — consistent with report claims. Planted-red log content verified in substance: `check-u2-red-plumbing-byte` shows exactly the stage-6 byte-equality case red with 62 pass; `check-u4-red-forms-corrupt` shows write-policy exiting on the corrupted forms input naming forms-config-v1 rule 4.
- Transcript strip contract verified directly: assistant entries in composition stage-2/finalize and csp stage-1 transcripts all retain `effort` + `message.model` + envelope ids (18/18, 36/36, 32/32); content blocks survive only in composition finalize (17 blocks — the IA-read pair consumers inspect). csp-spine reads transcripts only through `checkChildTier` (confirmed at line 119-120 + 390 usage) so zero content blocks there is correct.
- Frozen inputs: composition-spine `live/` and delivery trees untouched in the diff (zero entries under those paths in `git diff --name-status`); capture scripts absent from the modified-file list entirely.
- Validator hoists verified in substance: schema `beforeAll` runs `check-seo-plan.ts` over all three producer stages at start; composition `beforeAll` runs `family-membership.ts check` over copies of the committed census. Not applicable additions correctly absent: `check-page-plan.ts` requires phrases/competition/marks inputs the fixture never carried (verified its CLI header).
- Assertion-strength audit: no kept case weakened. Added expects are merged-case folds (stage-5 literal-shape case now carries hook/link/placeholder/scalar/prose arms with the same outcomes the split cases carried), hoist assertions, and the noindex fold. Removed expects (93 in composition, 26 in schema) map to ledgered dropped cases.
- T2 reconciliation method (normalize junit names, diff vs ledger) is sound; per-unit XMLs exist in `implementation/`; counts match ledger claims.

## Findings

### Fixes

None.

### Nits

- N1 — thin-build chromium-case drop leaves the adjacency surface-collapse CSS outcome (`[data-thin-form="note"]` adjacent padding/background behavior in `pattern-section-container.astro`) with no test anywhere: grep across `dev-build-astro/test/` finds zero other coverage. Deferred because the plan explicitly locked this drop (D9) with its reason recorded and flagged it for operator review; the static-marker cases do cover the thin-state classification the same build emits. Would promote to Fix if a sibling leaf or the operator declares the visual stacking outcome important, or if a real composition regression in that CSS reaches production.
- N2 — two composition `meta.json` stamps (stage-2, stage-10) lack `capture_command`, so T5's stamp list is incomplete for the surviving tree. Deferred because T5 itself forbids patching frozen provenance; the leaf's report records the gap. Would promote if a future leaf's work depends on replaying those two stages.
- N3 — transcript content beyond consumer reads is irreversibly gone (prompt text, file payloads, unasserted tool results). Deferred because the locked design ordered exactly this strip; noted so the operator understands the recordings are no longer general-purpose replay material — a future consumer needing a stripped field requires re-recording.
- N4 — csp `inputs/formspark.yaml` deleted as unread though it sits in the T4-adjacent `inputs/` directory. The deletion run proves nothing consumes it and capture scripts never reference it (verified by grep), so the freeze is not violated; noted because the freeze boundary ("inputs capture scripts consume") required the implementer's judgment call. Would promote if a capture script is later found to consume it.

## Model-choice readings

D1 important-outcome definition: read the ledger application across all five ledgers. The keep/drop calls consistently follow the locked definition (objective pipeline verdicts kept; form/detail/recording-hygiene/scratch pins dropped). Counts drifted above plan estimates (composition 63 vs ~40, media 18 vs ~14) — ledger rules per design; the drift is in the direction of keeping more, never less. No contradiction of recorded evidence found.

## Verdict

`nits` — no Fix; four deferred Nits recorded above.

Docs: no documented behavior changed — the diff touches test files and fixtures only; no AREA.md or guide references these internals (checked `git diff` name list: zero doc files).

Phase move: `akrogon phase site-build-spine-trim merge --slot A --verdict nits` requested; aggregate depends on B's blind verdict.
