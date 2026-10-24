# Rebuttal: admin-continuity (slot C), 2026-10-21

One disagreement.

## D1. Q3 3a ("keep the lock, GitHub removal is Off route") is not a stable disposition

A local GitHub removal cannot persist as a divergence the framework can ignore, because the framework owns the file it was made in. The pattern ships `authProviders: [github()]`, and a convert rerun regenerates `astro.config.mjs` from that pattern. The rerun first halts on the generated-file hash check, whose own fix text is "revert the edit or delete .emdash/written-hashes.json to re-convert". Either path erases the removal: revert restores `github()` by hand, delete-and-rerun restores it by generation, with no operator decision recorded at that moment. So the site oscillates instead of sitting Off route, and Q3 returns at the first convert rerun on clinique-la-roya. That is why the question B and C raise needs an operator answer now, while the divergence is one site and known, rather than closure by route status.

Evidence: better-than-training, `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (`authProviders: [github()]`), `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (regenerates `astro.config.mjs` from the pattern), `scripts/lib/convert-fit.ts` (`generatedFileFindings`, `GENERATED_FILE_CHANGED` fix text), all read 2026-10-21.
