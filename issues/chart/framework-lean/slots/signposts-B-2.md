# Signposts addendum return, slot B (framework-lean)

Slot B, claude-fable-5-2, 2026-12-03. Second return. The first return (signposts-B.md) is unchanged. No repo file was edited except this one.

## 1. Hotspots, 2026-10-03 to 2026-12-03, satellite work left out

### Method

- Unit: one merged leaf. `issues/log.jsonl` records 1,008 leaves merged in the window (rows with `to: merged`).
- Files per leaf: `git log --first-parent --since=2026-10-03 --numstat`. History is linear (0 merge commits) and 1,007 of 1,008 merged heads sit on main, so every commit goes to the leaf whose merged head comes next. 9,966 commits, none left over. Lines are added plus deleted. Files under `issues/` and `learnings/` are left out.
- Satellite rule: a leaf is satellite when its slug, issue or epic name matches satellite words (satellite, dilutor, ranked, provider, renderer, sameness, network-plan, weave and similar), or when half or more of its changed files sit on satellite paths. 277 leaves fall out. 731 stay. All counts below are over the 731 unless a line says otherwise.
- Failure kind: one label per leaf, assigned by Haiku from the leaf's one-line description in ISSUE.md. I checked a sample (see H9).
- Scripts and data are in my scratchpad, not in the repo. The numbers can be rebuilt from the three sources named above.

### H1 · By area: where the leaves landed

Area by the largest share of non-test lines in the leaf:

| Area | Leaves | Share | Repair rounds per leaf | Merge reds per leaf |
|---|---|---|---|---|
| Skills (code and text) | 453 | 62% | 1.09 | 0.47 |
| Hooks (code) | 121 | 17% | 1.12 | 0.55 |
| Workflow scripts and orchestrator text | 50 | 7% | 1.32 | 0.48 |
| Tests or records only | 45 | 6% | 0.49 | 0.24 |
| Root, schemas, other | 28 | 4% | 0.68 | 0.21 |
| Integrations | 25 | 3% | 0.92 | 0.12 |
| Workspaces and blueprints | 9 | 1% | 0.78 | 0.33 |

Leaves that touch each kind of file (a leaf can touch several):

| File kind | Leaves touching | Lines changed |
|---|---|---|
| Hook tests (`.claude/hooks/tests`) | 479 (66%) | 2,460,477 |
| Skill code | 460 (63%) | 126,805 |
| Skill tests and fixtures | 409 (56%) | 542,652 |
| Skill text (`.md`) | 399 (55%) | 52,794 |
| Hook code | 192 (26%) | 42,896 |
| Root files | 160 (22%) | 2,289 |
| Workflow code | 150 (21%) | 84,251 |
| Workspaces | 104 (14%) | 4,903 |
| Workflow text | 100 (14%) | 2,787 |
| Integrations | 47 (6%) | 180,114 |

### H2 · Tests are 86% of all changed lines

- 3,010,006 of 3,518,008 changed lines are tests or fixtures. In 580 of 731 leaves, tests are half or more of the change.
- Most of it is fixture data, not test code: 2,285,327 lines of hook-test fixture data across 194 leaves and 420,061 lines of skill fixture data across 185 leaves. Test code is 173,788 lines (hooks) and 80,930 lines (skills).
- Commit subjects say the same: 3,178 `test` commits against 1,846 `fix` and 758 `feat`.
- `.claude/hooks/tests` is the shared test home for skills too. Its spine tests are among the most-touched files in the repo (H4).

### H3 · By skill: two skills take most of the work

Leaves touching a skill's code or text:

| Skill | Leaves | Lines (code and text) |
|---|---|---|
| dev-build-astro | 201 | 39,925 |
| _shared | 200 | 27,910 |
| dev-build-emdash | 58 | 13,100 |
| dev-cf-workers-deploy | 57 | 5,981 |
| test-verify | 55 | 5,573 |
| test-audit-technical-seo | 49 | 7,719 |
| design-create-compositions | 47 | 5,215 |
| write-content | 44 | 11,400 |
| test-audit-design-impeccable | 33 | 3,322 |
| arch-create-analytics-config | 28 | 9,865 |

More than one leaf in four touches dev-build-astro, and the same share touches `_shared`. The other 95 skill folders share the rest.

### H4 · By file: the most-touched files

| Leaves | File | What it is |
|---|---|---|
| 147 | `package.json` | one script line per test |
| 69 | `.claude/hooks/tests/validate-handoff-schema.test.ts` | handoff shape test |
| 53 | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | deploy test |
| 53, 52, 49 | `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md` | three sibling blueprints edited together |
| 45, 37, 36, 20 | `.claude/hooks/infrastructure/hook-state-tracking.ts`, `hook-state.ts`, `hook-state-core.ts`, `hook-state-checkpoint.ts` | hook state |
| 41 | `.claude/hooks/tests/verify-aliases.test.ts` | alias test |
| 39, 32, 24 | `.claude/hooks/tests/ia-spine.test.ts`, `client-voice-spine.test.ts`, `composition-spine.test.ts` | spine tests |
| 35, 24 | `.claude/hooks/tests/phase-advance-replays.test.ts`, `phase-advance-decisions.test.ts` | phase advance tests |
| 34 | `.claude/workflow/scripts/advance-phase.ts` | phase advance |
| 33 | `.claude/hooks/posttool/skill-completion.ts` | completion judging |
| 33, 32, 32, 23 | `dev-build-astro/SKILL.md`, `verification-gates.json`, `subroutines/phases/post-build-gate.md`, `subroutines/phases/whole-skill-default.md` | build skill text and gate list |
| 32 | `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` | blueprint |
| 31 | `write-content/subroutines/prep/extract-unit-specs.md` | writer prep |
| 29, 24 | `.claude/workflow/orchestrator/invoke-contract.md`, `parallel.md` | orchestrator rules |
| 27 | `.claude/skills/_shared/scripts/batch-lane.ts` | batch fan-out script |
| 26 | `.claude/hooks/checksums.json` | generated checksums |
| 21 | `.claude/hooks/scripts/recheck-completion.ts` | completion recheck |

Two clusters stand out:

- Walk control. `hook-state*.ts`, `skill-completion.ts`, `advance-phase.ts`, `recheck-completion.ts` and `pretool-skill.ts` hold 10,492 lines in nine files and took 258 commits on main in the window.
- Sibling copies. The three website blueprints were each touched by about 50 leaves, which reads as one change made three times.

### H5 · Rework: most leaves needed repair

- 539 of 731 leaves (74%) went from review to repair at least once. 46 did so three or more times. 766 repair rounds in total.
- 233 leaves (32%) had at least one red merge. 326 merge reds in total.
- 107 leaves (15%) visited `failed` at least once.

### H6 · Verify and merge: about half of all runs are red

From `issues/timings.jsonl` and `issues/merge-attempts.jsonl`, window only:

| Check | Runs | Red | Median | Total time |
|---|---|---|---|---|
| Leaf `verify` (non-satellite leaves) | 1,289 | 616 (48%) | 9.1 min | 182.6 h |
| Leaf `cheap` (non-satellite) | 1,749 | 168 (10%) | 0.4 min | 13.0 h |
| Leaf `test_changed` (non-satellite) | 84 | 36 (43%) | 16.5 min | 29.4 h |
| Leaf `selftest` (non-satellite) | 79 | 26 (33%) | 2.3 min | 7.1 h |
| Merge attempts (all leaves, satellite included) | 1,393 | 473 (34%) | 10.4 min | 105.3 h on red attempts |

The records do not say why a run was red. A red can be a real defect, a flake or a stale base. This matches M3 of my first return (284 of 787 red by 2026-11-11) and the rate has not improved.

### H7 · By failure kind

One label per leaf, 731 leaves:

| Kind | Leaves | Share | Repair rounds per leaf | Merge reds per leaf |
|---|---|---|---|---|
| False stop: a check, hook or state rule refused or stalled valid work | 177 | 24% | 1.04 | 0.29 |
| Wrong output: the page, build, deploy or report was wrong | 114 | 16% | 1.04 | 0.38 |
| New capability | 91 | 12% | 1.40 | 0.48 |
| False pass: a check or proof passed while the thing was broken | 83 | 11% | 0.94 | 0.65 |
| Contract drift: two parts disagreed | 80 | 11% | 0.89 | 0.54 |
| Slow run | 57 | 8% | 0.82 | 0.44 |
| Flaky test | 50 | 7% | 0.92 | 0.28 |
| Duplicate logic | 34 | 5% | 1.26 | 0.71 |
| Other | 30 | 4% | 1.10 | 0.43 |
| Cost: tokens, context, paid runs | 15 | 2% | 1.27 | 1.00 |

Three readings:

- 481 leaves (66%) repaired the checking and testing machinery: false stop, false pass, contract drift, duplicate logic, slow run and flaky test. 205 leaves (28%) changed what a client receives: wrong output and new capability.
- False stops lead, and they concentrate in hooks: 70 of the 121 hook leaves (58%) are false stops. In skills they are 85 of 453 (19%).
- Almost nothing aimed at cost: 15 leaves. "Cheaper" has had no work so far.

Kind by area (leaves):

| Area | False stop | Wrong output | New capability | False pass | Contract drift | Slow run | Flaky test | Duplicate logic | Other | Cost |
|---|---|---|---|---|---|---|---|---|---|---|
| Skills (453) | 85 | 107 | 69 | 52 | 55 | 19 | 19 | 26 | 11 | 10 |
| Hooks (121) | 70 | 1 | 6 | 11 | 9 | 11 | 2 | 3 | 6 | 2 |
| Workflow (50) | 13 | 1 | 3 | 6 | 7 | 6 | 5 | 4 | 3 | 2 |
| Tests or records only (45) | 2 | 0 | 1 | 4 | 5 | 10 | 19 | 0 | 4 | 0 |
| Root, schemas, other (28) | 3 | 0 | 1 | 5 | 0 | 9 | 5 | 0 | 5 | 0 |
| Integrations (25) | 2 | 5 | 11 | 3 | 1 | 2 | 0 | 1 | 0 | 0 |
| Workspaces and blueprints (9) | 2 | 0 | 0 | 2 | 3 | 0 | 0 | 0 | 1 | 1 |

Top kinds inside the busiest skills (a leaf counts for each skill it touches):

- dev-build-astro: wrong output 73, false stop 57, contract drift 40, new capability 35, duplicate logic 28.
- _shared: false stop 54, new capability 46, contract drift 35, wrong output 30, false pass 26.
- dev-cf-workers-deploy: false pass 21, wrong output 19.
- design-create-compositions: false stop 20, contract drift 11.
- dev-build-emdash: wrong output 23. write-content: wrong output 19. test-audit-technical-seo: wrong output 27.

### H8 · Charts opened in the window

356 charts were added under `issues/chart/` in the window (`git log --diff-filter=A`). 286 are not satellite by name. Grouped by keywords in the chart name, which is rough:

| Theme | Charts |
|---|---|
| Walk control: phases, completion, stops, dispatch, hooks | 57 |
| Website build and pages | 45 |
| Verify and test machinery | 30 |
| Checks and contracts | 28 |
| Forms, analytics, integrations | 16 |
| SEO audits, backlink, spider | 13 |
| Deploy, domains, hosting | 12 |
| Browser and capture | 11 |
| Merge and leaf lifecycle | 11 |
| Update and consumer repos | 10 |
| Emdash | 10 |
| No keyword match | 43 |

Walk control plus verify machinery plus checks is 115 of 286 charts (40%). None of those three themes makes a client page.

### H9 · Limits of these counts

- Failure kinds are Haiku labels from one line of text per leaf. Confidence: 216 high, 341 medium, 174 low. With the low rows dropped the order and shares hold within two points (false stop 25%, wrong output 16%, new capability 14%). I read 30 sampled rows: the high and medium labels fit, several low ones were guesses. Treat the split between false stop, false pass and contract drift as approximate.
- The satellite rule is by name and path. Some shared work that served satellite leaves stays in the 731, and `_shared` counts both.
- Line counts for tests are mostly fixture data, which can be re-recorded output. What that churn costs in review tokens, merge conflicts and verify time is not on record.
- H8 groups charts by name keywords and 43 charts match none.
- Red runs carry no cause. I did not read `issues/verify-runs.jsonl` logs: check-retirement found 150 of 151 of them gone by 2026-10-16.
- LESSONS.md gives the same picture in small: of the lessons my first pass sorted, the largest group (29) is checks that passed while behavior was broken, then tests and isolation (20), then stale leftovers after a removal (19).

### Hotspot summary

- X1 · Tests and fixtures are 86% of changed lines, and `.claude/hooks/tests` alone is 70% (H2).
- X2 · Two thirds of leaves repaired checking and testing machinery. One quarter were false stops (H7).
- X3 · Walk control (hook state, completion, phase advance) is the hottest code: about 10,500 lines, 258 commits, and 58% of hook leaves are false stops (H4, H7).
- X4 · dev-build-astro and `_shared` are each touched by more than a quarter of all leaves (H3). In dev-build-astro, drift and duplicate logic account for 68 leaves.
- X5 · The change loop itself is costly: 74% of leaves need repair, 48% of leaf verify runs and 34% of merge attempts are red, 105 hours went to red merge attempts (H5, H6).
- X6 · Three sibling website blueprints are edited together about 50 times each (H4).
- X7 · Cost got 2% of the work (H7).

## 2. Revised signposts

### What the operator's new words settle

- "I want the core to stay the same (workspaces, blueprints, phases, skills, subroutines with subcommand loading)." This answers my old S6: the dispatch shape built from those five parts stays, and S6c is closed. It also lifts the 2026-09-25 limit "the machinery has to stay the way it is" for everything that is not one of the five: hooks, hook state, completion judging, verify, tests, batch scripts and orchestrator text may all change.
- "Parallelism is required sometimes. Like writing articles." Fan-out over independent units is a requirement. I read the parallel research again with that in mind and it agrees. R1 keeps subagents for "parallel work in fresh, discardable context windows". R3 finds gains where the work is modular and losses where edits "broke coupled code". R2 finds that most of the extra spend is context read again by each worker (in its Opus maximum-effort setup, a median 224 million cached tokens per app for subagents against 55 million for the single agent). So the research prices two things: fan-out over coupled work, and what each worker loads. It does not argue against fan-out over articles or pages.
- Current fan-out width, for reference: 5 concurrent forks per session (`session_max_claims` in `.claude/skills/_shared/constants/batch-slot-pool.json`) and 8 units per write-content batch (`write-content/SKILL.md`, `units_per_agent_per_round`). That is up to 40 articles per round, not one at a time. Same-name Skill calls serialize into pairs, which is why the pool uses distinct slot names (LESSONS.md:45).

### Which earlier questions change

| Earlier | Status | Why |
|---|---|---|
| S1 measures | Changed | A baseline now exists for the change loop (H5, H6). Speed is a named factor. Chart order (old S7) moves in here because the hotspots now give the order. |
| S2 live products | Changed | "The core stays" can mean the five concepts or every current instance. That reading decides whether whole removals are allowed. X6 adds a merge candidate. |
| S3 proof per cut | Changed | Tests are no longer only the proof. At 86% of churn they are the largest cut target (X1). |
| S4 skill text pilot | Small change | The pilot lane is now named by the data: dev-build-astro (X4). Subroutine loading by subcommand stays. |
| S5 checks by class | Stronger, with a bound | False stops are the top kind (X2), which supports class grants. False passes are 11%, so a class may remove form checks and never outcome checks. |
| S6 dispatch shape | Retired | Answered by the operator. Replaced by S8 and S9. |
| S7 grouping and order | Folded into S1 | The order follows the hotspot rank. The cap stays. |
| S8 fan-out speed | New | The operator made speed a requirement and the target is operator-only. |
| S9 walk control | New | The hottest code is now in scope (X3). |

Live set: S1, S2, S3, S4, S5, S8, S9.

### S1 · What counts as better, which loop, and in what order? (changed)

There are two loops. A walk is the operator running a blueprint for a client. The change loop is the framework fixing itself: leaf, verify, merge. The hotspots come mostly from the second (X2, X5).

- S1a (recommended) Rank for walks: fewer false stops and repair rounds first, then wall time with fan-out counted, then tokens. Keep a second scoreboard for the change loop: repair rounds per leaf (now 1.05), leaf verify red rate (48%), merge red rate (34%), test lines per changed line (86%). Order charts by hotspot size: whole removals that S2 allows, then the test estate (S3), then walk control (S9), then the dev-build-astro lane (S4), then fan-out overhead (S8). Cap the session and keep the rest as a ranked list. The first three come first because every later leaf passes through them.
- S1b Walks only. The change loop is left to akrogon and earlier charts.
- S1c Tokens first, since cost has had 2% of the work (X7).
- Steers: map ranking, chart order, what each leaf reports. Walk numbers (false stops, minutes and tokens per walk) are not in this repo's records, so the walk baseline still needs one measured walk per kept blueprint.

### S2 · Does "the core stays" protect the five concepts or every current instance? (changed)

- S2a (recommended) The five concepts stay. Instances may be merged or removed. The operator marks each workspace and blueprint keep, freeze or delete, as in my first return. Sibling copies may become one definition with stated differences where the data shows they change together (X6: the three website blueprints).
- S2b Every current workspace, blueprint, phase, skill and subroutine stays. Cuts happen only inside them.
- S2c The door proposes the marks from consumer repo reads (Needs N-B2).
- Steers: whether any whole part can go, which is the cheapest cut to prove, and how many lanes need paired runs.

### S3 · What happens to the test estate? (changed)

- S3a (recommended) Tests are a cut target of their own. One proof per behavior at the cheapest layer that catches it. Tests that pin wording or source shape go. Fixture data is built by a script from a small seed where the bytes are derived, in place of committed copies. Spine tests on real walks stay and are the proof for cuts elsewhere. Every removed test names what still catches the failure. Text a model reads is proven by a paired run, as before.
- S3b Tests stay as they are. They serve only as proof for cuts in other parts.
- S3c A test goes only together with the part it guards.
- Steers: the 86% of churn (X1), verify time and red rate (X5), and the size of every later leaf. The bound is the false-pass count: 83 leaves fixed a proof that missed a real defect, so the aim is fewer and truer tests, not just fewer.

### S4 · Skill text pilot (small change)

Options as in my first return. The recommended S4a now names the lane: dev-build-astro. It holds 1.27 MB of markdown, 201 leaves touched it, `SKILL.md`, `post-build-gate.md` and `verification-gates.json` were each edited by about 32 leaves, and 68 of its leaves fixed drift or duplicate logic between text, gates and code. A cut that leaves one source for each build rule removes the cause of those leaves. The pilot keeps subroutines loaded by subcommand.

### S5 · Blocking checks: by name or by class? (stronger, with a bound)

Options as in my first return, S5a still recommended. Two changes:

- The case for it is now counted. 177 leaves in two months repaired a check that refused valid work, about three per day, and 70 of them were in hooks.
- The classes need the bound from the false-pass count. A class may cover checks on wording, format, shape or a repeated type. A check on an outcome is never in a class. It is fixed where it gives wrong answers and removed only by name.

### S8 · What is the speed target for fan-out, and what may be cut around it? (new)

- S8a (recommended) Fan-out over independent units stays and gets a stated target from the operator, for example 50 articles in a named number of minutes. Cuts aim at overhead per batch: the bytes each worker loads (84,229 for dev-assemble-batch, first return M10), serial prep and finalize steps around the fan-out, admission work per dispatch, and repair rounds. Fan-out over work that is not independent folds into one run where a paired run shows no loss.
- S8b Widen the fan-out: more than 5 concurrent forks, or one launcher process per slot as LESSONS.md:40 advises. This is new machinery outside the five concepts, so it is allowed. It raises spend per walk.
- S8c Leave fan-out alone this session.
- Steers: `batch-lane.ts` (27 leaves), `parallel.md` (24 leaves), the slot pool, and the trade between minutes and tokens. The operator's target decides whether S8a is enough or S8b is needed.

### S9 · Walk control: patch, simplify or replace? (new)

Hook state, completion judging and phase advance are about 10,500 lines in nine files. They took 258 commits in the window, 57 charts carry walk-control names, and most hook leaves were false stops (X3).

- S9a (recommended) One chart rebuilds walk control as the smallest design that passes the existing replay tests (`phase-advance-replays.test.ts`, `phase-advance-decisions.test.ts`) and judges from current durable state, as walk-exits 4a already decided. Phases, skills and subroutines keep their shape. Protection checks stay.
- S9b Keep the design and keep fixing single cases.
- S9c Take walk control out of hooks. The orchestrator and phase gates carry it, and hooks keep only protection checks.
- Steers: the largest source of false stops and the code most later leaves collide with. Research: R12 found deterministic enforcement helped on long workflows, and R1 moves hard limits into tools, so S9c is the option with the least support. S9a rests on 3a of 2026-11-09 (a fragile part may be replaced by a simpler one when its existing proofs pass).

## 3. Needs rows, changes only

- N-B9 (new) · The operator's fan-out target and the spend they accept for it (S8). Operator-only. Consumer: the fan-out chart.
- N-B10 (new) · One measured walk per kept blueprint for the walk baseline (S1), or the operator's leave to read walk records in consumer repos (N-B2). Paid launches fall under the standing grant. A walk that deploys or buys a domain still needs the operator.
- N-B3 (changed) · If S9a or S9c is taken, the operator decides the list of protection checks that walk control must keep. That list changes what blocks.
- N-B1, N-B2, N-B4 to N-B8 stand as written.
