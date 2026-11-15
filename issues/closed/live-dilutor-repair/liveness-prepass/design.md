# Design: liveness-prepass

## Binding decisions, verbatim

From issues/chart/live-dilutor-repair/forks/live-repair.md, Taken (A's picks under full autopilot, 2026-11-13, not operator words), with corrections C1 and C2:

- Q6: a, as its own leaf. One pre-pass runs the same liveness check over every target before the first site write and halts naming every failing URL and site; the per-site audit stays the evidence owner; skipped in `dev_source`; only the structured liveness halt is collected and anything else propagates. Not a change to what blocks: same check, same outcomes, earlier. Cost accepted: a second probe of every URL on every build. First leaf to cut. (B,C,D; A's own notes had c.)
- C1 Q6 placement and halt: the pre-pass runs after targets resolve and beside the existing text gate, before the `renderer_upgrade` intent write and `ensureNetworkAssignments`, so a halt writes nothing. It calls the liveness check without `runPerSite` (no readiness file, no `08-audit` rename). It raises one `RenderNetworkHalt` with a null site recorded through `recordPrepassFailure`: code `DILUTOR_LIVENESS_UNVERIFIED` when any row is `challenge` or `unverified`, else `DILUTOR_LIVENESS_FAILED` (the per-site precedence), message listing every URL with its site and outcome. An `AuditHalt` from reading `dilutors.json` becomes a `RenderNetworkHalt` with its own code. Skipped in `dev_source`.
- C2 placement (D): after the site-package pre-pass, immediately before the `renderer_upgrade` intent write. The favicon, homepage-design and site-package pre-passes write nothing and cost no request, so they refuse first. Replaces C1's "beside the existing text gate"; the bound "before the intent write and `ensureNetworkAssignments`" is unchanged.
- C2 "writes nothing" (B): a halt writes exactly one failed `network-build` phase-log entry through `recordPrepassFailure`, and nothing else (no site output, no intent, no assignment change). C1's record and its "writes nothing" read together this way.
- C2 check entry (C,D): the pre-pass calls the throwing check (`runNamedCheck('check-dilutor-liveness', handoff)` or `checkDilutorLiveness` exported unchanged) and reads the rows from the `CheckResultHalt` details. No rows-returning export, so the outcome-to-code rule stays one copy in `audit-core.ts`. A target citing no URL halts `DILUTOR_LIVENESS_FAILED` in that check and is listed by site with no URL.
- C2 read failure (D): an `AuditHalt` that is not a `CheckResultHalt` (for example a missing `dilutors.json`) stops the pre-pass at once as a `RenderNetworkHalt` with its own code and that site's id, recorded through `recordPrepassFailure`.

Carried locks: dilutor-liveness Q4 (issues/chart/dilutor-liveness/forks/liveness-agreement.md Taken: `challenge` and `unverified` terminal, no bypass, runtime default identity). This leaf changes when the check runs, never its outcomes or request shape. Session signposts (issues/chart/form-delivery/forks/signposts.md Taken): 7a check at the first cheap point with the same code, 4a changes to what blocks are the operator's.

Excluded here: the swap command's live-site route (leaf deployed-dilutor-swap, same issue, independent). The challenge carry for URLs already published (Off route, N4 pending). Any change to `checkDilutorLiveness` outcomes, retry, identity or evidence format.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. How it applies here: no model or outside stage runs. Every criterion is proven at the real boundary, `renderSites` called in process in audited mode (no `dev_source`), using the existing setup of the audited photo-gate case that proof P7 ran: temporary network root, `ensureDilutorLivenessStub` from `.claude/skills/test-audit-satellite-network/test/dilutor-liveness-stub.ts`, `audit_evidence_dir` and `frozen_time_iso`. The shared stub answers every non-loopback URL 200 and passes loopback URLs through (B,D). Criteria 1, 2 and 5 therefore put loopback URLs on a test-owned `Bun.serve` server in the fixtures' `dilutors.json`: it answers the challenge (`cf-mitigated: challenge`) and the 404 and counts requests, as the liveness suite's own servers already do. The shared stub is not changed. Criterion 3 uses the audited path P7 observed. The no-write checks read the fixture's ledger and site folders after the halt.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` `renderSites`: the pre-pass per C2, between the site-package pre-pass and the `renderer_upgrade` intent write.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: only if the plan exports `checkDilutorLiveness` unchanged instead of building an `AuditHandoff` for `runNamedCheck`. The plan picks one of the two throwing entries.
- Tests in `.claude/skills/dev-render-satellite/test/`.

States the change alters, and their consumers:

- A new failed `network-build` phase-log entry with error `DILUTOR_LIVENESS_*: <message>` and `site_id: null`, written by `recordPrepassFailure`. Consumer: STATUS reads failed entries, which the favicon and package pre-passes already write the same way (a non-site favicon halt already records null). The text gate throws without recording; this pre-pass records, as C1 requires, so STATUS does not keep showing an older halt.
- Every build sends each cited URL twice (pre-pass, then audit). Consumer: the outside hosts. Accepted cost under Q6.
- Open for the plan: whether a URL cited by several targets is requested once in the pre-pass or once per site. Both satisfy the criteria.
