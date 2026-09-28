# Review A: cadence-apply

Base: `d72d70c2fe50b9c3add18a46d9d0731a4b35a96f`. Reviewed head: `79dc7328d`. Phase: check.review (initial, blind).

## Verification evidence

- `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` -> `drip fixture smoke: ok` (T1-T12 present: open-cycle refusal, baseline missing/mismatch, handed-off exclusion, 0.3.0 legacy, body-hash flow, crash reruns, in-lock recheck plus concurrent pair, parent-entry skip, two-network isolation).
- `validate-schemas.ts` -> pass, 4 schemas; `verify-shape.ts` -> pass, 19 subroutines.
- `bun run test:satellite-network-paths` -> ok; `bun run test:satellite-network-blueprint` -> ok; `bun run test:cast-satellite-status-report` -> PASS tail.
- Grep-absence: `page_inventory`, `PageInventory`, `STALE_PAGE_INVENTORY`, `accept-stale-inventory`, `accept_stale`, `load-page-inventory` absent from the skill tree and the three owned test refs; cast fixture retains two `drip_cadence` keys per the recorded brief-5 revert (operator schema still requires them, follow-up L1).
- Interfaces consumed: `openUpdateCycle` halts `UPDATE_CYCLE_OPEN` on last-cycle open sites and throws inside `updateNetworkLedger`'s mutate, so no bytes land; schema `cycle_site`/`update_idea` fields match the emitted cycle record; `domain` is schema-required as `null | {name}` so the null-domain guard cannot throw.
- AC6 ordering confirmed in code: on 0.4.0 `--apply` all bundle writes and the log append happen only after the commit returns; a throwing mutate leaves all bytes unchanged.
- No AREA.md files in the diff; `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md` all exist.

## Findings

### F1 (fix): corrupt sitemap on a skipped site crashes the whole run uncaught

`run-drip-cadence.ts:756` runs `readJson<Sitemap>(sitemapPath)` for every ledger site before the `classification === "skipped"` continue. A malformed sitemap on a skipped site (archived, aborted, tearing_down) throws a raw `SyntaxError` that kills the run before live sites are processed.

Reproduced on the fixture: corrupted `site-7/03-ia/sitemap.json` (archived site), ran the engine; process died `SyntaxError: JSON Parse error` at line 756, no structured halt code, no bytes written.

Why it is a defect and not an uncertainty: the design says skipped sites' sitemaps are opportunistic dedup input ("missing file is ignored"), and the contract distinguishes intentional `DripCadenceError` halts from crashes. A file that exists but is unreadable must not halt the run for sites the ledger excludes. Plan D3 says "every readable sitemap"; an unreadable one has no dedup contribution either way, so missing and corrupt deserve the same treatment. The done criterion it fails is plan D2/D3's skipped-site contract plus the skill's structured-failure surface (quickref documents named codes only).

Minimal repair direction for slot B (not a prescription): wrap the opportunistic sitemap read so an unreadable file contributes nothing, keeping the hard `MISSING_INPUT` assert for processed sites as-is.

### N1 (nit): `LedgerSite` gained `handed_off?: boolean` but nothing reads it

`classifySite` matches `current_state === "handed_off"` (the schema-legal state), so the new field mirrors `site_ledger.handed_off` but is dead in this file. Keep or drop; no behavior impact.

### N2 (nit): README line 123 still says `09-maintenance/` holds "drip cadence page inventories"

The plan's docs line scoped the README edit to the Drip Cadence Contract paragraph only, so this is outside the owned edit but is now a stale factual claim: nothing writes `page-inventory.json` anymore. Candidate for the L1 follow-up.

## Report review notes

- Report's three base-red `framework:verify:core` failures (lint, `test:cf-workers-deploy`, `test:satellite-vocabulary-enums`) were reproduced at clean base with logs; AC9's literal full-chain pass is blocked outside this leaf, every leaf-attributable segment is green. Acceptable evidence for AC9 as written given the blocking checks that can run, do.
- B repair noted: dry-run `cycle_id` forced null; verified in code (`!args.dryRun` in the `cycleId` ternary) and consistent with D22.
- Review flags D3 (cap trim), D6 (`review_or_comparison`/`local_qa` kind rule), D7 (handed-off re-qualification), D9 (zero-idea members excluded from baseline checks) all confirmed implemented as flagged; L1-L3 stand.

## Verdict

`fix` — F1 is a reproducible uncaught crash on a state the design calls opportunistic.

## Re-check after check.fix r1 (head 712665d57, repair diff from 79dc7328d)

- F1 resolved and verified live: corrupt `site-7/03-ia/sitemap.json` on a skipped site no longer crashes; run exits 0 with `sites_processed=5 sites_skipped=4`. `tryReadJson` returns undefined only on missing file or `SyntaxError` and rethrows everything else; processed sites still hard-fail `MISSING_INPUT` on a missing sitemap and unchanged `SyntaxError` on a corrupt one (pre-existing strictness, not a repair regression). New regression case in `run-fixture.ts` asserts counts, bundle writes, and the `titles_dropped_duplicate === 8` L2 baseline.
- N1 resolved: dead `handed_off?` field dropped.
- N2 resolved: README `09-maintenance` row and the stale "read-only against the ledger" line both corrected.
- No defect introduced by the repair diff.
- Re-verified at head: `run-fixture.ts` -> `drip fixture smoke: ok`; `validate-schemas.ts` pass (4); `verify-shape.ts` pass (19); `hooks:typecheck` exit 0; tree clean.

Verdict: `ready`.

## Merge pass (slot A)

- Rebase: `cadence-apply` rebased onto `origin/main` `014638860` (advanced by update-discard). No conflicts. Rebased head `16e10477b`; AKROGON_BASE refreshed to `0146388601ce82379a97b301dff25fc89ad318e5`.
- Checks at rebased head: `hooks:parity` 17/17 pass; `contracts:verify` ok (warnings only, pre-existing in test-audit-backlink-portfolio); `test_changed` (parity + contracts) green; `hooks:selftest` 1895 pass / 0 fail. No advisories configured.
- Push: `git push origin HEAD:main` fast-forward `014638860..16e10477b`.
