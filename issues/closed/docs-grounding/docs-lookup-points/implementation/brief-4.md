# Brief 4: arch-create-analytics-config reorder + dev-cf-workers-deploy `docs:`

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-lookup-points`. All paths below are relative to it. Read `ponytail.md` in this skill folder before editing.

## 1. Goal

Implement plan D6 and D7: `arch-create-analytics-config` declares `docs:` with literal versions, moves `api/fetch-docs` before `planning/generate-desired-state`, and `fetch-docs.md` reads the declared list instead of fixed topics; `dev-cf-workers-deploy` declares its `docs:` entry and names its config-generation boundary.

## 2. Acceptance criteria

1. `.claude/skills/arch-create-analytics-config/SKILL.md` frontmatter gains:
   ```yaml
   docs:
     - library: gtm
       query: container and tag API representation
       version_source: "literal:GTM API v2"
     - library: ga4
       query: property and data stream admin API
       version_source: "literal:GA4 Admin API v1"
   ```
2. In the same file, `api/fetch-docs` moves before `planning/generate-desired-state` in routes `default` and `plan` (frontmatter `routes:` lists) and in the `## Process` Phase 4/6 block — evidence precedes desired-state choices. The subroutine catalog row for `api/fetch-docs` updates its "use when" to reflect running before desired-state generation.
3. `subroutines/api/fetch-docs.md` Step 1 (:58-77, "Determine Required Documentation") is replaced: `docs_to_fetch` is the skill's declared `docs:` frontmatter list — each entry resolves `version` from its `version_source` (`literal:<value>` → the value verbatim) and carries `{library, query, version, source_url?, reason}` where `reason` names the declared entry. The fixed GTM/SPA topic block is removed; the "Documentation Topics" table may stay as descriptive prose or be updated to describe the declared list. Invocation, `DOCS_UNAVAILABLE` → `fetch_errors`, warn-and-continue, and the no-HALT error table stay unchanged.
4. `fetch-docs.md` output handling gains the metadata-only rule: `implementation-guide.md` and the execution log cite `source_id`/`source_url`/`evidence_version`/`fetched_at` per entry — the excerpt stays in context and is never written into a deliverable or `log_path`. Update the Step 4 output template so `--- FETCHED_DOCS ---` prints metadata lines only (drop the `{doc.evidence.excerpt}` body); the consuming `output/write-deliverables` step uses the in-context evidence, not a persisted copy.
5. `.claude/skills/dev-cf-workers-deploy/SKILL.md` frontmatter gains:
   ```yaml
   docs:
     - library: wrangler
       query: wrangler.jsonc configuration for Workers static assets and Builds
       version_source: "file:.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt"
   ```
   and names the boundary call for config generation: `prep/emit-deploy-config` (or the SKILL.md prose describing it) states that emitting `wrangler.jsonc` against the pinned Wrangler is a version-sensitive-API boundary — when the preloaded evidence does not cover a config field being emitted, invoke `connectors/context7` with `library: wrangler`, the real question, and the version read from `data/wrangler-version.txt`. The validation checklist's "Wrangler version matches `data/wrangler-version.txt`" line stays.
6. `bun run hooks:parity && bun run contracts:verify` green; `bun run hooks:selftest` green.

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/SKILL.md` — `routes:` `default`/`plan` (:140-160), subroutine catalog (:169-186), Phase 4/6 process block (:230-260)
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — Step 1 fixed topics :58-77, invocation :80-110, output template :115-145
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — frontmatter :1-60, subroutine catalog :163-186, validation checklist :250-258
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — procedure :95-105
- `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt` — pinned version (4.54.0)
- `.claude/skills/_shared/subroutines/connectors/context7.md` — the contract
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- `arch-create-analytics-config/SKILL.md`: `docs:` block; route entries reordered (`api/fetch-docs` before `planning/generate-desired-state` in `default` and `plan`); catalog row "use when" text; Phase 4 block order (fetch-docs before generate-desired-state) and Phase 6 block drops the now-moved fetch-docs line.
- `fetch-docs.md`: Step 1 replacement, output template metadata-only, one line stating the preload role (this subroutine is the skill's declared-list preload, run once per run before desired-state generation).
- `dev-cf-workers-deploy/SKILL.md`: `docs:` frontmatter + boundary sentence in the `prep/emit-deploy-config` catalog row or the Process `prep` paragraph.
- Boundary vocabulary (fixed): `dependency-selection`, `version-sensitive-api`, `erroring-pattern`.

## 5. Do-not, reasons and exceptions

- Do not change `apply/execute-api-sequence`, `planning/generate-desired-state` internals, or any other subroutine — only the order and `fetch-docs.md` internals change.
- Do not persist excerpts anywhere — criterion 6 forbids excerpts in `log_path` and saved artifacts; the guide cites source metadata.
- Do not add `docs:` entries beyond the two/one specified — the cap is five and these cover the declared scope.
- Do not touch `dev-build-astro`, `dev-assemble-batch`, `inject-context.ts`, `_principles.md`, `README.md`, `skill-registry.ts`, or `_template/SKILL.md` — briefs 1–3 own those.
- Do not regenerate `checksums.json` — B does that last.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: scope stays in the three owned files; order and doc internals only; any blocker returns a mismatch, not a workaround.

## 6. Ordered steps

1. `arch-create-analytics-config/SKILL.md`: `docs:` frontmatter, route reorder, catalog row, Phase 4/6 block.
2. `fetch-docs.md`: Step 1 replacement + metadata-only output template.
3. `dev-cf-workers-deploy/SKILL.md`: `docs:` entry + boundary sentence.
4. Run the commands in section 7; paste results.

Advisory size: ~3 files, under 15 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c`, plus `bun run hooks:selftest` since doc-shape scans cover edited skill docs.

## 8. Done-when, evidence and report

All criteria verified; command output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
