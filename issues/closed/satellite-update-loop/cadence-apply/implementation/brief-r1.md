# Brief r1: check.fix repairs (A-F1, A-N1, A-N2, B-F1, B-N1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-apply`. Run from the worktree root. Reviewed head `79dc7328d`.

## 1. Goal

Repair the five check.review findings without weakening criteria: tolerate corrupt sitemaps on opportunistic reads, drop a dead field, and fix three stale doc claims.

## 2. Numbered acceptance criteria

- R1 A corrupt `03-ia/sitemap.json` on a skipped site (e.g. archived site-7) no longer crashes the run; the engine exits 0 and the site contributes no dedup titles. New `run-fixture.ts` case proves it (corrupt, run green, restore).
- R2 Eligible processed sites keep hard behavior: missing sitemap halts `MISSING_INPUT` naming the path (existing T1); corrupt sitemap on an eligible site keeps the file's existing raw-throw behavior like every other required read (no test added, no behavior change).
- R3 `LedgerSite.handed_off` removed from the engine with no behavior change.
- R4 README Drip Cadence Contract no longer claims the engine is read-only against the ledger; it states `--apply` on 0.4.0 commits one cycle plus the drip patch and on 0.3.0 the patch only. README line ~123 no longer claims `09-maintenance/` holds page inventories.
- R5 `load-site-pages.md` or `validation/preflight.md` notes typed-empty sites require the sitemap only.
- R6 Full `test/run-fixture.ts` green plus section 7 command green.

## 3. Read-first list

- `scripts/run-drip-cadence.ts` (sitemap pre-read loop only), `test/run-fixture.ts` (T1 area for the new case pattern).
- The two README lines, the two subroutine docs.
- Pattern to copy: existing `existsSync` guards plus `runExpectFailure` no-write style (not needed here; the new case asserts exit 0).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `scripts/run-drip-cadence.ts`: wrap the opportunistic sitemap read (skipped and ineligible sites) so JSON parse failure returns undefined and contributes no titles; eligible-processed path keeps the `MISSING_INPUT` exists-assert then reads (raw throw on corrupt, unchanged). Drop `handed_off?` from `LedgerSite`.
- `test/run-fixture.ts`: append the A-F1 case near T1 (corrupt site-7 sitemap bytes, `runEngine()` exit 0, assert live bundles written, regenerate to restore).
- `.claude/workspaces/seo/satellite-network/README.md`: rewrite the read-only sentence (R4) and the line-123 inventory clause (drop "drip cadence page inventories" from the `09-maintenance/` contents).
- One subroutine doc carve-out line (R5).
- No interface changes.

## 5. Do-not, reasons and exceptions

- Do not convert corrupt-required reads to `MISSING_INPUT`; reason: inconsistent with persona, pools, ledger, and manifest handling in the same file; exception: none.
- Do not touch files beyond the five named above; reason: minimal repair diff; exception: none.
- Do not weaken any existing assertion; reason: coverage must not silently drop; exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead; exception: a revised brief from B.
- Reasons restated: opportunistic tolerance only, five files only, coverage stays honest, and mismatches come back to B.

## 6. Ordered steps

1. Engine opportunistic read plus dead-field drop (R1-R3); fail-first: corrupt site-7 sitemap crashes before, exits 0 after (paste both).
2. New fixture case (R1); run the full file green.
3. README plus subroutine lines (R4-R5); grep-verify the old claims are gone.
4. Section 7 (R6). Advisory size: about 5 files, under 16 turns; beyond that return a mismatch, not a cutoff.

## 7. Commands

`export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when R1-R6 hold with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
