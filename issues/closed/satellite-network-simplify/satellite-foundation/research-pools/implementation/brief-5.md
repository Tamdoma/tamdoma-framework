# Brief 5: fixture live swap plus runner pool step

## 1. Goal

Swap the hand-authored pools recording for the live research recording and run `build-pools.ts` as a real fixture step. Implements plan D9 plus C4 and C5. The live file is validated already; copy it byte for byte.

## 2. Numbered acceptance criteria

1. `.temp/pool-observations.live.json` (sha256 `47ee098cbbeedef66dff4cdd2535d05e3411fc5c67daa2501b50c6ce105665fe`) is copied byte for byte to `test/fixture-network/00-network/pool-observations.json`. Hash after copy matches.
2. The hand-authored `test/fixture-network/00-network/pools/` tree is deleted. No other fixture file is added, removed, or edited except criteria 1, 4, and 6.
3. `seedRun` copies the recorded observations but no pools tree. `poolPathsFor` is unchanged.
4. A new step `network-pool-build` (kind script, run real) runs immediately after `network-provider-discovery`: it reads the recorded `pool-observations.json` plus the control config, runs the `build-pools.ts` build (import its `buildFiles` or invoke `main`, whichever is the smaller honest diff), writes per-run `pools/` plus `citations.json` under the artifact `00-network`, and validates the outputs against the landed frozen schemas. Reads and writes follow the existing step-table style.
5. `bun run test:satellite-fixture-network` passes end to end with the live recording, including the registered `pools-test.ts` phase.
6. `test/fixture-network/README.md` step table gains the new step and the recorded-pools note now reads as live recording plus real build.
7. `SKILL.md` `produces` declares the pools outputs (`pool_observations_path`, `pools_dir` or the two keys matching existing key style, `citations_path`) with `output_path_pattern` values in the existing style, and `.claude/workflow/skill-dependencies.yaml` is regenerated with `bun run generate:deps`. The regen diff touches only this skill's entries; if it churns more, stop and return a mismatch with the diff.
8. Section 7 command passes.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (copy: `execProviderBuild`, step-table entries, `seedRun`, `poolPathsFor`)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (landed exports, `main`, `buildFiles` if exported)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`
- `.claude/skills/arch-discover-providers/SKILL.md` (`produces` frontmatter)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts` (must stay green after the swap)
- Leaf `plan.md` D9 plus C4 and C5 (registered checkout, read only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- Copy (no edits, no reformat): worktree `.temp/pool-observations.live.json` to `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json`. Verify with `sha256sum`.
- Delete: `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pools/`.
- Runner: new `execPoolBuild` plus step entry `{name: 'network-pool-build', kind: 'script', run: {mode: 'real'}}` after `network-provider-discovery`, with `reads` naming the recorded observations plus control config and `writes` naming `NET + '/00-network/pools/'` plus `NET + '/00-network/citations.json'`. `seedRun` keeps copying `00-network/` (now observations only); if it needs narrowing, narrow it.
- README: step table plus recording note.
- SKILL.md `produces` plus `bun run generate:deps` regen.

## 5. Do-not, reasons and exceptions

- Do not author, edit, reformat, or regenerate any observation. Reason: C5 requires the live bytes; any change voids the session evidence.
- Do not change `poolPathsFor`, cell or seed logic, or any recorded artifact. Reason: the swap changes inputs only; consumers stay fixed.
- Do not add golden outputs or a hash manifest over recorded files. Reason: locked fixture-network exclusion.
- Do not write under `issues/` in the worktree. Reason: lifecycle gates reject it.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: copy live bytes exactly, wire the real step, scope changes come back as a mismatch unless B revises this brief.

## 6. Ordered steps

1. Copy the live file, verify the sha256 matches criterion 1, delete the pools tree. (Criteria 1, 2)
2. Narrow `seedRun` if needed and add `execPoolBuild` plus the step entry. Keep `poolPathsFor` untouched. (Criteria 3, 4)
3. Run `bun run test:satellite-fixture-network` end to end green. (Criterion 5)
4. Update the README step table plus recording note. (Criterion 6)
5. Add `produces` keys, run `bun run generate:deps`, inspect the diff is skill-local. (Criterion 7)
6. Rerun the fixture command after the docs edits if any code moved, run section 7 command. (Criteria 5, 8)

Advisory size: 5 files, under 24 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run from the worktree root `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/research-pools`:

```bash
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
```

The fixture run in section 6 is the unit's targeted end-to-end check alongside this command.

## 8. Done-when, evidence and report

Done when criteria 1 to 8 hold with pasted copy hash plus fixture run summary plus regen diff stat plus the section 7 result. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
