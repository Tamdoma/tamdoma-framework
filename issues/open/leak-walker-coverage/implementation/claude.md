# Position

The execution plan is small and fully determined by the approved planning decision: append two rules to the shared `LEAK_PATTERNS` array, grow both consumer fixture corpora, and update one contract-doc line. Nothing else in the walker needs to change, and I verified that against the live module rather than the brief. `scanHtml` strips blocked tags then runs `scanTextSegments` followed by `scanAttributes` over the *whole* `LEAK_PATTERNS` array, and `collectPatternFindings` iterates every rule after resetting `rule.pattern.lastIndex = 0`, so two appended rules are dual-surface (visible text + the `alt`/`title`/`aria-label` allowlist) and entity-decoded with zero routing edits. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)

Two live facts sharpen the execution beyond the brief:

- **External-URL `image-leak` produces a clean single finding — no double-report.** The existing `markdown-link-leak` rule is `/\[[^\]]+\]\(\/[^)]+\)/g`; it requires the URL to start with `/`. An external image `![alt](https://…)` starts with `h`, so it is matched only by the new `image-leak` rule. The double-report caveat in the plan applies solely to internal-URL images, which the fixtures deliberately avoid. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)
- **`src` is not an allowlisted attribute.** The allowlist is exactly `["alt", "title", "aria-label"]`, so a rendered `<img src="https://…">` in the positive fixtures has its URL ignored by `scanAttributes` entirely; only `alt`/`title` are scanned, and those carry no markdown. The positive fixture is safe by construction. (`.claude/skills/_shared/constants/writer-content-attributes.json`)

The one genuinely open execution choice the planning brief leaves implicit is **where the table-regex matrix assertion lives**. The walker library directory holds only `index.js` and `markdown-leak-walker.md` — there is no unit-test harness anywhere for this library, and the sole executable check is each consumer's fixture-based `--self-test`. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)

# Recommended Direction

Execute in this order; each step is independently checkable.

**1. Walker rules (`markdown-leak-walker/index.js`).** Append after `inline-code-leak` (line 10), preserving existing order:

```js
  { name: 'inline-code-leak', pattern: /`[^`]+`/g },
  { name: 'image-leak', pattern: /!\[[^\]]*\]\([^)]+\)/g },
  { name: 'table-leak', pattern: /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm }
```

These are the literals locked in the planning `## Decision`. No other edit to the module — `collectPatternFindings`, `scanTextSegments`, `scanAttributes`, and the `lastIndex` reset all already cover the new rules. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)

**2. Matrix spot-check as an ephemeral `node -e`, not a committed test.** Run the locked matrix at the terminal during implementation and discard it. The walker has no unit-test placement today, and adding a `*.test.js` would introduce a new abstraction and a new runner the host codebase does not have — against the lowest-net-complexity posture. The *committed* regression proof is the fixtures plus the existing self-tests; the matrix is an implementation-time gate, run once:

```
node -e "const r=/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/; for (const s of ['| --- |','--- | ---','|---|---|','| :-- | --: |','|-|-|']) if(!r.test(s)) throw 'MISS '+s; for (const s of ['---','Home | About','yes | no','| Col | Col |']) if(r.test(s)) throw 'FALSE '+s; console.log('matrix ok')"
```

**3. Fixtures — both consumer corpora.** The text-segment scanner reads the text *between* tags and matches the separator line via the `gm` anchor, so the separator row must sit in its own text segment. Put each raw row in its own block element so the failing finding is unambiguously the separator line and the header row demonstrably does *not* match.

`dev-build-astro` and `dev-create-pitch` `fail/dist/index.html` — add:

```html
<p>![Quarterly chart](https://cdn.example.com/q3.png)</p>
<p>| Service | Price |</p>
<p>|---|---|</p>
<p>| Roof repair | $200 |</p>
```

The image `<p>` fires `image-leak` only; the `|---|---|` `<p>` fires `table-leak`; the header and data rows fire nothing — which is the live confirmation of the "header `| Col | Col |` must not match" guard.

Both `pass/dist/index.html` — add a rendered table (no pipe text) and a rendered external image:

```html
<table><thead><tr><th>Service</th><th>Price</th></tr></thead><tbody><tr><td>Roof repair</td><td>$200</td></tr></tbody></table>
<img src="https://cdn.example.com/finished.png" alt="Finished roof">
```

Theme the copy to each corpus (astro `<section>`, pitch `<main>`); `dev-create-pitch` currently carries no `<img>` in either fixture, so both additions there are new elements following the same shape.

**4. Contract doc (`markdown-leak-walker.md`, line 11).** Extend the matched-syntax bullet to read "…line-start headings, inline code spans, table separator rows, and image syntax." One line; no new section. (`.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`)

**5. Verify.** Run both self-tests; each must print `[PASS] markdown leak fixtures verified`:

```
node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test
node .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js --self-test
```

The pass fixture is verified before the fail fixture inside `selfTest`, so a false positive from the new rules surfaces as a `pass`-fixture failure immediately. (`.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`)

# Risks

- **Separator row not isolated in its own text segment.** If the raw table is authored as one inline run sharing a line with prose, the `gm` anchor may not see a clean line start. Mitigated by giving the separator its own block element, as above. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)
- **Pass-fixture table accidentally carrying pipe text.** Authoring the rendered table with literal `|` characters (e.g. a comment or stray cell) would self-inflict a `table-leak` finding. Mitigated by using pure `<table>`/`<th>`/`<td>` markup with no pipe glyphs.
- **`alt`/`title` on the rendered image carrying markdown.** Those two attributes *are* scanned. Keep the positive-fixture `alt` plain prose so the dual-surface scan stays clean. (`.claude/skills/_shared/constants/writer-content-attributes.json`)
- **Stripped-block edge unchanged.** A raw table inside `<pre>`/`<code>` is blanked by `stripBlockedBlocks` and intentionally not flagged; the fixtures must place the leak in normal blocks, mirroring the real pipeline. Do not "fix" the strip behavior. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)

# Simpler Alternative

Commit a `*.test.js` for the table regex instead of an ephemeral `node -e`. I reject it: the walker library has no test harness or runner today, so this adds a new placement and a new execution surface for one regex, against the lowest-complexity posture. The fixtures already are the committed, runnable regression proof through the existing self-test; the matrix only needs to gate the regex choice once at implementation time.

# Checklist

- [ ] Append `image-leak` then `table-leak` to `LEAK_PATTERNS` after `inline-code-leak`, exact locked literals, no other module edit. (`index.js`)
- [ ] Run the ephemeral `node -e` matrix gate (5 positives match, 4 negatives incl. header row do not); do not commit it.
- [ ] Add raw external image + isolated separator-row table to both `fail/dist/index.html` corpora.
- [ ] Add rendered `<table>` (no pipes) + rendered `<img src="https://…">` to both `pass/dist/index.html` corpora.
- [ ] Extend the `markdown-leak-walker.md` matched-syntax bullet (table separator rows + image syntax), one line.
- [ ] `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test` prints `[PASS]`.
- [ ] `node .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js --self-test` prints `[PASS]`.
- [ ] Confirm no pre-existing fixture line regresses (bold/italic/link/heading/code positives still clean; rendered `<img>`/`<a>`/`<table>` not flagged).

## Rebuttal Addendum

Codex's independent implementation position lands on the same execution spine as mine, against the same live surfaces: both rules appended to the shared `LEAK_PATTERNS` after `inline-code-leak`, the identical locked literals, no consumer-gate or `scanAttributes` edits, both fixture corpora grown, and the contract-doc line extended. There is no architectural disagreement to resolve — Codex independently re-verified the exact `table-leak` literal against the same matrix (five positives, plus `| Col | Col |` header correctly excluded), which is corroboration, not conflict. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)

Three points where the rebuttal sharpens rather than opposes:

- **Codex's procedural call is correct and my position understated it.** Codex's checklist leads with "expand `implementation/plan.md` before execution so it is no longer a scaffold." That is right and I should not have left it implicit: `implementation/plan.md` is still the seeded scaffold with "(To be detailed at I-draft)" sections, while the execution-grade detail currently lives only in the inherited planning `## Decision`/`## Detailed Checklist`. The synthesis pass owns expanding the scaffold from that inherited checklist before execution; neither consultant position is the contract. (`issues/open/leak-walker-coverage/implementation/plan.md`; `issues/open/leak-walker-coverage/planning/plan.md`)
- **On the test lane we agree, and the live fact closes the door Codex leaves ajar.** Codex recommends the ephemeral matrix command "unless synthesis explicitly decides to add a shared walker self-test lane." I'd retire that escape clause: the walker directory holds only `index.js` and `markdown-leak-walker.md` — there is no test runner anywhere for this library, so a committed `*.test.js` would introduce both a new placement and a new execution surface for one regex. The grounded call is the ephemeral `node -e` matrix gate plus the fixtures as the committed regression proof; synthesis need not reserve a self-test lane it would have to invent from nothing. (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)
- **One guardrail my position carries that Codex's omits — fail-fixture text-segment isolation.** Codex says "add raw table and raw external image leaks to both fail fixtures" without constraining where the separator row sits. The `table-leak` regex is `gm`-anchored and `scanTextSegments` reads the text *between* tags, so the separator row must occupy its own block element to present a clean line start in its own text segment; authored inline alongside prose or the header row in one run, the `^…$` anchors can fail to fire cleanly. Synthesis should carry the "separator row in its own block element" instruction into Workstream B, not just "add a raw table." (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`)

Net: adopt Codex's expand-the-scaffold-first sequencing, keep the shared walker as the only logic surface, lock the ephemeral-matrix test lane without reserving a new self-test runner, and add the separator-row block-isolation guardrail to the fixture workstream. No fork remains for synthesis to escalate.

## Addendum Log

- 2026-06-30 — Scaffold created during planning materialization.
- 2026-06-30 — Claude independent implementation position written from `implementation/plan.md` and inherited `planning/plan.md`, grounded against live `index.js`, both consumer fixture corpora, the gate script, the contract doc, and the writer-content attribute allowlist; did not read `implementation/codex.md`.
- 2026-06-30 — Claude implementation rebuttal addendum written against Codex's independent implementation position only; conceded the expand-the-scaffold-first sequencing, closed the test-lane escape clause against the no-runner live fact, and added the fail-fixture separator-row block-isolation guardrail.
