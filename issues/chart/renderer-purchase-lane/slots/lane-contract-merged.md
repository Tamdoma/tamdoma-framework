# lane-contract merged notes (A, B, C)

Sources: slots/lane-contract-B.md, slots/lane-contract-C.md, A's own research (code at HEAD 9699844869; Cloudflare Registrar API guide, domain-check, registrations list and registration-status references, read 2026-11-01).

## Q1 runner ownership (#508)

- O1a script owns the billable sequence and records what each outcome proves: load and validate config and ledger, confirm 0.4.0, resolve tokens, call runRendererPurchase, persist each site's outcome as it happens through an outcome callback (registered -> domain.status purchased plus purchase log and index; adopted -> configured plus domain_ready via buildAdoptionPurchaseLog; halted -> no ledger write), terminal rule, non-zero exit on incomplete (A,C). Input is a plain input JSON like register-legacy-domain.ts in the same skill (A,C). Cost: one script, one optional callback, one registered-log builder.
- O1b script owns everything through domain_ready for new domains too: preflight, locks, zone resolution, activation, ledger, skill log (B). Cost: new-domain zone branch has no checked-in code and auto_zone_branch is blocked_pending_smoke_test (empirical-verification-decisions.json:8), so writing domain_ready means new unproven code (C, A).
- O1c thin wrapper that prints outcomes (rejected A,B,C): keeps persistence in worker hands, the crash window after a paid POST stays.
- Skill log: script writes no outputs.log_path; it writes its own purchase artifacts and prints a JSON summary, and the worker writes the skill log as today (A). C: legacy DONE/HALT shape or the shared writer. B: shared writer from deploy-log-facts. A's reason: a script-written skill log repeats #511 or adds a cross-chart dependency.
- Locks: no lock code exists anywhere in .claude (grep cf-account-, orchestrator/locks: no production hits) (A). Stay prose (A,C); B puts them in the script.
- Prose cleanup in the same leaf: per-network.md renderer steps, cf-registrar-register.md renderer line and adopt-existing-zone.md steps point at the script so one source names each write (C asks, A agrees).

## Q2 reply reading (#506, #507)

- domain-check reads result.domains[]; decimal-string prices parse with Number(); a cost that is not finite and above zero makes pricing null, which halts through the existing unpriced path (A,B,C). One shape, no dual-shape fallback (A,B,C).
- registration-status reads result.state only (A,C; B also reads completed). States per the registration-status reference: succeeded and failed terminal; action_required paused; blocked and in_progress keep polling (A,B). C and the intake treated blocked as rejection; the reference corrects that.
- After an ambiguous POST and on rerun: read registration-status for that domain on that account instead of the registrations list (A,C). B keeps the list with cursor pagination and domain_name. The list today reads one page and matches a speculative name alias (domain-purchase-core.ts:403), while the reference pages by cursor. The reference shows the no-workflow reply as a 4xx with error code 10000 "No workflow found"; its HTTP status must be captured by proof (A,C).
- Fixtures: real captured replies replace docs-fixture domain-check.json and add status fixtures (succeeded on an owned domain, no-workflow on an unowned name); the test stub loads those files and overrides only names and prices; empirical-verification-decisions.json updated truthfully (A,C). B: documented examples now, captures later. The proof rule needs real calls before handoff anyway, so captures exist before the leaf starts (A).
- Halt context keeps the provider error body, not only kind (B).

## Q3 poll exhaustion and reruns

- Exhaustion halts, never ok:true (A,B,C). One new code for "outcome not known yet" (A: CF_REGISTRATION_PENDING covering in_progress, blocked at exhaustion and action_required, with state in context; C: CF_REGISTRATION_STATE_UNKNOWN). failed stays CF_REGISTRATION_REJECTED (A,B,C).
- Rerun reconciles before availability: one registration-status read per pending new-mode site; succeeded -> record registered with no POST; in_progress/blocked -> resume polling; action_required/failed -> halt; no-workflow -> normal path (A,C). B adds a durable intent record before POST in the purchase log (registering state). A takes the always-read rule (no dependency on a local marker that a crash can skip) plus a pre-POST purchase log write carrying the quoted price, so a reconciled purchase has its cost (A, from B's intent record and C's cost pitfall).
- Caps across reruns: selections reset each run while the approval survives (purchase-approval.ts:199-203), so a rerun can spend the caps again (B asks). Q3 makes halt-then-rerun routine, so the leaf seeds this run's priced selections from purchases already recorded under the same approval (A).
- Poll length unchanged at 10 x 2 s; a slow registration drains on the next run (A,C).

## Pitfalls with removal

- A partial fix reading result.domains without Number() prices domains at 0 against caps: removed by the null-pricing rule and a parser test on a captured reply (A,B,C).
- Fixture, stub and parser agreeing on an invented shape: removed by stub built from captured files (A,C).
- Registered is not domain_ready: the script writes purchased only; the zone and activation step stays the worker's (A,C).
- A dashboard-registered domain may have no workflow: reconcile then sees no-workflow, availability says unregistrable, and the site halts PLANNED_DOMAIN_UNAVAILABLE, which spends nothing (A).
- Captured fixtures may carry account data: capture bodies only, review before commit (C).

## Open questions

- Who owns the 5 consumer domains bought 2026-10-30 (C): consumer ledgers were hand-corrected; recorded only.
- Premium and taken-name replies (C): one extra read-only domain-check during proof captures both.

## Differences

- Q1 scope of the script (A,C vs B).
- Q2 list with pagination vs status read (A,C vs B); fixtures now from captures vs docs examples first (A,C vs B).
- Q3 local intent record (B) vs always-read reconcile (A,C), A adding the pre-POST price write.
- Q3 caps across reruns in scope (A, B asks) vs not raised (C).
