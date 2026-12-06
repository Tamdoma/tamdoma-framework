# Final check, slot B

## rejects-swap-landed and rejects-swap-rest (same text)

- R1 `brief.md:13`: unprovable as written. A bare `bun test ./<file> -t` uses Bun's 5 s default timeout. `bunfig.toml` sets none, and the lanes pass `--timeout=30000` (`package.json` `test:cf-workers-deploy`, `test:cf-pages-deploy`). A test of 5 s or more with no timeout of its own cannot pass that command. Use each file's script flags.
- R2 `design.md:32`: "a broad matcher cannot pass" is wrong for negated matchers. A captured `null` passes `.rejects.not.toThrow(...)` when the call resolves (`dev-cf-workers-deploy/test/deploy-core.test.ts:3174,3190,3443,3760`). Criterion 2 is shown once per file, so it can miss them. Assert the outcome is not `null`, or exclude negated sites.
- R3 `brief.md:9`, `forks/speed-set.md:38`: misstates my count. 389 in 74 files included `.resolves`. `.rejects` alone is 354 sites in 72 files.

## deploy-settle-flake

- R4 missing blocker: it and rejects-swap-landed both edit `dev-cf-workers-deploy/test/deploy-core.test.ts` (`deploy-settle-flake/brief.md:5`, `rejects-swap-landed/brief.md:5`). One needs `blocked-by` the other.

No other defects. No live leaf lists a `.rejects` test file in rejects-swap-landed's scope (14 live leaves checked).
