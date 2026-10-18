# Merged fork map: test-paths-with-spaces

Sources: [forks-map-A.md](forks-map-A.md), [forks-map-B.md](forks-map-B.md). Tags name the slots whose map holds the line. Repo at origin/main 4df23a318.

## System
- `new URL(rel, import.meta.url).pathname` keeps percent-encoding. 34 maintained-code sites: 11 production (4 raw in `run-upgrade.ts:770`, `:843`, `:1092`, `:1123`, 7 decoded) and 23 test or helper. 3 more are historical chart probes under `issues/`, outside lint scope (A,B).
- Raw `.pathname` breaks on space, `#` and `%`. `decodeURIComponent` recovers them on Linux, `+` is not broken (B, probe P1).
- Nothing mechanical refuses the pattern. Biome 2.5.13 runs in `framework:verify:cheap` and supports GritQL plugins (A,B; plugin proved by B P2).
- BUN_OPTIONS splits on whitespace. An unquoted spaced path fails, a quoted one silently skips the preload (A,B probes). Fixture roots come from `os.tmpdir()`, which carries the project path under Claude Code (A,B).
- Only the direct bun child needs the preload. Wrangler is a self-contained stub found through PATH (A,B; B P4).
- The upgrade test answers Wrangler with `bookmark: bk-1` and a hand-written SQL file (`upgrade.test.ts:407-415`). Both direct argv are recorded (`cases.json:12`, `:14`). `p3-d1-export` shares its argv with the FTS failure case (A,B).
- The recorded JSON bookmark also matches the text regex, so replaying it alone does not prove the JSON branch (B P5).

## Forks
- Q-pathname (#190): replace all 34 maintained sites with `fileURLToPath`, decoded ones included, and add one GritQL Biome rule refusing the construction. HTTP `.pathname` stays allowed. Aliased URL variables are not traced, stated as a limit (A,B).
- Q-preload (#190): pass `--preload <path>` as separate spawn argv at `network-fixture.ts:336-348` and `self-test.test.ts:58-65`, remove the BUN_OPTIONS concatenation. No bunfig or cwd change (A,B).
- Q-replay (#275): the upgrade runner answers from the recordings through `_shared/scripts/recording-replay.ts`, with the export case named, replay writing the SQL, unknown argv failing, and a labelled synthetic JSON-escape variation proving the JSON branch. The rollback expectation uses the recorded bookmark (A,B; JSON-escape B).

## Proposed leaves (independent, no dependencies)
1. file-url-paths (#190): migration plus the Biome rule.
2. preload-argv (#190).
3. upgrade-replay (#275).
