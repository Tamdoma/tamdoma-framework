# U1 return: early-check library, check-domains entry, deleted surface

Commit: `808405dc5` (detached HEAD, one commit, 12 files, +353/-317)

## Changed files and reasons

- `libraries/early-check.ts` (new): `checkEarlyDomains` + `earlyCheckProblemLines`
  with the exact section-4 shapes. Work set = `sitesNeedingPurchase` minus
  `siteDomainReady` (DOMAIN_READY_STATES/STATUSES) minus `liveLogSiteIds`;
  `siteId` narrows and throws `DomainPurchaseHalt('SATELLITE_SITE_NOT_FOUND')`
  off-surface. Step 1 groups by assigned pool entry and reads one token per
  entry (`missing_token` carries env_var, account_label, site_ids; no call
  for that account). Step 2 POSTs `registrar/domain-check` per account in
  bodies of at most 20 new-mode names; request failure, thrown error,
  `CF_REPLY_UNREADABLE` and absent names are `could_not_verify`; registrable
  rejections are `domain_rejected` with the halt's code and context.reason.
  Verified rows carry `registration_cost` verbatim.
- `scripts/check-domains.ts` (new): handoff-v1 parse (else
  `HALT: INVALID_HANDOFF` exit 1), `resolveRepoPathField` on the three
  required inputs, optional `site_id`, optional `outputs.log_path` ->
  `writeLogFacts` DONE/FAILED. `liveLogSiteIds` = work-set sites where
  `<network_root>/<site>/08-domain/purchase_log.json` exists (existence
  only). Prints `<name> <price> <currency>` to stdout, problem lines
  (`'manual'` context) to stderr, sets `process.exitCode` 0/1, writes
  nothing else. Exports `runCheckDomains`.
- `libraries/domain-purchase-core.ts`: deleted `ManualConfirmationKey`,
  `HostingAccountInput`, `ManualConfirmationInput`, `OperatorReadiness*`,
  `SmokeTestGate*`, `BrowserCoreAutomation*`, `AccountPreflightResult`
  types; deleted `buildOperatorReadinessReport`, `manualConfirmationAction`,
  `buildSmokeTestGate`, `buildBrowserCoreAutomationPlan`,
  `deriveIdempotencyKey`, `aggregatePreflight`, `AccountSemaphore`.
  `HALT_CODES` gains `'EARLY_CHECK_FAILED'`; `persistIdempotencyKey`,
  `sha256Short` and `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` stay.
- `data/operator-readiness.schema.json`, `subroutines/prep/check-availability.md`:
  deleted.
- `SKILL.md`: Purpose and Step 1 drop the readiness report and automation
  plan; catalog loses `prep/check-availability`, dry-run row names
  `scripts/check-domains.ts`; checklist drops the readiness line and gains
  the env-file launch rule.
- `kit/quickref.md`: drops the `operator-readiness.json` paragraph; Dry Run
  names `scripts/check-domains.ts`.
- `subroutines/validation/preflight.md`: readiness paragraph replaced;
  manual confirmations kept as prose (payment method, default contact,
  agreement, write permission, privacy).
- `subroutines/phases/dry-run-availability.md`: runs
  `scripts/check-domains.ts` with the documented env-file launch line,
  names the `inputs` fields the script reads, drops
  `purchase_log.dry-run-availability.json`.
- `subroutines/phases/per-network.md`, `per-site.md`: purchase launch lines
  carry `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local`.
- `.claude/skills/_shared/subroutines/validation/form-integration.md`: keeps
  the `blocked_pending_operator_approval` sentence, drops the
  `domain-purchase-core.ts` pointer.

## Tests run (all via akrogon run-check)

- `bun test ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts`
  — 5/13 pass: both `checkEarlyDomains` library cases, the deleted-surface
  grep, the dry-run route doc, and the launch-line coverage of my own lines.
- `bun run test:cf-domain-purchase:unit` — 46 pass, 0 fail.
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — green.
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures-meta.test.mjs` — green.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts`
  — 6/6 red, all waiting on the sibling's `init.ts` (`InitDeps.earlyCheck`
  seam does not exist yet: `runInit` ignores the injected dep, no
  EARLY_CHECK_FAILED halt, CLI exits 0). The test's library import now
  resolves.
- `bunx tsc --noEmit --strict --moduleResolution bundler --types bun` on the
  two new files — clean.

## Mismatch (returned to A, not fixed in place)

`test/check-preload.ts` recurses infinitely: its `mock.module` factory calls
`realTransport.cloudflareTransport()` at call time, and `realTransport` is a
live binding that the mock swaps to itself, so any consumer of
`cloudflareTransport()` overflows the stack
(`HALT: RangeError: Maximum call stack size exceeded`). Reproduced in
isolation; also verified the script end-to-end against a byte-identical
preload carrying the one-line fix — every script case then behaves per
contract (taken name exits 1 with the reason + no-rename step, live-log
site skipped, missing token named with label/sites, unreadable reply is
could not verify, site_id scoping and env-file precedence all correct).
Smallest correction: in `test/check-preload.ts`, hoist
`const realCloudflareTransport = realTransport.cloudflareTransport;` above
`mock.module` and use it inside the factory.

All 7 spawned script cases of `check-domains.test.ts` stay red for exactly
this preload defect (identical `RangeError` output, no other failure).

## Known limitations

- `check-domains.test.ts` red count is 8/13: 7 script cases (preload
  defect above), plus the markdown launch-line scan and the
  secret-env-operator-setup doc — both wave-1 sibling-owned (sibling commit
  `e323406b35` exists on another branch; the scan's offenders are only
  `arch-plan-satellite-network/SKILL.md` and `dev-cf-pages-deploy` files).
- `init-early-check.test.ts` 6/6 red waits on `init.ts` (sibling unit).
- `ponytail.md` from the read-first list does not exist in the skill
  folder; skipped.

## Unverified criteria

- Criterion 2's spawned-CLI behavior is verified only through the
  byte-identical fixed preload in /tmp, not through the criterion tests
  themselves (preload defect). Everything else is verified green.
