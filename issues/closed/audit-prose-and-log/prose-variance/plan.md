# Plan: prose-variance

Direct synthesis. `debate: no` in `state.yaml`, no positions or rebuttals. Source is `brief.md` plus locked `design.md` (keep the variance check, measure real paragraphs only, decision 1a). Design wins on conflict; none found.

## Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkLlmTic` (:844), `stripHtml` (:727), `allHtml` (:683), `coefficientOfVariation` (:1234), `node-html-parser` use (:781, :1025)
- `.claude/skills/test-audit-satellite-network/scripts/check-llm-tic.ts` — thin wrapper, halt owner
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `siteFixtureHtml` (:355), `writeBaseConfig` (:300), LLM cases (:2192)
- `.claude/skills/test-audit-satellite-network/data/llm-tic-bans.json` — banned list, unchanged
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-llm-tic.md` — agent doc to update
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` — threshold table, verify no change needed
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` — grounding; useful precedent is `contrast-core.ts` `directText` for parser text extraction

## Decisions

- D1: Thresholds stay `sentence_length_variance_min 0.35`, `max 0.85`. No config or calibration change.
- D2: Banned-word path is untouched. It keeps `stripHtml(allHtml(siteRoot))` whole-visible-text counting.
- D3: Variance input is leaf block texts only. Selector `p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, figcaption, dt, dd, button, nav a, header a, footer a`, parsed per HTML file with the existing `node-html-parser` v6 dep. Drop any match that contains another match (`el.querySelector(SELECTOR) !== null`) so nested blocks such as `blockquote > p` count once. Take `el.text`, trim, drop empties.
- D4: Sentence split per block. Match `/[^.!?]+[.!?]/g` on each block, count words per match with the current `/[a-z0-9]+/g` on lowercased text, drop zero lengths. Unterminated tails (nav labels, `Client`, copyright lines) never count.
- D5: Halt guard unchanged. If `lengths.length > 1` and CV is outside `[min, max]`, halt `LLM_TIC_DETECTED` with `sentence_length_variance:${variance}`. Zero or one sentence passes.
- D6: Fixture extension is additive. Add optional `navLinks` / `footerLinks` (or equivalent) to `SiteOptions` and render `<nav>` / `<footer>` in `siteFixtureHtml` only when set. Existing fixtures keep their HTML shape except for the C3 second-sentence repair.
- D7: Every default-threshold fixture that relied on link-text merge gets a real second sentence with in-band variance (short 5-6 words plus long 12-15 words, CV roughly 0.4-0.7). Fixtures that already override variance to `0-100` are left alone.
- D8: No new dependency, no tokenizer change, no halt-code change. `TOKENIZER_VERSION_MISMATCH` guard on `node-html-parser` v6 stays as is.

## Needed interfaces

```ts
const PROSE_BLOCK_SELECTOR: string;
function proseBlockTexts(html: string): string[];
function sentenceLengthsFromBlocks(blocks: string[]): number[];
```

`checkLlmTic` keeps its signature. It calls the two helpers over `htmlFiles(siteDist(siteRoot))` for variance and keeps the existing `stripHtml` path for bans. Both helpers are pure, typed, and reuse `coefficientOfVariation`.

## Acceptance criteria

- C1: Lengths come only from D3 blocks split per D4. Unterminated segments never count. Bans still use whole visible text.
- C2: `sentence_length_variance_min` and `_max` values are unchanged in code, config, and docs.
- C3: `run-fixtures.ts` holds: (a) ordinary 2-sentence prose plus nav plus 20-link footer passes at default thresholds; (b) uniform robotic prose halts `LLM_TIC_DETECTED`; (c) one-word nav/footer labels alone do not count as sentences; (d) prior merge-dependent pages carry a real second sentence.
- C4: `bun run test:audit-satellite-network` passes; report records the command and exit code.
- C5: `bun run hooks:parity` and `bun run contracts:verify` pass.

## Ordered checklist

1. `audit-core.ts` — add D3/D4 helpers, rewire only the variance half of `checkLlmTic` (C1, C2).
2. `run-fixtures.ts` — add `navLinks`/`footerLinks` options, add C3a/C3b/C3c cases, apply C3d second-sentence repair to default-threshold single-sentence pages (`Distinct fixture`, Alpha/Beta, Canonical, Home/Nested client-link pages, Local QA answer text) (C3).
3. `subroutines/validation/check-llm-tic.md` — Steps 2-3 state prose-block variance versus whole-text bans (docs).
4. Grep `SKILL.md`, `quickref.md`, and the subroutine doc for every variance claim; leave threshold numbers alone (C2, docs).
5. Run C4 then C5 verification below, record outputs verbatim.

## Verification

- `bun run test:audit-satellite-network` — must exit 0; record command plus exit code in the report.
- `bun run hooks:parity && bun run contracts:verify` — must exit 0.
- Targeted proof: new 20-link footer case passes while the same prose with uniform sentence lengths halts; nav-only page yields zero counted sentences.

## Docs affected

- Agent doc `.claude/skills/test-audit-satellite-network/subroutines/validation/check-llm-tic.md` — update Steps 2-3 for prose-block variance.
- No human operator doc changes; thresholds and handoff shape are unchanged.

## Credentials

None. Brief and design name no secret; no `.env` variable check applies.

## Open limitation

Prose placed directly in an unlisted container (`div`, `section`, `main` without `p`) is ignored by variance while still counted for bans; abbreviations split naively on `[.!?]`.

## Dependencies

None.

## Implementation notes (2026-09-28)

- N1: worker changed-test command is the resolved `test_changed` with `AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625` (refines C5 and checklist step 5).
- N2: the fixture unit also runs `bun run test:audit-satellite-network` as C3 red/green evidence; B reruns it as the full suite after every worker worktree is removed (refines C4).
- N3: workers commit only owned paths on detached worktrees, never files under `issues/`, never an empty commit (refines checklist order).
- N4: temporary proof scripts are deleted before commit (refines verification).
- N5 (2026-09-28 repair, review-A F1): delete the `SENTENCE_VARIANCE_OUT_OF_BOUNDS` line from `check-llm-tic.md` Halt Conditions; the code has zero emitters and the variance halt is `LLM_TIC_DETECTED` with `sentence_length_variance:` detail. `TOKENIZER_VERSION_MISMATCH` stays (real, emitted at `audit-core.ts:341-342`). No criterion weakened (refines checklist step 4).
