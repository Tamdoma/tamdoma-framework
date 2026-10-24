# Review A: triage-rule-table

Base `70541b90a287e78ab4197943eab49f2ab910e5d6`, reviewed head `a180b70b6` (tree identical to `6c3b1b6`, the head all proofs ran on; `a180b70b6` is the trailer-only `Test-Change` citation commit).

## Evidence

- `check integrations: 0` — 515/23 files pass on head (`check-integrations-1792592615746-1875858.log`), covering the registry-drift test over the edited ingest rows (not in `checks.cheap`, rerun here for the diff).
- `check skill-tests: 0` — 76/7 files pass on head (`check-skill-tests-1792592621940-1880683.log`), covering the new replay block and every existing recording replay.
- A's own `triage-static` (23/23) and `triage-replay` (14/14) and `akrogon verify` green receipts from `implementation/report.md` re-read; recording `meta.json` `source_revision` is `ee513a5d8`, and commits `cbd3fb33`/`ee513a5d8` (final instructions + fixed manifest) precede it — recording landed on final instructions, satisfying the re-record rule.
- Old-to-new audit of every old Fixability Table row against `git show 70541b90:…triage.md` — each old fixability maps to a merged row except the two instances in F1.
- Docs: `Severity Table`/`Fixability Table` strings survive only inside the test file's own assertions; `libraries/severity-classification.md` (cited in the recorded plan) exists; no `AREA.md` names the touched rows.

## Findings

### Fix

- F1 — merged table collapses two old severity rows past fixability boundaries, violating criterion 1's preservation clause ("every severity and fixability value the two old tables gave a pattern is unchanged for that pattern") and the locked table-shape decision.
  - `content-quality`: old `review-needed` row covered "duplicate, thin, soft-404, readability, or editorial quality issues"; the merged table lumps "soft 404" into the `auto-fixable` error row with lorem ipsum. Realistic source: any Screaming Frog `content_all.csv` reporting a soft 404 on a real crawl — the executing model would file it `auto-fixable` (replace/noindex) where the old contract held it `review-needed` (it may be a real page needing restoration). Consequence: wrong downstream fix direction on a real crawl artifact.
  - `directives`: old `review-needed` row covered "intent-dependent robots decisions"; the merged `info` row bundles "`nofollow`" with `auto-fixable` defunct-directive cleanup. Realistic source: any `directives_all.csv` listing an intentional `nofollow` — model files a review-dependent observation as a mechanical fix. Same criterion.
  - Repair shape: split "soft 404" (error → `review-needed`) and "`nofollow` observation" (info → `review-needed`) into their own rows, keeping "lorem ipsum" `auto-fixable` and "defunct directive" `auto-fixable`; update the report's old-to-new table. Instruction change after recording ⇒ per plan D7/design the recording must be re-captured on the repaired head (grant has 1 of ≤3 runs left).

### Nits

- N1 — the ingest `meta-description` row says "never a too-long or too-short verdict" (hyphenated); the static test asserts `not.toMatch(/too long|too short/)`, so a future verdict-bearing edit using the same hyphenation would also pass. Deferred: wording-coupling concern, not a failure today; a `too[ -]long` regex would close it.
- N2 — `canonical` `warning`/`review-needed` row still mentions "AMP alternate relationship" inside a canonical pattern, a redundancy inherited from the old table while `amp` is its own category. Deferred: no reachable defect shown.
- N3 — the recorded plan carries a `/about/`+`/desc155/` duplicate-description finding caused by my generated fixture values repeating. Correct model behavior per the rules, but the extra item was not a planned edge input; future bundle edits should vary copy. Documented in the report's limitations.

## Verdict

`fix` — F1 is a locked-decision violation with a concrete source and consequence.
