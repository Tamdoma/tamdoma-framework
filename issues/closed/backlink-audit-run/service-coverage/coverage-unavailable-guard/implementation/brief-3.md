# Worker brief 3 (unit U4) — doc rewrite: coverage subroutine, phase binding, report rules, SKILL.md routes

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-unavailable-guard-u4
Skill: test-audit-backlink-portfolio
Leaf: coverage-unavailable-guard

## 1. Goal

Rewrite the agent-stage docs so coverage runs the new deterministic entry (plan D4, D7), the run-diff stage documents `unavailable` states (D5 wording already in contract), both reports render `unavailable` rows with their reason and no build advice, and SKILL.md declares the new routes + updated context_loading.

## 2. Acceptance criteria

- `subroutines/analysis/service-page-coverage.md` reads like `analysis/anchor-classification.md`: frontmatter inputs become required `manifest_path` (path) + optional `shared_pack_root` (path); `outputs_written` gains `seo/[site_slug]/backlink-pulls/[run_id]/analysis/coverage-findings.json`; `outputs` returns `coverage_findings` (the array the entry wrote). Procedure = validate `manifest_path` → invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts --manifest <manifest_path> [--shared-pack-root <path>]` → read `<run_root>/analysis/coverage-findings.json` → return it; propagate `CODE: <path>` refusals unchanged.
- The doc's `CoverageFinding` shape gains `cluster_signature: string` and marks `severity` and `recommendation_seed` optional (omitted on `unavailable`); `source_used` becomes `"technical-seo-audit" | "unavailable"`. The sitemap branch, sitemap/robots two-fetch rule, apex/first-level depth filter, exclusion prefix list, token-matching section, old reason enum, and `ClusteredAnchorSummaryRow[]`/`BacklinkPull` inputs are removed. `unavailable_reason` enum: `shared-pack-no-page-inventory`, `shared-pack-missing-findings` (doc may keep them as the two canonical strings; the code's literal text already exists — keep doc wording consistent with `shared-pack-no-page-inventory: no declared page_inventory in <path>` / `shared-pack-missing-findings: no findings.json at <path>`).
- `subroutines/phases/whole-skill-analysis.md` step 11 becomes: `Execute analysis/service-page-coverage with manifest_path and the resolved shared_pack_root; consume analysis/coverage-findings.json` (no `clustered_anchors`/`backlink_pull` binding mentioned).
- `subroutines/report/render-team-report.md` gains one numbered rule in the procedure (insert beside the section-9 Service-page Coverage handling): a `coverage_status:"unavailable"` finding renders one row showing `cluster_id` and `unavailable_reason` verbatim; no service_page_urls, no recommendation_seed, no severity, no action or add-page wording. When every row is unavailable the section may render one line naming that state.
- `subroutines/report/render-client-report.md` gains the parallel rule: `coverage_status:"unavailable"` findings never occupy Finding slots and never produce add/expand-page advice; the Limitations section may carry one coverage-unavailable sentence naming the reason.
- `subroutines/analysis/diff-vs-prior-run.md` step 8 gets one clause: service-page coverage states include `unavailable` per the contract (absent-on-a-side and either-side-unavailable rules live in the library, not restated).
- `SKILL.md` frontmatter: `context_loading.targets.subroutines.analysis/service-page-coverage.libraries` becomes `[]`; the subroutine table row for `analysis/service-page-coverage` reads: invoke the coverage entry, inputs `manifest_path, shared_pack_root?`, outputs `CoverageFinding[], analysis/coverage-findings.json`; `routes:` gains `service-page-coverage: [analysis/service-page-coverage]`, `diff-vs-prior-run: [analysis/diff-vs-prior-run]`, `render-team-report: [report/render-team-report]`, `render-client-report: [report/render-client-report]` (alphabetical placement matching existing style).
- `bun .claude/hooks/tests/scan-context-loading.ts` regenerates `context-loading-coverage.md` (row shows the emptied coverage libraries).

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` (the script-calling doc shape to mirror — frontmatter through Procedure through Refusal Conditions)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md` (doc being replaced)
- `.claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts` (LIVE file from U1 — read its real signature/refusal codes before writing docs)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` (:56 step 11)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md` (procedure numbering), `render-client-report.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (frontmatter + routes + subroutine table)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md` (step 8)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list / interfaces

Owns: `subroutines/analysis/service-page-coverage.md`, `subroutines/phases/whole-skill-analysis.md`, `subroutines/report/render-team-report.md`, `subroutines/report/render-client-report.md`, `subroutines/analysis/diff-vs-prior-run.md`, `SKILL.md`, `.claude/hooks/tests/context-loading-coverage.md` (scan output).

Interfaces fixed by code already landed (do NOT invent): entry flags `--manifest`, `--shared-pack-root`; refusal codes `USAGE`, `MISSING_MANIFEST`, `MISSING_CLUSTER_CSV`, `CLUSTER_CSV_HEADER_MISSING`; output `analysis/coverage-findings.json` bare array.

## 5. Do-not

- Do not invent flags, fields or states not in the live script (read it first).
- Do not delete `findings-consolidate.md` content or touch it — consolidation is unchanged.
- Do not touch `libraries/` (U2 owns run-diff-contract.md), fixtures, tests, scripts or package.json.
- Do not keep any sitemap, depth-filter or token-matching wording — the design deletes the whole branch.
- Keep each doc's existing structure/section style; no reformatting beyond the needed edits.

Reasons: docs must match the landed code (D4/D7); the locked design removes the sitemap route entirely. Exceptions need a revised brief from A.

## 6. Ordered steps

1. Read `scripts/service-page-coverage.ts` first, then rewrite `service-page-coverage.md` mirroring `anchor-classification.md` structure.
2. Edit `whole-skill-analysis.md` step 11; edit `diff-vs-prior-run.md` step 8 clause.
3. Insert the unavailable rules in both report docs.
4. Edit `SKILL.md` (context_loading empty libraries, routes, table row).
5. Run `bun .claude/hooks/tests/scan-context-loading.ts` to regenerate the coverage file.
6. Run `bun .claude/hooks/scripts/scan-skill-shape.ts` and `bun .claude/hooks/scripts/scan-section-shape-alignment.ts` if they exist — report results.
7. Commit all files.

~7 files, ≤28 turns.

## 7. Commands

Your changed-test command:
```
AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

## 8. Done-when, evidence, report

Docs match the landed script, scans pass or are reported, commit landed. Return commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
