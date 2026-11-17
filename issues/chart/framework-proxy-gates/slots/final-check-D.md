# Final check D: framework-proxy-gates

Nothing new was read. (r) marks a reader's line from 2026-11-17 that I did not re-open. `S/` = `.claude/skills/`, `A/` = `S/dev-build-astro/`.

- P1 V10, wrong fact. The error-page title tokens are not a capture check. They test citation titles in `S/arch-discover-providers/scripts/build-pools.ts:165-182` (r) and halt `POOLS_SOURCE_REJECTED`. So they print for the pool research session, in S7's file, not for a "capture model" in S6. The list has six tokens, including 'access denied', 'forbidden' and 'page not found' (r).
- P2 V8 and S9, missing step. A thin read returns shared 0 (`S/arch-create-ia/scripts/ia-plan.ts:221`, r). If S9 only drops `thin` from the keep list (`:232`), every thin pair becomes `model`, including pairs with 0 or 1 shared pages that the operator's band keeps. S9 must compute the real shared count for thin reads. "ia-plan.ts only" also leaves out the test that reads the bands (`.claude/hooks/tests/ia-spine.test.ts:2435`, r).
- P3 Shared file, no blocked-by: `A/SKILL.md`. It states the URL-synthesis rule S3 judges (`:489`, r) and the fidelity gate route S4 changes (`:314`, r). S3 and S4 each state they do not edit it, or one is blocked-by the other.
- P4 Shared file, no blocked-by: `A/subroutines/phases/whole-skill-default.md`. S3 owns the 50% halt there (`:625`). That text is the extraction coverage ratio (`:611`, r), the same step S1 changes. S1 states it does not edit the file, or S3 is blocked-by S1. Low confidence.
- P5 Shared file, no blocked-by: `S/arch-discover-providers/SKILL.md`. It documents `min_providers` (`:24-26`, r), which S7 changes. If it also documents the capture floor, S6 edits it too. Each states whether it edits the file. Low confidence.
- All other [corr] lines and the leaf order: none. `content-extraction.md` is touched by S1 (`:234`, r) and S2 (`:214`), and S2's blocked-by S1 covers it.
