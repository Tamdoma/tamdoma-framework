<!-- verbatim copy; original: issues/chart/reachable-lessons/forks/signposts.md -->
# Signposts: reachable-lessons

Session original. Door t4vv, opened 2026-12-13T07:41:08Z. Charts: reachable-lessons (#1062 #1063), pr-blueprint-skills (#1042); waiting charts prime-indexer, consumer-tests, local-landing-services, report-owner-sweep keep their waits; #1011 recorded for the operator (N7).

## Question

Decision record under Full autopilot (A answers; no drawings). Four questions.

### 1 · Which chart goes first?

- 1a: reachable-lessons first, then pr-blueprint-skills. Reason: both lesson fixes are small and proven at charting, so working leaves reach the pipeline fastest. Cost: #1042 waits about one chart.
- 1b: pr-blueprint-skills first. Reason: it carries the most open design. Cost: two small fixes sit idle behind the largest chart.

Steers: chart order (both new charts).

### 2 · When a defect is found, what shape should the repair take?

- 2a: fix it at the cause with machinery that already exists (a config setting, an existing helper, an existing owner skill), and remove the duplicate copy. Reason: operator values "less code", "remove redundant code". Cost: sometimes changes behaviour of the reused piece's callers.
- 2b: add a targeted guard or new check where the symptom shows. Reason: narrowest diff. Cost: grows checks the operator asked not to grow.

Steers: #1062 check choice, #1063 helper reuse, #1042 owner shape.

### 3 · When an existing check already exercises the defect, what earns a new permanent test?

- 3a: nothing new; prove the existing check catches the defect with a reversible probe at charting, and update existing fixtures only where the fix changes their data. Reason: operator: "I don't want the framework to get bloated again." Cost: the proof lives in the chart record, not in the suite.
- 3b: one new regression test per fixed defect. Cost: test count grows back.

Steers: #1062 done-test, #1063 done-test, #1042 done-test.

### 4 · When required evidence is missing at run time, where does the code stop?

- 4a: refuse with a coded error before the first side effect, never after it; a run that has already changed something keeps going to its own close and records the gap. Reason: a refusal after a freeze or upload leaves the client worse off. Cost: the check may move earlier in the flow.
- 4b: refuse wherever the missing value is first read. Cost: can halt mid-run with a frozen site.

Steers: #1063 missing-version behaviour, #1042 approval boundaries.

## Findings

Research: slots/merged/signposts-research.md (seat B, skipped batch, plus A's own probes). Key evidence: Biome 2.5.13 `suspicious/noUnusedExpressions` flags the orphan and has zero hits in the repo (A and B probes); `run-upgrade.ts:732-754` vs `deployed-commit.ts:28-35`; the refusal-after-freeze sequence (`run-upgrade.ts:1150-1173`, `1366-1402`, B); the PR copy boundary (commit 2ac6252547, B) and the literal-`blepsis` approval check (`validate-handoff-schema.ts:1002-1033`, B). No standing consultant dissent.

## Taken

A's picks under Full autopilot, 2026-12-13, not operator words: 1a 2a 3a 4a.

1a by speed (standing value); 2a and 3a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code" and "I don't want the framework to get bloated again"; 4a by evidence (B's freeze sequence) and the standing "fix root causes". Rejected: 1b (idle small fixes), 2b and 3b (growth the operator refused), 4b (frozen client site).

The session fixes causes with what exists, adds no new tests where a current check already catches the defect, and stops only before side effects. It gives up a little speed on #1042. Traps avoided: 1a small fixes idling; 2a new guard code piling up; 3a the test count growing back; 4a a client site left frozen by a late refusal.

Recorded only, nothing dropped: #1011 (operator 2026-10-03: Shopify work goes to a future Shopify extension chart; N7 asks whether to open it now).

## Needs

- N1 · pending, carried · `PRIMEINDEXER_API_KEY` in framework `.env`. Consumer: prime-indexer.
- N2 · pending, carried · One owned URL for a one-credit Prime Indexer test. Consumer: prime-indexer.
- N3 · pending, carried · Yes or no to stop shipping the framework's own tests and `hooks:verify` to clients. Consumer: consumer-tests.
- N4 · pending, carried · Click "Allow" on Chrome's debugging prompt once (#936); run `/learn-issues` once for the judgment lessons (#650).
- N6 · late, carried · Yes or no to removing Monkey Indexer (deletes its files in every client). Consumer: prime-indexer.
- N7 · pending, new · Yes or no to opening the Shopify extension chart now with #1011 as its first intake. Consumer: #1011.
- No other row foreseen for reachable-lessons or pr-blueprint-skills: both are local code and config changes with free local proofs.
