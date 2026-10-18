# Brief: run-binding

## What
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` takes an optional `--profile <name>`, default `technical-audit-v1`. A name not in `settings.approved_profiles` (`integrations/seo-spider/config.yaml:23-24`) is refused before any crawl. A fresh crawl forwards it as `pull --config <name>` (today the command at `:244` passes none). (A,B)
- A fresh crawl binds to the run pull returns: the result JSON's `crawl.runId` and `crawl.path` (real output in `issues/chart/redirect-inventory/recordings/modernmedicalfl-2026-10-18/pull-result.json`). The inventory reads that run's folder, never `latest.json` (`:147-153` goes). (A,B)
- `--run-id <id>` reads an existing run from the local crawl root with no fetch, no crawl and no fallback. `--run-id` with `--profile` names the profile the run must carry. (A,B)
- Both paths check the run's `manifest.json`: `run_id` equals the bound id, `site` matches the target origin, `config_profile` is the approved profile and `config_sha256` equals its approved digest, compared case-insensitively (the real manifest stores uppercase hex, the config lowercase). A mismatch fails naming the field, the expected and the found value. (A,B)

- A successful `seo-spider pull` writes its result JSON alone to stdout and routes remote progress to stderr. Today `integrations/seo-spider/shared.ts:814-820` streams SSH output, `integrations/_internal/ssh.ts:142-146` inherits both streams, and `integrations/_runner.ts:203-206` prints the result on the same stdout. The SSH adapter change keeps other SSH callers' behavior unchanged. The inventory parses and validates that JSON, including nonempty `crawl.runId` and `crawl.path`, and keeps stdout and stderr in failures. Log-text scanning is not the result protocol. (B F1)

## Why
#267: the inventory always crawls with no profile and then reads the mutable `latest.json`, so a concurrent pull can attach another run's crawl, and there is no way to reuse a crawl already taken.

## Done-criteria
1. A fresh crawl with no `--profile` runs `pull --url <target> --config technical-audit-v1`, then reads the run named in pull's result even when `latest.json` points at another run. The test runs the real output routing, result serialization and inventory parsing with only the external process stubbed, feeds remote progress on both streams with the recorded result values, and asserts stdout parses as one result and progress reaches stderr. (B F1)
2. `--profile not-approved` fails before the crawl runner is called.
3. `--run-id 2026-10-18T06-33-38Z-6fcb2760` against the real recording (`issues/chart/redirect-inventory/recordings/modernmedicalfl-2026-10-18/manifest.json`, `internal_all.csv`) placed under a temp crawl root builds the inventory with no crawl call and no network.
4. The same run with a changed `run_id`, `site`, `config_profile` or `config_sha256` in its manifest fails naming that field. A missing run folder fails naming the path.
5. Pull output whose JSON lacks `crawl.runId` or `crawl.path`, or is not valid JSON, fails with stdout and stderr attached. (B F1)
