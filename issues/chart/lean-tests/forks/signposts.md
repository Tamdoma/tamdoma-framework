Verbatim copy. Original: issues/chart/framework-lean/forks/signposts.md

# Signposts: framework-lean

Original for the 2026-12-03 door session (No autopilot, operator answers). Every other chart of this session holds a verbatim copy naming this chart.

## Question

Inputs: slots/signposts-A.md, signposts-B.md, signposts-B-2.md, signposts-C.md, signposts-C-2.md, portal-B.md, portal-C.md, portal-context-C.md. The latest earlier signposts (walk-exits/forks/signposts.md, A's picks under Full autopilot) were read; their carried answers are offered as Q8.

Settled by operator words before the round (INTAKE.md sources, 2026-12-03): the core shape stays (workspaces, blueprints, phases, skills, subroutines loaded by subcommand); parallel fan-out over independent units stays and speed counts; as many charts as needed, no cap; meticulous, tested along the way; the operator answers architecture and structure forks in detail; portal export is a required outcome.

1. What does "better" mean, and in what order do charts run?
   - 1a (rec) Measure first, then go by hotspot. Scoreboard for client runs: false stops and repair rounds, then minutes per run with fan-out, then tokens. Scoreboard for the fix loop: repair rounds per leaf, verify red rate, merge red rate. Order: whole removals, test estate, walk control, dev-build-astro, the rest by size. Steers: chart order, every leaf's report.
   - 1b Client runs only. 1c Tokens first.
2. "The core stays": the five kinds of part, or every part that exists today?
   - 2a (rec) The five kinds. Single parts may merge or go; operator marks each workspace and blueprint keep, freeze or delete; look-alike copies (3 website blueprints) become one with stated differences. Steers: whether whole parts can go.
   - 2b Every existing part stays. 2c Door proposes marks from consumer repos.
3. What proves a cut kept things working?
   - 3a (rec) Three proof levels by risk: dead code (reach check from blueprints + full verify); plumbing (existing replays + one thin real run per touched blueprint, early); text a model reads (paired before/after runs on a recorded case, also timing fan-out). Each cut names what still catches the failure. Proofs are records, not new permanent tests. Steers: every leaf's test plan, paid runs.
   - 3b Write and keep a new test per cut. 3c Full verify green is enough.
4. What happens to the tests and the verify gate themselves?
   - 4a (rec) Tests are a cut target: one proof per behaviour at the cheapest layer; wording and source-shape pins go; big fixtures built from small seeds; spine tests on real walks stay; full verify at merge stays. Steers: 86% of churn, verify time and red rate.
   - 4b 4a plus split verify into fast merge gate and scheduled heavy suite. 4c Tests go only with their part.
5. Who decides when a blocking check is removed?
   - 5a (rec) Operator approves classes once: wording/format/shape checks, repeated type checks, checks whose part is deleted. Checks on outcomes only by name. Protection checks never. Steers: hook and checker cuts, operator rounds.
   - 5b Every check by name, batched per chart. 5c No change to what blocks.
6. Walk control (hook state, completion judging, phase advance, about 10,500 lines): patch, rebuild or move?
   - 6a (rec) One chart rebuilds it as the smallest design that passes existing replays and judges from current saved state; keeps a phase-end record for the portal; protection checks stay. Steers: largest false-stop source.
   - 6b Keep fixing single cases. 6c Move it out of hooks into the orchestrator.
7. Portal export in this session?
   - 7a (rec, A and C) Define now one deliverable record per finished phase (fixed header filled by script, client summary and free body written by a model, optional chart rows, client/internal flag) written to a local outbox. Push to the portal is wired when the new portal's API exists. Bridge, changelog and report skills, metadata boundary kept. Steers: what counts as dead, blueprint end steps.
   - 7b (B) Keep the seams only; design the record when the new portal API exists. 7c Build the push now against the old API.
8. Which earlier answers carry?
   - 8a (rec) Carry: this repo only, seeds into akrogon (2026-11-10); fix forward, no migration layer (walk-exits 5a); one implementation per job (walk-exits 3a); delete legacy surfaces with no live caller (issue-loops 6a); a guard goes with its part (2026-11-09 4a).
   - 8b Re-ask them.

Reply key: `1a 2a 3a 4a 5a 6a 7a 8a`, or numbered free text.

## Taken

Operator, 2026-12-03, verbatim:

1a | 2a | 3a | 4a - The deterministic code only goes where the deterministic code is actually useful and augments the probabilistic nature of agents. It shouldn't stop or frustrate the process. It should stop behavior that can objectively be recognized like classification, yes or no booleans, exists doesn't exist etc. Do you understand? | 5a | 6a | 7a | 8a | n2 - there is no speed goal, but the parallelization that works today I like, we can improve it if possible. | n4 yes, you can. Most of them are outdated on the PC, but they're updated on Github |

Reading of the 4a addition (A's, operator may correct): deterministic code stays or is added only where it decides something objectively checkable (a classification with a fixed answer set, a yes/no fact, a thing exists or not) and so supports the agent; deterministic code that judges quality, wording or style, or that stops a run on something a model must judge, goes. This applies to every chart, not only tests.

What the session prioritizes and gives up: it measures first and cuts the biggest sources of wrong stops and repair rounds before tokens; it may merge or delete whole workspaces, blueprints and other parts; it rebuilds walk control; it removes form checks by class; it writes a local deliverable record for the portal. It gives up keeping every existing part, per-check operator decisions for form checks, and new permanent tests per cut.

Correction, operator 2026-12-03 (eleventh message, verbatim in INTAKE.md): "I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc." Binding for 4a: the main proof is a small set of fast, cheap headless end-to-end tests; deterministic tests stay only where needed and objective (lint, types, schemas and similar), kept to a minimum. Replaces "one proof per behaviour at the cheapest layer".

## Needs

- N1 · pending · Keep, freeze or delete mark for each workspace and each blueprint (if 2a). Consumers: map, split, removal charts.
- N2 · supplied 2026-12-03 · No speed goal. Today's parallel fan-out is liked; improve it if possible.
  - Correction 2026-12-05 (operator, lean-tests re-opened cut rule 4a): for test-cut leaves, a 60-minute cap per leaf and a verify target near 6 minutes by splitting the two slowest lanes, measured; no file-count target (forks/cut-rule.md Taken).
- N3 · pending · The list of protection checks that must never go: identity, target, approval, secrets, client-original write guards, destructive or public effects. Confirm or edit. Consumers: check and walk-control charts.
- N4 · supplied 2026-12-03 · Yes, read consumer repos. Local checkouts are mostly outdated; read them on GitHub.
- N5 · pending · Publishing a release that deletes shipped files reaches every consumer on framework:update; the operator publishes. Consumers: first removal that ships.
- N6 · pending · Lanes with live effects (deploy, DNS, analytics, forms, DataForSEO) get fixture-only proofs by default; a live proof needs a per-chart grant. Earlier pending keys (Google OAuth, Cloudflare token) stay pending. Consumers: leaves in those lanes.
- N7 · pending · Operator's Chrome session for paired runs in the Google-reading lanes (competition read), only if those lanes are cut. Consumers: IA lane leaves.
- N8 · pending · New portal API contract, when it exists, for wiring the push. Consumers: portal push chart (later).
- Paid model runs: covered by the standing grant (2026-11-23, 3b). Not a row.

Addition, 2026-12-03 (split taken, forks/split.md in issues/chart/framework-lean): the session's charts in order are lean-scoreboard, lean-removals, lean-tests, lean-check-classes, lean-walk-control, lean-deliverable-record, lean-astro-lane, lean-website-blueprint, lean-batch-context, lean-skill-text, lean-shared-libraries, lean-thin-skills, lean-ship-deletions (beside each release that deletes shipped files). After lean-tests, charts touching different folders run side by side. None dropped. The merged opening map for all of them is issues/chart/framework-lean/slots/map-merged.md, with practitioner returns in the same folder.

Correction, 2026-12-04 (operator in lean-tests, reply "1a | 2a | 3a" to consultant D's review, 3a): N5 for lean-tests: deleted tests and fixtures may go out with the normal automatic release as each lean-tests leaf merges. Fact found (D, checked by A): `.github/workflows/release-branch.yml` publishes the release branch on every push to main, so no manual publish step exists; `release-build.ts` `RELEASE_DROPS` keeps tests and fixtures in the release. N5 stays pending for every other deletion of shipped files.

Correction 2026-12-05 (operator, akrogon merge-speed chart, fifth to seventh messages, sent to this door by the akrogon door t57w): cut-rule 4a loses the 60-minute cap and the file and line packing; leaves are cut by function (one part of the functionality each, parallel where they share nothing, a real dependency still orders them); slot A works alone and compacts when its context fills. The lane-split half of 4a stays.
