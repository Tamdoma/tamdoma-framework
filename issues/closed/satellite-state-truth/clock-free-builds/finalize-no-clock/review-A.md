# Review A: finalize-no-clock (check.review)

Base: `a1cab801da44a710ea6ccbf32918b12583272ee1` — reviewed head: `30429b1ff9090e07c8804dae039c913f85f0334b` (commits `8120b4db98` tests, `30429b1ff9` product).

## Verdict: ready

## What the diff does (verified against plan D1–D14 and the locked design)

- `finalize-network.ts`: `isoTimestamp` removed; placed rows `{site_id,page_slug,url}`; `refusalsDoc` stamp removed; the three per-site writes run through the existing `atomicWriteIfChanged` — identical to dilutors handling, same dir-mkdir path.
- `weave-manifest.schema.json`: `iso_timestamp` out of `required`, kept in `properties` — stamped committed manifests still validate (read-validated in assemble and verify); `additionalProperties:false` kept so the property line is required for recordings to pass.
- `refusals.schema.json`: member deleted; its only validator is finalize's write path.
- `assemble-page.ts`: `PlacedDilutorUrl` member, `isoTimestamp`, `priorTimestamps` map and comment removed; rows emitted stamp-free.
- `verify-network.ts`: type member, `isoNow`, `kept.push` stamp removed; preserved rows on disk keep their stamps (schema-optional), new push rows are stamp-free.
- `contract-test.ts`: member dropped, stamp out of the required-field loop; `site_id`/`page_slug`/`url`/multiset checks intact.
- `record-fixture-weave.ts`: type-only drop; `mergeManifest` copies recorded rows verbatim — committed recordings keep stamp bytes.
- `finalize-network.test.ts`: AC6.1 stamp assertion replaced (`toEqual` exact row without stamp — proves deletion, not just optionality); new `clock-free finalize` describe with the criterion-1 two-run test (two distinct `setSystemTime` instants, so identical output cannot be a clock collision) and the criterion-2 site-isolation test exercising real `assemble-page.ts`.
- `content-batch-schemas.test.ts`: stamp-free `VALID_MANIFEST` case; the stamped case stays.

## Evidence

- Criteria red→green under `run-check`: c1 `check-criterion-1-1795474723745-2938896.log` (red: `site-1/weave-manifest.json changed between runs`) → `check-criterion-1-1795475240019-132687.log` (0); c2 `check-criterion-2-1795475135626-4041236.log` (red: `site-2/weave-manifest.json changed`) → `check-criterion-2-1795475242492-169257.log` (0); c3 `check-criterion-3-1795475137442-4043375.log` → `check-criterion-3-1795475243609-190082.log` (0). All three reds are the pre-change violation itself; the deliberate-break requirement is met by the recorded red logs.
- `check satellite-content-files: 0` — 42 pass across both touched test files.
- `check sibling-surface-tests: 0` — 320 pass across `assemble-page.test.ts` + `verify-network.test.ts`.
- `check typecheck: 0` — `tsc -p tsconfig.skills.json`.
- `akrogon verify`: green receipt on `30429b1ff9`, including `test:satellite-fixture-network` re-running `assertSiteContract` over committed stamped manifests (criterion 3 read-validation proof) and `test:schema-version-bumps`.
- Diff contains no committed recording/fixture JSON — only `.ts` files and the two schema files; criterion 3's "no committed recording changes" holds.
- `Test-Change:` trailers present on both commits for every `testFile`-matched changed path (`finalize-network.test.ts`, `content-batch-schemas.test.ts`, `contract-test.ts`), one line each in the final trailer block.
- Report: `implementation/report.md` records base/head, refresh, every command with log paths, red→green table; accurate against the kept logs.

## Judged and cleared

- `verify-network.ts` `verified_at` clock remains in `dilutors.json`, but only inside an applied swap where the file changes anyway; non-pending outcomes skip the whole block — no rerun churn, no criterion hit. Not a defect.
- `halt-handler.ts` writes `evidence.manifest` verbatim — follows finalize's new shape; `regenerate-fixture.ts` writes empty rows; `audit-core.ts` never read the stamp; `network-text` reads `pages` only; `refusals-explained-renderer.ts` reads `.refusals` only. Design's "no other row writer" answered consistently with plan D14.
- `cast-satellite-status-report`/`dev-*` `iso_timestamp` sites are unrelated domains (deploy logs, hub checks), not weave manifests.
- Doc claim check: SKILL.md/kit reference the three files by name only; no documented `iso_timestamp` behavior to update — no documented behavior changed.

## Findings

None blocking. Nits: none carried.
