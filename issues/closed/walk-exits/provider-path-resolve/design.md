# Design: provider-path-resolve

## Binding decisions, verbatim

Copied from the chart `issues/chart/walk-exits/`. A's picks and corrections are A's under the operator's Full autopilot words (2026-12-03), never operator words.

### Signposts (forks/signposts.md, Taken, with the picked options verbatim)

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words. 1a 2a 3a 4a 5a 6a 7a.

- 4a (recommended) Judge from current durable state, so the stuck state cannot form: a later dispatch that covers the same units supersedes the old deferral, a stopped worker is not judged from its frozen stop snapshot, an unreadable path fails as a path error. Hand-editing state files is never the exit, and no new override command is added. Steers: #1003, #1005, #1010.
- 3a (recommended) Keep one implementation where the job and the input shape are the same, and make both callers use it. Keep them apart only where the input shape truly differs (satellite copy-evidence.json vs website markdown). Steers: #1002, #1005, #1007 and every leaf that touches a shared library.
- 2a (recommended) Truth and the client printed inside its ranked list are hard rules. Variety yields: a smaller identity pool, or a repeated window, is accepted. A withdrawn dilutor with no replacement drops out through the existing repair lane and the page ships with one link fewer. Steers: #1003, #1006, #1008.
- 1a (recommended) Fix the earliest producer so it stops emitting what the page may not say. Add a downstream check only as a deterministic floor over evidence verify already records (#1007). Never add a new model veto layer or a growing list of prompt clauses. Steers: #1004, #1006, #1007, #1008, #1009.

### Exits fork (forks/exits.md, Taken)


A's picks under Full autopilot, 2026-12-03. Not operator words. The round was written in the door terminal and answered by A.

Q3 · 3a plus one escape rule. Both scripts resolve every path argument once at parse through `resolveRepoPathField`. A relative path whose resolution leaves the repo root is refused as a path error (exit 1, naming the argument), never resolved above the repo. `runCheck` reads and validates `--network-config` before the observations verdict. A missing `--output-dir` is not an error (fresh network). The docs run from the repo root, and "Run from the skill directory" goes from SKILL.md, the finalize subroutines and the kit. Scripts in arch-discover-providers taking the same flags resolve the same way. Reason: signposts 4a and 3a. The `..` case is the report's own failure. Rejected: refusing a regular file as `--output-dir` (no report, standing dissent C), requiring the output parent to exist (breaks fresh networks).

Correction 2026-12-03 (A, after the final-shape check, slots/exits-final-check-B.md and exits-final-check-C.md). It replaces the parts of the picks above that it names.

- Q3 narrows the escape rule. A relative input path with a leading `..` segment is refused. The rule tests the input, not the resolved location, so `.spec/...` paths that `resolveRepoPathField` maps to the spec base keep working (B, X4). The refusal and an unreadable config both end exit 1 with a `HALT` line naming the argument, never the parse-error exit 2 (C, check 5).



Exclusions: deferrals (leaf deferral-unit-supersede) and withdrawn dilutors (leaf withdrawn-dilutor-drop). C's refusal of a regular file as `--output-dir` is recorded in the chart, not taken.

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md.

Interpretation: criterion 1 is the bug fix and shows its test red on the base. Each criterion runs the scripts as a child process in the existing `arch-discover-providers` test style. Criterion 3's repo-relative runs use a fixture network under the repo's `.temp/` or a spec root set through the existing test spec-root variable, because `repoRoot()` honors `CLAUDE_PROJECT_DIR` (`repo-paths/index.ts:75-83`). All other criteria use absolute temp paths. (A,B) No new machinery. `build-providers.test.ts:311` ("exits 3 when provider-observations.json is absent") stays true (criterion 2).

## Leaf architecture

Owned surfaces: `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (`parseArgs`, `runCheck`), `build-pools.ts`, `dilutor-fit.ts` and `topic-facts.ts` (`parseArgs`), across all their path flags (`--network-config`, `--output-dir`, `--observations`, `--operator-ranking`, `--ownership`, `--about-titles`, `--out`, `--judgments`, `--recording`). Also the skill's `SKILL.md`, every `subroutines/**/*.md` (including `finalize/{build-providers-file,build-pools-file,dilutor-fit,topic-facts}.md` and `discovery/{about-titles,topic-ownership,search-pools-citations}.md`), its kit docs, and the skill's tests. (A,C)

Interfaces: `resolveRepoPathField` from `.claude/skills/_shared/libraries/repo-paths/index.ts`, unchanged. The leading-`..` refusal tests the input string in the provider scripts, not the resolved location, because `.spec/...` maps to the spec base, which in tests is outside the repo.

Changed state and its consumers:
- Paths are resolved before `defaultRankingPath` joins `--output-dir` (`build-providers.ts:595-597`) and before `exclusionListPath` reads the config's folder.
- Open for the plan: parse errors today exit 2 with no `HALT` line (`build-providers.ts:698-704`, `build-pools.ts:1530-1536`). The refusal must reach the `HaltError` path and exit 1.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` (`:1431-1447`, `:2428-2431`) spawns `build-providers.ts` and `build-pools.ts` from another working directory with absolute paths. Absolute paths pass through unchanged, so it is unaffected. (A,B)
- SKILL.md step 2's routing of exit 3 to research is unchanged. It is truthful after criterion 1.

Exclusions: `resolveRepoPathField` itself and its other callers are not changed.
