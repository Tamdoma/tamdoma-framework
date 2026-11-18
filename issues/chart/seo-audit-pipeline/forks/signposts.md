# Signposts: state-field-bugs (verbatim copy; original in issues/chart/state-field-bugs/forks/signposts.md)

Original for the door session opened 2026-11-17T22:17:16Z in t1xr. The other charts of this session hold verbatim copies: built-output-gates, installed-site-recovery, test-proof-integrity, single-source-contracts, site-output-signal, verify-load-flakes.

## Question

1. In what order are the six charts taken?
   - 1a (recommended) state-field-bugs, built-output-gates, installed-site-recovery, test-proof-integrity, single-source-contracts, site-output-signal, verify-load-flakes. Live blockers with no workaround go first (#631 stuck network, #634 false completion, #649 #647 #651 Korvat cannot reach or finish page assembly, #675 would delete 121 redirects), machinery health next, then text drift and features. Steers every chart's start time.
   - 1b test-proof-integrity first, because it sets proof cost for every later leaf. Steers the same.
2. When a gate, check, copy or test cannot prove its claim or restates a contract owned elsewhere, what does a leaf do?
   - 2a (recommended) Delete it by default, and name what still catches that failure (a later gate, the build, the import, a type error). Repair only when the gate is the only owner of a real property and can read the evidence for it. Steers built-output-gates, single-source-contracts, test-proof-integrity.
   - 2b Repair every gate in place. Keeps the stock of checks growing.
3. May a leaf add a new check?
   - 3a (recommended) Only when it can name the owner, the evidence it reads, a failure that matters and the recovery the user runs, and it reads the one source instead of a copy. A lesson-mined seed fixes its instance and adds no "notices" check. Steers test-proof-integrity, single-source-contracts, built-output-gates.
   - 3b Add a check for each reported escape. Feeds the check-accretion loop.
4. How do gate self-tests prove a gate?
   - 4a (recommended) One correct case passes and one broken case fails, judged on the property. A test that pins the current literal (a regex string, a `--parallel` flag, a fail-open pass) is rewritten or deleted. Steers built-output-gates, test-proof-integrity.
   - 4b Keep literal pins and update them per change.
5. What do framework writers and phases do on older, hand-built or partly run sites?
   - 5a (recommended) A check runs only on evidence the site can have. A missing artifact gets a named recovery command or a recorded skip, never a silent pass and never a dead end. Writers own a marked region of shared files and keep foreign lines. `framework:update` migrates state only where the value is derivable from the project. Steers installed-site-recovery, built-output-gates, site-output-signal.
   - 5b Require every site to carry the current blueprint's full artifacts.
   - 5c Migrate everything inside `framework:update`, including consumer project files.
6. Must a seed reproduce at framework head before it becomes a leaf?
   - 6a (recommended) Yes. A seed read on an older installed copy is reproduced at head by fixture or inspection during the map. A seed already fixed at head is closed with what fixed it, not charted. Steers every chart.
   - 6b Trust the seed text.
7. How big is a leaf?
   - 7a (recommended) One leaf per root mechanism with independently checkable outcomes. The seeds are its proof cases, not one patch per seed. Steers every chart's split.
   - 7b One leaf per seed.

Reply `1a 2a 3a 4a 5a 6a 7a`, or a numbered free-text answer.

Challenge check: a practitioner could say 2a weakens safety. The pick keeps that risk small by requiring each deletion to name what still catches the failure, and the systems pass found the opposite risk is live: checks that fail correct work or pass broken work produced 19 of the 43 seeds. Slot C ordered machinery first (1b); A keeps live blockers first because none of the first chart's seeds waits on test-proof-integrity, and this host (123 GB) does not hit #633. Slot B warned against forcing every seed into a category; the point defects stay separate leaves inside their charts.

## Findings

Signposts exchange (slots/signposts-{B,C,D,E}.md) and the operator-requested systems pass (slots/systems-{A,B,C,D,E}.md), merged with agreeing slots:

- Stocks: 92 to 165 verify, check and gate scripts depending on the pattern, 50 blocking gate bindings in 8 verification-gates.json files (C,D), 791 to 828 test files (A,B,C,D,E), 352 hook tests outside every typecheck (C), 45 hand-kept Key Inputs tables (C,E), 192 lesson bullets and 209 history files (A,C,D,E), 16 to 28 seeds read on older installed copies (A,C).
- Flows: checks flow in with almost every fix and almost never flow out: +17 and -8 check files in 30 days (D), no seed asks to remove a check (A,E). 35% of merge attempts fail verify (D). Lesson inflow is 3.7 times outflow (C). 12 of 43 seeds were mined from lessons (A,D,E).
- Reinforcing loops: check accretion, where a fix adds a check that restates a contract and later drifts (A,B,C,D,E). Lessons turned into checks (A,C,D,E). Verify cost growth leading to #633 (A,C,D,E). Fresh-install assumption that locks out older and hand-built sites (A,B,C,D,E). Whole-file writers over mixed ownership (C,E). Self-tests that pin wrong behavior, so fixing the gate means first defeating its own test: #633 `--parallel` pin, #657 Check 23 regex, #646 fail-open self-test (C,D,E).
- Balancing loops that under-correct: merge verify measures framework fixtures, not consumer reality (A,C,D). Residue acceptance corrects the run, not the gate, and is broken for non-parallel phases (#680) (D,E). Nothing measures a gate's false-fail rate or retires a gate (D,E). `framework:update` moves files, not consumer state (A,C,E).
- Root mechanisms: one contract with many hand copies (A,B,C,D,E); gates judging the wrong evidence or at the wrong time (A,B,C,D,E); fresh-install assumption with no recovery path (A,B,C,D,E); proofs that cannot fail or cannot run (A,C,D,E); one field read with two meanings (C,D,E). Plain point defects remain (A,B,D,E).
- Regrouping: by mechanism (C,D,E), keep nine as indexes and recut leaves (B). A regrouped into six mechanism charts.
- Cross-chart files: `batch-lane.ts` and `unit-outcomes.ts` (#634 #649 #652) (C,D,E); `verify-astro-architecture.js` and kit layouts (#647 #657) (C,D,E); `verify-nav-closure.js` and the audit orphan rule (#646 #662 #683) (A,B,C,D,E); redirect-continuity walk (#661 #675 #676 #677 #678) (D,E).
- Head drift: `aef9445676` already deleted architecture Checks 10, 12 and 13 and Check 8 already allows `mdInline`, so #647 shrinks to Checks 16, 18 and 19 (C). `framework-proxy-gates/forks/handoff-review.md` already assigns part of #647 (B).

## Taken

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

2026-11-18T17:46:05Z changed list, A's picks under full autopilot, not operator words: the operator handed seeds #685-#693, #695, #698-#702 ("chart all, full autopilot", INTAKE.md of each chart below) and kept #694 #696 #697 #703 #704 #707 for a manual session. A's order: completion-false-stops, satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline. Decided by 1a's rule: charts that stop live client work with no workaround first (every dispatch blocked by #688 and #691, network builds halted by #695 and #686, every framework update for root-level sites by #692), then held-file noise, then audit accuracy. Signposts 2a to 7a stand unchanged. Copies: completion-false-stops, satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline.

## Needs

- N1 standing grant, supplied 2026-11-17 by the operator: "Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf." Scope as recorded: applies only to a leaf whose `grants` already holds an operator-approved paid-recording bound; one raise per leaf, to at most twice that bound; read by A as expiring 2026-11-18 09:00 CET. It approves no new paid launch, identity, target or operation.
- N2 paid recordings or paid model launches for a leaf's own done-criteria: none foreseen. Every chart aims for fixture and recorded-output proofs. A leaf that turns out to need one is a late find. Status: none.
- N3 PageSpeed Insights API key for #679: not needed; the proof uses a recorded PSI v5 response. Status: none.
- N4 Screaming Frog licence for #682 #683: not needed; saved crawl exports serve as fixtures. Status: none.
- N5 live client writes (doctorlanna.com redirects, the live satellite network rerun, Korvat builds): not part of charting or leaves. Status: none.
- N6 closes needing an operator decision: Tamdoma/tamdoma-framework#650 stays open under its handed-off chart's completion owner. Status: recorded only.
- N7 paid recorded run for #649 (family-route-unit), late 2026-11-18. Purpose: re-capture the `schema-spine` recorded stages whose model-facing input the leaf changes (`dev-assemble-batch/SKILL.md` `## Work`, `schema-graph-rendering.md`, and page-assembly instructions). The recordings are real `claude -p` sessions (`.claude/hooks/tests/fixtures/schema-spine/recordings/README.md`). Consumer: family-route-unit (draft at issues/chart/state-field-bugs/slots/family-route-unit-draft/). Exact need: an operator grant naming the recorder command, the model identity and a bound on invocations. Destination: that leaf's readiness.yaml `grants`. Done when the grant is recorded there. Notice: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.4cbef910-cd17-4dbb-8b8f-9a1197af367e.json. Status: late.
- N8 paid recorded run for #682 (schema-host-placeholder), late 2026-11-18. Purpose: re-capture the technical-SEO ingest and triage stages after the triage rule table gains a row for the new `foreign-host` and `placeholder-value` schema flags (`spider-findings-triage.md` Rule Table); the stages are real `claude -p` sessions through `.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` (parent claude-sonnet-5-5 medium, child claude-opus-5-5 high, about 340 to 570 s). Consumer: schema-host-placeholder (record issues/chart/site-output-signal/forks/schema-host-placeholder.md). Exact need: an operator grant naming the recorder command, the model identity and a bound on invocations. Destination: that leaf's readiness.yaml `grants`. Done when the grant is recorded there. Notice: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.c74a4aa0-21e3-419c-8350-b087ea053190.json. Status: late.
- N9 changed list 2026-11-18T17:46:05Z (completion-false-stops, satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline): none foreseen. Proofs use local fixtures, saved crawl exports read only from client repos, and scrubbed synthetic domains; a paid recording or live call found later is a late find. Status: none.
