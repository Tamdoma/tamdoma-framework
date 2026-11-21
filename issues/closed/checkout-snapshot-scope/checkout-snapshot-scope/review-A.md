# Review A: checkout-snapshot-scope

Base `a8273211f12d53f47994605bdde7d6e57bdc582b`, reviewed head `f012582730e91ad89310d02851503b84a84581f7`. One commit, 3 files, +15/−54.

## Verification evidence

- Diff inspected whole (`git diff a8273211f1..HEAD`): matches plan D1–D3 exactly — all snapshot helpers and call sites gone; `watch` optional with `expectNoNew` gated on caller-passed watch; `drainPending` unconditional; `worktreeDirty`, `PairOptions.statusBefore`, `EntryWatch`, `expectNoNew`, `dirWatch` kept per locked design.
- `repoRoot` kept in driver file (effort-guard `cwd`), deleted in recorder file (no remaining caller) — answers the design's open question as planned.
- Cited run-check logs all present in `implementation/` and readable: base reds name planted paths (`c1-base-v2` all 6 fail on `??`/`!!` lines; `c2-capture-base` fails on `!! .spec/ !! .temp/`), head runs green (6/6, 3/3, 3/3, 6/6, 14/14), `check-cheap`/`check-setup` from `akrogon verify` green on this head.
- `Test-Change:` trailers: 3, one per changed test file, single-line each, citing brief criteria 1 and 2 as the removal source — valid under the trailer rule; the deleted assertions were the exact false check the brief names.
- Grep over `.claude/` code: no live reference to `expectNoNewEntries`, `gitWatch`, or the deleted `gitStatus` helpers (hits are `gitStatusPorcelain` and fixture transcript strings).
- No `AREA.md` or doc touched; no doc describes the per-case snapshot, so no documented behavior changed. No env, grants or paid launches; the leaf's `check-*.log` count matches the report's runs. Typecheck was run by A pre-commit and `akrogon verify` covers it on a fresh checkout.

## Criteria check

- Criterion 1: base RED naming planted paths / head GREEN under the same writer — shown in kept logs. Writer command quoted in report. Met.
- Criterion 2: base RED naming `!!` planted ignored paths / head GREEN. Met; `.env.*.local` substitution by ignored root dirs is justified (env-file writes are seat-refused) and the criterion names the example only illustratively.
- Criterion 3: quiet-tree runs of all three files green; report lists removed vs kept checks per file. Met.
- Criterion 4: `run-with-checkout-guard.test.ts` 14/14 at head, guard script untouched (diff confirms). Met.
- Locked residual (`worktreeDirty` without `--ignored`) kept untouched, recorded in report's limitations.

## Findings

No Fixes.

### Nits

- N1 — `recorder-proof-isolation.test.ts`'s name and a header line in `driver-failure-mode.test.ts` still speak of isolation "from the live checkout"; that property is now proved only at suite level by the guard, not per case. Deferred: renaming the file or rewording is outside the locked scope (only the snapshot assertions and stale claims about the removed check were listed), and the remaining per-case assertions do prove isolation from sibling repos, consumers and TMPDIR. Promotes to a Fix if a doc or plan later cites these files as proving live-checkout isolation per case.

## Verdict

`nits`
