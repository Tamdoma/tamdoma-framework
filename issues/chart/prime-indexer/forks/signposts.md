# Signposts: verify-signal

Verbatim copy. The original is issues/chart/verify-signal/forks/signposts.md. Session of 2026-12-10, door t4vv.

## Question

This round sets how A chooses fixes for the 48 reports, sorted into eight charts. It stays in force until a new charting session. It carries the standing rules: remove before adding, scripts only decide what has one right answer, few fast tests. The needs sheet has four rows.

### 1 · When something goes wrong late, where do we fix it?

Many reports ask for one more check at the end. For example, a page's sticky header covers its headings (#1019), and the report asks for a check that notices.

Research: better-than-training · measured on main 2026-12-10 · three "broken" tests fail only when an AI agent's shell runs them, so adding checks would have chased the wrong cause · made 1a the pick

- **1a (recommended)** The step that makes the thing makes it right, and code that only guards it goes. Wins because the mistake cannot happen again. Costs more reading per fix.
- **1b** Add a check where the mistake shows up. Faster to write, but every check adds stops, and undoing it means deleting checks one by one later.

```
affects 6 decisions in 5 charts
1a  make it right ──────────> done
1b  make it ──> check ──> stop ──> repair ──> check again
```

How to choose: 1a is the safe one. Pick 1b only when the maker cannot know the answer.

Pitfalls avoided: 1a avoids growing stop-and-repair rounds. 1b avoids touching the maker's code.

Steers: verify-signal (flaky tests), one-office-local (office lookup), satellite-visual-misses (header space, menu position), satellite-client-links (link texts), walk-handoffs (deploy drafts).

### 2 · What happens to reports that no longer hold?

About twenty reports describe tests or code that are already gone or fixed. GitHub keeps listing them until someone closes them.

Research: better-than-training · main 73294f72b9, 2026-12-10, A, B and C agree · at least eleven reports name tests or verify lanes that no longer exist · made closing the pick

- **2a (recommended)** Close each one with its evidence. The list then shows only real work. Reopening takes one click.
- **2b** Leave them open for the operator. Safe, but the next session sorts them all again.

```
affects 3 decisions in 3 charts
2a  48 reports ──> about 20 closed ──> real work left
2b  48 reports ──> 48 again next time
```

Pitfalls avoided: 2a avoids re-sorting old noise. 2b avoids closing something still wanted.

Steers: verify-signal (gone tests), url-indexing (#1012, #1014), one-office-local (#1055).

### 3 · When a report goes against a rule we already settled?

For example, #1016 wants Google's tag script to wait for consent. Our rule says never delay it.

Research: operator and better-than-training · the operator's 2026-12-03 rule on scripts, and `gtm.md` "Immediate start" · the rule was written about a timer delay, which is a different thing · made 3a the pick

- **3a (recommended)** Keep the rule unless evidence shows its reason does not apply here. Slower, and protects decisions already paid for.
- **3b** Follow the newest report. Quick, but rules flip with each client.

```
affects 3 decisions in 3 charts
3a  report ──> does the rule's reason still apply?
                 yes ──> keep      no ──> narrow the rule
3b  report ──> change the rule
```

Pitfalls avoided: 3a avoids undoing a fix by accident. 3b avoids keeping a dead rule.

Steers: gtm-consent-load (#1016), satellite-client-links (#1048), blepsis-browser-owner (#959).

### 4 · Which charts go first?

Research: better-than-training · the reports' own urgency lines, checked on main · two faults stop client work completely · set the order

- **4a (recommended)** Verify first, then what blocks clients, then the rest.
- **4b** The newest feature requests first. Prime Indexer lands sooner, but blocked sites wait.

```
affects 8 decisions in 8 charts
4a  verify-signal > one-office-local > blepsis-browser-owner
    > url-indexing > satellite-client-links
    > satellite-visual-misses > walk-handoffs > gtm-consent-load
4b  url-indexing > then the 4a order
```

Pitfalls avoided: 4a avoids landing work through a false red. 4b avoids making the feature requests wait.

Steers: the order of all eight charts.

Reply `1a 2a 3a 4a`, or a numbered free-text answer.

Challenge check: B wants the verify limited to 8 jobs at once. C says the load comes from several verifies sharing the machine. A's measurement supports C so far: one full run alone reached load 21 of 32 with no timeouts.

## Findings

Consultant returns: slots/signposts-B.md, slots/signposts-C.md.

A's measurement, 2026-12-10, scratch clone of 73294f72b9: `bun run framework:verify:core` took 93 s, no test timed out, load 20.88 after the run, exit 1 on three hooks:selftest cases. `bun test --timeout=10000 --isolate` on .claude/hooks/tests/test-run-isolation-git-ceiling.test.ts and test-run-isolation.test.ts: 8 pass 3 fail with CLAUDECODE=1, 11 pass 0 fail under `env -u CLAUDECODE -u AGENT -u REPL_ID` (only CLAUDECODE was set). Those three are the "Test isolation / rerun probes" failures of #1037.

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.

The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Recorded only, nothing dropped: #1011 (its own text routes it to a future Shopify chart). #936 and #650 stay in their own charts, each waiting on N4. Outside this repo, for the operator: akrogon files one rescue report per test, says "passed its rerun" when the final leg exit is 1, and lets several framework verifies share the machine (B, C, L1).

Correction 2026-12-10 (A, measurement): the challenge check said A's measurement supports C on load. That run had CLAUDECODE=1, under which Bun hides per-test times, so it could not show how close tests run to their limit. With CLAUDECODE unset the same full run exits 0, and the #1039 test took 9.78 s against its 10 s limit (1.76 s alone), the #1047 test 7.11 s (1.33 s alone). One run alone nearly reaches the limit, so B's job limit is open again and is being measured. No pick changes.

Correction 2026-12-10 (A, after the map): the session has nine charts. consumer-install (#1037, #1038) is split out and goes last, after gtm-consent-load; #1055 moves to one-office-local. The order is otherwise 4a.

Correction 2026-12-10 (A, after the split): ten charts. prime-indexer (#1013, #1053) is split out of url-indexing and goes last, because it waits on N1 and N2. Both rows now name prime-indexer as consumer. N1 checked 2026-12-10: still missing.

Correction 2026-12-10 (A, in consumer-install): eleven charts. consumer-tests (#1037) is split out of consumer-install and waits on N3, so N3's consumer is now consumer-tests.

Correction 2026-12-10 (A, in prime-indexer): N6 is added below as a late row. N1 checked again: still missing.

## Needs

- N1 · pending · `PRIMEINDEXER_API_KEY`. Purpose: prove and use Prime Indexer. Consumer: prime-indexer (#1053). Destination: framework repo `.env`. Source: app.primeindexer.com, API page (per #1053, not opened). Done: `akrogon status` shows no Missing line for it.
- N2 · pending · Permission to submit one URL the operator owns to Prime Indexer as a test, about one credit. Consumer: prime-indexer (#1053). Destination: grant record. Done: the operator's words naming the URL.
- N3 · pending · Permission to stop shipping the framework's own tests and `hooks:verify` to consumers. Consumer: consumer-tests (#1037). Destination: authorization record. Done: the operator's yes or no. Carries N5 of 2026-12-03, which covers deletions of shipped files.
- N4 · pending, carried · Click "Allow" on Chrome's debugging prompt once (local-landing-services N2, #936), and run `/learn-issues` once (report-owner-sweep, #650).
- N6 · late · Permission to remove Monkey Indexer from the framework, which deletes its files in every client. Consumer: prime-indexer (#1053, #1013). Destination: authorization record. Done: the operator's yes or no. Carries N5 of 2026-12-03, which covers deletions of shipped files. Notice: sent, /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.bc3be08a-e62a-4682-b1fb-6f5777594bd1.json
