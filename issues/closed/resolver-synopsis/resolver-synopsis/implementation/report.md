# Implementation report: resolver-synopsis

Serial-solo run (one unit, one wave); A implemented directly, no workers. Base `f00123a1a3dafd9af4c131e78b65db7a0b23cadf` (was already `origin/main` tip; refresh was a no-op). Committed head `ff3728a9f97b3a34486d079746ddc73a0c07dd47`.

## Changed files and reasons

- `.claude/workflow/orchestrator/handoff-drafting.md` — `## Resolver Command` synopsis: `<json>` → `<json-file>` on `--overlay`, `--existing-handoff`, `--delta-scope`, `--state` (D1).
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 2 synopsis block replaced by pointer to `handoff-drafting.md` `## Resolver Command` (D2); edit confined to the synopsis lines because `walk-rewind`/`accepted-residue-close` also edit this file.
- `.claude/workflow/orchestrator/input-resolution.md` — synopsis block replaced by the same pointer (D3); `subroutines` note and `ResolverReport` table kept.
- `.claude/hooks/tests/handoff-resolver.test.ts` — test renamed to `resolver CLI with no arguments exits non-zero and prints usage on stderr`; three-runbook doc loop deleted; spawn assertions unchanged (D4). Committed with `Test-Change:` trailer.

## Commands run

- `akrogon run-check --name c1-stale-json-flags -- grep -rn -e '--overlay <json>' -e '--existing-handoff <json>' -e '--delta-scope <json>' -e '--state <json>' .claude/workflow/orchestrator/` — exit 1, no stale `<json>` flag operands. `check c1-stale-json-flags: 1 issues/.../check-c1-stale-json-flags-1795005060666-1120044.log`
- `akrogon run-check --name c1-synopsis-homes -- grep -rln -- "--existing-handoff" .claude/workflow/orchestrator/` — exit 0, only `handoff-drafting.md` carries the flag list. `check c1-synopsis-homes: 0 issues/.../check-c1-synopsis-homes-1795005060669-1120045.log` (note: this greps the flag name, so the two pointer lines that don't repeat flags don't match; the reviewing seat reads the two docs for the pointer wording.)
- `akrogon run-check --name c1-overlay-run -- bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-audit-technical-seo --mode blueprint --blueprint technical-seo-audit --phase seo-spider-crawl --scope crawl --workspace seo --overlay <scratch json file>` — exit 0; `draft_handoff.inputs.target_url` = `https://example.test/` read from the overlay file (`user_overlay` source, RESOLVED). `check c1-overlay-run: 0 issues/.../check-c1-overlay-run-1795005062801-1120626.log`
- `akrogon run-check --name c2-resolver-test -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` — first run failed on missing `node_modules` (`Cannot find package 'js-yaml'`); ran configured `setup` under the install lock, rerun: 125 pass, 0 fail on `ff3728a9f`. `check c2-resolver-test: 0 issues/.../check-c2-resolver-test-1795005077878-1123587.log`
- `akrogon verify` — `verify leaf ff3728a9f97b3a34486d079746ddc73a0c07dd47: green` (all configured `checks`, incl. `cheap` = install + `akrogon guard own-modules` + `framework:verify:cheap`, wall time ~7 min).

## Criterion coverage

- Criterion 1: proven by `c1-overlay-run` (documented form with `--overlay <file>`, exit 0, file's input in the draft) on `ff3728a9f`, plus `c1-stale-json-flags` (no `<json>` operand remains) and `c1-synopsis-homes` (one flag list). The reviewing seat compares the `## Resolver Command` section with the resolver's `readJsonFile` reads (:1284–:1287) and confirms single home; `parallel.md` worked example retained.
- Criterion 2: `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` passes on `ff3728a9f`; the renamed test still asserts non-zero exit, empty stdout, usage with `--project` on stderr.

## Grants

`grants: []` — no paid or live operations. The `c1-overlay-run` is a local CLI invocation of the product, same as the readiness proof's local-shell run; no count lines needed.

## Known limitations

- `missing_fields` still reports `scope`/`outputs.deliverable_dir` for the scratch invocation — pre-existing resolver behavior, outside this leaf.
- No new tests written; no doc-literal replacement test (locked design D5).
- Design exclusion carried: unknown resolver flags stored silently (recorded only).
