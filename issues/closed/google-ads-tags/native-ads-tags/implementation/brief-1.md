# Worker brief 1 — U1 apply-runtime

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-u1 (filled at wave creation)
Creation commit: 487a62417f4b060926d86dedf646c6b9ec2a1de7

## 1. Goal

Implement the `native_tags` method inside the GTM apply runtime (plan decisions D2, D3, D4, D6, D7, D13, D14), so the locked tests in `test/apply-gtm-api.test.ts` turn green: schema variant, Q4 pre-write halts, foreign duplicate halts, create order, `contentDiff` AW count, native outputs shape.

## 2. Acceptance criteria

1. `googleAdsSchema` accepts `{method: native_tags, conversion_id: "AW-<digits>", labels: {generate_lead, phone_call}, source}` and rejects a conversion_id that is not exactly `AW-<digits>`, a missing or blank label, and a missing source. `ga4_import`/`none` behavior unchanged.
2. Before any write, `runApply` halts `ADS_IMPORT_MISMATCH` when the import file's Ads tags disagree with the record (kinds in §4), for `native_tags`; and when any `dest_aw`/`awct`/`gclidw` tag exists in the file under a `ga4_import` or `none` record. A null record skips the check.
3. Before any write, the pre-write checks halt `DUPLICATE_GOOGLE_TAG` naming the AW ID on a foreign unpaused `dest_aw` or `googtag` config tag for the record's AW ID, and on a foreign unpaused `awct` with the record's conversion ID (digits) and either recorded label, constants resolved; paused tags, other AW IDs, other labels, non-constant variable references and foreign `gclidw` never halt.
4. `build` posts config-type tags before all other tags.
5. `contentDiff` reports a diff when the AW ID has zero or ≥2 active config tags and none when exactly one, beside the unchanged measurement-ID count.
6. `outputs.json` `google_ads` carries `{method: "native_tags", conversion_id, labels}` with `conversion_id` echoed unparsed; no `googleAdsLinks` GET is made for `native_tags`.
7. Every test in `test/apply-gtm-api.test.ts` passes; you write and edit no test — a planned test that is red or wrong once your code is correct is a mismatch return, never a test edit.

## 3. Read-first list

- `scripts/apply-gtm-api.ts` — schema (top), `CONFIG_TAG_LABEL`, `expectedOf`/`contentDiff`, the pre-write duplicate block, `build`, `runApply`.
- `scripts/gtm-import-rules.js` — `configTagId` with its `{{const}}` resolution.
- `test/apply-gtm-api.test.ts` lines 580-910 — the locked tests; read them as the exact contract.
- `issues/chart/google-ads-tags/forks/ads-google-tag.md` in the main checkout — locked dispositions (read-only reference).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts`, `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js`. No other file.

Binding facts:

- `ApplyHaltCode` gains `"ADS_IMPORT_MISMATCH"`; the halt message carries the mismatch kind (missing/duplicate tag, wrong ID, wrong digits, wrong label, wrong trigger, extra parameter key). Tests match only the code.
- One record-to-tag rule, exported helper `adsImportMismatches(containerVersion, googleAds)` in `gtm-import-rules.js` (it is also the rule `generate-desired-state.md` will state in prose — another worker owns that file; you only export the helper). Mismatch kinds, exactly:
  - `native_tags`: zero or 2+ `dest_aw` tags; zero or 2+ `gclidw` tags; the `dest_aw`'s `destinationId` parameter ≠ the record's `conversion_id` (`AW-<digits>`); per label key (`generate_lead`, `phone_call`) not exactly one `awct` whose `conversionLabel` equals the record's label; an `awct`'s `conversionId` ≠ the digits of `conversion_id` without `AW-`; an `awct`'s `firingTriggerId` array ≠ the `firingTriggerId` array of the `gaawe` tag whose `eventName` parameter equals that label key; an `awct` carrying any parameter key outside `conversionId`/`conversionLabel`. Compare import-file IDs verbatim — no translation; both sides come from the same file.
  - `ga4_import`/`none`: any `dest_aw`, `awct` or `gclidw` tag present is a mismatch.
- `configTagId` gains `dest_aw` reading the `destinationId` parameter with the same constant indirection; a reference resolving to a non-constant variable counts as no match.
- `CONFIG_TAG_LABEL` gains `dest_aw` (pick the label GTM shows, e.g. `"Google Ads destination tag"`).
- `runApply`: parse order — after reading the import file and before `resolveTargets`, call `adsImportMismatches` when the record is non-null; any mismatch throws `ApplyHalt("ADS_IMPORT_MISMATCH", ...)` before any write.
- `build` pre-write halts (before the delete loop, after the existing checks): extend the foreign config-tag duplicate check so a foreign unpaused config tag (`dest_aw` or `googtag`) whose resolved `configTagId` equals the record's `AW-<digits>` halts `DUPLICATE_GOOGLE_TAG` naming the AW ID with remedy "remove it in Tag Manager" (native runs only; measurement-ID behavior unchanged). Then: foreign unpaused `awct` with resolved conversion ID equal to the record's digits and `conversionLabel` equal to either recorded label halts `DUPLICATE_GOOGLE_TAG` naming the tag. Conversion IDs resolve constants the same way.
- Create order in `build`: when posting tags, post every tag whose type is in `CONFIG_TAG_LABEL` first in file order, then the rest in file order. The import file's own order is not relied on.
- `contentDiff`/`Expected`: `Expected` gains `awConfigId: string | null`; `runApply`/`expectedOf` passes the full `AW-<digits>` for native runs, null otherwise. Active (unpaused) tags with type in `CONFIG_TAG_LABEL` whose resolved `configTagId` equals the AW ID must number exactly one; otherwise one diff line `"<n> active config tags for <AW-id> (want 1)"` mirroring the existing measurement-ID line. Null `awConfigId` adds no check.
- `googleAdsOutput`: `native_tags` returns `{method: "native_tags", conversion_id: googleAds.conversion_id, labels: googleAds.labels}` with no Google Ads links read. TypeScript union on `GoogleAdsOutput`.
- `GoogleAds` type: third variant — `conversion_id` regex `/^AW-\d+$/`; `labels` exactly keys `generate_lead` and `phone_call`, both non-blank strings; `source` non-empty. Reject blank labels (`" "`).
- deps: the worker worktree needs `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any file outside the two owned scripts — other workers own the docs, templates and tests; the exception is a revised brief from A.
- Do not edit `test/apply-gtm-api.test.ts` or any test: tests are locked after planning; a red or wrong expectation returns as a mismatch with evidence to A.
- Do not change the behavior of `ga4_import`, `none`, or the measurement-ID count/duplicate path beyond what the AW rule requires — existing tests must stay green; exception: none.
- Do not weaken the Q4 kind list to make tests pass — return a mismatch instead.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity (a simpler command, the configured runner, your own read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: the reasons are scope collision between parallel workers, locked tests as the contract, locked behavior outside this unit, and shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement for stashing.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the scripts and the locked tests.
3. `gtm-import-rules.js`: `configTagId` dest_aw + `adsImportMismatches` export. Criterion 2/3.
4. `apply-gtm-api.ts`: schema variant + output shape. Criterion 1/6.
5. `apply-gtm-api.ts`: Q4 wiring, foreign halts, create order, `contentDiff`/`Expected` AW count. Criteria 2-5.
6. Run the test command in §7; iterate until green.
7. Commit one commit with all work on the worktree's HEAD.

Advisory size: 2 files, under 25 turns.

## 7. Commands

```
bun test --isolate ./.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts
```

All 62 tests must pass. Keep output through `akrogon run-check --name u1-apply-tests -- <cmd>` and cite the printed `check u1-apply-tests: <exit> <path>` line. Run no other suite.

## 8. Done-when, evidence and report

All 62 tests pass in one run, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log path>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
