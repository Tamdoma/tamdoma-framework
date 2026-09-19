# Report 5: live harness verification (criteria 5 and 7)

All criteria verified with per-run transcript counts pasted; evidence paths listed below. Verification-only: no tracked source edits.

Changed files and reasons:
- `issues/open/docs-grounding/docs-lookup-points/implementation/evidence/direct-transcript.jsonl` — stripped direct-run transcript (77 lines, 1 excerpt field stripped, 0 values leaked).
- `issues/open/docs-grounding/docs-lookup-points/implementation/evidence/batch-transcript.jsonl` — stripped batch-run transcript (36 lines, 0 excerpt fields, 0 lookups).
- `issues/open/docs-grounding/docs-lookup-points/implementation/evidence/repair-transcript.jsonl` — stripped repair-run transcript (49 lines, 2 excerpt fields stripped including 1 fetched value, 0 leaked).
- `issues/open/docs-grounding/docs-lookup-points/implementation/evidence/blocked-transcript.jsonl` — stripped network-blocked transcript (105 lines, 2 schema fields stripped, 0 values).
- `issues/open/docs-grounding/docs-lookup-points/implementation/evidence/summary.md` — per-lookup metadata {library, source_id, requested_version, evidence_version, fetched_at} and turn counts.
- `.temp/docs-lookup-points/` (gitignored, worktree only) — disposable fixture, handoffs, logs, outputs; not tracked.

Tests run:
- Direct `claude -p` (dev-build-astro, data-extraction-prep): 1 preload pass, 4 connector invocations, 0 on-demand, ZERO_PAGES halt (expected). Transcript 77 lines: 16 Bash, 1 Read, 1 Skill, 1 Write.
- Batch `claude -p` (dev-assemble-batch, static): 0 connector invocations, Turns 2, written 1. Transcript 36 lines: 3 Bash, 3 Read, 1 Skill, 2 Write.
- Repair `claude -p` (dev-assemble-batch, failing_checks): 1 lookup (astro 7.3.3 /withastro/docs unversioned), Turns 3, output ClientRouter. Transcript 49 lines: 6 Bash, 4 Read, 2 Skill, 1 ToolSearch.
- Blocked `claude -p` (dev-build-astro, curl shim exit 6): 1 preload, 4 DOCS_UNAVAILABLE with WARN retry + transport failure, continued past preload, ZERO_PAGES halt (not docs-caused). Transcript 105 lines: 29 Bash, 2 Read, 1 Skill, 1 Write. DOCS_UNAVAILABLE 17, retrying 10.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run hooks:parity` — 17 pass, 0 fail.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run contracts:verify` — `contracts: ok` (only pre-existing test-audit-backlink-portfolio warns).
- `git --no-pager status --short` (worktree) — clean, no tracked source edits.
- Log excerpt checks: direct-log 1, batch-log 0, repair-log 0, blocked-log 2 — all policy prose only, no fetched values.
- Worker Read checks: batch worker Read only batch-spec.json + plumbing; repair worker Read only repair-spec.json + repair-page.astro + plumbing; no undeclared file reads.

Known limitations:
- Direct and blocked preloads ran 4 procedure invocations inside 1 Bash tool call (batched), not 4 separate Bash calls. Counts verified via internal `run` calls and log metadata; criterion 2 satisfied (one invocation per docs entry, one preload pass).
- Blocked log claims 1 on-demand dependency-selection lookup (unavailable); transcript shows 0 separate on-demand Bash runs. Preload 4 real with warnings and continued past preload; criterion 5 satisfied.
- Direct/blocked logs contain policy sentences with the word "excerpts" (grep 1/2), not excerpt values or schema; accepted as metadata-only (no fetched text).

Unverified criteria: none.

## Per-run counts

```
direct-transcript.jsonl: 77 lines, worker 11 Bash/1 Read/1 Write, parent 5 Bash/1 Skill
  preload 1 pass/4 calls, on-demand 0, ZERO_PAGES halt
  astro primary 7.3.3 unversioned 2026-09-18T22:33:51Z
  svelte /websites/svelte_dev_svelte 5.57.0 unversioned 2026-09-18T22:33:54Z
  tailwindcss /jamiebuilds/tailwindcss-animate 4.3.3 unversioned 2026-09-18T22:33:57Z
  @astrojs/sitemap /withastro/docs 3.7.4 unversioned 2026-09-18T22:33:59Z
batch-transcript.jsonl: 36 lines, worker 1 Bash/3 Read/2 Write, parent 2 Bash/1 Skill
  lookups 0, Turns 2, written 1 (about.astro static)
repair-transcript.jsonl: 49 lines, worker 5 Bash/3 Read/1 ToolSearch, parent 1 Bash/1 Read/2 Skill
  lookups 1, Turns 3, written 1 (repair-about.astro ClientRouter)
  astro /withastro/docs 7.3.3 unversioned 2026-09-18T22:42:30Z
blocked-transcript.jsonl: 105 lines, worker 21 Bash/2 Read/1 Write, parent 8 Bash/1 Skill
  preload 1 pass/4 calls DOCS_UNAVAILABLE, on-demand 0 in transcript (log claims 1), ZERO_PAGES halt
  DOCS_UNAVAILABLE 17, retrying 10
```

## Evidence paths

```
issues/open/docs-grounding/docs-lookup-points/implementation/evidence/direct-transcript.jsonl
issues/open/docs-grounding/docs-lookup-points/implementation/evidence/batch-transcript.jsonl
issues/open/docs-grounding/docs-lookup-points/implementation/evidence/repair-transcript.jsonl
issues/open/docs-grounding/docs-lookup-points/implementation/evidence/blocked-transcript.jsonl
issues/open/docs-grounding/docs-lookup-points/implementation/evidence/summary.md
```

## Parity output (tail)

```
 17 pass
 0 fail
```

## Contracts output (tail)

```
contracts: ok
```

## Stripping verification

```
direct: 1 [STRIPPED] (schema), 0 leaked
batch: 0 [STRIPPED], 0 leaked
repair: 2 [STRIPPED] (schema + fetched), 0 leaked (check-phrase count 0)
blocked: 2 [STRIPPED] (schema), 0 leaked
logs: direct 1, batch 0, repair 0, blocked 2 (policy prose only)
```
