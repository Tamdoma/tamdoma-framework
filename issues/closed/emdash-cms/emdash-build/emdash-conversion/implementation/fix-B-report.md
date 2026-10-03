# fix-B worker return (landed as lane commit 285acba45)

Worktree commit: ecd330dfe (cherry-picked clean). 5 files, owned paths only.

## Delivered (F5 + F6)

- F5: `convert.md` forwards `--composition-maps-path`/`--analytics-config-path` to run-gates (spine invocation).
- F6: routes resolve one repo-rooted evidence dir (`git rev-parse --show-toplevel` +
  `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/`) and pass `--evidence-dir` to fill-local +
  export + import. fill-local dual-writes the page map (evidence dir + project root; root kept because
  `verify-sitemap.js --runtime emdash` reads `<project>/page-entry-map.json`).
- New `test/route-fidelity.test.ts`: extracts documented bash blocks from both subroutine docs and runs them for
  real (pre-fix repro: bare run-gates exits 1 `CONSENT_MISSING_CONFIG`; post-fix: exit 0, `script-execution: ok`,
  receipts + map land in resolved dir, real CLI import writes import-receipt there → guard condition holds).

## Evidence (worker-pasted)

- route-fidelity 86s pass; fill-local 28s pass; spine solo pass; full dir 148-149/149 (only concurrent-worker
  browser flakes); tsc clean; section 7 green.

## Limitations (accepted)

- Without `--evidence-dir`, fill-local stays project-root only (unchanged default). Noop exit semantics unchanged.
