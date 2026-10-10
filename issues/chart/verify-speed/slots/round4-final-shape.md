# Proposed final shape · verify-speed · round 4 answers

Operator 2026-10-08, verbatim: "1b | 2a | 3 - fix it now immediately | 4a"

## S1 · Hot-suite leaf (framework), from 1b
- Blocked-by the lanes leaf: it changes lane contents and compares against the lanes leaf's recorded run.
- variant-review: self-test cases run as bounded concurrent async child processes (fixed cap 4), each with its own plan/output dir and env, every result awaited, every failure listed, non-zero exit kept; expected-failure and missing-browser cases keep their meaning (B).
- render-satellite: `bun test --parallel=<N>` with an explicit N (implies `--isolate`).
- "rest" lane: split into two lanes by measured halves only if the recorded run after the two changes above shows rest as the longest lane; the alias union assertion still holds (C).
- Done: one recorded full run in the 2a format, lane by lane against the lanes leaf's run; a suite that fails only beside another is fixed in that suite.

## S2 · Merge-check repeat (akrogon leaf + one operator config step), from 3
- akrogon: new optional repo key `merge_covers: [<checks names>]`. At merge, B runs every `checks` command not named in `merge_covers`, then every `merge_checks` command. `akrogon config` refuses a name not in `checks` and refuses `merge_covers` when `merge_checks` is empty. Default empty: every other repo unchanged (only framework defines merge_checks today; blepsis `{}`).
- Coverage is declared, never inferred from command strings (B; C accepted). Applies to stack, solo, red and `rerun` paths in `merge-issue/SKILL.md:41,51,47`; `check-issue` and implement passes still run every `checks`.
- Framework step (operator on main, per gate-composition carries): `merge_covers: [parity, contracts, test, test_changed, selftest]` in `issues/config.yaml`, after the akrogon leaf lands. Each is run by `framework:verify:fast` (`package.json:154`).
- Saves about 106 s per merge run.

Rejected: "merge_checks replaces checks whenever defined" (C's first form): changes the meaning for every future repo silently.
