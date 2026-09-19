# Brief 2: dev-build-astro `docs:` adoption + dev-assemble-batch worker contract

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-lookup-points`. All paths below are relative to it. Read `ponytail.md` in this skill folder before editing.

## 1. Goal

Implement plan D5 and D9: `dev-build-astro` declares its `docs:` list, its three named subroutines gain preload/boundary lines, and `dev-assemble-batch` states the no-preload / one-lookup-turn worker contract.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/SKILL.md` frontmatter gains a `docs:` list (at most five entries) covering the libraries its subroutines make version-sensitive decisions about:
   ```yaml
   docs:
     - library: astro
       query: upgrade and configuration
       version_source: installed:astro
       source_url: https://docs.astro.build/en/upgrade-astro/
     - library: svelte
       query: component API and hydration
       version_source: installed:svelte
     - library: tailwindcss
       query: plugin registration
       version_source: installed:tailwindcss
     - library: "@astrojs/sitemap"
       query: sitemap integration configuration
       version_source: installed:@astrojs/sitemap
   ```
   (Queries may be tightened; entry count ≤5 and the four libraries stay.)
2. `subroutines/phases/environment-check.md` gains a preload step at the start of `## Process` (before Step 1): invoke `connectors/context7` once per entry in the skill's declared `docs:` list, resolving `installed:<pkg>` from `<output_path>/node_modules/<pkg>/package.json` `.version`, else the declared spec in `<output_path>/package.json`, else `ASTRO_BASELINE` in `kit/astro-baseline.mjs` (astro only); keep the returned evidence blocks in context for the run. It also names the dependency-selection boundary call: before choosing to skip setup (Step 4 table) and whenever the installed astro version differs from `ASTRO_BASELINE.astro`, invoke `connectors/context7` with the real question and resolved version when the preloaded evidence does not answer it.
3. `subroutines/phases/plugin-dependency-setup.md` names its boundary at Step 5 (Install Missing Packages): installing a catalogue plugin is the dependency-selection boundary — before installing, when preloaded evidence does not cover the plugin's install/registration contract for the detected Tailwind major, invoke `connectors/context7` with `library: <plugin package>`, `query: <install/register question>`, `version: <catalogue or installed version>`, `boundary: dependency-selection`.
4. `subroutines/phases/component-build.md` names its boundary at Steps 4/6 (Convert HTML to Astro / Handle OverflowContent): a version-sensitive API use or an unsupported/erroring pattern during conversion or overflow wiring triggers one `connectors/context7` call with the real question and resolved version when preloaded evidence does not answer it.
5. Every boundary invocation in these docs names which boundary it is at (per the shared rule) and states the log-metadata-only rule: the execution log records `{library, source_id, requested_version, evidence_version, fetched_at}` per lookup, never the excerpt.
6. `.claude/skills/dev-assemble-batch/SKILL.md` Work section (:43-55) gains: the injected context carries the parent's `docs:` declarations; the worker performs no preload; when a boundary question (dependency selection or upgrade, version-sensitive API use, unsupported or erroring pattern) arises from turn-1 content, the worker may insert at most one lookup turn between turn 1 and the write turn — one `connectors/context7` invocation with the real question and resolved version — otherwise exactly two turns; the log's `Turns:` line reflects the actual count and records lookup metadata only, never excerpts.
7. `bun run hooks:parity && bun run contracts:verify` green; `bun run hooks:selftest` green (doc-shape scans cover these files).

## 3. Read-first list

- `.claude/skills/dev-build-astro/SKILL.md` — frontmatter end (before `routes:`), subroutine catalog rows for the three phases
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — `## Process` start :46-50, Step 4 decision table
- `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md` — Steps 3-5 :60-91
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — Steps 4/6 :102-130
- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs` — `ASTRO_BASELINE` constant
- `.claude/skills/_shared/subroutines/connectors/context7.md` — the contract (inputs `library`/`query`/`version`/`source_url`, evidence block, `DOCS_UNAVAILABLE`, never halts)
- `.claude/skills/dev-assemble-batch/SKILL.md` — two-turn contract :43-55
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- `dev-build-astro/SKILL.md`: `docs:` frontmatter block only; no body changes needed.
- `environment-check.md`: new "Step 0: Documentation preload" subsection under `## Process` plus one boundary paragraph near the Step 4 decision table.
- `plugin-dependency-setup.md`: one boundary paragraph at Step 5.
- `component-build.md`: one boundary paragraph covering Steps 4 and 6.
- `dev-assemble-batch/SKILL.md`: extend the turn contract paragraph; keep the log format block, adding that `Turns:` counts the optional lookup turn.
- Boundary names (fixed vocabulary): `dependency-selection`, `version-sensitive-api`, `erroring-pattern`.

## 5. Do-not, reasons and exceptions

- Do not change the connector contract or `_principles.md`/`README.md` — merged sibling owns the contract; brief 3 owns the rule text.
- Do not add `docs:` to `dev-assemble-batch` frontmatter — declarations live on the parent (`dev-build-astro`) and reach workers through injected context.
- Do not add new subroutines, scripts, or gates — these are doc-level invocation instructions only.
- Do not exceed five `docs:` entries — the cap is the design's.
- Do not regenerate `checksums.json` — B does that last.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: scope stays in the five owned files; doc-level changes only; any blocker returns a mismatch, not a workaround.

## 6. Ordered steps

1. `dev-build-astro/SKILL.md` `docs:` frontmatter.
2. `environment-check.md` preload step + boundary paragraph.
3. `plugin-dependency-setup.md` boundary paragraph.
4. `component-build.md` boundary paragraph.
5. `dev-assemble-batch/SKILL.md` turn contract.
6. Run the commands in section 7; paste results.

Advisory size: ~5 files, under 20 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c`, plus `bun run hooks:selftest` since doc-shape scans cover edited skill docs.

## 8. Done-when, evidence and report

All criteria verified; command output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
