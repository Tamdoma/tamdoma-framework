# Review A: liveness-prepass

Base `f3bd730ecc` (origin/main at review), reviewed head `1721821d02` (test commit `3d9db3b9bf` + implementation `1721821d02`). Diff: `render-sites.ts` +94, `SKILL.md` 1 line, new test file (550 lines, committed at plan).

## Evidence

- `git diff f3bd730ecc..HEAD` inspected whole. The pre-pass sits exactly at C2's bound: after the site-package pre-pass, immediately before the `renderer_upgrade` intent write, inside `if (!devSource)`. It calls `runNamedCheck('check-dilutor-liveness', handoff)` — the same throwing entry the audit's `runPerSite` uses — collects only `CheckResultHalt` into one `RenderNetworkHalt` with null site, converts any other `AuditHalt` to `RenderNetworkHalt(own code, siteId)`, records both through `recordPrepassFailure`. `audit-core.ts` untouched: the outcome-to-code rule stays one copy (C2 check-entry lock).
- `bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` — 5 pass on `1721821d02` (`check impl-proofs: 0`, implementation/check-impl-proofs-*.log). Re-run not needed: report's kept log is on the reviewed head and nothing changed since.
- `akrogon verify` green on `1721821d02` per report (receipt in verify runs).
- Deliberate breaks recorded and shown red: `!devSource` guard removal (crit5), `continue`→`throw` after collecting (crit1). Both restored.
- Code order verified against criteria: criteria 1 (UNVERIFIED, null site, both URLs with site+outcome, one failed network-build entry, byte-identical trees, empty operator_intents), 2 (404 → FAILED), 3 (each URL hit twice; audit readiness owns the liveness row), 4 (`DILUTORS_MISSING`, `site_id: 'site-2'`, site-3's URL never probed), 5 (dev_source zero hits).
- `outputs.log_path` in the pre-pass handoff is a type-required field `runNamedCheck` never reads (verified: writes only in `runPerSite*`/`runNetworkComparison*`). `frozen_time_iso` likewise unused by this check; both harmless.
- Behavior delta traced: an explicit `siteIds` entry not in `config.sites` used to reach `configSite`'s unrecorded `CONFIG_SITE_MISSING` inside the site loop; the pre-pass now halts recorded `RenderNetworkHalt(UNKNOWN_SITE_ID, siteId)` earlier. Grep shows no test or doc pins `CONFIG_SITE_MISSING` from `renderSites`; the change is a recording improvement, code-name change only. Nit at most; kept in review for the record.
- `resolveSiteId`/`auditContract`/`readConfig` now run per target pre-render — same contract the audit would hit later; a non-renderer ledger halts `AUDIT_CONTRACT_REFUSED` recorded, matching the audit's own boundary.
- `Test-Change:` trailer on `3d9db3b9bf` names the new file per the trailer rule; implementation commit changed no test files.
- Docs: SKILL.md halt line updated to name the pre-pass; no other doc describes the pre-pass ordering, so no stale claim. No AREA.md in the diff.
- Report matches the diff and logs; plan's D1–D7 implemented as written; the plan's one "Open for the plan" (per-site vs cross-site dedupe) resolved to per-site, matching per-site check semantics.

## Findings

- N1 (Nit, recorded for B's awareness): criterion 2's "cites no URL" clause is unreachable under `dilutors.schema.json` (`pages`/`dilutors` `minItems:1` → `DILUTORS_INVALID` on the criterion-4 path). Plan conflict C1 documents it; the check's zero-row `FAILED` rule is preserved verbatim and the pre-pass renders a zero-row halt as `<site> (no cited dilutor URLs)`, so the locked shape holds if the schema ever admits it. Deferred: making it reachable means weakening `loadDilutors` or the schema — a new outcome rule the design excludes ("changes when the check runs, never its outcomes").
- N2 (Nit): the test file copies ~250 lines of helpers from photo-gate.test.ts (`writeProbePackage`, `archivePeers`, `writeToolEvidence`, `predictedSampleFiles`, `slugForFile`). Existing convention (`writeToolEvidence` is already a deliberate copy since the runner self-executes); extraction would widen scope.
- N3 (Nit): `resolveSiteId`'s earlier `UNKNOWN_SITE_ID` replaces the later unrecorded `CONFIG_SITE_MISSING` for a bogus explicit `--sites` entry. Realistic source: operator CLI input; consequence: code name change plus a ledger record (strictly better); no consumer pins the old code.

## Verdict

ready — criteria 1–5 proven on the reviewed head, design locks held, no Fix found.

## check.fix blocker — 2026-11-14

Refreshed to base `15b0555a5b`, head `e167e326d6` (both commits replayed clean).

- Decision: brief done-criterion 2, second sentence — "a target whose `dilutors.json` cites no URL counts as `DILUTOR_LIVENESS_FAILED` for that site and is listed by site with no URL" — is unshowable under the locked surfaces. `write-network-link-plan/dilutors.schema.json` (`pages`/`dilutors` `minItems:1`, `url` required `format:uri`) makes every loadable manifest cite ≥1 URL, so the check's zero-row `FAILED` outcome has no input at the `renderSites` boundary; a no-URL manifest halts `DILUTORS_INVALID` on criterion 4's path, per B's own red proof (`check-review-b-no-url`).
- Attempted: satisfy F1 without weakening a lock — ruled out every route. (a) Relaxing the schema's `minItems` changes write-network-link-plan's producer contract (out of leaf scope). (b) Mapping `DILUTORS_INVALID` to `DILUTOR_LIVENESS_FAILED` duplicates the check's outcome table, violating C2's one-copy lock and criterion 4. (c) A `CheckResultHalt`-equivalent for zero rows bypasses the check, violating D1's check-owned-outcomes lock. (d) A boundary test cannot construct the state without mocking the unit under test.
- Identity: A seat in worktree `liveness-prepass`, head `e167e326d6`.
- Observed: `bun test <copy> -t 'criterion 2'` with an empty manifest yields `DILUTORS_INVALID`, not `DILUTOR_LIVENESS_FAILED` (B's check-review-b-no-url log; reproduced reasoning confirmed against `dilutors.schema.json` and `loadDilutors`).
- Owner: operator/chart — one of criterion 2's sentence, the schema's `minItems`, or design C2's outcome ownership must be amended; the leaf cannot choose which contract loses.
- Next action: amend the criterion (recommended — the state is unreachable and criterion 4 already names the observed outcome) or relax `dilutors.schema.json` in a scoped change, then re-dispatch the leaf.

## F1 resolution — 2026-11-14

Operator amended brief criterion 2: the no-URL sentence is dropped. The state is unrepresentable under `dilutors.schema.json` (`pages`/`dilutors` `minItems:1`); a no-URL manifest reaches `DILUTORS_INVALID` via the criterion-4 path, which stays proven. Design C2's check-level zero-row rule and the schema remain unchanged. F1 is resolved by the amendment — no code or test change needed; the frozen test file never asserted the dropped clause.
