# Plan: docs-lookup-points

Debate off (`debate: "no"`); synthesized directly from brief + locked design. Both `blocked-by` leaves (`docs-connector-contract`, `astro-baseline-migration`) are merged — no ordering dependency remains.

## Decisions

- **D1 — `docs:` frontmatter contract.** Optional top-level SKILL.md frontmatter list, at most five entries per skill. Entry shape: `{library, query, version_source, source_url?}` where `version_source` is exactly one of `installed:<package>`, `file:<repo-relative path>`, `literal:<value>`. `installed:` resolves against the project's installed package version (`node_modules/<pkg>/package.json` `.version`, else the declared dep spec); `file:` reads the named repo file's trimmed contents; `literal:` uses the value verbatim. `dev-build-astro` resolves `installed:astro` fallback through `ASTRO_BASELINE.astro` in `kit/astro-baseline.mjs` when no install exists yet.
- **D2 — Registry parsing.** `skill-registry.ts` gains `DocsEntry` (`{library, query, version_source, source_url?}`), `SkillInfo.docs: DocsEntry[] | null`, and `parseDocs` beside the existing `parse*` helpers. `docs` absent → `null`. Non-array, or an entry missing `library`/`query`/`version_source`, or `version_source` not matching `^(installed|file|literal):.+$` → `emit('WARN', 'registry-docs-invalid', …)` and the entry is dropped; all entries dropped → `docs: null`. Same warn-and-null pattern as `argument-kind` — the registry never hard-fails a skill on frontmatter. Negative test in `skill-registry.test.ts`: a fixture skill with a malformed entry reports `docs: null` (plus a well-formed fixture asserting parsed entries), extending the existing probe report.
- **D3 — Template documents the field.** `_template/SKILL.md` gains a commented `docs:` block: entry shape, the three `version_source` forms, the ≤5 cap, and one line that the first phase preloads the list once per run.
- **D4 — Boundary rule text, one home.** `connectors/_principles.md` "Documentation lookup" section gains: the three decision boundaries (dependency selection or upgrade; version-sensitive API use; unsupported or erroring pattern) are the only on-demand triggers; a step that invokes `connectors/context7` names which boundary it is at; the declared `docs:` list is preloaded once per run and its evidence is reused, never refetched. `_shared/subroutines/README.md` gains the same boundary rule in prose next to the `connectors/context7` row. Both state criterion 6: fetched excerpts never appear in `outputs.log_path` or any saved artifact; a lookup is logged as `{library, source_id, requested_version, evidence_version, fetched_at}` only.
- **D5 — dev-build-astro adoption.** `SKILL.md` frontmatter declares `docs:` (4 entries): `astro` `installed:astro`, `svelte` `installed:svelte`, `tailwindcss` `installed:tailwindcss`, `@astrojs/sitemap` `installed:@astrojs/sitemap`. `environment-check.md` gains a preload step at start (invoke `connectors/context7` once per declared entry, resolving `installed:` per D1) and names the dependency-upgrade boundary call: before choosing to skip setup, and whenever installed astro differs from `ASTRO_BASELINE.astro`. `plugin-dependency-setup.md` names its boundary at Step 5 (dependency selection — installing a catalogue plugin). `component-build.md` names its boundary at Step 4/6 (version-sensitive API use or an erroring pattern during conversion/overflow wiring). Each invocation passes `boundary:` per the connector call shape; preloaded evidence answers first.
- **D6 — arch-create-analytics-config.** `SKILL.md` declares `docs:` with `literal:` versions (GTM API v2, GA4). `api/fetch-docs` moves before `planning/generate-desired-state` in routes `default` and `plan` and in the Phase 4/6 process block — evidence precedes desired-state choices. `fetch-docs.md` Step 1 is replaced: `docs_to_fetch` is the skill's declared `docs:` list resolved via `literal:`, not the fixed topic block (:58-77). Warn-and-continue stays. Per criterion 6, `implementation-guide.md` and the execution log cite `source_id`/`source_url`/`evidence_version`/`fetched_at` — excerpts stay in context and are never written into deliverables or `log_path`.
- **D7 — dev-cf-workers-deploy.** `SKILL.md` declares one `docs:` entry `{library: wrangler, query: <config generation topic>, version_source: file:.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt}` and names the boundary call at config generation (`prep/emit-deploy-config` — version-sensitive API use when emitting `wrangler.jsonc` against the pinned Wrangler).
- **D8 — inject-context.ts.** `Frontmatter` type gains `docs`; batch mode emits one `## Docs declarations` section listing the parent's resolved entries (`library`, `query`, `version_source`, `source_url`) so forked workers see the declarations without preloading — evidence cannot cross a fork (locked design). Direct mode output is unchanged. `inject-context.test.ts` gains a batch-mode assertion that the parent's `docs:` entries appear in the injected context.
- **D9 — dev-assemble-batch worker contract.** `SKILL.md` Work section (:43-55): a worker performs no preload; when a boundary question arises from turn-1 content it may insert at most one lookup turn between turn 1 and the write turn, invoking `connectors/context7` with the real question and resolved version; otherwise exactly two turns. The log's `Turns:` line reflects the actual count and records lookup metadata only (D4 shape), never excerpts.
- **D10 — Live verification via `claude -p`.** Criterion 5 is verified by real harness runs on a disposable fixture project under `.temp/` (pattern per `issues/closed/batch-slot-pool` and `argument-kind` leaves): one direct `dev-build-astro` run shows exactly one preload pass in the transcript; one `dev-assemble-batch` run shows no worker preload; one repair run whose spec raises a version-sensitive question from turn-1 content shows exactly one lookup turn whose writes reflect the result; no undeclared file reads. Transcript artifacts record lookup metadata only. Criterion 7's network-blocked run uses the same harness with the connector's curl failing (blocked network or a failing curl shim on PATH) and completes with `DOCS_UNAVAILABLE` warnings, no halt.
- **D11 — Checksums last.** `skill-registry.ts` and the new/changed test files live in the checksummed hook tree; regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` as the final hook-tree write (lesson 2026-09-13).
- **D12 — Open limitation.** Preload fetches every declared entry even when the run never reaches a boundary (≤5 lookups per run, accepted cost). `literal:` versions drift until a human bumps the string. `installed:` reads the declared/installed version, not lockfile-resolved transitives.

## Read-first

- `.claude/hooks/infrastructure/skill-registry.ts` — `parse*` helpers :126-160, `skillInfoFromFrontmatter` :162-184, `SkillInfo` :17-34
- `.claude/hooks/tests/skill-registry.test.ts` — probe/report pattern to extend for the negative test
- `.claude/skills/_template/SKILL.md` — frontmatter comment block where `docs:` is documented
- `.claude/skills/_shared/subroutines/connectors/_principles.md` — "Documentation lookup" section; `connectors/context7.md` — the merged contract (inputs `library`/`query`/`version`/`source_url`, evidence block, `DOCS_UNAVAILABLE`, never halts)
- `.claude/skills/_shared/subroutines/README.md` — connector row
- `.claude/skills/_shared/scripts/inject-context.ts` — `Frontmatter` type, batch branch in `buildContext`
- `.claude/hooks/tests/inject-context.test.ts` — batch-mode tests :145-210
- `.claude/skills/dev-build-astro/SKILL.md` — frontmatter; `subroutines/phases/environment-check.md` (Step 4 decision table), `plugin-dependency-setup.md` (Steps 3-5 :60-91), `component-build.md` (Steps 1-4 :43,57-66); `kit/astro-baseline.mjs` — `ASTRO_BASELINE` constant
- `.claude/skills/arch-create-analytics-config/SKILL.md` — routes `default`/`plan`, Phase 4/6 process block; `subroutines/api/fetch-docs.md` — fixed-topic Step 1 (:58-77) and output template
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — frontmatter + validation checklist (:254); `data/wrangler-version.txt` (4.54.0)
- `.claude/skills/dev-assemble-batch/SKILL.md` — two-turn contract :43-55
- `issues/closed/batch-slot-pool/slot-pool-dispatch/implementation/brief-4.md` — `claude -p` live-run pattern; `issues/closed/argument-kind/argument-kind-frontmatter/implementation/brief-5.md` — Skill-tool dispatch via `claude -p`
- `learnings/LESSONS.md` — checksums last, `bun test` `./` prefix, artifacts in authoritative checkout, shim chmod 0755

## Interfaces

- `docs:` entry: `{library: string, query: string, version_source: "installed:<pkg>" | "file:<repo path>" | "literal:<value>", source_url?: string}`; parsed onto `SkillInfo.docs`.
- Boundary invocation: `Invoke subroutine: connectors/context7` with `library`, `query`, `version` (resolved from `version_source`), `boundary` ∈ `dependency-selection | version-sensitive-api | erroring-pattern`, optional `source_url`.
- Log line per lookup: `{library, source_id, requested_version, evidence_version, fetched_at}` — no excerpt.
- Injected batch section: `## Docs declarations` listing parent entries.

## Ordered checklist

1. `skill-registry.ts` — `DocsEntry`, `SkillInfo.docs`, `parseDocs`, WARN emit → criterion 1
2. `skill-registry.test.ts` — malformed-entry fixture + probe fields + negative assertion → criterion 1
3. `_template/SKILL.md` — `docs:` documentation block → criterion 1
4. `connectors/_principles.md` + `_shared/subroutines/README.md` — boundary rule, preload-once, log-metadata-only → criteria 2, 6
5. `inject-context.ts` — `docs` in `Frontmatter`, `## Docs declarations` batch section; `inject-context.test.ts` batch assertion → criterion 5
6. `dev-build-astro/SKILL.md` `docs:` + `environment-check.md` preload/boundary + `plugin-dependency-setup.md` + `component-build.md` boundary lines → criterion 3
7. `arch-create-analytics-config/SKILL.md` `docs:` + route/process reorder; `fetch-docs.md` reads declared list, metadata-only output → criterion 4
8. `dev-cf-workers-deploy/SKILL.md` `docs:` entry + boundary line → criterion 4
9. `dev-assemble-batch/SKILL.md` — no-preload + one-lookup-turn contract → criterion 5
10. `bun .claude/hooks/scripts/generate-checksums.ts` — last hook-tree write → D11
11. `bun test ./.claude/hooks/tests/skill-registry.test.ts ./.claude/hooks/tests/inject-context.test.ts` then `bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest` → criterion 7
12. Three `claude -p` fixture runs per D10 + one network-blocked run → criteria 5, 7

## Verification

- `bun test ./.claude/hooks/tests/skill-registry.test.ts` green including the malformed-`docs:` negative case.
- `bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest` green.
- Transcript evidence (metadata only, saved under the authoritative leaf): direct run = one preload pass; batch run = zero worker preloads; repair run = one lookup turn, writes reflect the answer; no undeclared reads.
- Network-blocked run completes with `DOCS_UNAVAILABLE` warnings, no halt.
- `grep -rn "excerpt" <run log_path>` and saved artifacts → no fetched excerpt text (criterion 6).
- `git status` in the worktree shows no `issues/` artifacts.

## Operator actions

- `add CONTEXT7_API_KEY to .env` — optional bearer token for the context7 connector (raises anonymous rate limits); obtain from the context7 dashboard. Absent today; the connector works unauthenticated, so this is not blocking.
