# Fork notes, slot A: pilot, 2026-10-16

Written before reading B's or C's notes. A repair-history count by skill is pending from A's Explore and is added below when it returns, marked "count".

## Q1. Which cost is cut first
1. Pick: runs that stop without a real defect, measured as repair rounds and stopped runs per leaf. Reason: it is the operator's stated pain ("tests ... blocking progress all the time"), it is partly recorded today (`issues/log.jsonl` check.fix and failed moves with reasons), and minutes and spend fall with it. Cost: the part that matters most, a block with no defect behind it, is not recorded today; it needs a cause tag on each repair round.
2. Rejected: wall minutes first (the measured blockers are environment and red-on-base, which faster lanes do not remove; partly akrogon's merge machinery). Model spend first (no baseline recorded; would need per-run token capture).
3. Evidence: better-than-training · history count 2026-10-16 in [merged](map-merged.md) "Agreed facts": 4 of 67 failed reasons were a check or threshold, 29 environment, 17 red-on-base; fix-move causes unrecorded. practitioner · Anthropic "Demystifying evals for AI agents" (2026-01-09, read 2026-10-16): grade what the agent produced, not the path; code graders are "brittle to valid variations".
4. Pitfalls: optimizing one count invites gaming (Goodhart, merged): pair the block measure with an escaped-defect measure so loosening cannot look like progress.
5. Missing question: none.

## Q2. Pilot workflow
1. Pick: the satellite link-plan to audit pair: `write-network-link-plan` (4 prose subroutines, writes `dilutors.json` and `link-plan.json`) feeding `test-audit-satellite-network` (27 scripts, reads them), with the other two writers of those files (`arch-plan-satellite-network/scripts/network-plan.ts`, `write-satellite-content/scripts/finalize-network.ts`). Reason: it holds the known escaped defect #184 (audit read a field that does not exist and passed on 0 sites), mixes prose and script steps, has two schema copies for one file and three writers of one file (reads Count), and needs no production deploy: the audit only reads live URLs. It exercises file shapes (X1), admission (X2) and check retirement (X3) at once. Cost: four skills, not one; the audit's live probes need reachable URLs (read-only).
2. Rejected: a deploy skill (most risk, a wrong loosening reaches live sites); a single prose-only skill (does not exercise shared file shapes, where #184 lived).
3. Evidence: better-than-training · reads Count in `shared-contracts/forks/reads-coverage.md` (43 shared files, 9 with more than one writer, link-plan two schema copies); `test-audit-satellite-network/scripts/audit-core.ts` (#184 reader). Repair history by skill: pending count.
4. Pitfalls: the pilot becomes a second system kept alive beside the old one (Fowler, "Strangler Fig", 2024-08-22, read 2026-10-16: transitional code "will go away once the modernization is complete"): the pilot leaf deletes the old checks for the files it moves in the same change.
5. Missing question: who judges whether a block in the pilot was a real defect (the operator, or slot B at review)?

## Q3. Measure and rollout rule
1. Pick: before and after on the pilot, two kinds of measure.
   - From what is recorded today: per leaf check.fix moves, failed moves by reason, first-try pass at check.review, merge minutes and red merges (`issues/log.jsonl`, `issues/merge-attempts.jsonl`).
   - New: a cause tag on each repair round (real defect, judgment finding, format-only block, environment), and a small outcome set built from real failures (Anthropic: "20-50 simple tasks drawn from real failures is a great start"): #184 wrong shape, zero items when items were expected, a missing outside input, a valid alternative plan, a missing output, a false completion claim. The outcome set is a regression set, expected to pass at nearly 100%.
   - Rule: widen to the next workflow when repair rounds and format-only blocks fall and no outcome case escapes; stop and repair when any outcome case escapes.
2. Rejected: a fixed numeric target set before the baseline exists (guessed caps are refused elsewhere in this framework's audit rules).
3. Evidence: practitioner · Anthropic evals (above): capability vs regression sets, read transcripts to check graders. Fowler (above): returns "occur gradually and visibly".
4. Pitfalls: the outcome set itself turns into format checks: cases assert outcomes (stopped, failed, refused), never wording (B in merged).
5. Missing question: the window length for "before" (all history, or the last N leaves).

## Count (A's Explore, Haiku, returned 2026-10-16 after the blind notes; spot-checked 8 slugs against `issues/log.jsonl`, all match)
- Method: per slug, `to: check.fix` and `to: failed` rows in `issues/log.jsonl` (407 and 103 at the spot-check); each leaf mapped to the `.claude/skills/<name>/` folder its brief and design mention most. Low confidence on the mapping: 28 ties at top count, 122 mapped leaves with a top count of 2 or less.
- Most repair rounds by skill: dev-build-astro 43 over 30 leaves (no production write), test-audit-backlink-portfolio 27 over 12 leaves (reads Ahrefs only), dev-cf-workers-deploy 23 (deploys), dev-build-emdash 22 (can push and write a live CMS), test-audit-design-impeccable 12, admin-emdash-fleet 11 (one leaf, emdash-fleet-backup 10/10), write-satellite-content 11 over 9 leaves.
- The link-plan chain is low: write-satellite-content 11, arch-plan-satellite-network 3, write-satellite-batch 1, test-audit-satellite-network about 2 (its leaves mention it without the `.claude/` prefix), write-network-link-plan 0.
- 240 of 434 leaves, holding 174 of 406 repair rounds, mention no skill folder: framework machinery (hooks, orchestrator, tests, lanes).
- dev-build-astro writes files other skills read: `offers.yaml` (dev-cf-workers-deploy), `.build-published.json` (dev-build-emdash, dev-cf-workers-deploy), `record.json` (admin-emdash-fleet, dev-build-emdash), `analytics-config.yaml` (dev-build-emdash). Name-literal scan, a floor.
- Effect on A's Q2: the link-plan chain holds the known silent escape (#184) but little repair history, so a leaf-round measure there would have too few cases to show a change. Repair history concentrates in the website build and its readers, and in machinery no skill owns.
