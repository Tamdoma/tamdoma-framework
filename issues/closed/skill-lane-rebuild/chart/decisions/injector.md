# What is the single context-loading mechanism for a forked skill?

## Question
Seed D4: one shared injector script called from one `!` line, reading the skill's frontmatter `context_loading` map and the handoff on disk. Port the consumer repo's inject-context.ts or write fresh (DB8)? Is `context_loading` kept as injector data (A15) or deleted (A3)?

### Carries
- Seed A15 withdraws A3's deletion of context_loading.

## Findings
- (both) No `_shared/scripts/`, no injector, zero `!` lines in any SKILL.md on main.
- (B) 21 skills carry `context_loading` today.
- (B, DB8) The consumer version encodes F11 (repo root from import.meta.dir, never cwd or CLAUDE_PROJECT_DIR) and F19 (a listed file that does not exist is an error). A fresh write risks re-learning both.
- (A, F7) Measured: injector on dev-build-astro with one phase selected emits 3 libraries, not the 13-library full set. Cache-read tokens fell 40x from runtime reads to injection (F15).
- (B, P4) write-batch.SKILL.md under issues/history is the only in-repo copy of the reference shape. Pattern, not port source.

## Resolution
Operator 2026-09-12: "8a - but make sure to check it will work here. No blind copying. Maybe that solution isn't the best | 10a". Port the consumer inject-context.ts as the starting point, but verify it against this repo before shipping. Known differences found on read (A, 2026-09-12): the consumer script selects subroutines from `handoff.subroutines`, which Q11 removes from the handoff, so the route input must change; it hardcodes a workspace-to-principles map that must match this repo's `_principles/` folder; it uses `libraries.required` as a fallback when `context_loading` is absent (48 skills); write-batch.SKILL.md uses `${CLAUDE_PROJECT_DIR}` in its own `!` lines although F11 says that variable was unset in expansion, so the port must use only the script's own-location root. Conditional per-unit-type injection is standard for every batch skill. Q9 (context_loading) still open pending explanation.

Operator 2026-09-12: "9a". Keep `context_loading` as the single subroutine-to-libraries map. The 48 skills that only carry a flat `libraries.required` list get a `context_loading` table in the injection issue so no skill injects its full library set by default.
