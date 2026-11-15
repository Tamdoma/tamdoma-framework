# Plan: liveness-prepass

`renderSites` runs the existing `checkDilutorLiveness` over every target's `04-content/dilutors.json` after the site-package pre-pass and immediately before the `renderer_upgrade` intent write, in audited mode only. It collects `CheckResultHalt`s, halts one `RenderNetworkHalt` with `siteId: null` recorded through `recordPrepassFailure`, and converts a non-`CheckResultHalt` `AuditHalt` into an immediate `RenderNetworkHalt` carrying the audit's own code and that site's id.

## Design/brief conflicts (for review; design wins per seat rule)

- C1: brief criterion 2's "a target whose `dilutors.json` cites no URL counts as `DILUTOR_LIVENESS_FAILED`" is unreachable through `loadDilutors` on this head: `write-network-link-plan/dilutors.schema.json` requires `pages minItems:1` and `pages[].dilutors minItems:1`, so a URL-citing-nothing manifest parses out as `DILUTORS_INVALID` before `checkDilutorLiveness` sees it (`bun -e` probe of `parseDilutors` on `pages: []` and `[{slug,dilutors:[]}]`: `DILUTORS_INVALID` both). `audit-core.ts`'s `rows.length === 0 → DILUTOR_LIVENESS_FAILED` branch is the locked rule preserved verbatim (one copy, per C2); the pre-pass keeps it by collecting a zero-row `CheckResultHalt` and listing that site with no URL. On today's schema the observed behavior for a no-URL manifest is the criterion-4 path (`DILUTORS_INVALID`, site id, recorded), not `DILUTOR_LIVENESS_FAILED`.
- C2: none otherwise; design and brief agree.

## Decisions

- D1: call the throwing check through `runNamedCheck('check-dilutor-liveness', handoff)` per target, one handoff per site: `mode:'per-site'`, `site_id`, `site_root`, `network_config_path`, `ledger_path`, `frozen_time_iso`, `outputs.log_path` = `<siteRoot>/08-audit/.liveness-prepass.log.json` (a path `runNamedCheck` never writes; `outputs.log_path` is required by the `AuditHandoff` type). Chosen over exporting `checkDilutorLiveness`: `runNamedCheck` needs no `audit-core.ts` change at all and runs the check through the same entry the audit uses; its extra `readConfig`/`auditContract`/`resolveSiteId` work per site is config reads already paid. `audit-core.ts` stays untouched.
- D2: collect only `CheckResultHalt`; a `CheckResultHalt` rows come from `JSON.parse(halt.checkResult.details).urls`. Any other `AuditHalt` (e.g. `DILUTORS_MISSING`, `DILUTORS_INVALID`, `DILUTORS_UNREADABLE`, `UNKNOWN_SITE_ID`, `AUDIT_CONTRACT_REFUSED`, `MISSING_INPUTS`) immediately becomes `RenderNetworkHalt(halt.code, siteId, halt.message)`, recorded through `recordPrepassFailure`, rethrown. Non-`AuditHalt` errors propagate unrecorded, unchanged (C1: only the structured liveness halt is collected).
- D3: aggregated code = `DILUTOR_LIVENESS_UNVERIFIED` when any collected row outcome is `challenge` or `unverified`, else `DILUTOR_LIVENESS_FAILED` (per-site precedence applied across the network). Message: `dilutor liveness pre-pass failed: ` + one `<siteId> <url> <outcome>(<reason>)` segment per non-`live` row, site order; a collected halt carrying no rows contributes `<siteId> (no cited dilutor URLs)`. One `RenderNetworkHalt(code, null, message)`.
- D4: dedupe is per-site exactly as `citedDilutorUrls` already does; a URL cited by several targets is requested once per citing site (the design's open question — chosen because it matches per-site check semantics and keeps site attribution in evidence rows).
- D5: the pre-pass runs inside `if (!devSource)` as the last pre-pass block, directly before the `renderer_upgrade` intent write.
- D6: proof fixture = the in-process audited setup of photo-gate criterion 4 (P7): `buildFixtureSites` + `pinSeededSites` (FROZEN_PIN pooled pin), `ensureDilutorLivenessStub`, `activateRunRoot`, `restoreLedgerForRender`, plus a test-owned `Bun.serve` loopback (`/challenge` → `cf-mitigated: challenge`, `/missing` → 404, `/live`, `/live-2` → 200) whose per-path hits are recorded; targets' `dilutors.json` rewritten to cite it, originals restored in `finally`. `AUDIT_SATELLITE_LIGHTHOUSE_VERSION`/`AUDIT_SATELLITE_EXIFTOOL_VERSION` env pins cover the preflight for legs that reach the audit.
- D7: one new test file `dilutor-liveness-prepass.test.ts` in `dev-render-satellite/test/` holds all five criterion tests, run serially in one file (shared `ctx`, sequential `describe`).

## Read-first

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `renderSites` body: pre-pass order, `recordPrepassFailure`, `RenderNetworkHalt`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runNamedCheck`, `checkDilutorLiveness`, `CheckResultHalt`, `AuditHalt`, `resolveSiteId`, `auditContract`.
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness-stub.ts` — `ensureDilutorLivenessStub` semantics (non-loopback → 200 stub; loopback passes through).
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` lines ~1480–1960 — the P7 audited `renderSites` case: helpers `writeProbePackage`, `archivePeers`, `restoreLedgerForRender`, `writeToolEvidence`, env pins.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `makeRunRoot`, `linkOrSandboxClaude`, `buildFixtureSites`, `activateRunRoot`, `siteRootOf`, `FROZEN`, `NETWORK_ID`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` + `write-network-link-plan/dilutors.schema.json` — manifest shape the fixtures write.
- `learnings/LESSONS.md` — leaf artifacts live in the registered checkout's issues tree; `bun test` needs `./` prefix; 2026-09-26 fixture-server-in-process lesson (same-process `Bun.serve` is correct here, no blocking spawn).

## Needed interfaces

All exist. `runNamedCheck(checkId, handoff)`, `CheckResultHalt.code`, `CheckResultHalt.checkResult.details` (stableJson `{urls: DilutorEvidenceRow[]}`), `AuditHalt.code`, `RenderNetworkHalt(code, siteId, message)`, `recordPrepassFailure(networkId, error, targets, frozen_time_iso)` — no signature changes, no new exports.

## File/criterion checklist — waves

One unit; serial-solo (every wave holds exactly one unit → A implements the plan itself, no workers).

- Wave 1, U1: `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` (new) — criterion tests, committed red before product code.
- Wave 2, U2: `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — the pre-pass block + imports. Depends on U1 landing first (tests precede product).
- Wave 2, U2 also: `.claude/skills/dev-render-satellite/SKILL.md` — one clause in the halt line (:159) naming the liveness pre-pass codes. No other agent or human doc affected.

## Done-criterion proofs

- Criterion 1 (challenge+404 → one UNVERIFIED halt, null site, one failed network-build entry, no writes): test `criterion 1` in the new file. Fixture: sites 1–3 targeted (`['site-1','site-2','site-3']`), site-1 cites `/live`, site-2 cites `/challenge`, site-3 cites `/missing` + `/live-2`, `renderer_upgrade` armed. Assert: `RenderNetworkHalt` code `DILUTOR_LIVENESS_UNVERIFIED`, `siteId === null`, message contains site-2's `/challenge` URL with `challenge`, site-3's `/missing` URL with `dead`, and not site-3's `/live-2` URL; ledger `phase_log` gains exactly one `network-build` entry with `status:'failed'`, `site_id:null`, `error` starting `DILUTOR_LIVENESS_UNVERIFIED:`; each target's site root byte-identical before/after; `operator_intents` empty. Real boundary: `renderSites` in-process, audited. Size: minutes. Rerun trigger: any edit to `render-sites.ts` or `audit-core.ts` liveness path.
- Criterion 2 (404-only → `DILUTOR_LIVENESS_FAILED`): test `criterion 2`. Sites 1–3; site-2 `/missing` only, others `/live`. Asserts code `DILUTOR_LIVENESS_FAILED` on the halt and on the recorded entry's `error` prefix. The criterion's second sentence is unprovable on this head (conflict C1 above); the zero-row rule is preserved verbatim in the check and the zero-row message branch is covered by code inspection only.
- Criterion 3 (all live → render proceeds, audit owns evidence): test `criterion 3`, package-site P7 leg. site-1 cites `/live` + `/live-2`; `writeProbePackage`, `unpinSite`, `archivePeers`, `writeToolEvidence`. Asserts `summary.sites[0].auditStatus === 'pass'`, `08-audit/deploy-readiness.json` carries `check-dilutor-liveness` `status:'pass'` with two `urls` rows both `outcome:'live'`, and the loopback server saw each cited URL exactly twice (pre-pass probe + audit probe — proves the pre-pass actually ran in audited mode). Size: minutes. Rerun trigger: same as criterion 1.
- Criterion 4 (missing `dilutors.json` → own code, site id, recorded, stops at once): test `criterion 4`. site-1 `/live`, site-2's `04-content/dilutors.json` deleted, site-3 `/missing`. Asserts `RenderNetworkHalt` code `DILUTORS_MISSING`, `siteId === 'site-2'`, one failed `network-build` entry whose `error` starts `DILUTORS_MISSING:` and `site_id === 'site-2'`, loopback saw site-3's URL zero times (stops at once, no collection past site-2), site roots byte-identical.
- Criterion 5 (dev_source sends no liveness request): test `criterion 5`. site-1 cites `/challenge` (a URL fatal if probed). dev_source run resolves without throwing and the loopback log is empty; then the same fixture run audited throws `DILUTOR_LIVENESS_UNVERIFIED`, proving the URL would halt if reached (red at planning: audited leg throws `NETWORK_BUILD_FAILED` today because the pre-pass is missing).

## Condition checks (done-criterion conditions vs decisions)

- "no site output, no `renderer_upgrade` intent, no assignment change" (criteria 1,4): D5 places the block before the intent write and `ensureNetworkAssignments`; test snapshots site roots and `operator_intents` around the halt — a pre-pass write to site files, intents or `variant-assignment.json` fails the test.
- "one `RenderNetworkHalt`, null site, recorded once" (criterion 1): D2/D3 aggregate after collecting all targets; test counts new failed `network-build` entries (must be 1) and checks `siteId` — a second recorded entry or non-null site fails it.
- "message lists every failing URL with site and outcome" (criteria 1,2): D3 formats one segment per non-live row; test asserts each planted URL's segment and the absence of the passing `/live-2` URL — an aggregate message that drops or over-lists fails it.
- "stops the pre-pass at once" (criterion 4): D2 converts the first non-`CheckResultHalt` `AuditHalt` before continuing the loop; the zero-hit assertion on site-3's URL fails if the loop collects past the `AuditHalt`.
- "dev_source skips" (criterion 5): D5 guards with `!devSource`; the empty loopback log fails if the pre-pass sends a request in dev_source. Deliberate-break red is produced at implementation by removing the guard (the criterion is vacuously green on today's head since no pre-pass exists); the companion audited leg supplies the plan-time red that the criterion's fatal URL is real.
- "per-site audit stays evidence owner" (criterion 3): D1 reuses the throwing check unchanged, so outcome rows, retry and identity are the audit's own; the readiness-assert plus the two-requests-per-URL count fails if the pre-pass replaces or skips the audit probe.

## Test file red status

`bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` at leaf base, each criterion through `akrogon run-check`:

- crit1: red — `expect(halt.code).toBe("DILUTOR_LIVENESS_UNVERIFIED")` got `NETWORK_BUILD_FAILED` (audit fails at site-2 after site-1 already rendered; the pre-pass is missing). `check crit1: 1`, issues/open/live-dilutor-repair/liveness-prepass/implementation/check-crit1-1794611462537-498257.log
- crit2: red — same shape, got `NETWORK_BUILD_FAILED` for expected `DILUTOR_LIVENESS_FAILED`. `check crit2: 1`, check-crit2-1794611470611-508509.log
- crit4: red — got `NETWORK_BUILD_FAILED` for expected `DILUTORS_MISSING` (per-site audit's `failPerSite` wraps it; no early stop exists). `check crit4: 1`, check-crit4-1794611475084-511633.log
- crit5: red — dev_source leg passed with zero loopback hits (skip is vacuously true today); the audited companion leg got `NETWORK_BUILD_FAILED` for expected `DILUTOR_LIVENESS_UNVERIFIED`. `check crit5: 1`, check-crit5-1794611479543-515534.log
- crit3: red — audited render passed but each cited URL was hit once (audit only), expected twice (pre-pass + audit). `check crit3: 1`, check-crit3-1794611485120-522564.log

Note: the first crit1 attempt failed `Cannot find package 'js-yaml'`; the worktree had no `bun install` (lesson 2026-10-05). Ran `bun install --frozen-lockfile --backend=copyfile`, then all reds above reproduce.
