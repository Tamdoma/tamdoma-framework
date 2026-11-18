# Systems notes, slot A

Written before reading any other seat's systems notes.

## Stocks (measured 2026-11-17 at framework main ec13eefd10)

- S1 gate and checker scripts: 165 files named verify-*, check-* or *-gate* under .claude outside tests (`find .claude ... | wc -l`).
- S2 test files: 791 `*.test.ts` under .claude. package.json holds 218 scripts, 194 of them verify or test scripts.
- S3 lessons: 193 non-empty lines in learnings/LESSONS.md, 209 history files.
- S4 delivered leaves: 921 under issues/closed (236 created in September, 506 in October, 179 so far in November). 317 chart folders.
- S5 consumers on older releases: 16 of 44 seeds say they read an installed consumer copy at an older release, not framework head.
- S6 hand-kept copies of one contract: at least 14 seeds name a gate, doc or template that restates a contract owned elsewhere (#636 #637 #638 #639 #642 #646 #653 #655 #660 #662 #663 #664 #666 #667, plus #683 restating the orphan rule on the audit side).

## Flows

- F1 inflow of checks: a consumer run or a lesson files a seed, the leaf that fixes it usually adds a check or a test. Rate: about 12 leaves a day in October.
- F2 outflow of checks: almost none. No seed or chart in this pull removes a gate. #650 (already handed off) is the only intake asking for removal.
- F3 lessons to seeds: 12 of the 44 seeds were mined from LESSONS.md lines (#650 #663 #664 #665 #666 #667 #668 #669 #670 #671 #672 #673). Each asks for one more check that "notices".
- F4 release flow: every leaf ships to consumers on the next update, but `framework:update` carries files, not migrated state (#677 #684).

## Reinforcing loops

- R1 check accretion. Defect found, then a check added that restates the contract, then the contract changes, then the copy drifts, then the check fails correct work (15 seeds say fails, refuses, halts or crashes) or passes broken work (11 seeds say passes, exits 0, silently or reports 0), then a new seed. Symptoms: #642 #646 #647 #651 #654 #655 #657 #660 #662 #683.
- R2 lesson to rule. A leaf records a lesson, the lesson is mined into a seed, the seed asks for a check, the check becomes the next drift surface (R1). Symptoms: the 12 lesson-mined seeds. #650 named this loop before.
- R3 verification cost. More tests make `framework:verify` heavier and run 17 heavy scripts in parallel, so it fails by memory on a 22 GB machine (#633), so reruns and flakes rise (`akrogon flaky` lists 35 `log gone` verify entries), so merges slow.
- R4 fresh-install assumption. Each new contract adds a precondition (build-origin, promotion record, nav spec, component library inputs). Installs made before it lack it, so gates and phases fail on old or hand-built sites (#646 #661 #676 #677 #680 #684), so seeds.

## Balancing loops and where they fail

- B1 merge_checks (`framework:verify`) corrects regressions in framework tests, but it measures the framework's own fixtures, not consumer reality. A copy that drifted in both the gate and its fixture passes.
- B2 consumer runs are the real correction, but they arrive days late, through a seed, and the fix goes back through R1.
- B3 lessons were meant to stop repeats. They stop repeats by adding rules, so they feed R1 instead of removing causes.
- B4 test that a test ran: missing. #669 `bun test` without `./` runs zero tests green, #671 exit hooks that never run, #665 tests outside typecheck. A proof can pass with no test executed.

## Root mechanisms

- M1 a contract has more than one source. Gates, docs and templates restate it instead of importing or deriving it. Explains #636 #637 #638 #639 #642 #653 #655 #660 #663 #664 #666 #667 #683 (13).
- M2 a gate judges from the wrong evidence or at the wrong time: source patterns instead of the built output, before the pages exist, or by guessing a file's kind. Explains #646 #647 #651 #652 #654 #657 #662 #682 (8).
- M3 framework writers and phases assume a fresh install from the current blueprint: they overwrite whole files and require artifacts older installs never had. Explains #661 #675 #676 #677 #678 #680 #681 #684 (8).
- M4 proofs that cannot fail: tests that run nothing or skip cleanup. Explains #665 #669 #670 #671 #672 #633 (6).
- Unrelated point defects with no shared cause: #631 #632 #634 #648 #649 #668 #673 #679.

## Cuts and simplifications

- C1 one source per contract. Each gate imports the contract module the producer uses (role list, URL policy, nav link graph, env index), docs derive or link instead of listing. The copy is deleted, not checked. What already catches drift after the cut: the import itself, a type error at typecheck. Risk: a gate that imports producer code can share the producer's bug. That is acceptable where the contract is data, not logic.
- C2 gates read the built site. Where a gate pattern-matches source (#647 checks, #654 frontmatter regex, #657), move it to dist output or delete it when the build or a browser proof already shows the property. What breaks: earlier failure feedback; the build gate still runs before deploy.
- C3 writers own only their region. `_redirects`, `_headers`, `.env.example` writers merge into a marked block and keep foreign lines. A gate that needs an artifact older installs lack names the update or recovery command instead of failing forever or passing.
- C4 one test entry that fails when zero tests ran. Remove the ways a proof can run nothing (`bun test` path filter, exit hooks) through one wrapper the verify scripts call, instead of a lint per pattern.
- C5 stop converting lessons into checks by default. A lesson becomes a check only when it names a fixed machine contract. That rule belongs to the akrogon lesson flow and #650's leaves, so here it is recorded only.

## Effect on this session

- Keep charts by destination outcome, but name the root mechanism each chart removes. A leaf fixes the mechanism with the seeds as its proof cases, never one patch per seed.
- Signposts question this raises: when a gate restates a contract, delete the copy and import the source (C1), or keep the copy and add a drift check? My pick: delete the copy.
- A second one: fixes may remove gates, checks and tests. A leaf that removes a check must name what still catches that failure. My pick: yes, removal is a normal outcome.
