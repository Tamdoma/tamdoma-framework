# Review A: join-form-gate

Base `033322bc19f1e2f4e68bd29264e6d33299acca15`, reviewed head `174b429a70a03f85283914268a3e1edf97ec2e12`. Three commits: tests red-first (`33bf55b010`), product+schema (`9d4281916e`), docs (`174b429a70`).

## Scope reviewed

`deploy-core.ts`, `libraries/unchanged-output.ts`, `data/deploy-log.schema.json`, `test/deploy-core.test.ts`, `SKILL.md`, `blueprints/advertising-landing-page.md` — the full diff against `plan.md` D1-D11, `design.md` Correction 1, and brief criteria 1-6.

## Evidence read

- Product diff matches the design letter-for-letter: `PrepDependencies` seam forwarded only into `runJoinPrep`; `formReport` inside the `try` after `compareSites`, gated `dry_run !== true && (runtime ?? "static") === "static"`; halt after both `UNCHANGED_*` halts before the evidence write with `offer_slug`/`candidate_sha`/`policy_status`/JSON findings + `owner`, no `dist_root`; `form_delivery` conditional spread; schema branch is the correct `3.0.0` join-prep member, optional, `additionalProperties: false`.
- `formFindingOwner` implements the four tiers in `offers.yaml` order with longest-prefix wins; route normalization applied inside to declared routes and by the caller to `finding.page`.
- Kept checks: check-A-new-join-form-tests-1794605466090-1046010.log (17/17 green), check-A-T11-doc-claim-1794605473043-1169026.log (exit 0), worker logs check-u1-* (typecheck 0, 17/17 and 41/41 green), check-u2-doc-claim (0). `akrogon verify` green on `174b429a70` covers `checks.cheap`.
- Report maps all six criteria to green proofs; refresh records base/head moves; no grants, no Missing env.
- Doc claims checked against code: SKILL.md sentence is accurate (check after the unchanged-output gate inside the try, halt before evidence write, static + non-dry-run only). Blueprint step 3 states the criterion's observable step.
- `folderUrlPrefixes` export adds no behavior change (same function, `export` only).
- `kit/quickref.md` already lists `FORM_DELIVERY_FAILED`; no doc beyond the two named files needed the claim. No `AREA.md` in the diff.
- No `learnings/LESSONS.md` lines touched.

## Findings

### Fix

None.

### Nit

**N1 — blueprint join-mode step order vs code order.** The Phase 6-prep join-mode list now reads 1 hub check, 2 unchanged-output gate, 3 form check, 4 receipt, 5 record+push. `runJoinPrep` runs receipt checks first, then the gate, then the form check (which is why `FORM_RECEIPT_*` precedes `FORM_DELIVERY_FAILED` in T10). Deferred because: the ordering is the design's explicit directive ("after step 2, one step"), the blueprint's pre-existing order already disagreed with code order for receipt vs unchanged-output before this leaf, and an operator reading it loses nothing — each listed action still happens. Promoting evidence: a doc-conformance check that derives step order from `runJoinPrep` would flag it, or the design is revised to order by code.

## Verification commands run this pass

- `git diff 033322bc19..HEAD` full inspection (all six files).
- `akrogon log` reads of the worker and A keep logs cited above.
- No rerun needed: every proof log names a green run on the reviewed head or a commit an unchanged rebase re-anchored.

## Verdict

ready
