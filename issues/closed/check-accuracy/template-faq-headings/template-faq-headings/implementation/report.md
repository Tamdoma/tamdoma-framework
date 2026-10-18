# Implementation report: template-faq-headings

Mode: serial-solo (plan U1 only; `implement: subagents` but one unit per wave → A implements, no workers).

## Branch state

- Base (`AKROGON_BASE`): `96edc7a12f6df5e56cc28ecaf29257bc13189f80` — refreshed from `origin/main` at pass start (rebased `f0e52bdd8` → `2681c8f96`, no conflicts, one prior+new base pair: `916a0e59b` → `96edc7a12`).
- Head: `a9172643cee8dfc8eb57fdd7bce47abe6d9bc2fe`.

## Changed files

| Commit | File | Change |
|---|---|---|
| `2681c8f96` (tests, plan.synthesis) | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/synthetic-faq-lead-ins/` | new synthetic fixture: writer copy with faq + `**Lead-in.**`/colon/plain list items, composition, post-fix golden |
| `2681c8f96` | `.claude/hooks/tests/extract-template-family-spine.test.ts` + `fixtures/composition-spine/extract-script/*.json` | real-case criterion-5 test: script over recorded writer copy + stage-2 composition, byte-golden diff, `verify-composition-coverage.js` consumer check |
| `a9172643c` | `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` | D1 `case 'faq'`: `entry.heading = sectionHeading` before `items`. D2/D3 `splitTitleDescription`: leading `**X** rest` splits title/description before the `**`-strip + colon/em-dash split; fallback paths unchanged |
| `a9172643c` | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/services/electrical.json` | existing golden gained `"heading": "Electrical FAQs"` — outdated expectation under criterion 1 (`Test-Change:` trailer on commit) |
| `a9172643c` | `.claude/skills/_shared/schemas/section-shape-contract.ts` + `.md` | faq `extractor_projection` line updated to name the heading projection (plan D6; `.md` is the hand-maintained mirror) |

## Commands run

- `akrogon run-check --name 'synthetic-fixture' -- bun run test:extract-template-family` on `a9172643c`: `check synthetic-fixture: 0` → `implementation/check-synthetic-fixture-1792269665134-4029467.log` (`[PASS] extract-template-family fixtures verified`, all 24 fixtures). Proves criteria 1–4: golden asserts `faq.heading`, lead-in title/description split, colon split and plain item unchanged, no duplicated writer text.
- `akrogon run-check --name 'spine-golden' -- bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` on `a9172643c`: `check spine-golden: 0` → `implementation/check-spine-golden-1792269666720-4032982.log`. Proves criterion 5: extracted JSON byte-equal to recorded goldens (unaffected sections kept), `verify-composition-coverage.js` exit 0 on the emitted project.
- Earlier red run on the fix head: `check synthetic-fixture: 1` → `implementation/check-synthetic-fixture-1792269640972-4010980.log` — `pass-three-families/electrical.json` golden lacked the new `faq.heading`; the produced output was inspected (only `+ "heading": "Electrical FAQs"` vs old golden), the outdated golden was updated, rerun green above.
- `akrogon verify` on `a9172643c`: `green` (`verify cheap: 0` → `implementation/check-cheap-1792269722020-4046834.log`). `merge_checks` deferred to merge per plan (no whole-run criterion).

## Criterion coverage

1. faq `heading` = section H2 — proven by synthetic golden (`"heading": "Plumbing FAQs"`).
2. `**Lead-in.** body` split — synthetic golden item `{title: "Drain clearing.", description: "Clogs removed same visit."}`.
3. Colon split + whole-text fallback unchanged — synthetic golden items 2–3 byte-asserted; no other fixture moved.
4. No writer text lost — byte-equal golden: each lead-in/body appears exactly once across title/description.
5. Unaffected sections + downstream check — spine test above.

## Notes / limitations

- D4 from the plan held: the lead-in's trailing period stays in `title` (components render `title` verbatim).
- `check-extracted-entries.js` is not the script's downstream reader (its agent-path certification rejects raw-markdown blocks); plan D5 covers this. Stage-6 recordings untouched.
- No env values, grants, or slow runs involved.
- No known limitations; all five done-criteria verified on the committed head.
