# Q3: Loading Exactly What a Step Needs — Slot C

Base checked: `origin/main` (`49106eb475`). Read-only; no paid calls.

## 1. Most Elegant Approach: Pick `(d) + (a)` + Unpin Fixed Kit Docs

- **How it works today:** A skill already has a frontmatter map telling the loader which reference files each step gets (`dev-build-astro/SKILL.md:163-200`, pasted by `context-build.ts:251-341`). Today that map hands out whole giant handbooks, and `kit/contracts.md` (19.8 KB) + `kit/quickref.md` (7.9 KB) ride along on every single step (`context-build.ts:261-268`).
- **Compare options:**
  - **(d) Shorten subroutine text first (BEST FIRST MOVE):** In `page-assembly-prep`, the step's own instructions are 103 KB while libraries are 74 KB (`semi-reply-merged.md` Q3) — trimming bloated step text cuts the biggest piece directly.
  - **(a) Split large libraries into small topic files + map only what each step uses (BEST FOR LIBRARIES):** Uses the existing frontmatter map with **zero new loader code**. Also move `kit/contracts.md` and `kit/quickref.md` from always-on fixed text to per-step mapped files.
  - **(c) Section selector inside one file (REJECT):** Adds a new markdown-heading parser that breaks whenever a heading is renamed; adds machinery where splitting plain files works.
  - **(b) Hard per-file size cap (REJECT as a standalone rule):** Forces awkward splits without removing unused text.
- **Pick:** Do **(d) shorten subroutines** + **(a) split multi-topic libraries and move fixed kit docs into the existing map**. Zero new code, zero risk of an agent forgetting to read a required rule.

## 2. The Split Rule (For Authors)

- Split a library only when different steps read different sections: put the shared rules in `<topic>-core.md` and each step-only section in `<topic>-<part>.md`, then list only the pieces each step actually uses in `SKILL.md` `context_loading.targets.subroutines.<sub>.libraries`.
- Each piece covers one job with no duplicate text across files; never chop a single-job file just to hit a byte number.

## 3. Worked Example: `dev-build-astro/libraries/content-separation-patterns.md`

- **Today (`git show origin/main:.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`):** One **26.9 KB** (27,550 B, 648 lines) file mapped by **18 subroutines** across **8 routes** (`SKILL.md:163-200`). Inside it sit three separate topics:
  1. Core JSON separation (lines 1–234: `# Content Separation Patterns`..`## Benefits`) = **7.4 KB** (`7,574 B`).
  2. `## Advanced: Dynamic Imports with import.meta.glob` = **6.1 KB** (`6,231 B`).
  3. `## Overflow Rendering Pattern` = **13.4 KB** (`13,715 B` — half the file).
- **What the 18 subroutines actually use** (Python scan across `origin/main:.claude/skills/dev-build-astro/subroutines/*.md`): only **2** mention `import.meta.glob` (`phases/post-build-gate`, `phases/whole-skill-default`), only **4** mention `overflow` (`phases/component-build`, `phases/page-assembly`, `phases/post-build-gate`, `phases/whole-skill-default`), and `phases/content-rendering-helpers` references none of the file. **14 of 18 steps** carry 19.5 KB of rules they never touch.
- **After splitting into 3 plain files (no loader change):** `content-separation-core.md` (7.4 KB), `content-separation-glob.md` (6.1 KB), `content-separation-overflow.md` (13.4 KB).
- **New `SKILL.md` map lines:**
  - `phases/layouts`, `apply-change`, `site-annotations`, `data-extraction-finalize` steps: `[libraries/content-separation-core.md]`
  - `phases/component-build`, `phases/page-assembly`: `[libraries/content-separation-core.md, libraries/content-separation-overflow.md]`
  - `phases/post-build-gate`, `phases/whole-skill-default`: all 3 files; `phases/content-rendering-helpers`: drop mapping.
- **Bytes per route for this library (before -> after):**
  - `page-assembly-prep`, `data-extraction-finalize`, `apply-change`, `site-annotations` (4 routes): **26.9 KB -> 7.4 KB (-19.5 KB, -72%)**.
  - `component-build`: **26.9 KB -> 20.8 KB (-6.1 KB, -23%)**.
  - `default`, `page-assembly-finalize`, `build-verify` (3 routes): **26.9 KB -> 26.9 KB** (actually use all 3).

## 4. Size Rule Question (Under `signposts 4a`)

- **No new hard byte cap per file or lower dispatch blocker.** A low hard cap is a form check that either blocks real work at dispatch or forces artificial file splitting (`framework-lean/forks/signposts.md` `## Taken` `4a`).
- **What stays & stops regrowth:** Keep the existing 280 KB technical safety ceiling (`context-pages.ts:7-8,120-136`, checked at verify time by `.claude/hooks/tests/batch-size-fit.test.ts`) so dispatches cannot overflow the 10-page transport. Prevent bloat without blocking via: (1) a 2-line split rule in `.claude/skills/AREA.md`, and (2) a **non-blocking** per-route size table printed in verify/review flagging routes > 100 KB or libraries > 15 KB for `check-issue` review.

## 5. Cheapest Proof That a Leaf Worked

- **Free check (every leaf):** Run `context-build.ts` before/after to record the per-route byte table and confirm `checkFit` (`context-pages.ts:120-136`) stays green.
- **Cheapest real proof:** Run **one common heavy route** (e.g., `page-assembly-prep`) and **one small rare route** (e.g., `apply-change`) on one fixed fixture before vs after, verifying (a) the same build/render gates pass, and (b) **total session tokens and turn count** (from session JSONL) go down — proving smaller start text did not cause extra search turns.

## 6. Quick Check on N3 (`operator: "n3 ok"`)

- **P1–P11 approved & `session-lease` goes (5/5 wrong):** Agree.
- **Correct `browser-path-policy`:** Do **NOT** block `claude-in-chrome` in `.claude/hooks/infrastructure/browser-policy.ts:39` — `IGNORED_BROWSER_SKILLS = new Set(['claude-in-chrome'])` is intentional so `arch-competition-reader` / `local-landing-services` Google reads work, while personal Chrome tool calls are already protected (`onFailure: block`) by `pretool/pretool-personal-browser.ts` (`.claude/settings.json:149-156`). `browser-path-policy` only regex-checks skill names (`browser-policy.ts:38`, form); under "remove over add", **cut `browser-path-policy`** and keep `pretool-personal-browser.ts` under P9.
- **Correct client-name word split:** A's line ("is not added") is backwards — `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts:258-286` **already** splits `config.client.name` into every `>=2`-char word (`source.split(/[^A-Za-z0-9]+/)`). Leaving today's code untouched **keeps** the word split (with its `subjectTokens` exemption); if we want full-name/domain-only, that is a cut, not an omission.

## Research

- **Gabriel Anhaia**, *"Your CLAUDE.md Is Eating Your Context. Keep Agent Memory Under a Token Budget"*, DEV Community (`dev.to`), **2026-10-15**:
  > "You pay twice. Once in tokens on every session, and again in rules followed less reliably because they compete with each other."
  - Explains why splitting multi-topic handbooks into small per-step cards cuts both token cost and rule interference without hiding required rules behind optional reads.
