# Slot B: blind fork map, test-paths-with-spaces (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/test-paths-with-spaces/INTAKE.md` (#190 and #275). Open fork: `forks/pathname-rule.md`. Carries: `issues/chart/shared-contracts/forks/systemic-structure.md` and the cross-chart rules in `issues/chart/framework-update-clean/slots/sysmap-merged.md` (`## Cross-chart rules`, as corrected by `sysmap-rebuttal-B.md` R2, R3). Repo at origin/main 4df23a318.

Questions:
1. Q-pathname (#190): fix the two harnesses only, or remove file-URL `.pathname` repo-wide with a mechanical check? Count every `import.meta.url).pathname` site on main, separate production from test, and say which are wrong for a path with a space, `#`, `%` or `+` (with or without `decodeURIComponent`). Name the cheapest mechanical check that runs in an existing verify entry (biome 2.5.13 is configured in `biome.json`, `lint` runs in `framework:verify:cheap`) and what it could break.
2. Q-preload (#190 part 2): `dev-cf-pages-deploy/test/_helpers/network-fixture.ts:343` and `offline-cloudflare/self-test.test.ts:62` pass `BUN_OPTIONS: "--preload " + path`. Fixture roots come from `os.tmpdir()`, and Claude Code's TMPDIR carries the project path. Which bun processes need the preload (direct child only, or grandchildren too)? Which fix carries a whitespace path to every process that needs it?
3. Q-replay (#275): how the upgrade test should answer Wrangler from the recorded cases (`.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/`, `_shared/scripts/recording-replay.ts`, `admin-emdash-fleet/test/helpers/fake-runner.ts`). List every Wrangler argv `run-upgrade.ts` sends through `runner.text` and `exportToFile`, and whether each has a recording.
4. Any further fork, pitfall or wrong sensor you find.

Cite path:line for every claim. Write to `issues/chart/test-paths-with-spaces/slots/forks-map-B.md`. Do not edit repo files. Do not open, grep or list `.env*` files (use `--exclude='.env*'`), and skip `.spec/orchestrator`.
