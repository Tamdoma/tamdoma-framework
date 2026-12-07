# O1 scripted heavy delete — Slot C

**Pick: Change — narrowed O1 (allowlisted astro/satellite pure-heavy test files only) + O2 for slot A.**

**Risks of blanket O1 on `.claude/hooks/tests/verify-on-demand.txt`:**
- Deletes live production gate `verify-variant-parity.ts` (`verify-on-demand.txt:27`, `dev-build-astro/verification-gates.json:437`).
- Breaks product/workflow callers: `record-expectations.ts` (`:7`, spawned by `dev-render-satellite/scripts/freeze-renderer.ts:201`) and `run-fixture-network.ts` (`:99`, imported by `record-fixture-weave.ts:72,659`, `capture-chain-evidence.ts:44`, `fixture-weave-recorder.test.ts:62`).
- Wipes kept reduced spines and exempt runners still listed on `:9-25,54-56,91-93,101-103` (`schema-spine`, `csp-spine`, `composition-spine`, `media-intake-spine`, D4/D14 entries).
- Misses non-heavy ≥5 s cases.

**4 running seats:**
- **Keep** `satellite-plan-trim-area` and `satellite-render-trim-area` (already mid-trim with `report.md`; fast-case audit O1 does not cover).
- **Stop & retire** `cut-heavy-astro-deploy` and `cut-heavy-satellite` (only nomination done); land allowlisted O1 (excluding `:7,:27,:99` and kept/exempt rows), then one small O2 leaf for only-catcher replacements, `--self-test` removal, and ≥5 s cuts.
