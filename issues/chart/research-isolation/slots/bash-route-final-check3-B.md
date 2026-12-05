# Final-shape check: bash-route round 3, slot B

2026-12-03, main 7277b65be1. Defects only. No defect in: the Monitor proof line, the cwd comparison, item 4 (`SkillDispatch.log_path` exists in `hook-state-core.ts`), item 7, and the three named pass-through tests (all three exist in `test/provider-paths-cwd.test.ts`).

## Defects

- D1. Item 3, the `site_id` rule is placed where it is hard to build and hard to test. `build-pools.ts` `scratchGate` uses `site_id` twice: the read source `join(dirname(outputDir), site.site_id, file)` and the copy target `join(scratch, site.site_id, file)`, where `scratch` is `mkdtempSync(join(tmpdir(), 'pool-parity-'))`.
  - The target is always outside `repoRoot()`. "Every path read out of an input file goes through `resolveRepoPathArg`" refuses it on every legitimate run if applied to both joins. Only the source may go through it.
  - `scratchGate` runs after the candidate pools are built. The done-criterion `build-pools.ts --network-config <config with site_id ../../<sibling>>` reaches the refusal only with a fixture that passes every earlier check.
  - Fix: refuse a `site_id` that is not one path segment where the config is parsed. That covers both joins, needs no realpath, and the test fails at parse with any fixture. I did not check whether a schema already constrains `site_id` in the network config.
- D2. Done-criteria, missing a tab case. Measured on this host: `printf 'echo navigate t\tfile:///abs https://ok' | bash` prints `navigate t file:///abs https://ok`. A hook that splits words on spaces only sees `t<TAB>file:///abs` as one `<text>` word and `https://ok` in the `<url>` slot, and passes it. The shell runs `navigate t file:///abs https://ok`. "POSIX quoting" implies tab is a separator, but no test holds the implementation to it. Fix: add `blepsis navigate t<TAB>file:///<abs> https://ok` to the refused Bash cases.

## Not checked

- How each of the seven `tmpdir` test files passes its paths. The shape leaves this to the plan.
- Which blepsis ops the plan declares for the panel read.
