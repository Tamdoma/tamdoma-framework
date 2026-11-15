# Review A: decline-stop

Base `5ea2048d4a`, reviewed head `7201e4c258` (3 commits: test commit, U1 code, U2 docs).

## Diff judgment

- D1 `CF_REGISTRATION_REJECTED` in `RUN_SCOPED_HALTS`: present; `settleOutcome` is the only thrower reaching the catch inside the loop (D7 trace confirmed: `cloudflareErrorToHaltCode`'s only caller `adoptExistingZone` is never called by `purchase-domains.ts`). Catch marks the rest `not_run` and rethrows — DS1/DS2 prove both entries (post-POST and reconcile).
- D2 fresh message: domain, `Cause: <code>: <message>` only for non-empty strings, "remaining sites of this run were not run", superseded step. `error: null` prints no clause — DS5 asserts no `()`, no `null`.
- D3/D4 stale branch: `readFailedCause` scans `attempts` last-to-first through `parseRegistrationStatus`, takes the first `state === 'failed'` `error` (null-safe); falls back to `cause not recorded in this log`; step text included. `failedOutcome` is the single outcome builder for the stale branch and both catch pushes. Context carries `error_code` from the read-back — feeds D5's one bracket field.
- D5/D8 `site_halts` and `NETWORK_INCOMPLETE` message use one `siteHalts` string; bracket appended only for a non-empty string `context.error_code`. `parseRegistrationStatus` stringifies numeric error codes, so `error_code` is always a string — the `typeof` guard covers the `" "` case correctly via `length > 0`? `error_code` could be `" "` (whitespace) only if Cloudflare sends it; substring tests can't reach it — no realistic source today.
- D6 docs: `per-site.md` step 3 and `per-network.md` `## Halts` match the code's actual set (`PURCHASE_CAPS_MISSING` added, `CF_REGISTRATION_REJECTED` qualified), drop unqualified "workflow failures", add the declined-charge sentence. Verified verbatim against `git diff` and the `RUN_SCOPED_HALTS` literal.
- D9: `classifyCloudflareError`, `cfApiRequest`, log schema untouched — `git diff` shows only `purchase-domains.ts`, the two docs, and the test file.
- Criterion 3 ordering confirmed: the `failed`-log branch runs before the domain-check POST, so site-1 sends no request; DS3 asserts zero calls naming site-1's domain and sites 2+3 `done`/`registered`/`purchased`.
- DS4 CLI clause uses the F11 no-fetch shape (failed-log-only surface); `summary` = `halt.message`, `site_outcomes` copied — correct consumer.
- Test additions: substring-only assertions, no whole-sentence matching, no hand-copied `RUN_SCOPED_HALTS` list (criterion 6 is a doc quote, per standing design). C4 expectation change carries a cited source (brief criteria 1–2, signpost 3a) in the `Test-Change:` trailer.
- `Test-Change:` trailer present on `72bf649ef2` for the changed test file; code/doc commits touch no test-file-matched path.

## Verification evidence

- `check impl-ds-tests: 0` (DS1–DS8 + C4, head `7201e4c258`): 9 pass.
- `check impl-file-full: 0`: 46 pass / 0 fail.
- `check impl-skill-suite: 0` (`bun run test:cf-domain-purchase`): 67 pass / 0 fail.
- `check impl-doc-quote: 0`: criterion-6 doc text captured verbatim.
- `akrogon verify` on `7201e4c258`: `verify leaf 7201e4c258…: green` (cheap checks receipt; log `check-cheap-…`).
- `check.dirty` clean; both worker worktrees removed (`git worktree list` shows only the leaf).

## AREA.md

No `AREA.md` in the diff.

## Docs surface

Changed behavior's doc page is `per-network.md` `## Halts` + `per-site.md` step 3 — both changed and verified above; no other documented behavior changed.

## Grant count / paid operations

No covered operations in this leaf: `grants: []`, `env_names: []`; test runs are local bun invocations. Nothing to audit.

## Findings

None. No Fix, no Nit, no operator action.

## Verdict

ready
