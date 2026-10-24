# Review A: prep-assignments-obligation

Base: `38d00fdb821e40f729ed80d3bca7f95a2c085cee` · Reviewed head: `da6d0be8bcaf5c1ed966e587717fe71a88e0447c` (2 commits: 4ba52175a tests, da6d0be8b fix+fixture fix)

## Findings

- **F1 — `extract-unit-specs.md` (D1, compliant).** `outputs_written:` block removed entirely; `outputs:` block, Step 8.5 text, Rewrite Mode text untouched. `collectRouteObligations` reads an absent key as `absent` and skips it — no obligation replaces it at this entry.
- **F2 — `init-manifest.md` (D2, compliant).** `outputs_written` added with one entry `[spec_path]/_batch-assignments.yaml`, description naming publish-on-fit and rewrite-mode-untouched, no `ownership`. `spec_path` is the subroutine's own required input; `substituteTemplateSegments` resolves it.
- **F3 — Criteria proven at the real boundary.** The three cases call `runDeliverableVerification` with the real `write-content` `prep` route declarations and real `.spec` resolution via `setTestSpecRoot` — the same path the failing production flow takes. C1 asserts `passed` plus no failed obligation containing `_batch-assignments.candidate.yaml`; C2 asserts `passed`; C3 asserts `failed` contains `<specDir>/_batch-assignments.yaml`. Red-on-base evidence recorded in plan.md; each red was for the intended cause (candidate named missing / candidate wrongly satisfying).
- **F4 — Fixture defect found and fixed honestly.** First post-edit run showed C3 red: the shared `prep-obligation` spec dir let the published file from C1/C2 satisfy C3's obligation. Fix gives each case its own spec dir. Recorded in report.md with both logs; `Test-Change:` trailer present on the fixing commit.
- **F5 — Consumers correctly untouched.** `validateSubroutineOutputParity`'s `.spec`-context exclusion applies post-substitution (D5's open question confirmed same behavior); `collectSubroutineProbes` probe set unchanged (both declarations placeholder-rooted); `validateSubroutineOutputsWrittenShape` needs only path+description; `validate-spec-path` already allows the canonical file (`batch-assignment-staging.test.ts`). `deliverable-verification.ts` not modified, per design exclusions.
- **F6 — Hygiene.** Worktree clean, no `issues/` paths on the branch, both test-touching commits carry `Test-Change:` trailers, report records refresh (92aeae9ca → 38d00fdb8), proof commands match plan.md unchanged.

## Checks

- `akrogon verify` on da6d0be8b: `verify leaf da6d0be8bcaf5c1ed966e587717fe71a88e0447c: green` — `implementation/check-cheap-1792577300720-328786.log`
- `criterion-tests` on da6d0be8b: 23 pass / 0 fail — `implementation/check-criterion-tests-1792577270137-328580.log`

## Docs

- AREA.md files in diff: none. No documented behavior changed outside the two edited contract files; `validation.md` describes the parity rule generically and names no prep entries; `write-content/SKILL.md`'s subroutine table lists `outputs:` keys, not `outputs_written`.

## Verdict

`ready` — all three done-criteria proven, no Fixes, no Nits material enough to record.
