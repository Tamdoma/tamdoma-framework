# Opening map, slot C: how work passes between orchestrator and skills

Repo read at main 1f2201dea, 2026-10-16. Outside sources read today, cited inline.

# Q1 Systems map

## Stocks and flows

The useful stocks, with what fills and drains them:

- **Declarations.** 93 `SKILL.md` frontmatters, 508 subroutine docs, blueprint phase fields (`route:`, soon `dispatches:`), schemas (129 `*.schema.json` under skills, plus markdown contracts). Filled by every new skill, field, route and file; drained by nothing — declarations are never deleted, only corrected when a check catches them disagreeing with code. The same fact is typically declared 3–5 times: a file one skill writes and another reads in the satellite chain appears as producer `outputs:`/`produces:`, consumer `inputs:`, a handoff input key, a schema file, and prose in both docs. My frontmatter count (re-run at this main): `outputs_written` on 49 subroutines in 8 skills, subroutine `outputs:` on 161 (156 path-typed), skill-level `outputs:` on 1, `produces:` 40 entries in 16 skills — four overlapping declaration forms for "I write a file".
- **Checks and guards.** `.claude/hooks` non-test TypeScript is 34.5k lines, its tests 94.7k lines in ~3,400 `test()` calls; skill scripts are 93.6k lines, skill tests 103k lines (my `wc` counts today). Check code is now the same order of magnitude as the product it checks. 177 `test:`/`validators:`/`hooks:` scripts in package.json, composed into verify chains of 100+ commands (`framework:verify:cheap|core|rest-a|rest-b`). Filled by every escaped defect (each becomes a gate, a code, a fixture); drained by nothing — no check carries an expiry or a "last caught" date.
- **Fixtures and fakes.** 530 `*.test.ts` files under `.claude`. Every fake is a second implementation of something real (a runner that answers `{}`, a stubbed API) and can lie in a new direction; recordings (shared-contracts) are the first stock that is honest by construction.
- **Blocked and looping work.** From `issues/log.jsonl` (3,048 phase moves, 433 slugs): 818 entries into check.review against 406 `check.fix` + 236 `check.repair` moves — roughly four fix moves per five reviews; 103 `failed`. Merges: 129 attempts, 84 merged, 25 red, 14 ejected, 5 held — 35% not merged on the attempt, median attempt 8.9 minutes, p90 19. `akrogon flaky` today lists only 4 entries in 3 days, so flake is not the tax; deterministic red is.
- **Artifacts in `.spec/`** (deliverables, logs, state): the stock that is actually the product. Everything above exists to protect its quality.
- **Operator attention** at checkpoints: fixed supply, consumed per phase and per finding requiring a decision.

## Loops

R1, **checks beget declarations beget checks** (reinforcing, the main engine of the current shape). A silent mismatch escapes (#184: reader filtered `dilutors.urls`, writer writes `pages[].dilutors[]`, check probed nothing on ten sites and passed). The systemic answer so far is a declaration plus a check on the declaration. But declarations are hand-maintained prose-adjacent data, so they drift from code; drift produces false blocks; false blocks consume fix rounds on declaration-shaped work (the 642 fix/repair moves above are mostly this, by the lesson file's own pattern: `learnings/LESSONS.md`, 217 lines, is a stream of "check X missed the real reader/flow" entries, each ending in a more precise check); the next escape is in whatever the new check does not model, so another check is added. Nothing in the loop ever removes a check whose defect class died.

R2, **boundary tax** (reinforcing). Each skill dispatch pays: handoff JSON authored to a 781-line schema doc (`orchestrator/handoff-schema.md`), admission through a ~1,900-line validator (`validate-handoff-schema.ts`, 110 `errors.push` sites), ten `inject-context` pages of context, the work, posttool gates, then the orchestrator re-reads the log and re-verifies (orchestrator.md step 8 duplicates step 7's gates). High per-boundary cost pushes toward fewer, larger skills and longer handoffs; larger units fail bigger and later, which argues for yet more pre-dispatch validation.

R3, **delay loop at merge** (reinforcing). Full verify median ~9 minutes per merge attempt (measured above) delays feedback until work is stacked; stacked work conflicts and goes red for unrelated reasons (25 red + 14 ejected); the response has been more pre-merge checks, which lengthen the attempt. Meadows' delay point applies literally: feedback slower than the rate of change produces oscillation, here red/green churn.

B1, **load-time validation** (balancing, the healthy one). Where a consumer's code loads a schema and refuses mismatched data at the moment of use, wrong shape becomes a loud, local, correctly-attributed halt. This loop needs no declaration stock to stay true — code either parses or it does not. It is currently the minority pattern (deploy-core's schema-validated reads are the example), while declaration-pairing is the majority investment.

B2, **checkpoints and slot-B review** (balancing). A thinking agent or the operator reading actual output catches goal-level wrongness no shape check can. It works today (the issue lifecycle's check slot is where most real defects in this session's leaves were caught — by reading, not by gates), but it is treated as an addition to the check stack rather than a substitute for parts of it.

## Rejected framings

That the problem is test count or test speed alone: the log shows the tax is fix-rounds and merge attempts, i.e. rework loops, not CPU. That agents are the unreliable component and code is the fix: the same session's history shows checks themselves are a leading source of false work (`akrogon flaky` is nearly empty; the red is deterministic).

## Pitfalls of this map

Counts of lines and moves measure bulk, not value; a small number of guards (effort pinning, secret redaction, destructive-op gates) carry most of the worth. Removed by judging per check in Q2, not by totals. And the log only covers the issue lifecycle, not blueprint consumer work, where the same taxes apply but leave no `log.jsonl` trace.

## Question I would ask

Do we have even one measured instance of a *declaration-pairing* check (as opposed to a load-time validation or a behavior test) catching a real defect before merge? If nobody can name one, that entire check family is running on faith.

# Q2 Sorting rule

## Position

Two questions, asked in order. (1) If this is wrong, does anything downstream fail *silently* — wrong output that looks right — or does it stop loudly on its own? (2) Can a machine decide it from artifacts without judging meaning?

- Silent-if-wrong **and** machine-decidable: strict machine check, at the point of use. Cross-skill file shapes (the #184 class), pinned outside-tool answers (recordings), anything irreversible or money/live-facing (DNS, deletes, deploys, pushes), secret handling, version pins. The check lives in code that runs when the value is consumed (load with schema; assert before mutation), not in a repo-wide declaration audit.
- Loud-if-wrong, or meaning-bearing: a thinking agent judges it, once, with the output in front of it. Prose quality, design, whether a step achieved its goal, whether a declaration "looks complete", doc accuracy. The slot-B pattern already proves this catches what gates cannot.
- Neither silent nor decidable, or decidable only by duplicating a declaration: remove the check. A check whose input is another declaration (frontmatter vs frontmatter, doc sentence vs doc sentence) validates our paperwork against itself; the artifact and the code are the only witnesses that count.

Cost: some wrong-but-loud things reach a human/agent later than a gate would catch them. That is the correct trade while the reviewer is cheap and the gate's false-positive tax is paid on every single run.

## Rejected

Sorting by layer ("hooks strict, tests loose") or by age of the check: both preserve checks whose defect class is dead. Sorting by criticality of the skill: a trivial skill can still write a silently-wrong shared file, which is the only property that matters.

## Evidence

The operator's own standing rule states this sort almost verbatim ("Mechanical checks validate function only... Strict format only where text runs literally as written", brief, operator global instructions). Repo evidence: the escapes that hurt were silent wrong-shape reads (#184) and lying fakes (stub-recordings Findings: the Pages fake inventing `whoami --json` output the pinned tool refuses) — both are bucket one. The blocks that dominate the log are bucket-three paperwork: handoff manifest mismatches, route/declaration disagreements, fixture expectation drift (learnings entries 2026-09-29 to 2026-10-16 are dominated by check-scope corrections, not product bugs).

## Pitfalls

"Silent" gets over-claimed by every check author. Removed by requiring the check's author to name the silent failure it prevents, in the check's message or doc line; if the downstream consumer would throw anyway, the check must justify why earlier is worth a permanent tax.

## Question I would ask

Who may demote a blocking check to a warning, and on what evidence — if the answer is "nobody, ever", the stock only grows, and the sorting rule is decoration.

# Q3 Breakthroughs

## Position

Four changes, ordered by Meadows leverage level (https://donellameadows.org/archives/leverage-points-places-to-intervene-in-a-system/, list read today: parameters 12 up to paradigms 2).

**1. Contracts as imports, not declarations (rules, level 5; deletes a stock).** A shared file's schema lives once, as a module the writer's skill exports (JSON Schema plus derived type, or a typed parser, in its `scripts/lib` or `_shared/libraries/<artifact>/`). Readers import and run it at load. This pattern already runs the framework's best-guarded boundary: `ProjectDeployConfig` is one type in `dev-cf-workers-deploy/scripts/libraries/contracts.ts` imported across skills, validated at every read — and deploy.yaml has generated essentially zero shape-mismatch seeds. Extend that to cross-skill artifacts and the entire declaration-pairing apparatus (`reads:`, `outputs_written` schema fields, tail scans, promotion findings) loses its reason to exist: a type or parse error *is* the finding, at the moment of use, attributed correctly. Replaces: reads-declaration 1a/2a machinery. Removes: one declaration form and its checker. Cost: writers of the ~43 confirmed cross-skill files (reads-coverage Count) each export one parser; agent-written (prose) artifacts get validated by the producing step's own script or the shared validate command against the same module. Proof it works: a deliberate shape break in a pilot chain (satellite: dilutors/persona/sitemap) fails at the reader with the writer's schema named, and the old hand-written interface is deleted, not kept beside it.

**2. Admission checks invocability only (rules, level 5).** Pretool handoff validation shrinks to: skill exists, route exists, handoff parses against the *receiving skill's own* handoff schema (the per-skill `data/*handoff.schema.json` pattern deploy already has), log path writable. The manifest algebra (flatten, variants availability derivation, provenance, verified-inputs classification — most of `validate-handoff-schema.ts`) goes. Skills already re-validate their handoffs in their runners (`require*Handoff` + local JSON schema) and halt with typed errors before mutation; a modern agent given the route's docs and a schema-shaped error fixes its own handoff in one round. Replaces: step-checks 1a's derived-availability manifest. Removes: the largest single validator and its test surface. Cost: some malformed dispatches travel one step further before dying — still before any write, because runners parse first. Proof: dispatch a deliberately wrong-typed input and a missing-input handoff; both must fail typed, pre-mutation, with the skill's own message.

**3. Two-lane verification with check accounting (information flow, level 6; delays, level 9).** Lane A (always, target under ~2 minutes): typecheck, lint, schema loads, unit tests of pure libraries, the cheap chain. Lane B: per-skill suites selected by changed paths (the package scripts are already per-skill), run in the worktree; the full 100+ script verify becomes a nightly/scheduled run whose failures open findings (seeds), not merge blocks. Plus the accounting that makes the stock self-limiting: every blocking check carries a "last caught a real defect" stamp, refreshed when it fires on a genuine bug (recorded by the fixer in one line), and a check that has caught nothing but false positives for a set window is automatically demoted to warning pending operator review. Replaces: one-size merge gate. Removes: the 9-minute-median feedback delay on every leaf (measured above), and immortality for checks. Cost: an occasional defect lands on main and is caught by the nightly — acceptable exactly because main is continuously releasable only through worktree merges that can be reverted, and lane A keeps type/shape safety per-change. Proof: merge-attempt median and red rate over the next 50 merges vs the last 129 recorded.

**4. Judge output, sample the middle (goals, level 3).** State the system's goal as "verified outcomes at boundaries" instead of "conforming process": the existing slot-B review (a thinking agent with the diff and the goal) becomes the named quality mechanism for blueprint deliverables too, while deterministic gates keep only Q2's first bucket. Anthropic's own guidance supports the direction in both halves: prefer the simplest system and add complexity only when needed, and use workflows (fixed paths) where predictability matters but let the model drive where judgment is the work (https://www.anthropic.com/engineering/building-effective-agents, read today). Their multi-agent research writeup adds the cost honesty: token spend explains most outcome variance, and multi-agent systems burn ~15x chat tokens (https://www.anthropic.com/engineering/built-multi-agent-research-system, read today) — our context-reinjection-per-dispatch is that tax in local form, so fewer, fatter dispatches with judgment inside beat many thin gated ones on both cost and quality. Where Anthropic's advice flips: their agents are API products with evals; ours mutate live infrastructure, so the irreversible-action bucket stays hard-gated regardless of model quality. Meadows is the outside systems voice worth hearing because she is the source the operator's framing comes from; her list is also the warning that parameters (thresholds, timeouts, another fixture) are the lowest leverage we keep reaching for.

## Rejected

- "Just make verify faster" (parallelize, cache): treats the delay, keeps the stock growing; the composition (`framework:verify` = fast + core, all sequential `--no-exit-on-error` chains) is a parameter tweak, level 12.
- Generate declarations from code (derive frontmatter from scripts): keeps the declaration stock and adds a generator to maintain; the import-based contract makes the declaration unnecessary rather than synchronized.
- Loosen the merge gate to warnings across the board: loses bucket one (silent wrong data reaches consumers), which is the failure the whole apparatus was built after.

## Pitfalls

Import-based contracts couple reader builds to writer code: a writer skill refactor can break readers at typecheck time across the repo. That is the point (loud, immediate, correctly attributed), but it needs the cheap lane to actually typecheck cross-skill imports, which `skills:typecheck`'s explicit file list does only for listed files (`package.json:180`) — removed by listing schema modules there as they appear, one line each. Lane B demotion can hide a slow-burn breakage in an unrun suite; removed by the nightly full run being a named, owned ritual with findings, not a dashboard nobody reads.

## Question I would ask

What is the budget, in minutes of verify per merge and in fix-rounds per leaf, that the operator considers the system "working"? Without a number, every added check looks free.

# Q4 Effect on shared-contracts

## Position, per Taken item

- reads-declaration 1a: **lighten to its core.** Keep: one schema per shared file, reader loads it, hand-written reader shapes fail. Reopen: the frontmatter grammar (`reads:` declarations, `schema:` on `outputs_written`, tail-matched pairing in contracts-verify) — superseded by schema-as-imported-module (breakthrough 1). The routing of pairs becomes an import graph the typechecker already walks.
- reads-declaration 2a as replaced by reads-coverage 1a–3a: **reopen.** The union scan, promotion findings and symmetric pairing exist to maintain declarations; if contracts are code, the scan has nothing to seed from. What survives from reads-coverage, unchanged: the *count* itself, re-purposed as the migration inventory (43 confirmed cross-skill files, 36 writing units — that is the pilot list for breakthrough 1, in reader-count order), and the shared validate command (2a), demoted from prose-reader gate to a utility any script or agent may run; the body-scan for its call goes with the pairing machinery. The 3a throwaway-count pattern (measure once, split leaves, blocking at merge) stays as method.
- reads-declaration 3a (`mode: bytes`): **keep**, trivially — it becomes "no parser import, byte compare only" in the reader's code.
- step-checks 1a (derived availability manifest algebra): **reopen** under breakthrough 2; it is the largest single deterministic mechanism whose failures are all loud and recoverable at the receiver.
- step-checks 2a (prose boundary values are schema'd files): **keep the file-not-in-memory rule, lighten the schema mandate** — the consumer's parser (breakthrough 1) is the check; intra-skill step files need a parser only where a script consumes them.
- step-checks 3a (`dispatches:` fields + prose body scan): **lighten** to the route-exists check contracts-verify already runs on phase `route:` fields (T56/T57 pattern), extended to `dispatches:` values only as data, not as a prose token scan. Existence is decidable and cheap; intent is judgment.
- step-checks 4a (fallback deletion, already partly landed per chart): **keep**; it deletes mechanism, which is the direction.
- stub-recordings 1a–5a and capture-plan: **keep whole.** This is the one place the framework's instinct is exactly right: a pinned outside tool whose fakes lied silently (`whoami --json`), answered with real recorded answers and read-back delete proofs. It is also the template for breakthrough 1's philosophy: evidence from the real thing, checked at use, no declaration about it. Lighten only 4a's completeness edge in practice: new argv gets recorded when a fake first needs to answer it (unrecorded fails), which the text already implies; no change needed.
- Held reads-scope fork: **dissolve into the new chart.** Its question (what markdown/HTML reads declare) is answered by the sort: machine-parsed files get schema modules; prose and HTML reads are judgment territory with named sources in the consuming doc, no declaration grammar.

## Rejected

Keeping the pairing scan as a "net" under the import model "for safety": the net's inputs (declarations) are the thing being deleted; a net over imports is the typechecker, which already runs.

## Evidence

The dilutors pair itself is the pilot that proves the import model needs no new machinery: writer validates against `dilutors.schema.json` in its root today (process step 14), reader hand-writes a shape; moving the reader to import that schema and derive its type is a one-file change per side with zero declarations. Deploy's `ProjectDeployConfig` (one type, many importing skills, parse-at-read in each runner) is the working in-repo precedent at scale and has produced no shape-mismatch seed that I can find in issues/.

## Pitfalls

Sequencing: shared-contracts leaves are mid-flight (headers and deploy leaves just landed on this model in sibling charts). Removed by scoping the reopen to *unlanded* shared-contracts work: reads/step-check leaves not yet drafted stop; in-flight behavior tests at owning charts stay.

## Question I would ask

Does the operator want the pilot judged on the satellite chain (highest reader counts: persona 11 files, sitemap 12, per the reads-coverage Count) or on deploy (highest irreversibility)? The migration order is the whole risk profile of breakthrough 1.

# Q5 The new chart

## Position

Destination: **Work passes between orchestrator and skills as typed artifacts and judged outcomes — a dispatch is invocable in one step, a shared file's shape lives in one importable module its readers actually run, and the checks that remain are the ones that have caught a real defect lately.**

Material forks:
- **Admission** — what pretool guarantees (breakthrough 2's boundary: schema parse by receiver only, or a thin shared envelope check).
- **Contract home** — schema modules exported by writer skills vs a shared contracts library per artifact family; who may breaking-change one and how readers learn (typecheck is the messenger).
- **Verify lanes** — lane A membership, the selection rule for lane B (changed-path → owning skill suites), and the demotion clock (how long without a real catch before a check warns instead of blocks).
- **Context budget** — what a dispatch injects (today: ten pages, fixed) versus on-demand reads; measured in tokens per completed phase from session transcripts.
- **Judgment points** — which blueprint phase outcomes get a slot-B-style reading agent instead of shape gates, and what evidence it must cite.

Pitfalls over its lifetime: the new chart re-inventing the old one under friendlier names (a parser-import lint is still a declaration check if it grows exceptions); migration half-done leaving *both* declaration and import contracts live (worse than either — time-box dual-running per artifact family); lane B nightly failures becoming an unowned queue (name the owner: findings file as seeds with the same day's slot rotation as flaky triage); and the standing temptation to answer the first post-change escape by rebuilding the gate that would have caught that one case (the R1 loop restarting). The sunset rule is the only structural defense against the last one: a new blocking check is admitted with its defect citation and its first demotion date already written down.

## Rejected

A big-bang rewrite chart that swaps the handoff system wholesale: the current system carries production work daily, and every breakthrough above is adoptable artifact-family by artifact-family, skill by skill, which is also how each gets its before/after numbers.

## Evidence

The destination is measurable against artifacts that already exist: `issues/log.jsonl` fix-move ratios, `issues/merge-attempts.jsonl` attempt minutes and first-try merge rate, `akrogon flaky`, and session token counts. A chart that cannot state its before-numbers should not be believed about after-numbers; Q1's counts are the baseline.

## Pitfalls

Naming it "agent latitude" invites reading it as permissions. The chart is about where judgment lives and what machines check; the safety perimeter (secrets, irreversible ops, spend) is unchanged and should be said in the destination to keep every later fork from relitigating it.

## Question I would ask

What is the operator's evidence threshold for deleting a beloved check — a date, a false-positive count, or their own named list? The whole chart turns on who is allowed to say "this gate goes" and on what proof; if that stays implicit, the stock wins by default.
