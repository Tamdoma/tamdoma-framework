# Brief 3: reference files, SEO titles, mockup-refine (U3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/website-writing-brief-u3` (detached at `08a6c3a0d`). Edit only there. Run `bun install --frozen-lockfile` there first.

## 1. Goal

Shared journey references stop governing page copy. SEO title guidance becomes one sentence. Client-approved mockup-refine wording lands word for word with an approved marker. Plan decisions D8, D11 and the mockup-refine part of D9.

## 2. Acceptance criteria

1. `.claude/skills/_shared/libraries/seo-conversion-manual.md` is deleted, and `grep -rn "seo-conversion-manual" .claude docs` returns nothing outside `tests/fixtures/` history.
2. `usability-readability.md` keeps scannability (as an analysis lens), the Krug section and the Nielsen heuristics. It contains no readability hard limits, no "Always" copy-style list, no word or sentence caps and no claim that it governs page copy.
3. `r1-r7-execution-method.md` contains no 12-principles section, no evidence table, no paragraph limits, no reconciliation or composition order, and no claim that it governs page copy. It keeps the worldview-seed line (old :521), the R1 audit row (old :79) and the manifesto length line (old :251).
4. None of these three files nor the repaired references contain: SPO, Trojan Horse, Russian Doll, Citation Nugget, Entity Anchoring, Bursty, Token Proximity, Simulated Specificity, Double Duty, "45 words", "21+ words", vectorized, "12 principles".
5. In each of the three `test-audit-technical-seo/subroutines/planning/*meta-tag-generation.md` files, the title template table, the "50-60 characters" length line and the length checklist item are replaced by: "The SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and is persuasive." No `[Primary Keyword]`, `[Primary Value Prop]` or `[Store Name]` template row remains. Separator, brand-position and uniqueness lines that are not length or template rules stay. Meta description guidance stays.
6. `whole-skill-mockup-refine.md` Step 7: a `content` annotation whose comment gives the exact new wording is a client-approved replacement. That literal is written byte for byte to the HTML working copy and to the writer page, wrapped in the writer page by `<!-- approved: client, <annotation id or fingerprint>, <YYYY-MM-DD from snapshot pulledAtIso> -->` on its own line before and `<!-- /approved -->` on its own line after. The manifest entry for that page records `approved: true`. A content edit without a literal is derived under the writer brief (`.claude/skills/write-content/libraries/writer-brief.md`, which U1 creates) and gets no marker. The step never paraphrases an approved literal.

## 3. Read first

- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/website-writing-brief/plan.md` (D8, D9, D11, N3).
- `.claude/skills/_shared/libraries/{seo-conversion-manual,usability-readability,r1-r7-execution-method,journey-strategy-methodology,report-build-method}.md`.
- References to repair: `journey-strategy-methodology.md:16,31`, `report-build-method.md:11`, `usability-readability.md:14`, `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-reach.md:31,36`, `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/reference-7r-audit/reach.md:14`.
- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:115-175`, `national-meta-tag-generation.md:118-185`, `ecommerce-meta-tag-generation.md:118-186`.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` (whole, 257 lines; classification :153-162, Step 7 :176-185, Step 8).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `.claude/skills/_shared/libraries/{seo-conversion-manual,usability-readability,r1-r7-execution-method,journey-strategy-methodology,report-build-method}.md`, `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-reach.md`, `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/reference-7r-audit/reach.md`, the three meta-tag-generation files, `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`. No prerequisites. No shared test resource. Wave 1 with U1 (write-content skills) and U2 (hook files).

- Delete `seo-conversion-manual.md` (47 lines, all page-copy mechanics). Each reference is removed, or replaced by the remaining lens it served when the sentence still needs one. Readers of `usability-readability.md` and `r1-r7-execution-method.md` (the build-*.md phases and reference-7r-audit files, `audience-concept-substrate.md:208`) keep working: check each still makes sense after the edits, and edit them only if they now name removed content. If that needs a file outside your owned list, return a mismatch.
- `usability-readability.md`: remove :9 and :11-12 claims, the :14 manual reference, Readability hard limits :16-24 and Always :44-50.
- `r1-r7-execution-method.md`: remove :447-519 and the governs-page-copy claims at :15, :33-34, :232, :447.
- Meta-tag files per criterion 5.
- mockup-refine per criterion 6. Lens snapshots carry no author identity, so every annotation in the round counts as the client's (N3).

## 5. Do-not, reasons and exceptions

- Do not edit `meta-plan-summary.js` or its 60-character cap. It is a check that copy-gates-cleanup owns.
- Do not edit write-content, write-batch, hook code or tests. Other units own them.
- Do not touch `design-create-components` files. They are in the design lane, outside this leaf.
- Do not change the R1 audit row, manifesto length line or worldview-seed line. They audit an existing site or the strategy manifesto, not page copy.
- Do not add a new marker format. Use exactly the D9 marker text, because U1 writes the same text into the writer brief and U5 tests it byte for byte.
- A conflict between this brief and the code returns a mismatch with evidence. Exception: a revised brief from A.

Reasons restated: check ownership by copy-gates-cleanup, unit path ownership, design-lane scope, audit rules that are not page copy, and one marker text shared by three units.

## 6. Ordered steps

1. Delete the manual and repair its six references (criterion 1).
2. Edit `usability-readability.md` and `r1-r7-execution-method.md`, then grep their readers (criteria 2-4).
3. Meta-tag files (criterion 5).
4. mockup-refine Step 7 and any Step 8 line that must record the approved state (criterion 6).
5. Grep the edited files for the criterion-4 names and `50-60`.

Advisory size: about 12 files, under 50 turns.

## 7. Commands

`AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`, plus `bun run skills:scan` and `bun run hooks:verify-libraries`.

## 8. Done-when, evidence and report

Commit your chunk in the worktree (no co-author line). Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
