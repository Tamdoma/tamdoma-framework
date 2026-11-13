# review-A: early-check

Base: `917c881171`. Reviewed head: `652c2a2ce9`. Verify receipt:
`b4f49530-c5b9-413d-93d7-b52749f1561a` (`cheap` green on the head).

Diff reviewed: `917c881171..652c2a2ce9` — 29 files, the three worker
commits (734925cc26, a31db52a8f, 7b5301ca04), two test commits (b5230e598e,
ccc698d2dd) and two A harness commits (90c264e595, 652c2a2ce9).

## Evidence

- `check-domains.test.ts` 13/13 and `init-early-check.test.ts` 6/6 green on
  the head (`check-c345-check-domains-final-…`, `check-c12-init-early-final-…`);
  `init.test.ts` 45/45; `test:cf-domain-purchase` all pass;
  `akrogon verify` green. Report's command table matches the kept logs.
- `libraries/early-check.ts`, `scripts/check-domains.ts`, `init.ts` diff
  read whole; doc diffs read whole; no `AREA.md` touched.
- Doc-pointer check: every path the changed docs name exists except the
  one documented gap under F1 (verified by listing the named files).
- No paid operations on this leaf; count lines in `report.md` record three
  worker launches with no grant bounds — consistent with the leaf's
  `Missing:`-free `akrogon status` and the kept check logs.

## Fixes

### F1: Route init's documented halts omit `EARLY_CHECK_FAILED`

Source: a fresh `runInit` halt — the leaf's own scenario (missing token or
a rejected/taken name at init); any skill consumer reads "Route init".
Consequence today: `.claude/skills/arch-plan-satellite-network/SKILL.md`'s
Route init paragraph lists every init halt (`PLANNED_DOMAIN_UNBUILDABLE`,
`INIT_HOSTING_*`, `NO_UPDATE_TARGET`, …) but never names
`EARLY_CHECK_FAILED`, so the operator hits an undocumented halt code and
the documented recovery step for it (edit `preferred_name`, rerun init)
lives nowhere in the skill text. Gap hit: design leaf-architecture —
"Route init's documented halts gain the check's stop". The launch line
was edited in place and the env paragraph names the tokens, but the halt
itself is undescribed.

### F2: the check still sends Registrar calls to other accounts when one token is missing

Source: criterion 1's own scenario — `runInit`/`check-domains.ts` over a
fixture where one assigned account's `api_token_env` is unset and a second
account's is set (the test's `twoPending()` topology: TOKEN_A unset,
TOKEN_B set). Consequence today: `checkEarlyDomains` excludes only the
tokenless account from step 2, so acct-b's `registrar/domain-check` POST
still goes out before the halt — the run that criterion 1 says "sends no
Registrar call" and design Q2/Q3 word as "every missing name … in one
halt before any call" in fact performs partial Registrar traffic, and the
halt list mixes step-2 noise (a `could not verify` or rejection from a
replied account) into what should be a pure missing-token list. Criterion
hit: done-criterion 1 ("sends no Registrar call") and the design's
"one halt before any call". Proof gap: the existing tests only assert the
tokenless account is not called (`stub.calls` has no `acct-a`, and the
init case never inspects the call log), so this slips past green.
Correct direction: when step 1 records any `missing_token` problem, skip
step 2 entirely (the tokenless account already carries the miss; the
halt is still one list), and assert zero fetch calls in the missing-token
cases.

## Nits

- N1: `earlyCheckProblemLines` appends the rename step
  ("edit config preferred_name, rerun init" / the Off-route text) to
  `could_not_verify` lines, which are infrastructure failures a rename
  does not fix. Output is honest about `could not verify` first; the
  extra clause is noise, not wrong. Deferred: no criterion names recovery
  text for unreadable replies, and the design's wording requirement is
  only for rejected names and missing tokens. Promoting evidence: a user
  report of confusion or a design line for `could_not_verify` recovery.
- N2: `outputs.log_path` is optional on `check-domains.ts` while
  `purchase-domains.ts` requires it — the plan flags the interpretation
  for review; `writeLogFacts` only runs when present and the dry-run doc
  names it optional, so the contract is consistent. Deferred: plan
  interpretation call, no criterion names required-vs-optional.
  Promoting evidence: a consumer that hands off without `log_path` and
  expects a log.
- N3: `shutdown.md:23` keeps a bare `bun run-per-site.ts` launch line —
  U3's flagged note; the design records shutdown out of scope (its real
  start is the teardown's spawn). Deferred: the exclusion is a locked
  design line. Promoting evidence: a re-taken design decision widening
  the rule.
- N4: `init.test.ts` keeps a defensive `as InitDeps` on `depsFor`'s deps
  object, now redundant since `InitDeps` has the field. Deferred: noise.
- N5: the secret-env doc's Registrar-token section reuses the purchase
  token-contract wording from `kit/quickref.md` because the doc had no
  purchase lane to copy (U3's note). Reasonable substitute; the named
  scopes are verbatim from the live doc. Deferred: wording source only.
- N6: `runCheckDomains` recomputes `sitesNeedingPurchase` for the
  live-log set, then `checkEarlyDomains` recomputes it again inside —
  a duplicated derivation at two layers. Deferred: identical input, no
  behavior difference; a refactor now would widen the diff.
- N7: `EarlyCheckProblem.code` is `string`, not the `HaltCode` union —
  slightly wider than the data. Deferred: the values it carries all come
  from `DomainPurchaseHalt.code` today.

## Verdict: fix

Two Fixes (F1 docs, F2 behavior) — both repairable inside the leaf's
owned surfaces; no operator actions, no locked-decision changes needed.
