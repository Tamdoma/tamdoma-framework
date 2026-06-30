# Implementation Brief — Markdown Leak Walker Coverage

Seed: `issues/open/P-draft-leak-walker-coverage.md`
Planning brief: `issues/open/leak-walker-coverage/planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Add `table-leak` and `image-leak` rules to the walker's `LEAK_PATTERNS`, plus negative/positive fixtures in both consumer corpora and a contract-doc update.
- **Execution outcome sought:** Raw table markdown and external-URL image markdown fail the `markdown-leak-dist` gate; rendered tables/images do not.
- **Why this implementation matters now:** Production HTML shipped unrendered table and image markdown past a gate that claims to prove the opposite.
- **Constraints and exclusions:** Framework-only; no consumer `md()` edits; no markdown library; no `!<a>` fragment detection; no parser min-feature-set doc; no blockquote/HR/nested-list patterns; no `scanAttributes` or writer-content allowlist edit; no new committed test runner.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Both new rules follow the existing `LEAK_PATTERNS` shape and the line-anchored `gm` style already used by `heading-leak`.
- **Execution trigger:** Planning is synthesized and approved; this brief is the execution contract. Run `implement-issue` to execute it.

## Implementation Scope

Five framework surfaces, no others:

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — append two rules to `LEAK_PATTERNS` after `inline-code-leak`. No other edit to the module: `collectPatternFindings`, `scanTextSegments`, `scanAttributes`, and the `rule.pattern.lastIndex = 0` reset already cover appended rules by construction.
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` — one-line extension to the matched-syntax inventory.
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html` and `.../pass/dist/index.html` — grow the negative and positive corpus.
- `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/fail/dist/index.html` and `.../pass/dist/index.html` — same additions in the second consumer corpus.

Out of scope by construction: both `verify-markdown-leak.js` gate scripts (logic unchanged — they only resolve `dist`, pass the attribute manifest, format findings, and self-test), `scanAttributes`, and `_shared/constants/writer-content-attributes.json`.

## Non-Goals

- The consumer-side `md()` parser feature coverage (already fixed app-locally).
- Replacing the hand-rolled parser with a markdown library.
- Detecting the `!`-immediately-before-`<a>` rendered-fragment shape — explicit residual gap; not feasible in the text-segment architecture.
- Documenting a minimum required `md()` feature set (separate follow-up).
- Blockquote, horizontal-rule, and nested-list patterns.
- A committed `*.test.js` for the table regex (see Decision below — the matrix is an ephemeral implementation-time gate; the fixtures are the committed regression proof).

## Deliverables

1. Two new `LEAK_PATTERNS` rules: `image-leak`, `table-leak`.
2. Updated negative fixtures (leak present → gate fails) in both consumer corpora.
3. Updated positive fixtures (properly rendered table + external image → gate stays clean) in both consumer corpora.
4. Updated `markdown-leak-walker.md` matched-syntax inventory.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The shared walker is the only logic surface; the two consumer fixture corpora are the only regression surface; no new placement, runner, or abstraction is introduced.

## Risks

- **Regex over-restriction (primary).** The brief's earlier `:?-{3,}:?` example would silently miss GFM single-dash separators (`|-|-|`). The locked literal below uses `-+` and the "≥1 pipe" contract instead. Mitigated by the mandatory ephemeral matrix gate in Workstream A — the regex is the one place a wrong character ships a passing-but-blind gate.
- **Separator row not isolated in its own text segment.** `table-leak` is `gm`-anchored and `scanTextSegments` reads the text *between* tags, so a separator row authored inline alongside prose or the header row in one run may not present a clean line start. Mitigated by giving the separator its own block element in the fail fixtures (Workstream B).
- **Pass-fixture table accidentally carrying pipe text.** A literal `|` in the rendered `<table>` markup would self-inflict a `table-leak` finding. Mitigated by pure `<table>`/`<th>`/`<td>` markup with no pipe glyphs.
- **`alt`/`title` on the rendered image carrying markdown.** Appended rules are dual-surface — they also run on the allowlisted `alt`/`title`/`aria-label` attributes. Keep the positive-fixture `alt` plain prose so the dual-surface scan stays clean.
- **Whitespace-collapse blind spot (accepted bound, not a gap).** Line-anchoring assumes the leak preserves newlines, which the production incident did. A renderer that inlines a table onto one line would evade `table-leak`. Consistent with the observed shape and the `heading-leak` precedent; recorded as a known bound.
- **Stripped-block edge unchanged.** A raw table inside `<pre>`/`<code>` is blanked by `shouldStripBlock` and intentionally not flagged; fixtures place the leak in normal blocks, mirroring the real pipeline. Do not "fix" the strip behavior.
- **Fixture drift between corpora.** Two duplicated corpora mean a rule can be proven in one gate and not the other. Mitigated by requiring identical negative+positive additions in both, asserted by both self-tests.

## Ordered Execution Structure

### Step 1 — Walker rules (`markdown-leak-walker/index.js`)

Append after the `inline-code-leak` rule, preserving existing order:

```js
  { name: 'inline-code-leak', pattern: /`[^`]+`/g },
  { name: 'image-leak', pattern: /!\[[^\]]*\]\([^)]+\)/g },
  { name: 'table-leak', pattern: /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm }
```

- `image-leak` — `[^\]]*` so empty-alt `![](url)` is caught; `[^)]+` so any URL fires, closing the external-URL gap the existing `markdown-link-leak` (`/\[[^\]]+\]\(\/[^)]+\)/g`) leaves by requiring a leading `/`. Internal-URL images double-report (both rules fire); harmless — still one failed gate.
- `table-leak` — line-anchored (`gm`), mirroring `heading-leak`. The `(?:…\|)+` group forces at least one pipe, so a bare `---` HR cannot match; the optional leading/trailing pipe and `:?` colon cells let single-column `| --- |`, outer-pipe-less `--- | ---`, standard `|---|---|`, and aligned `| :-- | --: |` all fire. This is the planning-locked, matrix-verified literal.

No other module edit. Do not touch `scanAttributes` or the attribute allowlist — the appended rules run on visible text and the allowlisted `alt`/`title`/`aria-label` attributes through the existing shared routing (dual-surface by construction, `decodeEntities` applied on both surfaces before matching).

### Step 2 — Ephemeral matrix gate (run once, do not commit)

Run the locked matrix at the terminal during implementation and discard it. The walker library directory holds only `index.js` and `markdown-leak-walker.md` — there is no test runner anywhere for this library, so a committed `*.test.js` would introduce both a new placement and a new execution surface for one regex, against the lowest-complexity posture. The committed regression proof is the fixtures plus the existing consumer self-tests; this matrix only gates the regex choice once:

```
node -e "const r=/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/; for (const s of ['| --- |','--- | ---','|---|---|','| :-- | --: |','|-|-|']) if(!r.test(s)) throw 'MISS '+s; for (const s of ['---','Home | About','yes | no','| Col | Col |']) if(r.test(s)) throw 'FALSE '+s; console.log('matrix ok')"
```

Expected: five positives match (`| --- |`, `--- | ---`, `|---|---|`, `| :-- | --: |`, `|-|-|`); four negatives do not (bare `---` HR, `Home | About`, `yes | no`, and the paired header line `| Col | Col |`). The header-line negative is what proves the fail corpus fails strictly via the separator line, not the header.

### Step 3 — Fixtures, both consumer corpora

Author the separator row in its own block element so the `gm` anchor sees a clean line start in its own text segment.

`dev-build-astro` and `dev-create-pitch` `fail/dist/index.html` — add as visible text (theme the surrounding markup to each corpus, e.g. astro `<section>`, pitch `<main>`):

```html
<p>![Quarterly chart](https://cdn.example.com/q3.png)</p>
<p>| Service | Price |</p>
<p>|---|---|</p>
<p>| Roof repair | $200 |</p>
```

The image `<p>` fires `image-leak` only; the `|---|---|` `<p>` fires `table-leak`; the header and data rows fire nothing — the live confirmation of the "header `| Col | Col |` must not match" guard.

Both `pass/dist/index.html` — add a rendered table with no pipe text and a rendered external image:

```html
<table><thead><tr><th>Service</th><th>Price</th></tr></thead><tbody><tr><td>Roof repair</td><td>$200</td></tr></tbody></table>
<img src="https://cdn.example.com/finished.png" alt="Finished roof">
```

`dev-create-pitch` currently carries no `<img>` in either fixture, so both image additions there are new elements following the same shape. `src` is not an allowlisted attribute, so the rendered `<img src="https://…">` is clean by construction; only `alt`/`title` are scanned, so keep them plain prose.

### Step 4 — Contract doc

Extend the matched-syntax bullet in `markdown-leak-walker.md` to name table separator rows and image syntax alongside the existing five families. One line; no new section.

### Step 5 — Verify

Run both consumer self-tests; **require exit status 0 and each consumer's own pass line** — they are not identical:

```
node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test
node .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js --self-test
```

- `dev-build-astro` prints `[PASS] markdown leak fixtures verified`.
- `dev-create-pitch` prints `[PASS] pitch markdown leak fixtures verified`.

The pass fixture is verified before the fail fixture inside `selfTest`, so a false positive from the new rules surfaces as a `pass`-fixture failure immediately.

## Review Addendum

Synthesis review (host-codebase fit + six implementation lenses):

- **QA & repro / Systems & regression.** The two consumer self-tests are the durable regression lane and exercise both new rules on both corpora; the ephemeral matrix is the regex-choice gate. The one factual correction folded in over Claude's draft verify step: the two self-tests print *different* pass lines (verified live), so the contract is exit-0 + consumer-specific line, not one shared literal.
- **Security & exploitability / Intent & root-cause alignment.** The fix closes exactly the two gaps the production incident exposed (external-URL image markdown, raw table separator rows) at the single shared enforcement surface; the `!<a>` rendered-fragment residue stays a recorded non-goal because it is not reliably detectable in the text-segment architecture.
- **Scale & bottlenecks.** Two appended regexes on an already-iterated `LEAK_PATTERNS` array; no new pass over the document.
- **DRY & patch-vs-refactor.** No new placement, runner, or abstraction. The separator literal reuses the `heading-leak` line-anchored style; the matrix is ephemeral; the fixtures reuse the existing per-consumer self-test pattern rather than introducing a shared-fixture path.

## Regression Checklist

- [x] Every pre-existing fixture line still passes — no false positive against bold/italic/link/heading/code fixtures, the rendered `<img alt title>`, or the `<pre>`/`<code>` stripped blocks.
- [x] Both consumer self-tests green: negative fixture fails, positive fixture passes, missing/empty still fail.
- [x] Spot-check `table-leak` against `Home | About` and `yes | no` → no match.
- [x] Confirm a bare `---` line does not fire `table-leak` (HR non-goal preserved).
- [x] Confirm the paired header row `| Col | Col |` does not fire `table-leak` (fail corpus fails strictly via the separator line).
- [x] Identical negative+positive additions present in both corpora (no fixture drift).

## Rollout Notes

Framework-only change with no runtime/deploy surface; the gate is build-time. The two consumer self-tests are the rollout proof — both must be green before merge. No migration residue: the matrix gate is ephemeral and committed nowhere.

## Done Means

The leak walker fails the build when a writer's table or external-URL image markdown survives into `dist` HTML, both consumer gates prove it via fixtures, both self-tests are green, and the contract doc no longer overstates coverage. The `!<a>` rendered-fragment image case and a documented minimum `md()` feature set are explicitly deferred as separate follow-ups.

## Grounding Anchors

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`
- `.claude/skills/_shared/constants/writer-content-attributes.json`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html`
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`
- `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`
- `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/fail/dist/index.html`
- `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/pass/dist/index.html`

## Doc/Code Tensions

- **Consultant divergence on self-test output (diverged → resolved).** Claude's draft verify step required both self-tests to print the identical line `[PASS] markdown leak fixtures verified`; Codex's rebuttal said the pitch script prints `[PASS] pitch markdown leak fixtures verified`. Verified live: `dev-build-astro/scripts/verify-markdown-leak.js:57` prints `[PASS] markdown leak fixtures verified`; `dev-create-pitch/scripts/verify-markdown-leak.js:57` prints `[PASS] pitch markdown leak fixtures verified`. Resolved in Codex's favor: the verification contract is exit-0 plus each consumer's own pass line.
- **Test-lane escape clause (resolved).** Codex's independent position left open "unless synthesis explicitly decides to add a shared walker self-test lane." Retired: the walker library directory holds only `index.js` and `markdown-leak-walker.md` with no test runner, so the ephemeral `node -e` matrix plus the existing consumer self-tests are the grounded call; no new self-test runner is reserved.
- **Brief shorthand "text-surface only" vs live routing (inherited, resolved).** Carried from planning: appended `LEAK_PATTERNS` rules run through both `scanTextSegments` and `scanAttributes`, so "text-surface only" means "no `scanAttributes`/allowlist changes," not literal per-rule routing. Dual-surface is the existing, desired behavior.

## Addendum Log

- 2026-06-30 — Seeded scaffold created during planning materialization from `issues/open/P-draft-leak-walker-coverage.md`.
- 2026-06-30 — Implementation synthesis (Claude judge): merged both implementation independent positions plus both rebuttals into this execution brief. No architectural fork — both consultants converged on the spine. Adopted Codex's expand-the-scaffold-first sequencing (this rewrite), Claude's ephemeral-matrix test lane (no committed runner) and separator-row block-isolation guardrail, and resolved the one factual divergence — consumer-specific self-test pass lines — in Codex's favor after verifying both scripts live. Phase stays `I-synth` pending execution approval.
