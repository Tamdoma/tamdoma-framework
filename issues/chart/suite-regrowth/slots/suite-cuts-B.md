# Fork notes: suite-cuts, slot B

Blind notes, 2026-11-21. Evidence tiers: OP operator, PR practitioner, BT better-than-training (repo code or a command I ran today), MK model-knowledge only. Paths are under `/home/ivan/Work/infra/tamdoma/framework` unless marked.

## Q1 Where the walk fix goes

**Pick: (a) the updater.** One git process replaces 8,519 full-tree listings. It also fixes real consumers, who pay the same walk today. Cost: one leaf, about 50 lines of shipped code in `run-factory-update.ts`.

Rejected:
- (b) fixture only. Real consumers keep a walk that grows with every release. The next fixture that passes an old commit as genesis repeats the problem. It also changes what the fixture proves (its criterion names an installed tree without wrangler at that real commit).
- (c) both. After (a) the fixture's walk costs about 0.2 s, so the fixture edit buys nothing and adds a test change to review.

Evidence:
- E1 BT. Real consumers walk release commits only. `scripts/release-build.ts` builds each release with parents `[previous release, main ref]` in that order, and `readShippedTuples` follows the first `parent` line. `git rev-list --count --first-parent b8026b2b..origin/release` = 1,033 today (788 on 11-12, 986 at start of 11-21).
- E2 BT. The walk runs on ordinary updates. `runUpdateWithGenesis` calls it whenever `wanted` is non-empty, and `retiredCandidates` holds every HEAD path that is not owned and not under `.spec`, `issues` or the shared set (`isProtected`). A consumer's own site files qualify.
- E3 BT, derived. At 56 ms per commit (my solo run: 475 s over 8,519 commits) a real update walks for about 58 s today and gains 1 to 3 s per day. Not measured on a real consumer (low confidence on the absolute number).
- E4 BT. The fixture walks development history. `test/release-publisher.ts` uses `previousRef: refs/heads/release`. The fixture's shared clone has no such branch, so the release commit's only parent is main's head, and `project-wrangler.fixtures.ts:33` passes the 2026-09-19 commit as genesis. Sampled live: the updater's only children were `git ls-tree -r -z <sha>`.
- E5 BT, probe. `git log --first-parent --no-renames --raw --no-abbrev -z --format=%H 5234db46..HEAD` took 223 ms for the same 8,519 commits. The release chain (two-parent commits) took 81 ms and printed 8 MB of changes. git 2.56.1.
- E6 BT. The fix ships by the release-runner path. `runReleaseRunner` copies every release file under `.claude/skills/admin-factory-update/scripts/` to a temp dir and runs it when the text differs from the installed copy and contains `TAMDOMA_FACTORY_UPDATE_RELEASE_RUNNER`. That guard landed `e8364ffcdd` 2026-10-09. An older installed updater runs its own slow walk once, then holds the new code. The change is speed only, so the old path stays correct.
- E7 OP 2026-10-18: "Always better to remove redundancies and complicated code first".

Pitfalls:
- P1 The new read returns a different tuple set (a path added then removed mid-history, mode-only changes). Removed by the existing 60 fixture files, which the leaf must keep green unchanged: `markerless-adopted-then-retired`, `markerless-execbit`, `markerless-crlf`, `transition-five`.
- P2 Two-parent release commits print no changes unless the diff is taken against the first parent. Removed by a done-criterion: a fixture with two or more published releases still passes (`root-markerless.fixtures.ts` and `wrangler-removed.fixtures.ts` each publish two, so their second release has two parents).
- P3 Consumer git older than this host's may treat `--first-parent` diffs differently (MK, no doc read; searched nothing). Removed by a part of the option: state the merge diff mode explicitly, or list commits with `rev-list` and read trees with one `cat-file --batch` process.
- P4 The temp-dir runner holds only `scripts/` files. Removed by a part of the option: no import from outside that folder (today: node builtins and `./root-files` only).
- P5 The error "Release history ended at X before reaching genesis" is asserted by fixtures. Removed by the same fixtures staying unchanged.
- P6 The fixture's `SPAWN_TIMEOUT_MS = 600000` hides the next slowdown. Removed by a done-criterion: the override is deleted and the harness default of 120000 applies (see Q5).

Unasked: should the leaf also record a real consumer's update time before and after? It is the only user-facing effect.

## Q2 What a test may change

**Pick: (a).** Spread alone cannot reach the target, so some test content must change, and it needs a written rule. Cost: every changed test needs a reviewer to judge "same behavior proven".

Rejected: (b) spread only. Core work is 3,929 lane-seconds across 17 lanes, so perfect packing gives 231 s, and single files of 130 to 490 s cannot be packed at all.

Evidence:
- E1 BT. Green log 11-21 05:24Z: 46 tests of 10 s or more sum to 1,744 s of 3,746 s.
- E2 BT. The rule separates real cases. `local-dev-deadline.test.ts:91` waits on a config that sleeps `CONFIG_WAIT_MS = 31_000` to cross Astro's real 30 s cap (111 s in core), so it stays real. Line 121 already injects `deadlineMs = 5_000`, then sleeps until 46 s after start to show no late child (52 s). That second sleep is the kind to judge.
- E3 BT. `deploy-core.test.ts` runs with `--timeout=30000` and carries 44 per-test `300000` overrides. One of them is the 128 s test at line 8674.
- E4 OP. INTAKE Scope: every check still running.

Pitfalls:
- P1 A shortened bound still passes when the logic is broken. Removed by a done-criterion: each changed test is shown red once against the fault it guards, using the repo's existing reproduce-then-fix commit pattern.
- P2 "Proves the setup or not" becomes a judgment call per test. Removed by a part of the option: each changed test gets a `Test-Change:` line naming the behavior kept (convention seen in `55d7bcd955`).
- P3 Shared setup couples tests, and one failure cascades. Removed by a part of the option: share only read-only artifacts (built site, installed tree), never a live browser or server.
- P4 Proving a negative (no late child) needs some wait. Removed by a part of the option: prove the process is gone by pid, then the wait is not needed.

Unasked: who owns the five `hooks:selftest` tests of 82 to 145 s? They are top flaky names ("satellite record keeps the prior fixture", 8 red runs on 11-20 and 11-21) and no Q6 group lists them.

## Q3 How the remainder is spread

**Pick: (a).** Cost: one `package.json` leaf plus one rebalance, and a small rise in overlap.

Rejected:
- (b) pool. The lists did not drift from many small additions. One script went from 67 to 533 s, and a pool cannot split one script. It adds a runner and forces `verify-aliases.test.ts` to learn a new shape.
- (c) list edits only. `test:satellite-network` (330, 39 files serial) and `test:audit-satellite-network` (380, two halves) are single core members. List edits cannot touch them.

Evidence:
- E1 BT. Medians over the 8 surviving merge logs: rest-b 748, rest-a 473, rest-c 443, rest-d 395, audit-satellite-network 380, satellite-network 330, cf-workers-deploy 290.
- E2 BT. `--parallel` is already in use and accepted by the guard: `hooks:selftest --parallel=8`, `test:render-satellite --parallel=4`, `verify-aliases.test.ts` "isolation is judged per bun test invocation".
- E3 BT. `satellite-network` time is concentrated: `chain-capture-private-browser.test.ts` 133 of 328. Parallel width above 3 buys little.
- E4 OP 2026-10-19 and 2026-10-20 (Carries): a move stays only if green and shorter. Hand lists, pool only on drift.
- E5 BT. PC headroom exists: cpu pressure 2.9% of attempt time on 11-21, 32 threads.

Pitfalls:
- P1 Browser tests collide under `--parallel` (ports, profile dirs, dangling children noted in full-suite-load-flakes). Removed by a probe before handoff: one solo run of `test:satellite-network` with `--parallel=3` on this host, pass or fail recorded.
- P2 The split halves of `test:audit-satellite-network` may share scratch. Removed by a leaf done-criterion: both members green in the same merge run.
- P3 Rebalancing before the cuts land balances numbers that are about to change. Removed by Q6 ordering (rebalance last).
- P4 Higher overlap raises timing flakes. Removed by the 10-19 rule, as a done-criterion.
- P5 The rebalance needs post-cut logs, and leaf logs are deleted on close. Removed by a done-criterion on each cut leaf: record its `Done in` lines in the leaf's markdown notes.

Unasked: what width limit keeps "the PC inside its limits" when 17 lanes each may fan out? A single stated cap (for example total test workers) would settle it.

## Q4 Wiring check to cheap

**Pick: (a) yes.** A failure then costs about 25 s and usually shows before merge. Cost: two script lines.

Rejected: (b) no. It keeps a 13 min penalty for a 0.5 s check.

Evidence:
- E1 BT. `issues/verify-runs.jsonl` 11-17 to 11-21: "verify-aliases > framework:verify closure preserves..." failed 11 merge runs across 11 leaves.
- E2 BT. Leaf scope runs cheap only (421 leaf runs since 11-17, all `cheap`). `run-verify-stages.ts` skips core when cheap fails.
- E3 BT. The pattern exists: `hooks:selftest` already passes `--path-ignore-patterns=.../backlink-audit-spine.test.ts` and cheap runs `test:backlink-audit-spine`. `verify-aliases.test.ts:627` asserts it, and line 751 shows the parser accepts repeated ignore flags.
- E4 BT. `input-manifest-vocabulary` is a second candidate: 6 red merge runs in the window, its cases run in under 1 ms each.

Pitfalls:
- P1 The check is a no-op without a base: `const akrogonBase = process.env.AKROGON_BASE ?? 'HEAD'` and the comment at line 486. I did not confirm that akrogon sets `AKROGON_BASE` for leaf-scope runs. Removed by a probe before handoff: read the env of one leaf-scope verify run.
- P2 Moving it without the exclude runs it twice and trips its own "reached twice" test. Removed by that test, which already exists.
- P3 A conflict that appears only after rebase still fails at merge. It then fails in cheap, which is the intended result.

Unasked: none.

## Q5 Who guards the next regrowth

**Pick: (c) nothing new in framework; the sensor goes to merge-lanes.** In the cut leaves, delete the timeout overrides that were raised to fit the slow path. Cost: none in framework beyond those deletions.

Rejected:
- (a) and (b) timeouts at three times measured. The bound existed and the causing leaf raised it in its own diff: harness default `SPAWN_TIMEOUT_MS = 120000` (`fixture-harness.ts:43`), `project-wrangler.fixtures.ts` shipped with 600000 in its first commit `9646c4ba88`. `deploy-core.test.ts` has 44 per-test `300000` overrides under a 30 s script flag. A bound the author can edit does not guard against the author. Sizing new bounds also adds a load-flake source (10-27 green runs took 21 min, four times normal).
- (d) a budget check over the run log. It is new machinery, and a wall-clock assertion inside the suite fails under outside load.

Evidence:
- E1 BT. The above code lines, read today.
- E2 BT. akrogon's alarm fired at the right leaf on 11-12 (`slow.first` = project-wrangler, notice `shown`) and closed `recovered` at 8.7 min. The sensor worked. The response and the close rule failed.
- E3 BT. `Done in` lines per script already print in every log. Framework needs to emit nothing new.
- E4 Carries: the per-script sensor was already recorded for akrogon on 2026-10-28.

Pitfalls:
- P1 Until merge-lanes lands, nothing guards. Removed by a named operator step: merge-lanes takes the carried finding as a need with a done-criterion (a run whose script time jumps is flagged at that leaf, and an episode does not close while the run stays above the old normal).
- P2 Deleting an override exposes a test that truly needs longer. Removed by the leaf's own merge run.
- P3 The walk fix could regress silently. Removed by Q1 P6 (default 120 s spawn bound back in force).

Unasked: should akrogon store per-script seconds in the ledger? Logs vanish on close, which is why 11-02 to 11-20 could not be attributed.

## Q6 Leaves and proof

**Pick: (a), with two changes.** Factory-update goes first and alone. Split "emdash-kit and cf-workers-deploy waits" into two leaves. Cost: one more leaf in the line.

Rejected:
- (b) one leaf. One red test blocks every saving, and the diff spans five areas.
- (c) fixed second targets. Lane times move about 40% with outside load, and the shapes audit refuses guessed caps.

Reasons for the changes:
- Factory-update first: it cuts about 4.5 min from every later merge round, including the other cut leaves' own rounds.
- Two leaves for the waits: different code areas, and the 128 s deploy test is unrelated to the Astro start tests. A shared leaf fails as one.

Evidence:
- E1 BT. Before-baseline, in-core `Done in`, 8 surviving merge logs on this host, 2026-11-21 (min, median, max): factory-update 516, 533, 653. emdash-kit 293, 314, 371. emdash-routes 85, 91, 113. cf-workers-deploy 277, 290, 308. audit-satellite-network 368, 380, 426. satellite-network 325, 330, 376. sb-hero-first-paint 123, 130, 210. core 734, 748, 865.
- E2 BT. Solo equals in-core for factory-update (553 against 533), so its implementer can measure alone. Browser scripts differ in core, so their proof needs merge-log numbers.
- E3 OP signposts 3a: each leaf tested alone.

Pitfalls:
- P1 The before-baseline disappears as leaves close (logs are gitignored). Removed by a probe before handoff: the door copies E1's table into the fork today.
- P2 An after-number seen only in the leaf's own merge run has no one to act on it. Removed by a done-criterion split: the implementer proves the structural removal and a solo before and after; the merge run's `Done in` is recorded, not gated.
- P3 The rebalance leaf proving "merge verify below today's median" by running a full suite in its worktree would put two suites on the PC while the line runs. Removed by a part of the option: its proof is arithmetic over recorded post-cut `Done in` lines (each list's sum), and its own merge run is the confirmation.
- P4 Leaves that edit `package.json` script lines collide (audit split, `--parallel`, wiring check, rebalance). Removed by ordering: wiring check and the spread leaf are blocked-by one another or merged into one; rebalance last.
- P5 rest-c (443) and rest-d (395) have no cut leaf except hero-first-paint. If their slow members stay, the rebalance needs six or seven lists. Removed by the rebalance leaf's arithmetic, which will show the list count needed.

Unasked:
- U1 About 54 s of each run sit outside the two stages (827 total against 22 + 751). Nobody owns it.
- U2 The two-suite probe (N2) should run after the rebalance leaf, not after the first cut, or it measures a shape that is about to change.
