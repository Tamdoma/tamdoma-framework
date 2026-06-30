# Planning Brief — Markdown Leak Walker Coverage

Seed: `issues/open/P-draft-leak-walker-coverage.md`

## User Intent Snapshot

- **Requested change:** Add `table-leak` and `image-leak` detection to the markdown leak walker so raw table and image markdown can no longer ship undetected in built HTML.
- **Outcome sought:** When a writer's table or image markdown survives unrendered into `dist/**/*.html`, the `markdown-leak-dist` gate fails with a diagnostic pointing at the leaked syntax — instead of passing clean.
- **Why this matters now:** A production deployment shipped pages with visible `| col | col |` table text and `!`-prefixed broken image fragments; the walker passed both. The walker's contract says it *proves* writer markdown rendered before HTML ships, and that promise is currently false for two standard features.
- **Constraints and exclusions:** Framework-only change to the shared walker plus its two consumer gates' fixtures and the contract doc. Does not touch consumer `md()` parser internals. Does not introduce a markdown library. Does not add blockquote / horizontal-rule / nested-list patterns.
- **Decision trigger:** Both new patterns land in `LEAK_PATTERNS`, both consumer self-tests fail on new negative fixtures and pass on new positive fixtures, the contract doc lists the new matched syntax, and every existing fixture still passes.

## Scope

Framework surfaces in scope:

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — the `LEAK_PATTERNS` array (add two rules).
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` — contract doc matched-syntax inventory.
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/{fail,pass}/dist/index.html` — negative + positive fixtures.
- `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/{fail,pass}/dist/index.html` — negative + positive fixtures (both consumer corpora, per the grill decision).

Both consumer gate scripts (`dev-build-astro/scripts/verify-markdown-leak.js`, `dev-create-pitch/scripts/verify-markdown-leak.js`) import the shared walker unchanged — no logic edit there; only their fixtures grow.

## Non-Goals

- The consumer-side `md()` parser feature coverage (already fixed app-locally).
- Replacing the hand-rolled parser with a markdown library.
- Detecting the `!`-immediately-before-`<a>` rendered-fragment shape (see Decision Framing fork 1 — explicit non-goal this issue, recorded as a known residual gap).
- Documenting a minimum required `md()` feature set (grill decision: out of scope — carried as a separate follow-up, see `## Done Means`).
- Blockquote, horizontal-rule, and nested-list patterns.

## Deliverables

1. Two new `LEAK_PATTERNS` rules: `table-leak`, `image-leak`.
2. Updated negative fixtures (leak present → gate fails) in both consumer corpora.
3. Updated positive fixtures (properly rendered table + image → gate stays clean) in both consumer corpora.
4. Updated `markdown-leak-walker.md` matched-syntax inventory.

## Inputs Reviewed

- Seed report `issues/open/P-draft-leak-walker-coverage.md`.
- Live walker `index.js` and contract `markdown-leak-walker.md`.
- Both consumer gate scripts and their `fixtures/markdown-leak/{pass,fail,empty}` corpora.
- `_shared/constants/writer-content-attributes.json` (the allowlisted attribute set the walker also scans).

## Findings

- **The walker scans two surfaces:** visible text between tags (`scanTextSegments`) and the allowlisted writer-content attributes `alt`, `title`, `aria-label` (`scanAttributes`, from `_shared/constants/writer-content-attributes.json`). Raw table/image markdown leaks as *visible text*, so both new rules target the text-segment surface. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)
- **Internal-URL image leaks are already caught.** The existing `markdown-link-leak` rule `/\[[^\]]+\]\(\/[^)]+\)/g` matches the `[alt](/url)` substring inside `![alt](/url)`. So a leaked image with a `/`-relative URL already fails the gate today (as a `markdown-link-leak` finding). The real uncaught case is **external-URL** images (`![alt](https://…)`), which that rule deliberately skips by requiring a leading `/`. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)
- **The production image shape was `!<a>…</a>`, not raw `![alt](url)`.** The 11 blog posts rendered the link and dropped the image marker, leaving a stray `!` adjacent to a real anchor. That residue contains no `![alt](url)` text for any pattern to match, and the text-segment scanner reads text *between* tags, so a trailing `!` is indistinguishable from ordinary `Hello!`. Reliable detection of that exact shape is not achievable in the current architecture — hence it is a non-goal (fork 1).
- **Tables leak as raw pipe text.** Writer tables extracted into JSON then rendered through a parser without table support survive as literal `| a | b |` plus a `|---|` separator line in visible text. The separator row is the high-signal anchor; bare pipe rows collide with legitimate prose (breadcrumbs `Home | About`, `yes | no`). (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)
- **Stripped blocks are a coverage edge.** `shouldStripBlock` blanks `<script>`, `<style>`, `<pre>`, `<code>` before matching. A table leaked *inside* `<pre>` would be stripped and missed — acceptable, because the real pipeline renders extracted content into normal blocks, not `<pre>`. Recorded so implementation does not "fix" it as a regression.
- **Fixtures are per-consumer, duplicated.** `dev-build-astro` and `dev-create-pitch` each carry their own `pass`/`fail`/`empty` corpus; the shared library has none. New fixtures must land in both (grill decision).

## Decision Framing

Four forks were raised in the planning grill pass and resolved by the operator; they are settled inputs to the consultant positions, not re-open questions.

### Fork 1 — What should `image-leak` match? (settled)

Options were: (a) raw `![alt](url)` for any URL incl. external, (b) also try to catch the `!<a>` fragment, (c) raw `![alt](url)` only as the seed stated.
**Settled: (a).** `image-leak` matches raw `![alt](url)` for **any** URL, closing the external-URL gap the existing link rule leaves open. The `!<a>` rendered-fragment shape is an explicit **non-goal / known residual gap** — flagging it reliably is not feasible in the text-segment architecture. The seed's literal-only framing (c) was rejected because it provably would not catch the real leak; the fragment-catching option (b) was rejected for unavoidable false positives on text ending in `!`.

### Fork 2 — How should `table-leak` avoid false positives? (settled)

Options were: (a) require a separator-row signature, (b) any multi-cell pipe row, (c) require pipe row + separator together.
**Settled: (a).** `table-leak` anchors on the markdown table **separator-row** signature (`|---|`, `|:--|`, `|--:|`, multi-column variants), optionally with an adjacent pipe row. Separator rows effectively never occur in legitimate prose, so this avoids breaking currently-green builds. Option (b) was rejected (breadcrumb/prose false positives, would fail existing passing fixtures); option (c) was rejected because a parser can mangle the separator independently and a header-less raw table is rare.

Sharpened (operator-locked, 2026-06-30 independent-position grill): the separator matcher uses `-+` (one-or-more dashes per cell, not a `{3,}` minimum — GFM permits single-dash `|-|-|`), with outer pipes **optional**, and is **line-anchored** (`gm`, `^…$`) to mirror the existing `heading-leak` rule. The decisive contract is **"the separator line must contain at least one `|`"**: that single requirement catches single-column `| --- |`, outer-pipe-less `--- | ---`, and standard `|---|---|`, while excluding a bare `---` horizontal rule (the HR non-goal) because an HR is never pipe-wrapped. Candidate regex `/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm` — a candidate, not a settled literal; implementation must unit-verify it against the fixture matrix in Workstream A before locking it.

### Fork 3 — Where do the new fixtures live? (settled)

**Settled: both consumer corpora.** Negative + positive table/image fixtures land in both `dev-build-astro` and `dev-create-pitch` `fixtures/markdown-leak/{fail,pass}` sets, matching the existing per-consumer self-test pattern, so both gates are honestly exercised.

### Fork 4 — Document a minimum `md()` feature set? (settled)

**Settled: out of scope.** Keep this issue tight to walker patterns + fixtures + contract doc. The parser-minimum-feature-set idea is recorded as a separate future issue, not part of this contract.

## Judge Synthesis

Both consultants reached the same plan from independent starts, so synthesis is a merge with one formulation locked, not a fork resolution.

- **Spine (full agreement).** Two rules appended to the shared `LEAK_PATTERNS` array — never the consumer gate scripts; `image-leak` for raw `![alt](url)` at any URL with the `!<a>` rendered-fragment shape deferred as a non-goal; `table-leak` anchored on the markdown separator row; fixtures added to **both** consumer corpora; one `markdown-leak-walker.md` matched-syntax edit; the `rule.pattern.lastIndex = 0` reset preserved; prose spot-checks on `Home | About` and `yes | no`. Confirmed against the live walker: `scanHtml` runs `scanTextSegments` + `scanAttributes` over the whole `LEAK_PATTERNS` array, so appended rules need no routing edits (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`).
- **The one delta — `table-leak` breadth — resolved in favor of "≥1 pipe".** Codex's independent position floored the separator at "two separator cells" (`|---|---|`). That silently misses a single-column markdown table whose separator is `| --- |` — the operator locked catching that case in Decision Framing fork 2. The correct contract is not a cell-count floor but **"the separator line must contain at least one `|`"**, which subsumes Codex's `≥2`-cell shape, the single-column `| --- |` shape, and the outer-pipe-less `--- | ---` shape, while still excluding a bare `---` horizontal rule (an HR carries no pipe). Codex's rebuttal-of-rebuttal explicitly accepts this and retires its `≥2`-cell phrasing, so the delta is closed by agreement, not by judge override.
- **Attribute-surface wording converged.** Both sides agreed the appended rules are dual-surface **by construction** (text segments + the allowlisted `alt`/`title`/`aria-label` attributes, each entity-decoded before matching) and that no `scanAttributes` or attribute-allowlist edit is needed or wanted. The plan's "text-surface only" shorthand is replaced with the precise instruction below to avoid implying a per-rule routing mechanism.
- **Candidate regex is now matrix-verified.** The candidate `/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm` was run against the full fixture matrix during the debate: all five positives match (`| --- |`, `--- | ---`, `|---|---|`, `| :-- | --: |`, `|-|-|`); none of the negatives match (bare `---`, `Home | About`, `yes | no`); and the paired header line `| Col | Col |` correctly does not match, so the fail corpus fails strictly via the separator line. It is adopted as the locked literal, with the implementation-time unit assertion retained as a regression guard.

## Decision

Implement the brief exactly as scoped, with the `table-leak` matcher locked to the line-anchored "≥1 pipe" separator contract:

- `image-leak`: `/!\[[^\]]*\]\([^)]+\)/g` — empty-alt-safe, any-URL, appended after `inline-code-leak`.
- `table-leak`: `/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm` — line-anchored, mirroring `heading-leak`; matrix-verified above.

Both rules run on text segments and allowlisted attributes through the existing shared routing; no `scanAttributes` or allowlist change. Fixtures land in both consumer corpora; the contract doc gains table-separator and image syntax. No decision fork remains open — the phase is ready to approve for implementation planning.

## Detailed Checklist

### Workstream A — Walker patterns (`markdown-leak-walker/index.js`)

- [ ] Add `image-leak` rule matching raw `![alt](url)` for any URL (e.g. `/!\[[^\]]*\]\([^)]+\)/g`); accept that internal-URL images may also surface a `markdown-link-leak` finding (double-report is harmless — still a failed gate).
- [ ] Add `table-leak` rule anchored on the separator-row signature, line-anchored multiline (`gm`), mirroring the `heading-leak` style already in the array. Use `-+` per cell (not `{3,}`), outer pipes optional, requiring at least one `|` on the line so a bare `---` HR is excluded. Locked literal `/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm` (matrix-verified in Judge Synthesis).
- [ ] Keep the table-regex unit assertion as a regression guard: **positives** `| --- |` (single col), `--- | ---` (no outer pipes), `|---|---|`, `| :-- | --: |` (aligned), `|-|-|` (single-dash); **negatives** bare `---` (HR non-goal), `Home | About`, `yes | no`; and the paired header line `| Col | Col |` must not match.
- [ ] Preserve existing rule order and the `rule.pattern.lastIndex = 0` reset contract in `collectPatternFindings`.
- [ ] Do not edit `scanAttributes` or the writer-content attribute allowlist; the appended rules still run on allowlisted attributes through the existing shared routing (dual-surface by construction).

### Workstream B — Fixtures (both consumer corpora)

- [ ] Add a leaked table (raw `| a | b |` + `|---|---|`) and a leaked external-URL image (`![alt](https://…)`) to each `fail/dist/index.html` so the negative self-test still fails.
- [ ] Add a properly rendered `<table>…</table>` (no pipe text) and a rendered external-URL image `<img src="https://…" alt=…>` to each `pass/dist/index.html` so the positive self-test stays clean and honestly exercises the external-image case the new `image-leak` rule targets (not only the existing attribute-only `<img alt title>`).
- [ ] Confirm `node verify-markdown-leak.js --self-test` passes for both `dev-build-astro` and `dev-create-pitch`.

### Workstream C — Contract doc

- [ ] Extend the matched-syntax bullet in `markdown-leak-walker.md` to include table separator rows and image syntax.

### Verification & regression

- [ ] Both consumer self-tests green (negative fails, positive passes, missing/empty still fail).
- [ ] Every pre-existing fixture line still passes (no false positive from the new rules against bold/italic/link/heading/code fixtures or the rendered `<img>`/`<a>` content).
- [ ] Spot-check the separator pattern against a legitimate breadcrumb / `yes | no` string to confirm no false positive.

## Acceptance Criteria

- [ ] `LEAK_PATTERNS` includes a `table-leak` rule that fires on a markdown table separator row in visible text.
- [ ] `LEAK_PATTERNS` includes an `image-leak` rule that fires on raw `![alt](url)` in visible text for any URL, including external `https://`.
- [ ] Negative fixtures containing raw table and external-URL image markdown exist in **both** consumer corpora and fail the gate.
- [ ] Positive fixtures with a rendered `<table>` and a rendered external-URL `<img src="https://…">` exist in both corpora and do not trigger false positives.
- [ ] `markdown-leak-walker.md` lists table separator rows and image syntax in its matched-syntax inventory.
- [ ] All pre-existing fixtures continue to pass; both consumer self-tests are green.

## Done Means

The leak walker fails the build when a writer's table or external-URL image markdown survives into `dist` HTML, both consumer gates prove it via fixtures, and the contract doc no longer overstates coverage. The `!<a>` rendered-fragment image case and a documented minimum `md()` feature set are explicitly deferred as separate follow-ups.

## Grounding Anchors

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html`
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`
- `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`
- `.claude/skills/_shared/constants/writer-content-attributes.json`

## Doc/Code Tensions

- **Seed claim "images go undetected" vs live code (diverged → resolved).** Internal-URL image leaks `![alt](/x)` are already caught by `markdown-link-leak` (`/\[[^\]]+\]\(\/[^)]+\)/g`). Only external-URL images and the rendered `!<a>` fragment slip. Resolved by scoping `image-leak` to any-URL raw image syntax (fork 1) and recording the fragment shape as a non-goal.
- **Seed's proposed `image-leak` = `![alt](url)` vs production HTML (diverged → resolved).** The actual leak shipped as `!<a>…</a>`, which contains no `![alt](url)` text. Resolved by targeting raw image syntax (catches the table-style raw-survival case and external-URL raw images) and explicitly deferring the fragment case.
- **Seed "the fixture corpus" (singular) vs live layout (diverged → resolved).** Two per-consumer corpora exist; the shared library has none. Resolved: fixtures land in both consumer corpora (fork 3).
- **Contract purpose vs coverage (confirmed).** The seed's own observation holds: `markdown-leak-walker.md` accurately lists five patterns, but the stated purpose ("prove writer markdown syntax has been rendered") implies exhaustiveness the five-pattern set does not deliver.
- **Brief shorthand "text-surface only" vs live helper routing (diverged -> resolved).** `LEAK_PATTERNS` is shared by `scanTextSegments` and `scanAttributes`, so rules added there also run against allowlisted writer-content attributes (`alt`, `title`, `aria-label`). Resolved by interpreting "text-surface only" as "no `scanAttributes` or attribute-allowlist changes"; literal per-rule text-only routing would be a new abstraction outside this issue.

## Addendum Log

- 2026-06-30 — Materialized from seed `issues/open/P-draft-leak-walker-coverage.md` via planning grill pass; four forks (image target, table anchor, fixture scope, parser-doc scope) resolved with the operator and folded into Scope, Decision Framing, and Acceptance Criteria.
- 2026-06-30 — Independent-position grill (Claude): operator locked four `table-leak`/fixture refinements — separator breadth `-+`/optional outer pipes, line-anchored `gm`, single-column `| --- |` caught via the "≥1 pipe" rule, and a rendered external `<img src>` added to both pass corpora; folded into Decision Framing fork 2, Workstream A/B, and Acceptance Criteria.
- 2026-06-30 — Codex rebuttal grounding recorded the shared `LEAK_PATTERNS` routing nuance: new rules added there also run through allowlisted attribute scanning unless implementation introduces a new per-rule surface abstraction, which remains out of scope.
- 2026-06-30 — Planning synthesis (Claude judge): merged both independent positions plus both rebuttals and the operator-requested rebuttal-of-rebuttal. Locked `table-leak` to the line-anchored "≥1 pipe" separator literal (Codex's `≥2`-cell floor retired by its own concession), confirmed dual-surface routing against live `scanHtml`/`collectPatternFindings`, and adopted the matrix-verified table regex. Added `## Judge Synthesis` and `## Decision`; no open fork remains.
