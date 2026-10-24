# Review A: receipt-key-sync

Initial review, blind (peer review not read). Base `da7b10fd55d7bda680e2c254bc726812ae964cf3`, reviewed head `ff06a1a791f505d392d4d25e978418f5702339a6`.

## Diff scope

`integrations/formspark/provision-run.ts` +14 (key-refresh block), `integrations/tests/formspark-provision.test.ts` +188 (8 `key sync` cases, `Test-Change` trailer on `5895e2f3f`). Matches plan D1–D8 and the design exclusions: `receipt.ts`, `update-run.ts`, `doctor.ts`, consumers, INDEX and README untouched.

## Criteria check

1. Ready entry, key A → env B: refresh sits after `problems.length === 0` and before the protection loop, so a BOTPOISON `verifiedProtection` `continue` still persists `pk-new` via the dedicated `saveReceipt`. Test `ready entry with old key records env key with no POST/PATCH` proves receipt key, `ok`/`status`, zero POST/PATCH and rerun stability. OK.
2. Pending + PATCH 400: `enableProtection` saves nothing on the 400 path; the refresh's own pre-loop `saveReceipt` carries the key. Pending + 200 and ready→demote→PATCH paths likewise end with `pk-new`. All three sub-cases tested and green. OK.
3. Gate: refresh lives only inside `problems.length === 0`; input-problem and drift cases prove no write and no POST/PATCH. Post-gate create drift still writes the refresh for verified entries, consistent with the criterion's recovery carve-out and existing post-gate writes. OK.
4. Loop iterates `parsed.input.forms` only; `site/other` keeps `pk-keep` and is never read. `toMatchObject` on the refreshed entry confirms only `botpoison_public_key` changed. OK.
5. Result carries `key`, `name`, `form_id`, `protection`, action/problem/info objects — none embeds the key value; test asserts `pk-old`/`pk-new` absent from the serialized result. OK.

## Evidence

- Report cites `check key-sync-post: 0` (37/37 pass on head) and `akrogon verify` green receipt for `ff06a1a79`; red evidence from plan.synthesis shows c1/c2/c4 failing at `botpoison_public_key` on base `97750ad18` (`pk-new` expected, `pk-old` recorded). Fail-before/pass-after holds for the bug fix.
- Verify receipt exists in `implementation/`; `checks` receipt requirement met.
- No documented behavior changed: no SKILL.md/README/INDEX edits in the diff, and the two consumers read `botpoison_public_key` as authoritative — the refresh makes that contract true rather than changing it. No AREA.md in diff.

## Findings

No Fixes. No Nits.

## Verdict

ready
