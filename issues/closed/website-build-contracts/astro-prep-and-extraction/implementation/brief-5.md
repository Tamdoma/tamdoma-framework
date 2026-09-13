# Brief 5: SKILL.md wiring + blueprint route

## 1. Goal

Wire the new prepass into dev-build-astro's manifest and declare it on the blueprint data-extraction phases. Plan D2, D7. Leaf criterion 1 (blueprint half).

## 2. Acceptance criteria

1. `SKILL.md` `routes:` gains `data-extraction: [phases/environment-check, prep/shared-data-prepass, prep/compute-content-batch-assignments, finalize/content-extraction-finalize]`.
2. `SKILL.md` gains a local-planning block for `handoff.scope: data-extraction` mirroring the existing `page-assembly` block, naming the same subroutine order and noting the batch step is `dev-extract-batch` worker spawns plus one `extract-template-family.ts` run per template family.
3. The subroutine table gains a `prep/shared-data-prepass` row; `context_loading.targets.subroutines` gains `prep/shared-data-prepass: { libraries: [] }`; `parallel_notes` 5.1b names the prepass.
4. Every blueprint phase with `skill: dev-build-astro` + `scope: data-extraction` gains `route: data-extraction`: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md` (if it has such a phase), and the `_template.md` example. The phase's prose section mentions the prepass.
5. `bun run skills:scan` passes; `bun run contracts:verify` passes.

## 3. Read-first

- `.claude/skills/dev-build-astro/SKILL.md` — routes map (~line 340), subroutine table, context_loading targets, the `page-assembly` scope block to mirror, parallel_notes
- `.claude/workspaces/website/blueprints/local-business-website.md` — `development-data-extraction` phase (~line 127) and its prose section
- `.claude/workspaces/website/blueprints/national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/_shared/scripts/inject-context.ts` — route resolution (argv → blueprint phase `route:` → `default`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- EDIT `.claude/skills/dev-build-astro/SKILL.md`: five edits listed in criteria 1–3.
- EDIT each blueprint file: add `route: data-extraction` to the `development-data-extraction` phase YAML; one-line mention of the prepass in the phase's prose section where one exists.

## 5. Do-not

- Do not add `subroutines:` keys to blueprint phases — `handoff.subroutines` is removed; `route:` is the mechanism.
- Do not touch satellite-network's `per-site-build` (different scope) or any non-`data-extraction` phase.
- Do not edit subroutine docs, the script, or test files — other units own them.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Read SKILL.md sections and the blueprint phases.
2. Edit SKILL.md (criteria 1–3).
3. Edit each blueprint (criterion 4).
4. Run `bun run skills:scan` and the changed-test command (criterion 5).

Advisory size: ~6 files, under 25 turns.

## 7. Commands

`: "AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5" && bun run hooks:parity && bun run contracts:verify` plus `bun run skills:scan`.

## 8. Done-when, evidence and report

All criteria verified; `skills:scan` and changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
