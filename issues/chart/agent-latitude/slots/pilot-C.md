# Pilot, blind notes slot C

Measured at main 1f2201dea, 2026-10-16. DORA guidance read today: https://dora.dev/guides/dora-metrics/.

# Q1 Which cost first

## Position

Repair rounds first. Of the four named costs it is the one this chart's mechanisms actually move, it is the operator's stated pain ("constantly blocking everything simply because something was not properly done in a deterministic way" — the lived form of that is another fix round, not a stopped run), and it is already counted per leaf in `issues/log.jsonl` (`fix_rounds`, plus `check.fix`/`check.repair` moves), so before/after needs no new recording. Order after that: wall minutes second (mostly merge-verify latency, much of it akrogon merge machinery this chart does not own), operator stops third (real but small: 7 of 67 reasoned failed moves by A's count in the merged map), model spend last — measure it from the start, optimize it never in this chart, because nobody has priced a token against an operator minute here and cutting spend first would trade the visible pain for an invisible saving.

Cost of choosing repair rounds: it is a proxy. A leaf can reduce fix rounds by getting vaguer done-criteria past review (Goodhart), so it cannot be the only number — Q3 pairs it with escaped defects, which is the guard against gaming it.

## Rejected

Wall minutes first: the median merge attempt is ~9 minutes, but A's count attributes most failed-move time to environment reds and red-on-base, which thin admission and file shapes do not touch; leading with minutes aims the chart at akrogon's machinery and test-suite environment, not at how work passes between skills. Stops first: rarest of the four (103 failed moves in 3,048, reasons mostly environment), so even total success moves the operator's lived experience least. Model spend first: no price exists in this repo's records today (session `cost` fields read 0), so "cut spend" cannot yet be traded against anything; optimizing an unpriced quantity first invites cutting the review tokens that catch defects.

## Evidence

- practitioner (repo history, my count today) · `issues/log.jsonl` · 3,048 moves over 433 slugs; 206 of 433 reached `fix_rounds ≥ 1`, 51 reached ≥2, 18 ≥3; top individual slugs at 4–5 rounds are scattered across feature areas, i.e. repair looping is system-wide, not one bad leaf.
- practitioner (repo history) · `issues/merge-attempts.jsonl` · 129 attempts, 84 merged / 25 red / 14 ejected / 5 held; median attempt 8.9 min. This prices the merge-verification delay but says nothing about why work needed repair before it got there — `log.jsonl` does, one phase earlier.
- operator · INTAKE 2026-10-16 · the complaint is blocking on minor deterministic detail and "consistently change and swap", which is rework language, not stoppage or spend language.

## Pitfalls

Fix rounds fall because review got weaker, not because dispatch got better. Removed by never reading Q1's measure alone: the widening rules in Q3 require the escaped-defect side to hold at zero on the pilot at the same time.

## Question I would ask

Is a repair round caused by a check the operator still wants (a real defect caught) priced the same as one caused by a declaration mismatch? The log cannot tell them apart today (merged map, item 4), so the pilot's first act is classifying its own rounds by hand — if most pilot rounds turn out to be real defects, Q1's premise is wrong and the chart should hear that from its own pilot before widening anything.

# Q2 The pilot workflow

## Position

The satellite link-plan chain, bounded to exclude deploy: `arch-plan-satellite-network` (link allocator) and `write-network-link-plan` produce `04-content/link-plan.json` and `04-content/dilutors.json`; `write-satellite-content` reads and modifies them (`scripts/finalize-network.ts`, `prepare-briefs.ts`, `assemble-page.ts` under `.claude/skills/write-satellite-content/scripts/`); `test-audit-satellite-network` audits them (`scripts/audit-core.ts`). Four skills, two shared files to migrate first (dilutors.json, link-plan.json), a fifth file (persona.json) only if the first two go cleanly. Pilot rules switched on for exactly these skills: file-shapes X1 (one schema module per file, owned by write-network-link-plan; the second link-plan schema copy in `arch-plan-satellite-network/schemas/link-plan.schema.json` is deleted as part of the pilot, its allocator imports the writer's) and thin admission via a temporary pilot skill set in the validator (these four skills skip manifest-algebra rules; invocability + receiver schema only), removed or generalized at rollout.

Why this is a fair test: it is the only chain with a proven silent failure of exactly the class the new rules claim to kill (#184, ten sites, every round), it contains the count's hardest shapes in miniature — a second writer modifying the file later (`finalize-network.ts`), two schema copies for one file, a writer with no subroutine declarations, readers in three other skills, prose and script steps mixed — and it runs on real recurring work (a 10-site network per the seed) without touching a production deploy: nothing in the bounded chain deploys, pushes, or mutates Cloudflare; the worst pilot failure is a content/audit run that must be redone. I would not accept the deploy chain's risk for a first test — a wrong call there spends real deploys to learn what this chain teaches for free.

## Rejected

- The deploy chain (dev-cf-workers-deploy prep→go-live): highest irreversibility in the framework, mostly one skill, so it barely tests cross-skill passing at all; its file contracts (deploy.yaml) are already the best-behaved in the repo. Second wave, on evidence.
- A synthetic or fixture-only workflow: proves the mechanisms, not the cost change; Q3 needs real repair rounds to compare, and fixtures have none.
- The whole local-business-website blueprint end to end: touches every fork at once (forms, deploy, review), so any measured change has five candidate causes and a production go-live inside the blast radius.
- Forms wiring (dev-build-astro → deploy): attractive (forms.yaml is the cleanest existing contract), but it is precisely the chain that already works by the old rules; a pilot that cannot fail teaches the chart nothing about where latitude breaks.

## Evidence

- operator (seed reports) · satellite-deploy-truth INTAKE #184 · the reader filtered a field the writer never writes; the check "passes with no URL visited", reported on all ten sites and every earlier round — the canonical silent escape, in this chain.
- practitioner (repo counts, merged map, A) · link-plan.json is named in 9 files, dilutors.json in 6, across the four skills above; reads-coverage Count puts this chain's files among the 43 confirmed cross-skill files with the only duplicated schema in the set (`write-network-link-plan/link-plan.schema.json` vs `arch-plan-satellite-network/schemas/link-plan.schema.json`).
- practitioner (repo code) · `.claude/skills/write-network-link-plan/process.md:13-17` (skill body writes both files, step 14 validates them), `test-audit-satellite-network/scripts/audit-core.ts:1091-1092` (the hand-written wrong shape), `write-satellite-content/scripts/finalize-network.ts:425-426` (second writer) · every hard case from the file-shapes fork already present in four skills.
- better-than-training (by analogy) · DORA's framing (URL above, read today): measure delivery on one value stream with lead time and change-fail rate as the pair; a pilot is one value stream, not a platform relaunch.

## Pitfalls and what removes each

- The pilot flag leaks: a temporary pilot-skill set in the validator becomes permanent two-tier law. Removed by the flag carrying its own expiry in the leaf's done-criteria ("removed or generalized at rollout decision"), and by the flag naming skills, never handshakes a general escape hatch (the map already rejects a universal escape flag; a named pilot set is not one, provided it cannot be extended by the caller under pressure — it lives in the validator, not in the handoff).
- The chain's next real network run doesn't arrive inside the measurement window, leaving only leaf-level data. Removed by treating the pilot's own implementation leaves (the four skills' migration work runs through the same lifecycle, under both regimes for other files) plus one replayed recorded network (the seed's 10-site inputs are consumer artifacts; if unavailable, a fresh 2-site network build is the minimum live run) as the evidence base, stated up front so "no run happened" cannot be dressed as success.
- Persona/sitemap scope creep: the audit reads them too (11–12 files per the merged facts), and pulling them in triples the schema-module count before the mechanism is proven. Removed by the two-file bound above; they are wave two of the same pilot, decided by the Q3 gate.

## Question I would ask

Does the operator have a real satellite network run expected inside the pilot window, and may it be the live evidence — or should the pilot budget for one synthetic 2-site network run purely as measurement, with its cost counted as pilot overhead?

# Q3 Before/after measurement

## Position

Four measures, all computable from records that exist today except one new field:

1. **Repair rounds per merged leaf** (primary): `fix_rounds` and check.fix/check.repair moves per slug in `issues/log.jsonl`, baseline computed over the last 433 slugs (206 reached ≥1 round — my count today). Widen if pilot-scope leaves (the migration leaves themselves and the next leaves touching the four pilot skills) run at visibly below the baseline rate of slugs needing ≥1 round, with N stated in advance (below).
2. **Escaped silent defects in pilot files** (guard, must hold at zero): counted manually from seeds filed during the window against the pilot chain, plus a fixed outcome set run as acceptance before rollout — the five from the merged X6 (a #184-shape wrong field, an absent outside input, a valid alternative plan the old rules refuse, a missing output, a false completion claim), executed against the migrated chain. Any silent pass on a wrong-shape dilutors/link-plan fixture stops rollout regardless of measure 1.
3. **Merge cost**: first-try merge rate and attempt minutes from `issues/merge-attempts.jsonl` (baseline 84/129 first-try-ish as recorded outcomes go, median 8.9 min). Expected to move little during the pilot (it is system-wide), recorded so the chart cannot claim credit or hide harm.
4. **Model spend per leaf**: tokens summed from the `usage` records in the session transcripts that `log.jsonl` already points to (3,045 rows carry a session path; transcripts carry per-message `usage.totalTokens`; cost fields are 0 under current auth, so tokens are the measure). Computable today with a throwaway script; nobody has run it.

One genuinely new recording: **cause per repair round**. Today a fix move records no reason (merged map), so Q1's primary measure cannot distinguish "gate caught a real defect" from "gate objected to form". Smallest sufficient change: the checking slot already writes a verdict — require one of three cause words in it (`defect`, `form`, `environment`) for pilot-scope leaves during the window, recorded by hand in the review file; generalizing it into akrogon's verdict schema is a decision for after the pilot proves the taxonomy holds. Everything else above is analysis code over existing records, thrown away after (the reads-coverage 3a count pattern).

Decision rule, stated before data: widen if, over at least 10 pilot-touching leaves or 2 live network runs (whichever completes later), repair-round rate falls against baseline **and** measure 2 stays at zero with the outcome set green. Change (not stop) if repair rounds fall but any outcome-set case needs a rule added back — that rule returns named, for that case class only. Stop and revert the pilot flag if repair rounds do not move (the cost was never admission) or if any silent escape traces to a removed check.

## Rejected

- A single composite score (weighted index of rounds, minutes, tokens): hides the only trade that matters (speed vs escapes) inside weights nobody agreed, and invites optimizing the index.
- Measuring "checks removed" or lines deleted as success: the goal is fewer blocked-correct runs, not less code; deletion counts reward vandalism.
- Before/after on wall-clock per leaf alone: leaf sizes vary by an order of magnitude; rounds and merge outcomes are the normalized units the log already speaks.

## Evidence

- practitioner (measured today) · `issues/log.jsonl` (3,048 rows), `issues/merge-attempts.jsonl` (129) · every measure above except cause-per-round is a query over these two files plus transcript usage blocks, verified present in files the log itself references.
- better-than-training · DORA metrics guidance (URL above) · throughput (lead time, frequency) must be read against instability (change fail rate), never throughput alone — measures 1+3 against 2 are that pairing in local units. DORA is worth hearing because it is an empirical program across tens of thousands of teams, and its condition-flip is known: it measures team delivery, so per-leaf rounds are my translation, not their metric.
- practitioner (repo) · `akrogon flaky` output today (4 entries) · flake is not the tax, so no flake measure is needed in the gate; environment reds are, and merge-attempts already separate them only weakly (outcome `held`/`red` without cause), which is why measure 3 is a guard, not a goal.

## Pitfalls and what removes each

- The pilot leaves are written by agents who know they are measured (Hawthorne): removed only partly, by also counting the next leaves in the same skills *after* the pilot decision — if the effect was attention, it decays there, and the gate says widen only on the later window too.
- Baseline drift: the 433-slug baseline mixes eras (pre/post several gate additions). Removed by computing the baseline over a trailing window (last ~100 merged slugs) at pilot start and freezing it in the pilot leaf, not by using all-history rates.
- Token sums punish the review slot for reading more: spend is reported, never gated, in this chart; the moment it gates, reviewers read less and measure 2 degrades silently.

## Question I would ask

Who labels the first N repair rounds' causes if the verdict-word change is too small to seed akrogon for — the door by hand from review files, accepting one person's taxonomy for the pilot, or the checking slots themselves?
