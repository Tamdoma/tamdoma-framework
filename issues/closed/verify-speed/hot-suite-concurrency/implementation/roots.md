# Render-satellite fixed-write roots (U2, AC3)

Sweep of `.claude/skills/dev-render-satellite/test/` (`*.test.ts` plus local helpers) for fixed write paths. Verbatim searches, rerun from the repo root:

- `grep -rnE '"\.temp"|\.temp/' --include="*.ts" .claude/skills/dev-render-satellite/test/`
- `grep -rn "process.chdir" --include="*.ts" .claude/skills/dev-render-satellite/test/`
- `grep -rnE "\.e2e-evidence|writeFileSync\(REPO|mkdirSync\(REPO" --include="*.ts" .claude/skills/dev-render-satellite/test/` → no hits

## Fixed roots (each written by exactly one file)

| Fixed path | Only writer | Evidence |
|---|---|---|
| `.temp/frozen-tight-list/` | `render-frozen-tight-list.test.ts` | `:26` RUN_ROOT; cleaned up in `finally` with `process.chdir(REPO)` restore `:183` |
| `.temp/render-sites-tests/` | `run-render-sites.test.ts` | `:24` RUNS |
| `.temp/variant-geometry/` | `variant-geometry.test.ts` | `:331` `resolve('.temp/variant-geometry')`; file never chdirs (worker cwd stays repo root) |

## Not written under this lane

- `.temp/renderer-expectations` (`record-expectations.ts:652`): CLI `main()` default, guarded by `import.meta.main`. The in-lane test imports only `runAllChecks`/`reportCheckResults`; `main()` runs solely via rest-lane `test:renderer-expectations`. No cross-file writer inside the render lane, no cross-lane collision (rest owns that root).

## Excluded per-run scratch

- 10 of 15 test files use `mkdtemp`/`os.tmpdir` run roots (chrome-copy, contact-page, operator-photos, photo-emission, photo-gate, run-render-sites, site-dist-client-link, site-dist-photos, site-nav, variant-assignment): unique per run, not fixed paths.
- `process.chdir` targets are per-run `mkdtemp` roots (`chrome-copy-e2e-run.ts:105`, `fixture-ctx.ts:381`, `site-nav-e2e-run.ts:124`) or REPO restores (`photo-gate.test.ts:59`, `record-expectations.ts:692`, `render-frozen-tight-list.test.ts:183`, `site-dist-photos.test.ts:60`); under `--parallel` each worker is its own process with its own cwd.

## Verdict

Each fixed `.temp` root is written by exactly one file. C3 distinctness holds.
