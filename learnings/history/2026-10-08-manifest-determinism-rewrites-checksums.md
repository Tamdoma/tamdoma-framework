# 2026-10-08: manifest-deterministic selftest rewrites checksums.json every run

## Case

During hot-suite-concurrency, two consecutive full `framework:verify` runs each
left `.claude/hooks/checksums.json` dirty with the same unrelated entries
(`tests/composition-authority-spine.test.ts`, `tests/composition-spine.test.ts`,
new `tests/family-membership-spine.test.ts`,
`tests/scan-section-shape-alignment.test.ts`), while the leaf's own surgical
entry stayed correct. Both times the dirt had to be reverted before a phase
move (`akrogon phase` refuses a dirty worktree).

## Evidence

- `manifest-deterministic.test.ts:119-122` runs the full
  `generate-checksums.ts` twice per selftest; the generator unconditionally
  `writeFileSync`s `checksums.json` (`generate-checksums.ts:65`).
- `hooks:selftest` runs in the fast lane of every full verify, so any committed
  staleness in `checksums.json` re-dirties the tree on every whole run.
- Observed on framework heads `741ce20cd` and `71b670527` (2026-10-08 runs).

## Abstract learning

A determinism test that executes the real generator rewrites the tracked
artifact it checks. After any whole run, re-checkout generated files before
asserting a clean tree or moving phase; treat the rewrite as expected noise
and keep leaf checksum updates surgical.

Applied 2026-11-17 by 70cb76dfcc: removed the hooks checksums manifest, its generator and the determinism test
