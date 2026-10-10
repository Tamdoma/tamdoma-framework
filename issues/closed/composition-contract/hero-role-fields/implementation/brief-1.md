# Brief-1: U1 writer guidance (hero-role-fields)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields-u1
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/hero-role-fields/plan.md (D1, D3, D4)

## 1. Goal

Writer instructions state the small-H1 hero rule the hero check enforces (plan D1, D3) and stop emitting forced eyebrows (plan D4).

## 2. Numbered acceptance criteria

1. `kit/contracts.md` Render-Ready Field Contract states: the H1 is the bare canonical title rendered small when the design picks the small-H1 hero; the hero hook paragraph is the display line; the value proposition is the supporting text; the CTA line is the button label when the design shows a button; a missing writer line is reported, never filled from props.
2. The hero steps of service-page, location-page, industry-page, and solution-page map hook, value proposition, and CTA line to those slots.
3. `extract-unit-specs.md` Step 2.6c emits no eyebrow for client-gallery or service-area-grid; `kit/templates.md` framing blocks contain no eyebrow lines. Proven by grep showing zero matches in those blocks.
4. `test_changed` from section 7 passes.

Prose only, no test files change. Before/after evidence is the section-3 grep output.

## 3. Read-first list

- The 8 owned files in section 4 (read each before editing).
- Plan D1, D3, D4.
- Design "Display line source (14b 3a)" and "Eyebrow restraint (14b 2a)" paragraphs.
- Copy pattern: `service-page.md` Step 4 hero block shape for the other three unit files.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: none. Paths owned: the 8 files below, nothing else. Shared test resource: none. Wave 1 of 3.

- `.claude/skills/write-content/kit/contracts.md`: extend the H1 hygiene paragraph with the display-line rule (criterion 1).
- `.claude/skills/write-content/kit/quickref.md`: update the H1 row to point at the updated contract.
- `.claude/skills/write-content/subroutines/units/service-page.md`, `location-page.md`, `industry-page.md`, `solution-page.md`: rewrite each Step 4 hero block (criterion 2).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: Step 2.6c drops both eyebrow emissions, keeps headline, subhead, optional cta.
- `.claude/skills/write-content/kit/templates.md`: delete the eyebrow lines in the client-gallery and service-area-grid framing blocks only.

## 5. Do-not, reasons and exceptions

- Do not touch extraction code, the composer, validators, or the spine. They belong to other units; cross-unit edits break the wave.
- Do not change H1 canonical sources or the H1 hygiene bare-title rule. Only the display-line mapping is new.
- Do not invent a new writer headline field. The design forecloses it; the hook paragraph is the display line.
- Do not change scope or an interface on a conflict. Return a mismatch with evidence instead; the exception is a revised brief from A authorizing that change.

Restated: stay inside the 8 files, keep sources and hygiene intact, no new fields, mismatch over scope change unless A revises this brief.

## 6. Ordered steps

1. Read the 8 files; record current hero/eyebrow text (criteria 1-3).
2. Edit contracts.md plus quickref.md (criterion 1).
3. Edit the four unit hero steps (criterion 2).
4. Edit extract-unit-specs.md plus templates.md; run `grep -n "eyebrow" <each file>` before and after to show the framing-block lines gone while unrelated mentions (if any) stay (criterion 3).
5. Run section 7 (criterion 4). Commit only this chunk.

Advisory size: about 8 files and under 20 turns.

## 7. Commands

Run from the worktree root with the supplied base (worker installs dependencies via this command before any other test):

```sh
export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

No other suite. Criterion proof belongs to A.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted grep before/after and the section-7 result. This repo has no `src/test-files.ts` path rule, so no Test-Change trailer applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
