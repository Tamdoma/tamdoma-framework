# U1 worker return (landed as lane commit fe8ca1d + follow-ups)

Commit: fe8ca1de6e4dad229f14fcb8f30e39d8cb70b8ab

## For U5 (run-gates unit)

Gate-path convention: `script` paths in `verification-gates.json` resolve relative to the skill dir (`.claude/skills/dev-build-emdash/`). Entries use `../dev-build-astro/scripts/<gate>.js` for cross-skill gates and `scripts/<name>.ts` for own scripts (`gate-script-execution.ts`, `verify-emdash-compare.ts`). Args use `${project_path}` first, then `--dist-dir dist-emdash`; sitemap-shape adds `--runtime emdash`. 16 gates; no architecture-compliance, composition-coverage, mockup-prefix.

## For all later units

- Package scripts registered: `test:emdash-conversion` (`bun test ./.claude/skills/dev-build-emdash/test/`), `test:e2e:emdash-conversion` (playwright, trace on, no video), `spine:emdash`.
- Routes: `convert`, `import`, `targeted/apply-change` (+ subroutine docs). `targeted/apply-change` halts `IMPORTED_USE_UPDATE_MODE` after import receipt exists.
- `deploy-core.ts` has the one-line `export` on `loadAnalyticsHeaders`, pinned by `test/overlap-deploy-core.test.ts` (hash dc80b3b4). Import it in write-profile via relative path.
- Known: `skill-shape-contract.md` count text and generated `context-loading-coverage.md` are stale by one skill; A handles at final verification.

## Evidence

- hooks:parity 17 pass; contracts:verify ok (pre-existing backlink warns); skills:scan 0 violations; hooks:typecheck pass; overlap test 1 pass with planted-diff red proof.
