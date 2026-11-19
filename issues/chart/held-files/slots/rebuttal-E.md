# Rebuttal E: held-files

Disagreements only. Re-checked at HEAD `513133c1e0e9`, 2026-11-18.

## Wrong or overstated in the merged map

- W1 "After #680 a clean completion freezes and commits" over-attributes. `e3d37254c` only excuses accepted-current `LOG_RESIDUE` (`git show e3d37254c`: one file, `skill-completion.ts`, residue branch only). Clean completions already froze before it via `commitVerifiedStepOutputs` (`.claude/hooks/posttool/skill-completion.ts:489,847-849`). Change to: since #680, residue-blocked completions also reach the freeze; whether the doctor-lanna record was one is unproven.
- W2 "The unpushable file now lands in HEAD" is host-dependent, not settled. The merged cite `git-ops.ts:138` is the wrong line (that is the `gitWithTimeout` call); the 2 s stage timeout is passed at `.claude/hooks/infrastructure/step-commit.ts:544` from `GIT_TIMEOUT_MS = 2_000` (`.claude/hooks/infrastructure/step-baseline.ts:18`). The 1.4 to 1.5 s measurements used sparse files on this host; a real 165 MB project on a consumer machine can time out instead, giving git-failure holds. Either outcome is bad, but the recovery differs (history rewrite vs delete), so the merged map should not pick one as fact.
- W3 "About 12 large crawls exhaust the 1.91 GiB gate" misreads the constant. `MIN_REMOTE_FREE_KB = 2_000_000` (`integrations/seo-spider/shared.ts:133`) is a minimum-free floor, not disk capacity. Twelve crawls add about 2 GB; whether that crosses the floor depends on current VPS free space, which nobody read. Keep outside intake, mark unproven.
- W4 "Gitignore inside the managed block" (C) names an owner I cannot find: no `managed block` text and no consumer-`.gitignore` writer exists under `.claude/` or `.claude/workflow/scripts/` (grep, no matches). Until a writer is named, this option is new machinery that writes a consumer project file, which the Taken rejects (signposts 5a over 5c).

## Locks

- K1 Drop `--save-crawl` (B,C) and move-aside-on-VPS (D) both change the Screaming Frog command or the remote script. Per the door's new fact (`.env` read denied) neither can be proven at charting; each needs a live-crawl operator grant and a Needs row, against Needs N9 ("none foreseen"). Not lock-breaking with a grant, but neither leaf can be handed off ready today. Local strip after download changes neither and is provable with the fake runtime now.
- K2 Every F2 option except full-list-under-budget amends the binding "Readers print the live list" (`issues/closed/hold-report/held-file-list/design.md:25`). That is allowed only because #699 is the seed showing the per-path form wrong; the chart must record the supersession explicitly. No option touches design.md:24 (ignored stays listed) or design.md:16 (unproven never committed).
- K3 A freeze-at-close leaf stays inside design.md:16 only if it freezes passed records only, using the same baseline proof as completion-time freeze. Freezing blocked records would break it. Merged-map support for the class is real: one unfrozen record's root removes proven sibling candidates at `.claude/hooks/infrastructure/step-commit.ts:513` (`remaining` excludes anything under unproven roots).
- K4 B's pull-owned size refusal still fails signpost 3a as offered: it refuses after the crawl and download already ran, and names no recovery the user can run other than deleting the file the strip already deletes.

## The five differences

1. F1 strip vs drop flag vs move on VPS: strip locally after download, both paths, before the manifest. One reason: it is the only option provable today without a VPS grant (K1), and the fake-runtime pull already reproduces the defect.
2. Gitignore managed-block line: no. No writer exists to own it (W4), and an ignored existing file stays held anyway (design.md:24).
3. F2 shape: always grouped by step, skill and reason, with the exact path when a group holds one path (adopt C's single-path rule). Against byte-budget (B): two output forms and an arbitrary threshold to test forever. Against a hard group cap: a cap that drops groups recreates silent loss; allow a cap only with a closing "+N more groups, M paths" line, which the merged C option does not state.
4. advance-phase stdout: summarize it too (with C). Its stdout returns as Bash tool output into the same agent context, so leaving it full (B) keeps one flood path open.
5. Third leaf: keep it, but adopt D's gate (a reproducing fixture first) and the passed-only guard (K3). Recording it only leaves the sibling-voiding at `step-commit.ts:513` live for every step, not just the crawl.
