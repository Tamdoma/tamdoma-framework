# Brief 3: boundary rule text + inject-context `docs:` propagation

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-lookup-points`. All paths below are relative to it. Read `ponytail.md` in this skill folder before editing.

## 1. Goal

Implement plan D4 and D8: the three decision boundaries and the preload-once/log-metadata-only rules are stated in `_principles.md` and `_shared/subroutines/README.md`, and `inject-context.ts` injects a batch skill's parent `docs:` declarations into forked worker context.

## 2. Acceptance criteria

1. `.claude/skills/_shared/subroutines/connectors/_principles.md` "Documentation lookup" section gains: (a) the three decision boundaries — dependency selection or upgrade, version-sensitive API use, unsupported or erroring pattern — are the only on-demand triggers; (b) a step that invokes `connectors/context7` names which boundary it is at; (c) the skill's declared `docs:` list is preloaded once per run and its evidence is reused within the run, never refetched; (d) fetched excerpts never appear in `outputs.log_path` or any saved artifact — a lookup is logged as `{library, source_id, requested_version, evidence_version, fetched_at}` only.
2. `.claude/skills/_shared/subroutines/README.md` gains the same boundary rule in prose adjacent to the `connectors/context7` table row (one short paragraph or a "Documentation lookup boundaries" note): the three boundaries are the only on-demand triggers, the `docs:` list preloads once per run, and logs/artifacts carry lookup metadata only, never excerpts.
3. `.claude/skills/_shared/scripts/inject-context.ts`: the `Frontmatter` type gains `docs?: { library: string; query: string; version_source: string; source_url?: string }[]`. In `buildContext`, when `batch` is set and `emitFm.docs` is a non-empty array, emit one `## Docs declarations` section listing each entry's `library`, `query`, `version_source`, and `source_url` (when present) as a YAML list. Direct (non-batch) mode output is unchanged. Place the section after the library sections and before the `## Subroutine:` sections.
4. `.claude/hooks/tests/inject-context.test.ts` gains a batch-mode test asserting `dev-assemble-batch` emits a `## Docs declarations` section containing the parent `dev-build-astro`'s declared `docs:` entries (brief 2 lands that frontmatter first — this brief runs after it), and a batch skill whose parent has no `docs:` (e.g. `write-batch`, whose parent `write-content` declares none) emits no such section. The existing batch tests at :145-210 run against live repo skills — follow that pattern.
5. `bun test ./.claude/hooks/tests/inject-context.test.ts` green (note the `./` prefix).

## 3. Read-first list

- `.claude/skills/_shared/subroutines/connectors/_principles.md` — "Documentation lookup" section (added by merged sibling leaf)
- `.claude/skills/_shared/subroutines/connectors/context7.md` — the contract: inputs `library`/`query`/`version`/`source_url`, evidence block `{source_id, source_url, requested_version, evidence_version, fetched_at, excerpt}`, `DOCS_UNAVAILABLE`, never halts
- `.claude/skills/_shared/subroutines/README.md` — connector table row
- `.claude/skills/_shared/scripts/inject-context.ts` — `Frontmatter` type :30-46, batch branch in `buildContext` :120-160, `section()` helper
- `.claude/hooks/tests/inject-context.test.ts` — batch-mode tests :145-210, `sectionTitles` helper
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- `_principles.md`: extend the existing "Documentation lookup" section in place; do not restructure the file.
- `README.md`: short prose addition near the connectors table; keep the table itself unchanged.
- `inject-context.ts`: `docs` field on `Frontmatter`; in `buildContext` batch branch, `sections.push('## Docs declarations\n\n' + yamlList)` where yamlList renders `- library: …\n  query: …\n  version_source: …\n  source_url: …` per entry (hand-rendered lines are fine — no new dependency).
- `inject-context.test.ts`: one new test; see criterion 4 for the fixture-vs-live decision — inspect how the existing batch tests resolve skills first, then pick the smaller correct option.

## 5. Do-not, reasons and exceptions

- Do not change direct-mode output — only batch mode gains the section; direct skills preload via their own first phase, not via injected context.
- Do not resolve `version_source` in inject-context — workers get the declaration verbatim; resolution happens at lookup time by the worker.
- Do not add a YAML library import for output rendering — `js-yaml` `load` is already imported for parsing; hand-render the emitted list.
- Do not touch `skill-registry.ts`, `_template/SKILL.md`, or any skill's `docs:` frontmatter — briefs 1, 2, 4 own those.
- Do not regenerate `checksums.json` — B does that last.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: scope stays in the four owned files; batch-only injection; any blocker returns a mismatch, not a workaround.

## 6. Ordered steps

1. Write the new `inject-context.test.ts` test; run `bun test ./.claude/hooks/tests/inject-context.test.ts` — expect red. Paste the red output.
2. Implement the `inject-context.ts` change.
3. Edit `_principles.md` and `README.md` per criteria 1–2.
4. Run the test until green.

Advisory size: ~4 files, under 20 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c`, plus targeted `bun test ./.claude/hooks/tests/inject-context.test.ts` for red/green evidence.

## 8. Done-when, evidence and report

All criteria verified; red-then-green output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
