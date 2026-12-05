# Worker brief U7 — audit: astro env+kit+meta family

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u7` (created detached at lane HEAD 4445b4bcc47df2290d6b272ee114ac7881db6fc8, no prerequisite chunks).

## 1. Goal

Audit every test case in the astro env/kit/meta family and write its verdict table, per plan.md D4, D5, D6, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U7.md` exists and covers every case of these 17 files (owned paths, 1,462 lines, ~47 cases):
  - `.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts` (218, T1 6x — audit FIRST)
  - `.claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs` (116), `committed-site-env.test.mjs` (178), `site-url-env.test.mjs` (34)
  - `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` (83), `link-style-rule.test.ts` (82)
  - `.claude/skills/dev-build-astro/test/mpa-navigation/drift-meta.test.mjs` (58, zero-case), `run-meta.test.mjs` (64, zero-case)
  - `.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts` (24), `nav-closure-resolution.test.ts` (54)
  - `.claude/skills/dev-build-astro/test/scan-helpers-check2.test.js` (145), `scan-helpers-check5.test.js` (96), `scan-helpers-frontmatter.test.js` (47)
  - `.claude/skills/dev-build-astro/test/social-card.test.ts` (93), `social-image-base.test.ts` (28)
  - `.claude/skills/dev-build-astro/test/version-migration/helper-loading.test.mjs` (41), `lifecycle-events.test.mjs` (101, zero-case)
  - `.claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts` (33), `pattern-page-url.test.ts` (86)
- Zero-case files (drift-meta, run-meta, lifecycle-events — node-driven scripts with no bun `test()` calls): inventory as exactly one pseudo-case `file: <basename> (whole-file behavior)` with the shape stated in the reason.
- Every inventory case has exactly one verdict row with valid code and non-blank reason.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant:` evidence.
- Runner verdict sections for: `scripts/verify-nav-closure.js` (test:nav-closure segment), `verify-sitemap.js` (test:sitemap-shape segment — NOTE: the leaf's F1 will edit this runner for runtime generation per plan D12a; verdict its audit-worthiness as it stands), `verify-404.js` (test:sb-404-gate), `prune-sitemap-noindex.js` (test:sb-sitemap-prune), `verify-consent-lifecycle.js` (test:sb-consent-lifecycle), `verify-h1-meta-content.js` (test:sb-h1-meta), `verify-href-gate.js` (test:href-gate), `verify-markdown-leak.js` (test:sb-markdown-leak), `verify-mockup-prefix.js` (test:mockup-prefix), `verify-motion-coverage.js` (test:sb-motion-astro).
- File headers carry `| resources:` and `| scriptline:` annotations.

## 3. Read-first list

- Design.md fork sections + plan.md D4-D8, D12a, D13, D14 binding.
- The files and the astro product sources they exercise; `kit/` files are co-located with the patterns they test.
- `learnings/LESSONS.md` — 2026-09-13, 2026-10-16, 2026-11-01, 2026-12-01.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

No worktree changes. One output file: the verdict table (absolute path above). Format per plan D5. consent-ad-signals touches consent/tracking — judge risk honestly (consent is access-adjacent, not login; money/spend unlikely). social-card/social-image-base read the sitemap fixture tree — note reader facts in reasons where relevant to fixture ownership.

Plants (D6): scratch `/home/ivan/.akrogon/scratch-sbta-U7/`, same procedure; `bun test --isolate ./<path>` `./` prefix; zero-case node files run as `node <file>` or their script body.

## 5. Do-not, reasons and exceptions

- Never edit, delete or commit in the worktree — audit only. No exception.
- Never `git stash` — shared stash corrupts siblings, no exception.
- Never `pkill`/`killall`/pattern-kill — use `akrogon stop-run`.
- Mismatch with evidence instead of scope/format changes; exception: revised brief from A.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in foreground with adequate timeout; denials re-expressed in-grant or mismatch verbatim; no env file paths on command lines.
- Restated: table + plant evidence only.

## 6. Ordered steps

1. Read design fork sections + plan D1-D20.
2. consent-ad-signals first, then the rest: read whole, read exercised source, enumerate cases, git history.
3. Verdicts; risk marks; plants with logs.
4. Runner verdicts after reading each runner.
5. Table completeness self-check.

Advisory size: 17 files, 10 runner verdicts, up to ~45 turns.

## 7. Commands

`bun test --isolate ./<path>` per file; `node <zero-case file>` where applicable; runner invocations read-only or in scratch; `akrogon run-check` on evidence runs. Never `akrogon verify`, never whole lanes.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
