# Design: domain-ready-command

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, A's picks)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### #728 the post-registration command (issues/chart/satellite-ops-fixes/forks/domain-ready.md)

A's picks under full autopilot, 2026-11-19, not operator words:

- **1a.** Reason: purchase-domains.ts stays the only billing command and keeps its stop point (leaf domain-lane/purchase-command); a rerun of the finishing step never touches billing. Rejected 1b (holds the purchase lock through waits, mixes spend with waiting), 1c (leaves branching in prose).
- **2a.** Reason: POST /zones has no code and is a live mutating call the hard limits refuse to prove; the reporter's registrations all had zones. Rejected 2b (unprovable here; cut under the Take proof rule anyway).
- **3a.** Reason: no named source for a poll bound (standing-design script-check line); reruns are the route's existing recovery. per-network.md states the rerun loop and verify-activation.md matches what the script records. Rejected 3b. C accepted 3a with that condition.
- **4a.** Reason: per-network.md § Route order per newly registered site names steps 4-5 for existing sites in the same section the seed cites; adoption reuses the same lookup, so it adds no proof path; it removes the last session-script path in the skill. Rejected 4b. Standing dissent: B (scope beyond the seed's new-mode wording).

Binding mechanisms: the index is rebuilt over all sites; `approval` and `registration_response.attempts` are preserved; existing mode writes `configured`; one command owns the route's log (Open for the plan: which); the new script joins the env-file launch list; the prose pin is updated; the purchase lock is held; ready sites are skipped with no outside call.

Wait: the leaf's handoff waits on N3 (P2). Drafts are kept at slots/waiting/domain-ready-command/.

Correction 2026-11-19 from leaf review (A's picks, not operator words): the command has its own handoff and `outputs.log_path`, and the route is complete only on its DONE (B, C). A looked-up zone records `zone.branch: explicit`, and cf-zone-resolve.md drops creation from `explicit` (B); C's `auto` rejected because `auto` means the registration reply's zone. The site-state transition is checked before any outside call (C).
 Final check: the dispatched route handoff's `outputs.log_path` belongs to the finishing command, and purchase-domains.ts is launched with its own separate log path (purchase-domains.ts:547,553 writes whatever it is given) (C); the transition check is site-scoped, before that site's lookup, and a refused site is reported through `NETWORK_INCOMPLETE` while the others finish (B); the existing-mode ledger write is `writeSiteDomain` in satellite-ledger.ts (C).

### Split (issues/chart/satellite-ops-fixes/forks/split.md)

A's pick under full autopilot, 2026-11-19, not operator words: **1a**. Leaves: proposal-binding-scope (#725), redesign-carries-reason (#726), gate-status-path-doc (#727), domain-ready-command (#728, waits on N3). Each is its own completion owner with one GitHub identity in `sources`. Rejected 1b, 1c (forks redesign-reason Q4).

Applies here: Signposts 3a, 4a, 5a and 6a apply; hard limit: no live mutating Cloudflare call, so the command never creates a zone. The only outside operations are GET /zones?account.id&name (proof P2, pending N3) and public NS resolution (proof P1, observed). Excluded: forks/binding-scope.md, forks/redesign-reason.md, forks/status-path.md (other leaves).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: every criterion is proven by own tests at the command boundary with the skill's injected fetcher and injected `resolveNs`, replaying one recorded real zones reply (from proof P2, anonymized as test/fixtures/recorded/README.md describes, committed by this leaf); no live call runs in the leaf. Criteria fail on main first (the command does not exist) or turn red under a deliberate break. The text criterion is proven by the existing prose pin and env-file tests the leaf updates, which run in `checks`.

## Leaf architecture

Owned: a new command under .claude/skills/dev-cf-domain-purchase/scripts/ (name open for the plan) and its test, libraries/domain-purchase-core.ts where a shared helper is needed, subroutines/phases/per-network.md, phases/per-site.md, prep/adopt-existing-zone.md, connectors/cf-zone-resolve.md, validation/verify-activation.md, validation/post-purchase.md, SKILL.md, test/purchase-domains.test.ts (prose pin), test/check-domains.test.ts (env-file launch list), test/fixtures/recorded/ (one zones reply).

- Input: the same handoff shape as purchase-domains.ts (`network_config_path`, `ledger_path`, `network_root`, optional `site_id`). Settled (B D7, C 2, C final 1): the dispatched route handoff's `outputs.log_path` is written only by the finishing command; purchase-domains.ts is launched with its own separate log path and its code is unchanged (it writes whatever path it is given, purchase-domains.ts:547,553; its DONE means purchased, :571-595); SKILL.md and per-network.md say the route is complete only when the new command's log reads DONE.
- Per planned site not in `DOMAIN_READY_STATES`: new mode with log `registered` or `zone_ready` runs zone lookup (GET /zones?account.id&name, through the existing lookup in `adoptExistingZone` or a helper sharing it), the active check and the NS comparison, then the terminal `domain_ready` log, then `writeSiteState domain_ready`; new mode with log `domain_ready` runs only the ledger write and validation; existing mode runs adoption (`adoptExistingZone`, `buildAdoptionPurchaseLog`), ledger `domain.status: configured` and `current_state: domain_ready`. Post-purchase validation (schema valid, ledger state, index present) runs in the command. A zone found by lookup records `zone.branch: explicit`; cf-zone-resolve.md redefines `explicit` as lookup with no create, and `auto` keeps its meaning (the registration reply's zone, gated by `auto_zone_branch`) (B D6; C proposed `auto`, rejected because cf-zone-resolve.md defines `auto` as consuming the registration reply).
- State the change relies on: `sumPriorSpend` reads `approval.registration_cost` from every live log, so the terminal log keeps `approval` and `registration_response.attempts`; `writeTerminalPurchaseState` writes the index from its caller's array, so the index is rebuilt over every site with `rebuildPurchaseIndex`; `canTransitionSiteState(current_state, 'domain_ready')` (.claude/workspaces/seo/satellite-network/lib/site-state.ts:17-37: planned, audited, approved, deploying, halted) is checked per site before that site's lookup, as purchase-domains.ts:355 does, and a refused site is reported through `NETWORK_INCOMPLETE` (B, C). Existing mode's `configured` write is `writeSiteDomain` in .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts, behind satellite-ledger-cli.ts `write-site-domain` (C).
- One zone and NS check per run; a pending site halts with its existing code and the run exits `NETWORK_INCOMPLETE`; a rerun finishes it. The command holds `purchase-domains.lock` for its run.
- No POST, PUT, PATCH or DELETE to Cloudflare; no Registrar call.
- Text: per-network.md and per-site.md name the command and the rerun loop; cf-zone-resolve.md drops zone creation; verify-activation.md matches what is recorded (one OS-resolver attempt, null TTLs); post-purchase.md names `configured` for existing mode; adopt-existing-zone.md names the command.
- Exclusions: purchase-domains.ts's behavior and stop point, zone creation, a polling bound, DoH TTL collection.

## Recorded zones reply

Proof P2 ran 2026-11-20T10:57:48Z and its full reply was saved by a second read-only run at 2026-11-20T11:03:28Z, both by the operator with the pool token `CF_D810DCA2_API_TOKEN` of hosting account `d810dca2…` through the documented env-file launch line, for an active zone (forks/domain-ready.md P2). The anonymized full envelope is `zones-reply.recorded.json` beside this design: zone id, zone name, account id and account name are fake, and every other field is as Cloudflare returned it. The leaf copies it into `test/fixtures/recorded/` as its one zones reply and adds its row to that folder's README (source: this proof, recorded 2026-11-20). Pending zones and NS mismatches stay hand-written negatives.
