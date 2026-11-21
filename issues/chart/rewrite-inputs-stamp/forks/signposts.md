# Signposts: design-lane-runs

Original. Session: chart-issues door t1xr, opened 2026-11-19T13:10:38Z, full autopilot (signposts: A). Copies live in completion-log-stops, satellite-ops-fixes, operator-network-spread, review-copy-cost, test-run-fixes and area-facts-in-context.

## Question

1. Chart order. 1a design-lane-runs, review-copy-cost, completion-log-stops, satellite-ops-fixes, operator-network-spread, test-run-fixes, area-facts-in-context. 1b A's draft (design, completion, test, review-copy, network-spread, satellite-ops, area-facts). Steers which leaves are handed first and the cross-chart blocked-by edges.
2. Consumer local patches (#734 ship as is, #729 change set, #732 tested patch). 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped. 2b adopt whole patches. 2c design fresh. Steers the #729, #732 and #734 leaves.
3. Where fixes sit. 3a at the point the wrong state is created (the declaring skill, the producer); no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on. 3b a gate per report. Steers done-criteria and checking code.
4. Proof. 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf. 4b fresh live runs. Steers grants, the needs sheet and leaf split.
5. Leaf split. 5a one leaf per independently checkable outcome; a seed bundling several defects splits without a decision; blocked-by only where a leaf consumes another's output. 5b one leaf per seed. Steers parallel dispatch.
6. Consumers and live networks. 6a consumer repos are read as evidence and never edited; a producer that adds a field makes its consumer fail loud with no old-shape fallback; satellite fixes apply to future plans and open cycles, live sites are not migrated. 6b leaves carry migrations for deployed networks. Steers #725, #730, #732 and every producer leaf.
7. Recorded pins. 7a #734 lands verbatim, including its recorded-pin tests and slot count 11; #729's pin-test removals are a fork in review-copy-cost, blocked by the #734 leaf where they share files. 7b make contracts-verify.ts the sole pin oracle and migrate every recorded-session test now. Steers #734, #729 and future model changes.

## Findings

- Consultant angles: slots/signposts-B.md, slots/signposts-C.md (2026-11-19).
- #736 moved to this chart: it edits only test-audit-design-impeccable files (C). B: #736 is a locked wording change that must not wait.
- #734 and #729 both edit contracts-verify.ts, skill-effort-pins.test.ts and recorded-session tests, in opposite directions on the oracle tests (B Q1, C Q1).
- #729 bundles several defects and stale consumer hunks (#722, #710 lines, package.json drift) (B G2, C).
- #724 rewrites writer-brief § 5, which the waiting writer-follows-spec town-pages leaf also rewrites; place-pages area-facts Taken 4 already keeps negative facts (B G1, C Q4).
- #723: the framework-side bare-path class was closed by leaf bun-test-path-args; bare paths are written by lifecycle skills installed from akrogon (B Q5). Settled in test-run-fixes' map.
- #730 and #732 share a missing operator-level view; #732's patch exhausts its pool after about 4 networks (B Q3, C Q2). A fork in operator-network-spread, not a signpost.
- C proposed test-run-fixes first; B proposed review-copy-cost early because its consumer patch must land before the consumer's next framework:update --overwrite (B R3).
- C's 7b would change locked #734 without a Fix-bar finding; not taken.

## Taken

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

## Needs

- N1 paid model launches: one real run per locked done-test that needs it (#734 a design-variant-batch round on meta-batch-slot-11, #735 a design-create-mockup finalize run, #736 an impeccable audit on a Markdown and YAML design system) and one re-record per model stage whose input a leaf changes (#731, #729, #726, #724 as found): purpose proves locked done-tests and keeps recordings real; consumers the named leaves; destination each leaf's readiness.yaml grant with its bound; done when the operator approves each grant and this host allows the launch (last night the permission classifier refused paid capture launches); status pending. Approved 2026-11-20 by the operator in door t1xr: "n1 and a3 - approve" (answering the per-leaf table of waiting re-records: review-cost-runs, apply-change-rerecord, about-reason-own-words, local-recording-tie-rerecord, each at its drafted bound); status approved.
- N2 carried from this door's open charts: paid grants for writer-follows-spec (#721, #722), place-pages (#719), wireframe-brief-control (#712), independent-fixes (#708, #716) and local-page-plan (N9, #697, #707); each chart's `wait:` line names the bound; notices already sent; status pending.
- N3 #728 read-only Cloudflare API calls at charting (zone lookup, nameserver status) to prove the operations its script will call: needs the credential name and account the dev-cf skills use; destination the leaf's proofs record; status pending. Approved 2026-11-20 by the operator in door t1xr: "n1 and a3 - approve"; "a3" read as N3 (A's reading: N3 was the only other item asked); status approved.
- N4 reading key names (never values) in the framework .env for readiness presence checks: the host's permission classifier refused this on 2026-11-19; done when the operator allows it or names the keys; status pending.
- N5 read-only query of the hosting ledger for #730 and #732 evidence (sibling networks of one operator): credential name and account as the hosting-ledger library uses; status pending.
- N6 full-suite-load-flakes (added 2026-11-19 with the operator's changed-list words): none foreseen; test fixes run locally with no paid or live outside call; status none.
- N7 late find 2026-11-20 (satellite-ops-fixes, leaf domain-ready-command, #728): proof P2 needs inputs this machine does not hold: the hosting account id, its pool token name `CF_<acct8>_API_TOKEN` loadable by the framework launch line, and one registered domain of network doctor-lanna-manhattan-ny-2026-11 (no network config with `cf_hosting_pool` and no purchase logs exist under /home/ivan/Work; the doctor-lanna repo holds no seo/satellite-network folder; framework .env key names sit behind N4); purpose run P2 and commit its recorded zones reply; consumer domain-ready-command; destination the leaf's readiness.yaml `proofs`; done when the operator supplies the three values (names and IDs only) or places the network folder on this machine; notice /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.122010f7-2fc7-44af-a17f-9a4b58a20e6d.json; status late.
- N8 late find 2026-11-20 (review-copy-cost, leaf repeats-move-to-verify, #729/#761): a new paid grant for `capture-website.ts --case rewrite` after the 2026-11-20 grant's 2 of 2 were used on the PAGE_PLAN_UNSTAMPED halt; purpose re-record the rewrite chain once #761's inputs leaf lands; consumer repeats-move-to-verify; destination its readiness.yaml grants; bound 2 more invocations after 2026-11-20; status approved 2026-11-20 by the operator in door t1xr: "1 yes | 2 yes | 3 tell me exactly what you need here and how do I get it for you?" (operator in door t1xr 2026-11-20, answering Q1 "Fix the old test files? ... I set up that small leaf, and the stuck leaf waits for it", Q2 "Let it run the paid test again? ... Yes, 2 runs").
