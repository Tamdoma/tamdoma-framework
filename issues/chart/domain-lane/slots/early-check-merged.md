# Merged notes, early-check (A, 2026-11-12)

Sources: early-check-{A,B,C,D}.md. Tags name the slots that wrote the line.

## Q1 Where

- 1a Inside `init.ts`, as an in-process call to one shared check function: on both paths at the end (A); on the fresh path after the D1 assign and before the labeled config, seeds and ledger are published, plus the existing-ledger return and a writing plan/replan before staging, skipped in `--preview` (B). Reason (B): a halt before publication leaves no `config_hash` binding the bad name, so a config edit and rerun takes the fresh path again with the same durable D1 assignment.
- 1b A separate command in the purchase skill run by route text after `init.ts` exits 0 and at the start of Route plan (C), or as a new blueprint phase right after foundation-init (D). Reason (C,D): init runs with `bun --env-file=<framework>/.env`, a different env from the project env the purchase command reads tokens from (#602 workaround: project `.env.local`); the existing-ledger path returns early, so a fresh-path-only check is skipped on rerun (D).
- Plan re-entry: also check (B,C) vs no, since replan refuses a name differing from the ledger and the purchase recheck backstops staleness (D).
- Rejected by all: report from preview with live calls (B); new phase (A,B,C); init fresh path only after publication (B: hash trap).
- Evidence: init.ts runInit order (D1 assign, labeled config publish, hash, ledger create; existing-ledger early return) (A,B,C,D); SKILL.md Route init launch line (A,C,D); blueprint `entry_phases` includes `network-plan` (B,C); network-plan.ts bakes `siteBaseUrl` (C,D); replan halts on config name drift (B,D). A checked 2026-11-12, Bun docs (bun.com/docs/runtime/environment-variables, tier 1): "The `--env-file` flag overrides which `.env` files Bun loads", and the flag may be passed more than once (precedence between files not documented).
- Pitfalls: no supported rename after the ledger exists, `CONFIG_HASH_MISMATCH` on a ledger with no cycle (B,D) — removed by checking before publication (B) or naming the step (C: config `preferred_name` plus `write-site-domain`). Check passes under the wrong env (C,D) — removed by starting check and purchase the same way (C,D).

## Q2 What and whose identity

- 2a Presence for every assigned account of the purchase work set, new and existing mode, all missing names in one halt before any call, through shared secret-env (A,B,C,D); then domain-check of each new-mode planned name under its own assigned token, grouped per account, at most 20 per call, through the purchase command's parser (A,B,C,D). Failing: not registrable, premium, unpriced, currency other than the approval's (C,D; A "premium, unpriced"); report name, price, currency per site (A,D). Unused pool entries excluded (B). Sites already bought or with a live purchase log use the purchase classification, not a fresh check (B,C).
- Existing-mode zone read early (D, report only) vs not (A,B; C asks M3).
- 2b Presence only: rejected (A,B,C,D). 2c One shared token: rejected (A,B,C,D). Copy candidate generation into init: rejected (B).
- Pitfalls: a read proves token accepted and name free now, not write permission, payment method, contact or agreement (B,D) — named as operator confirmations, never claimed. A name the account already owns reads `domain_unavailable` (D) — report says "switch to existing if it is yours". API error is "could not verify", never "taken" (B,D). Token values never in output (B,C).
- Splits `assertPlannedDomainPurchasable` into a caps-free registrable test and the cap test (D).

## Q3 Stop or report

- 3a Stop on missing token, failed call or non-registrable new name, all problems in one halt, non-zero exit, under N4 (A,B,C,D). Existing-mode findings report only (D). All `registrable:false` reasons with the reason shown (B).
- 3b Report only: rejected (A,B,C,D). Bypass or strict/warn flag: rejected (B,D). Split stop by class: rejected (C).
- Pitfall: registrar outage blocks a start (C) — bounded by transport retries, honest halt.

## Q4 What it replaces

- 4a Delete `buildOperatorReadinessReport`, its types and `data/operator-readiness.schema.json`, and the readiness paragraph of `validation/preflight.md` (A,B,C,D). `phases/dry-run-availability.md` keeps its route name and runs the command (A,C; B "thin entry"), `purchase_log.dry-run-availability.json` goes (B,C) vs the route goes whole (D). Delete test-only helpers whose last consumer goes: `buildSmokeTestGate`, `buildBrowserCoreAutomationPlan` (B,C,D), `deriveIdempotencyKey` (C), `aggregatePreflight`, `AccountSemaphore` (D), `prefilterAvailability`, `generateSlugCandidates` and the candidate data and prep subroutines with the legacy deletion (C,D). Preflight keeps the manual confirmations (payment method, contact, agreement, write permission, privacy) (B,C,D). One section in `secret-env-operator-setup.md` for `CF_<acct8>_API_TOKEN` (A,D).
- Pitfalls: a helper another file names — grep `.claude/` for TS and markdown references before each delete (A,B,C,D); `run-fixtures-meta.test.mjs` corrupts two runner cases (D); `form-integration.md` cites `buildSmokeTestGate` posture (D).

## Open questions raised

- Which env file holds the account tokens, and how init and purchase both see it (B Q2a, D 1).
- Supported rename after the ledger exists (B Q1a, D 2).
- Release of D1 assignments for a network abandoned at the halt (C M1).
- Gate re-check or prices at the gate (C M2, D 3): out of this fork.
- Which human-only confirmations stay in the paid lane and their recorded source (B Q4a).

## Slots differ

- In-process inside init (A,B) vs separate command started like the purchase (C,D).
- Check before publication (B) vs after init (A,C,D).
- Plan re-entry (B,C) vs not (D; A not).
- Existing-mode zone read (D) vs none (A,B).
- Dry-run route kept as entry (A,B,C) vs removed (D).
