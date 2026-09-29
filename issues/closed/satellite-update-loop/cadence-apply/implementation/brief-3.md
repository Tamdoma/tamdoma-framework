# Brief 3: fixture test refresh and behavior cases T1-T9

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-apply`. Run from the worktree root with `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`. Plan AC8 cases T1-T9; decisions D1-D11, D15, D21-D22, D24.

## 1. Goal

Refresh `test/run-fixture.ts` to the new contract: delete the stale-inventory feature tests, fix counts for site-9 and post-drop emission, and add one case per T1-T7 plus T9.

## 2. Numbered acceptance criteria

- C1 Stale-inventory cases and `--accept-stale-inventory` references are deleted (T8); no other existing coverage is weakened.
- C2 Existing assertions pass with site-9 full and cross-site draft dedup (site-2 new articles empty in-fixture per L2); dry/wet parity holds post-drop.
- C3 T1: site with sitemap plus manifest missing halts `MISSING_INPUT` naming the file, with no log or artifact write.
- C4 T2: a canned title equal to a sibling `display_title` is dropped; the log drop count rises.
- C5 T3: `--apply` with an open cycle exits `UPDATE_CYCLE_OPEN` naming the cycle with bundle, log, and ledger bytes unchanged (hash before/after).
- C6 T4a/T4b: deleted snapshot halts `UPDATE_BASELINE_MISSING` naming the site; edited dist file halts `UPDATE_BASELINE_MISMATCH` naming the site.
- C7 T5: site-9 gets a full bundle but no cycle entry and no drip stamp; T6: same positional `idea_id` appears under two cycle ids after closing the first cycle via imported `closeCycleSite`; T7: downgraded 0.3.0 `--apply` patches `drip_state` with no `update_cycles` key and bundles built from sitemap.
- C8 T9: edited page body yields the new `pageBodySha256` as `source_body_sha256`, differing from the manifest hash.
- C9 Full file run is green; section 7 command passes.

## 3. Read-first list

- `test/run-fixture.ts` (full read), `scripts/regenerate-fixture.ts` (fixture layout), `scripts/run-drip-cadence.ts` (refusal codes and write order).
- `lib/update-cycle.ts` (`closeCycleSite`), content-weaver-contract `pageBodySha256`.
- Pattern to copy: existing `runExpectFailure` no-write assertions (extend to ledger hash).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Only `test/run-fixture.ts`. Helpers available: `run`, `runExpectFailure` (extend with ledger-hash capture), `regenerate`, `runEngine`, `readAuditLog`; fixture env `CLAUDE_PROJECT_DIR` plus `DRIP_CADENCE_FIXTURE_NOW`.
- Case mechanics: T3 seeds the open cycle with one `--apply`, hashes bundles/log/ledger, reruns; T4a deletes `<fixture>/.spec/workspaces/seo/satellite-network/<net>/deployed/site-1`; T4b appends a byte to a dist file; T6 closes via `updateNetworkLedger` plus `closeCycleSite` imported from workspace libs (explicit ledger path, no anchor); T7 rewrites ledger `_schema_version` to `0.3.0` and deletes `update_cycles`; T9 edits `04-content/pages/maintenance.md` body.
- Counts: processed bundles become 5 (site-1, site-2, site-9 full; site-3, site-5 typed-empty); cadence-skip counts shift accordingly; grep every `sites_skipped`, `sites_processed`, `bundles.length`, and trigger assertion.

## 5. Do-not, reasons and exceptions

- Do not touch engine, scripts, schema, docs, or other tests; reason: other briefs own them; exception: none.
- Do not add T10-T12 (next brief); reason: unit boundary; exception: none.
- Do not weaken an existing assertion to pass; fix the expectation only when the plan mandates the behavior change, and say why; reason: coverage must not silently drop; exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead; exception: a revised brief from B.
- Reasons restated: one file per unit in order, coverage stays honest, and mismatches come back to B.

## 6. Ordered steps

1. Delete stale cases and flag references; grep-verify absence with concatenated literals (`'STALE_PAGE'+'_INVENTORY'`) to avoid self-match (C1).
2. Refresh counts, triggers, and cap/pool negative cases (C2); run the file red/green per case group.
3. Add T1, T2 (C3-C4).
4. Add T3, T4a, T4b with hash assertions (C5-C6).
5. Add T5, T6, T7 (C7).
6. Add T9 (C8). Fail-first per case: show the new assertion failing when the arrange step is skipped (one demonstration pasted), then green.
7. Full file run plus section 7 (C9). Advisory size: about 1 file, under 20 turns; beyond that return a mismatch, not a cutoff.

## 7. Commands

`export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when C1-C9 hold with pasted full-file output and command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
