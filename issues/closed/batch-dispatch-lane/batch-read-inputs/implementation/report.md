# Implementation report: batch-read-inputs

Base: 47d573dcaac224b4b25253973df43212c836afae (batch-log-contract merge)
Head: cac01b826

## Changed files and reasons

- `.claude/skills/write-batch/SKILL.md`, `arch-template-build-batch/SKILL.md`, `design-compose-batch/SKILL.md` — `batch.reads` frontmatter (create/review/repair key lists per D6), turn-1 text reads exactly the declared keys per mode with `null` skip, prohibition line no longer forbids declared inputs.
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` — manifest rows carry `spec_path` (repo-rooted unit spec), documented with consuming lines.
- `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` — rows carry `research_path` (`_section-research.yaml`).
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — rows carry `content_files`, `component_map_path`, `tokens_path`, `wireframe_path`, `mockup_path`.
- `.claude/skills/write-content/subroutines/units/*.md` (16 files) — allowed-reads tables name `work.items[].spec_path` for batch / `unit_spec_path` for direct; manifest access marked direct-only.
- `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md` — consumes `research_path`.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`, `template-composition.md` — input tables and read steps consume the five declared keys as concrete files; `media_path` directory checks skipped in batch.
- `.claude/hooks/infrastructure/skill-registry.ts` — `BatchReads`, `SkillInfo.batchReads`, `parseBatchReads`; non-object `reads` or non-list mode rejects the skill with WARN `registry-batch-reads-invalid`.
- `.claude/skills/_shared/scripts/check-batch-reads.ts` (new) — shared preflight validator: per item, mode = repair field → repair, `review_only` → review, else create; each declared key must be present, non-null values must exist on disk; failure names unit_id, mode, key.
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — `path` emitted repo-rooted in every mode; validator call per batch before staged write.
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh` — repair entries preserve all fields (was `unit_id`/`path`/`unit_type` only); same `path` repo-rooting and validator call.
- `.claude/hooks/tests/batch-scripts.test.ts` — 8 new tests covering spec_path pass-through, missing create key, missing review artifact, missing repair `spec_path`/`path`, absent-on-disk path, repo-rooted `path`, repair field preservation; updated `path` assertion.
- `.claude/hooks/tests/skill-registry.test.ts` — negative tests (non-object `reads`, non-list mode) and real-file parse test for the three SKILL.md files.
- `.claude/skills/AREA.md` — one line naming `check-batch-reads.ts`.

## Commands run

- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` — 29 pass, 0 fail.
- `bun test ./.claude/hooks/tests/skill-registry.test.ts` — 4 pass, 0 fail (worker-reported; new rejection test red before fix, green after).
- `bun run hooks:typecheck` — clean.
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `bun run hooks:selftest` — 1532 pass, 0 fail.

## Known limitations

- Repair producers (gate-phase `repairs` blocks) must supply `spec_path`; nothing upstream writes it yet — a repairs file without it fails generation loudly, naming unit/mode/key. Carried from plan.
- `media_path` photo-directory checks are skipped for batch units (a directory listing is a discovery read); image sections keep `suggestion` text only.
- `arch-template-build-batch` declares a `repair` read list but has no `batch.repairs` map; the list is inert until one exists.

## Unverified criteria

None.
