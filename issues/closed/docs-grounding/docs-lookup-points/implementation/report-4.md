# Report 4: arch-create-analytics-config reorder + dev-cf-workers-deploy `docs:`

All criteria verified; command output pasted below.

Changed files and reasons:
- `.claude/skills/arch-create-analytics-config/SKILL.md` — added 2-entry `docs:` frontmatter (gtm/ga4 `literal:` versions), inserted `api/fetch-docs` before `planning/generate-desired-state` in routes `default`/`plan`, updated catalog row use-when to before desired-state generation, moved fetch-docs before generate-desired-state in Phase 4 and dropped it from Phase 6 per criteria 1-2.
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — Step 1 replaced with declared-list preload resolving `version` from `version_source` (`literal:<value>` verbatim) carrying `{library, query, version, source_url?, reason}`, fixed GTM/SPA block removed, Documentation Topics updated to declared list, Step 4 template metadata-only (no excerpt body), metadata-only rule plus preload-once line per criteria 3-4.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — added 1-entry `docs:` frontmatter (wrangler `file:data/wrangler-version.txt`), added `version-sensitive-api` boundary sentence for `prep/emit-deploy-config` in Process prep paragraph per criterion 5; validation checklist untouched.

Tests run:
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run hooks:parity` — 17 pass, 0 fail.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run contracts:verify` — `contracts: ok` (only pre-existing test-audit-backlink-portfolio warns).
- `bun run hooks:selftest` — 1500 pass, 0 fail.
- Registry docs parse — arch 2 entries (gtm/ga4 literal), deploy 1 entry (wrangler file) resolve correctly; `evidence.excerpt` body absent from fetch-docs.md.

Known limitations: none known.

Unverified criteria: none.

## Parity output

```
bun test v1.4.2 (744846f84)
.claude/hooks/tests/enforcement-parity.test.ts:
(pass) posttool-skill-baseline: skill_completion_sets_pending_log
(pass) posttool-skill-baseline: skill_halt_sets_pending_halt
(pass) posttool-skill-baseline: non_skill_tool_passthrough
(pass) pretool-skill-baseline: blocked_missing_handoff
(pass) pretool-skill-baseline: blocked_invalid_handoff_path
(pass) pretool-skill-baseline: allowed_valid_handoff
(pass) pretool-skill-baseline: non_skill_tool_passthrough
(pass) pretool-skill-baseline: non_framework_skill_passthrough
(pass) pretool-skill-baseline: allowed_positional_no_args
(pass) pretool-skill-baseline: allowed_slot_dispatch_writes_record
(pass) pretool-skill-baseline: blocked_occupied_slot
(pass) pretool-skill-baseline: blocked_unmapped_slot
(pass) write-edit-baseline: write_to_temp_directory_allowed
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed
(pass) write-edit-baseline: write_to_protected_spec_path_blocked
(pass) write-edit-baseline: write_to_protected_spec_core_blocked
(pass) write-edit-baseline: read_tool_passthrough
 17 pass
 0 fail
```

## Contracts output (tail)

```
contracts: warn - .claude/skills/test-audit-backlink-portfolio/... (pre-existing warns)
contracts: ok
```

## Selftest output (tail)

```
 1500 pass
 0 fail
 8614 expect() calls
Ran 1500 tests across 101 files. [39.43s]
```

## Docs parse

```
arch-create-analytics-config [{"library":"gtm","query":"container and tag API representation","version_source":"literal:GTM API v2"},{"library":"ga4","query":"property and data stream admin API","version_source":"literal:GA4 Admin API v1"}]
dev-cf-workers-deploy [{"library":"wrangler","query":"wrangler.jsonc configuration for Workers static assets and Builds","version_source":"file:.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt"}]
no evidence.excerpt body - good
```
