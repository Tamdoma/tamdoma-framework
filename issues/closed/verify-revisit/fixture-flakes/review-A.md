# Review A — fixture-flakes

Base: `448d255fe1a0069d19fccc562582b290376f595e`. Reviewed head: `b2d1699d46ad4e2d9430fcab66d9ac357cf6c79b` (6 commits, 5 test files, +350/-123). No production code touched; matches design's "tests only".

## Evidence read

- plan.md incl. Implementation notes, design.md, implementation/report.md, all five diffs, run-check logs under `implementation/`, `akrogon verify` leaf receipt `check-cheap-1792867386932-3300917.log` (green).
- `git log --format=%(trailers)` — every test-file commit carries `Test-Change:` naming this leaf's plan decision; trailers satisfy the recorded-path rule.
- `git status` clean; worker worktrees all removed (`git worktree list` shows only the leaf).

## Criteria check

1. phase-capture consumer is mkdtemp+`git init`+`.claude` symlink, no archive/install (4 pass, ~1.4 s, `check-u1-landed`); validate-phase-sequence skeleton keeps all 24 cases (105.7 MiB → <25 MiB guard green); capture-failure-mode witnesses spawn zero drivers and exercise `cleanup()`/`finishEvidenceRun()` in-process on private roots with mocked homedir; the kept real case retains the checkout `gitStatus`/`expectNoNewEntries` no-drift check. Before/after walls recorded (165.03 s before from kept log; per-file afters cited; full-suite after delegates to merge verify per D7).
2. Shallow replay runs in a 73-file depth-1 clone lacking `source_revision`; deliberate SKILL.md mutation → `revision-mismatch` red, recorded.
3. criterion-3 arms restore one template (`stage()` delta assert = 1), all five diagnostics kept, measured 253 ms.
4. report.md lists every unnamed flip with run, log, script, cause, disposition; the 2026-10-21 `(no test name)` entry is bounded by `log gone` evidence.
5. Each fixed flake shows intact pass + planted red, all cited, none committed.

## Findings

### Fixes

None.

### Nits

- **N1 — T1 guard under-protects `bun install` alone.** A bare `spawnSync('bun',['install'])` in `makeConsumer` with no manifest installs nothing and stays green; the worker needed manifest symlinks to show red. Deferred: the entry-count cap still catches the archive path and a real install is only visible once manifests exist; the criterion's substance (no whole-checkout work) is also covered by the ~1.4 s wall. Promotion evidence: someone reintroduces a manifest + install and the guard stays green.
- **N2 — Witness rename loses flaky-name continuity.** "a failing second prepareRun still removes…" → "…second prepare still removes…"; `akrogon flaky` keyed the old name across runs. Deferred: the flake is fixed at the mechanism so name tracking is the reader's concern (lanes-and-guard fork owns the standing reader), and the rename is more accurate.

No AREA.md or doc pages in the diff; no documented behavior changed. No lessons touched, none written (no new reusable mechanism beyond the report's record). Reusable-note candidate for the operator if wanted: `os.homedir()` is spawn-pinned under Bun — tests needing a private HOME in-process must mock `node:os`, not set `process.env.HOME` (mechanism recorded in the test's own comment; writing it to lessons is left to B/operator since it is review-era).

## Verdict

`ready` — all five done-criteria have cited proof on the reviewed head, checks receipt green, trailers complete.
