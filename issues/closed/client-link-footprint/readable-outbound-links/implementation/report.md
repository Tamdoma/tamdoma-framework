# Implementation report: readable-outbound-links (slot B)

Base: `58f3701efdbd29ea2381cf6e6d6c6d02b16350a9`
Head: `de5ffc48cf484513a80a573a1f0aa1956766346d`
Branch: `readable-outbound-links` (85 files, 0 under `issues/`). Worktree clean, all
worker worktrees removed. Waves: W1 (U1 research, U2 validator), W2 (U3 call sites,
U4 docs), repair U6 (QK-O1), final U5b e2e (U5 failed on provider capacity before
starting; remainder redelegated as U5b per protocol).

## Changed files and reasons

- `arch-discover-providers/scripts/probe-source.ts` (new) + `test/probe-source.test.ts`:
  D1 probe CLI (U1).
- `arch-discover-providers/schemas/pool-observations.schema.json`,
  `scripts/build-pools.ts`: D2/D3/D4 probe-gated rejection, fetched title (U1).
- `arch-discover-providers/schemas/provider-observations.schema.json`,
  `schemas/providers.schema.json`, `scripts/build-providers.ts`: D9 GBP field (U1).
- `arch-differentiate-satellite-anatomy/data/providers.schema.json`: B-authorized
  minimal sync (GBP property + required only); the mirror rejected new dossiers at
  plan time, blocking the leaf's own flow (U5b).
- `write-satellite-content/scripts/content-weaver-contract.ts`,
  `data/page-evidence.schema.json`: D5/D9/D12/D13/D14 validator core (U2), QK-O1
  `pageSlug`/`plannedTopnSlug` scoping (U6).
- `write-satellite-content/scripts/assemble-page.ts`, `verify-network.ts`,
  `prepare-briefs.ts`, `finalize-network.ts`, `data/page-brief.schema.json`
  (optional `planned_topn_slug`): D6/D7/D8/D12 call sites (U3, U6).
- 29 skill docs (SKILLs, per-site, dilutor-injection, 14 page-kind files, 3 repair
  docs, anchor-text-probe, 2 quickrefs, batch SKILL, 5 research docs): AC6 prose,
  examples, codes (U4, U6 for rank-item scoping).
- Tests/fixtures: owned suites updated to the new form (U1-U3, U6); new
  `test/readable-outbound-links-e2e.test.ts` + `test/fixtures/readable-outbound-links/`
  (12 files); `content-batch-schemas.test.ts` fixture (`claim_bindings: []`);
  workspace `fixture-network` observations (`probe`, GBP nulls) (U5b).
- B repair on lane: `content-weaver-contract.test.ts` structural helper no longer
  counts removed `[[DILUTOR_PLACEHOLDER_N]]` tokens as valid links (1 line).

## Commands run with results and artifact paths

- `bun test ./.claude/skills/arch-discover-providers/test/` → 55 pass / 0 fail.
- `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
  → 10 pass / 0 fail; prints `e2e stdout file: /tmp/readable-outbound-links-e2e-*/stdout.txt`
  (criterion 8: command + exit 0 + temp path recorded here).
- `bun test ./.claude/skills/write-satellite-content/test/ ./.claude/skills/arch-discover-providers/test/`
  → 208 tests, 3 fail, all in `phase-close.test.ts` (`effort-pin-missing` branch
  closures); reproduced identically at clean base (detached worktree at
  `58f3701ef`: 1 pass / 3 fail on that file) — pre-existing, unrelated.
- `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` → full
  pass (run1+run2, determinism, all suites PASS).
- `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` → all PASS.
- `bun run hooks:parity` → 17 pass / 0 fail. `bun run contracts:verify` → ok
  (warnings pre-existing in test-audit-backlink-portfolio).
- `bun run hooks:selftest` → 1895 pass / 0 fail across 123 files.
- `grep -rn "DILUTOR_PLACEHOLDER" .claude/skills/ | grep -v dilutor_placeholder_token`
  → no matches. `grep -rn "Source: <url>" .claude/skills/` → no matches.
- Worker evidence files lived in removed worker worktrees; their pasted results are
  folded above.

## Known limitations

- L1-L3 from the plan hold (point-in-time probe; provider-fact sources unprobed;
  paraphrase support stays session judgment).
- The anatomy mirror schema still carries other pre-existing staleness beyond GBP
  (left untouched per authorization scope); further canonical drift will re-break it.
- `planned_topn_slug` population in live link plans is sibling-owned
  (`one-client-link`); absent means null means closed (no exemption), which is the
  correct fail-closed behavior.

## Unverified criteria

- None. AC1-AC9 all verified; the 3 failing tests are proven pre-existing at base
  and outside the configured blocking checks (parity + contracts green).

## Repair round 1 (check.fix)

- Before: `de5ffc48cf484513a80a573a1f0aa1956766346d` (reviewed head).
- After: `cb4871241` + lane cherry-pick (F1 numberless fact bindings resolve;
  `PROVIDER_LINK_WRONG_TARGET` restricted to absolute targets; unused import
  dropped; `EMPTY_GEOGRAPHY` comments corrected). Review-A N2/N4 deferred with
  recorded reasons (new behavior needing criteria; dead-but-harmless input).
- Verification: F1 repro script now prints PASS; e2e 10/10; combined suites 208
  with the same 3 pre-existing phase-close failures; parity 17/0, contracts ok.
