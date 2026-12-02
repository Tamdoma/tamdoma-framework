# Signposts angles, slot C

Read: INTAKE.md, seed-list.md, LESSONS.md (skim), seeds #957, #981, #996 (opening sections), Urgency sections of #960-#973, #975, #995, #997, #1000. Not read: the other seed bodies, CHART.md, ended charts.

## 1. Signposts

### S1. What happens to reports with no live failure?

At least 9 of the 14 learn-issues seeds I sampled say "latent", "no live failure today", "low" or "theoretical" (#960, #962, #963, #965, #969, #970, #971, #973, #981). #981 was already contradicted by inspection. #1001 calls itself theoretical.

- O1. Drop by default: close with a one-line reason unless the fix is a deletion or the failure has occurred at least twice.
- O2. One "latent" chart, delete-only fixes allowed, everything else closed.
- O3. Chart all 45.

Recommend O1. Steers: the size of every category, roughly half of #960-#996, and whether a "new guard" pick is ever legal for a single past occurrence.

### S2. May charts change the report source (learn-issues Sort and the lessons file)?

37 of 45 reports come from one /learn-issues run. Each lesson becomes a "checkable outcome" report, and the usual fix is one more check.

- O1. Yes, one chart on the filing bar (a lesson files a report only on a repeat or a live block).
- O2. No, product and test code only. The source is settled later.
- O3. Yes, and pause /learn-issues filing until that chart lands.

Recommend O1. Steers: chart order (this goes first or second), whether S1 drops recur next pull, and the cross-cutting category kept in issue-loops. Note: learn-issues may be an akrogon-owned path (see needs N4).

### S3. Which checks may be deleted, and which are untouchable?

Several reports are checks that cause the failure: #996 (source-regex pins refuse a behavior-preserving repair), #995 (DONE-log guard blocks re-dispatch), #957 (accepted complaints void and block every dispatch), #1000 (review loop never reaches the human gate). #961 asks to widen a gate after Bash was ungated.

- O1. Any check that asserts source form rather than runtime behavior may be deleted. Client-original protection and live-change gates stay.
- O2. Checks may be narrowed, never deleted.
- O3. Operator names a fixed list of untouchable gates. Everything else is open.

Recommend O1, with O3's list asked in the same question. Steers: #957, #961, #963, #972, #977, #995, #996 and every "add a repo check that refuses shape X" pick.

### S4. Rank: blocked consumer walks, loop source, or largest category first?

- O1. Blocked consumer walks first (#1000, #957, #998, #999, #959, #975, #995), then the report source (S2), then test harness.
- O2. Report source first, since it shrinks the rest.
- O3. Largest category first (test harness, about 12 reports).

Recommend O1. #1000 costs 1.5 to 2 hours per round with no workaround. Steers: chart order, which chart gets consultant depth, and what is dropped if the session runs short.

### S5. Test harness: one structural fix or per-report fixes, and what run-time cost is acceptable?

#974, #988, #997 are the same cause (shared process without --isolate). #958, #978, #982, #984, #987, #992, #964, #977 are neighbors (env, tmp paths, cleanup).

- O1. One fix: every multi-file run goes through one isolated entry, ad-hoc multi-file runs are unsupported. Accept slower suites. Close the per-leak reports.
- O2. Fix each leak, keep shared-process speed.
- O3. Isolate only the suites named in reports.

Recommend O1. Only the operator can set the wall-time limit. Steers: about 11 reports, plus whether bun-version quirks (#965, #978, #982) get code or a lesson line only.

### S6. Do looping gates get one shared human exit?

#1000, #957, #995 and #975 each lack an accept, waive or wait state, so the walk loops or passes silently.

- O1. One shared operator disposition (accept or waive, recorded) reused by every gate that can loop.
- O2. Per-gate fixes.
- O3. Gates stay strict. Fix only the cause that makes each one loop.

Recommend O3 where the cause is a wrong binding (#957, #995), O1 only for review loops (#1000). This is the one place where added code may be correct, so it needs the operator's ranking of convergence against strictness. Steers: #957, #975, #995, #1000 and the held #809.

### S7. Held reports #795-#858: keep waiting, supply now, or drop?

- O1. Keep on needs rows N5-N9, loop analysis only (A's current reading).
- O2. Operator supplies now, so they chart this session.
- O3. Drop the ones older than a set age.

Recommend O1. Ask once so the needs sheet is confirmed rather than assumed.

## 2. Operator-only needs

- N1. Grant to close GitHub reports on Tamdoma/tamdoma-framework as dropped or duplicate. Purpose: S1 and S5 closes. Consumers: latent reports, #974/#988 against #997.
- N2. Access to the consumer project evidence, or a redacted copy. Purpose: reproduce on real state. Consumers: #957 (origin repo withheld, residue acceptance records), #1000 (the 10-site network's review rounds), #998 and #999 (providers and dilutor files), #959.
- N3. Human decision on the stuck network in #1000: accept the 8 open same_design entries or redesign. Purpose: unblocks domain purchase and deploy now, independent of the fix.
- N4. Grant to edit learn-issues if it is akrogon-owned (/home/ivan/.akrogon or the akrogon repo), or routing of that chart to the akrogon issue destination. Consumer: the S2 chart. Ownership not verified.
- N5. Bun version decision: pin, upgrade or stay. Purpose: #965, #978, #982 are version behaviors. Consumer: test-harness chart.
- N6. Carried rows N5-N9 from ownerless-reports (GTM/GA4 OAuth keys for #795, DNS and domain live-change grant for #855, and the rest). Not re-read here.
- N7. Formspark and Portal keys only if #986 needs live proof. A stubbed test needs none.

## 3. Strongest loop

One reinforcing loop produces most of this pull: a failure becomes a lesson, /learn-issues turns the lesson into a "checkable outcome" report, the report's natural fix is a new guard, test or gate, and that added surface then fails or blocks on its own (#996, #995, #957, #1000, the --isolate reds), which produces new lessons. The loop has no balancing side: nothing retires a check, closes a latent report, or lets a gate end on a recorded human decision, so the number of checks and reports only grows. 37 of 45 reports came from one run of that loop, and many describe failures that have not happened. The simplest cut is at the source (S2) plus a delete-first rule (S1, S3), which removes reports rather than answering each one.
