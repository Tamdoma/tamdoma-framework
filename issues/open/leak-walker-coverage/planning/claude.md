# Position

The brief is sound and execution-ready in shape: two text-surface rules, fixtures in both consumer corpora, one contract-doc edit, no consumer logic change. My independent position agrees with the brief's two-rule scope and its four settled forks, and sharpens the part the brief left as an example rather than a contract — the exact `table-leak` matcher — against four operator-locked grill decisions made this pass:

1. **Separator breadth** — `-+` (one-or-more dashes per cell), outer pipes optional.
2. **Anchoring** — line-anchored `gm` (`^…$`), mirroring the existing `heading-leak` rule (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`).
3. **Single-column tables** — catch the pipe-wrapped single-cell `| --- |` case, not just `≥2` cells.
4. **Image positive fixture** — add a rendered external `<img src="https://…">` to both pass corpora.

The unifying observation: decisions 1+3 collapse to a single precise contract — **a separator row is a line-anchored sequence of dash/colon cells delimited by at least one `|`**. The "at least one pipe" requirement is what cleanly excludes a bare `---` horizontal rule (an explicit non-goal in `plan.md`), because an HR is never pipe-wrapped. This is a stronger guarantee than the brief's `:?-{3,}:?` example, which would both over-restrict (missing GFM single-dash `|-|-|`) and lean on dash-count rather than pipe-presence to separate tables from rules.

# Recommended Direction

**Workstream A — two rules appended to `LEAK_PATTERNS`, order preserved, after `inline-code-leak`** (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`).

- `image-leak`: `/!\[[^\]]*\]\([^)]+\)/g`
  - `[^\]]*` (zero-or-more) so empty-alt `![](url)` is caught; `[^)]+` so any URL — internal or external `https://` — fires. This closes the external-URL gap the existing `markdown-link-leak` (`/\[[^\]]+\]\(\/[^)]+\)/g`) deliberately leaves by requiring a leading `/`. Internal-URL images double-report (both rules fire); harmless — still one failed gate. Inline, no line anchor (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`).
- `table-leak`: candidate `/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm`
  - Line-anchored (`gm`), matching `heading-leak`'s style and the observed leak shape (separator on its own line). The `(?:…\|)+` group forces at least one pipe, so a bare `---` HR cannot match. Optional leading/trailing pipe and the trailing `:?-*:?` tail let single-column `| --- |`, outer-pipe-less `--- | ---`, and standard `|---|---|` all fire. Optional colons `:?` accept alignment markers `:--|--:`.
  - This regex is a **candidate, not a settled literal** — implementation must unit-verify it against the fixture matrix below before locking it into the array.

`scanTextSegments` reads text *between* tags, so both rules correctly target the visible-text surface where raw markdown leaks; neither touches `scanAttributes` or the writer-content attribute allowlist (`.claude/skills/_shared/constants/writer-content-attributes.json`). `collectPatternFindings` resets `rule.pattern.lastIndex = 0` per rule, so both stateful `g`/`gm` patterns are safe to append (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`).

**Workstream B — fixtures in both consumer corpora** (`dev-build-astro`, `dev-create-pitch`).

- `fail/dist/index.html`: add a leaked separator line (`| Col | Col |` then `|---|---|`) and a leaked external-URL image (`![alt](https://example.com/x.png)`) as visible text, so the negative self-test still exits non-zero.
- `pass/dist/index.html`: add a rendered `<table>…</table>` (no pipe text) and a rendered external image `<img src="https://example.com/x.png" alt="…">`, so the positive self-test stays green and the new external-image case is honestly exercised — not just the existing attribute-only `<img alt title>`.
- Both gates self-test via `node verify-markdown-leak.js --self-test` (`.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`).

**Workstream C — contract doc.** Extend the matched-syntax bullet in `markdown-leak-walker.md` to name table separator rows and raw image syntax; the doc currently lists only the five legacy patterns and overstates coverage relative to its stated purpose (`.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`).

# Risks

- **Regex over-restriction (primary).** Adopting the brief's literal `:?-{3,}:?` example would silently miss GFM single-dash separators. Mitigated by the candidate above plus a mandatory fixture-matrix check; the regex is the one place a wrong character ships a passing-but-blind gate.
- **Whitespace-collapse blind spot (accepted).** Line-anchoring (decision 2) assumes the leak preserves newlines, which the production incident did. A renderer that inlines a table onto one line would evade `table-leak`. Accepted as consistent with the observed shape and the `heading-leak` precedent; record it as a known bound, not a silent gap.
- **`text![label](url)` false positive (low).** An exclamation immediately before a markdown link reads as `image-leak`. For internal URLs `markdown-link-leak` already fires anyway; for external URLs it's a rare prose shape. Acceptable; note it.
- **Fixture drift between corpora.** Two duplicated corpora mean a rule can be proven in one gate and not the other. Mitigated by requiring identical negative+positive additions in both, asserted by both self-tests.

# Simpler Alternative

Land `image-leak` and `table-leak` in the shared walker only, and add fixtures to **one** corpus (`dev-build-astro`) plus a single shared unit assertion, instead of duplicating fixtures across both consumers. Rejected against host-codebase fit: the live layout has no shared fixture corpus — each consumer owns `fixtures/markdown-leak/{pass,fail,missing,empty}` and its own `--self-test` (`.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`). Honoring fork 3 (both corpora) keeps both gates honestly exercised and matches the existing per-consumer self-test pattern rather than introducing a parallel shared-fixture path. The genuine simplification is internal: do not over-engineer the table regex with header-row or multi-line table-block detection — the separator line alone is the high-signal anchor.

# Checklist

### A — Walker patterns (`markdown-leak-walker/index.js`)
- [ ] Append `image-leak` `/!\[[^\]]*\]\([^)]+\)/g` after `inline-code-leak`.
- [ ] Append `table-leak` line-anchored `gm` candidate `/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm`.
- [ ] Unit-verify the table regex against the matrix before locking: **positives** `| --- |` (single col), `--- | ---` (no outer pipes), `|---|---|`, `| :-- | --: |` (aligned), GFM single-dash `|-|-|`; **negatives** bare `---` (HR non-goal), `Home | About`, `yes | no`, `---` inside prose.
- [ ] Preserve existing rule order and the `lastIndex = 0` reset contract in `collectPatternFindings`.
- [ ] Confirm both rules stay text-surface only; no edit to `scanAttributes` or the attribute allowlist.

### B — Fixtures (both `dev-build-astro` and `dev-create-pitch`)
- [ ] `fail/dist/index.html`: add raw `| Col | Col |` + `|---|---|` and `![alt](https://…)` as visible text.
- [ ] `pass/dist/index.html`: add rendered `<table>…</table>` and rendered `<img src="https://…" alt="…">`.
- [ ] `node verify-markdown-leak.js --self-test` green for both consumers (negative fails, positive passes, missing/empty still fail).

### C — Contract doc
- [ ] Add table separator rows and image syntax to the matched-syntax inventory in `markdown-leak-walker.md`.

### Verification & regression
- [ ] Every pre-existing fixture line still passes — no false positive against bold/italic/link/heading/code fixtures, the rendered `<img alt title>`, or the `<pre>`/`<code>` stripped blocks.
- [ ] Spot-check `table-leak` against `Home | About` and `yes | no` → no match.
- [ ] Confirm a bare `---` line does not fire `table-leak` (HR non-goal preserved).

## Rebuttal Addendum

Codex's independent position and mine converge on the spine: two rules in `LEAK_PATTERNS` (not the consumer scripts), `image-leak` for raw `![alt](url)` at any URL with the `!<a>` fragment deferred, a separator-row anchor for `table-leak`, fixtures in both consumer corpora, the contract-doc update, the `lastIndex = 0` reset, and the `Home | About` / `yes | no` prose spot-checks. No disagreement on any of that. Two points need response.

**1. Codex's "at least two separator cells" reintroduces the single-column gap the operator closed (primary).** Codex recommends `table-leak` "requires at least two separator cells, such as `|---|---|`" (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`). That formulation misses a single-column markdown table, whose separator is `| --- |` — exactly one dash-cell. The operator locked catching that case this planning pass, and it is now written into `plan.md` Decision Framing fork 2 (the "≥1 pipe on the line" rule). The right contract is not a cell-count floor but **"the separator line must contain at least one `|`"**: that single requirement subsumes Codex's `≥2`-cell shape, the single-column `| --- |` shape, and the no-outer-pipe `--- | ---` shape, while still excluding a bare `---` horizontal rule (the HR non-goal) because an HR carries no pipe. My candidate `/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm` encodes exactly that; it should supersede the `≥2`-cell phrasing. Codex's own Risk note about missing alignment syntax `|:---|---:|` is already answered by the candidate's optional-colon `:?` cells — so adopting it resolves that risk too (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`).

**2. Codex is more precise than my position on the attribute surface — conceded.** Codex states `image-leak` will match "in text segments **and** attribute values after entity decoding" (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`). That is correct and sharper than my "keep both rules text-surface only" framing. Because `collectPatternFindings` iterates the full `LEAK_PATTERNS` array for **both** `scanTextSegments` and `scanAttributes`, any rule appended to the array automatically also scans the writer-content attributes `alt`/`title`/`aria-label` — neither of us needs to edit `scanAttributes` for that to happen, and neither should (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`, `.claude/skills/_shared/constants/writer-content-attributes.json`). I withdraw the "text-surface only" wording: the rules are dual-surface by construction, and that is desirable — a writer's `![x](url)` leaking into an `alt` value should fail the gate too. The existing pass/fail fixtures carry no `![](…)` or `|---|` inside any attribute, so this adds no false positive (`.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`, `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html`).

Net: adopt Codex's plan verbatim except replace its `≥2`-cell table formulation with the line-anchored "≥1 pipe" candidate, and keep the attribute-surface behavior as Codex described it (automatic, no `scanAttributes` edit). No fork here rises to a user decision — the cell-count point is already settled by the operator-locked fork 2.

**Round 2 — rebuttal of rebuttal (operator-requested deeper debate).** Codex's rebuttal accepts both substantive corrections from my independent position — the "≥1 pipe" table breadth over its own `≥2`-cell floor, and the rendered external `<img src="https://…">` positive fixture. That collapses the only two deltas between us. Two residual strands in Codex's rebuttal still warrant a reply, and both resolve to convergence rather than open forks.

1. **"text-surface only" wording — fully converged, now confirmed against the live surface.** Codex flags that "text-surface only" must mean "no `scanAttributes` or allowlist edits," not "these rules never run against allowlisted attributes," because the helper has no per-rule surface routing. That is exactly the concession I already made in point 2 above — we reached the same operational meaning from both sides. I verified it on the live surface this round: `scanHtml` runs both `scanTextSegments` and `scanAttributes` over the full `LEAK_PATTERNS` array via `collectPatternFindings`, with `decodeEntities` applied on both surfaces before matching, so appended rules are dual-surface by construction and Codex's "after entity decoding" phrasing is literally accurate (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`). Zero daylight remains; synthesis should record the shared wording "no `scanAttributes`/allowlist changes; dual-surface is the existing, desired behavior" and not imply a new routing abstraction.

2. **"Do not lock the candidate regex without proof" is a phantom disagreement — and I discharge the proof here.** Codex states it "do[es] not agree that implementation should lock Claude's candidate table regex without proof." I never proposed locking it: my position and checklist both label it "a candidate, not a settled literal" that "must unit-verify against the fixture matrix before locking." We agree the matrix is the authority. The deeper-debate value is to actually run the candidate `/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm` against that matrix now, so synthesis inherits a *verified* candidate rather than an open one (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`):
   - **Positives (all match):** `| --- |` (single col), `--- | ---` (no outer pipes), `|---|---|`, `| :-- | --: |` (aligned via the optional `:?` cells), `|-|-|` (GFM single dash).
   - **Negatives (none match):** bare `---` (no pipe → the `(?:…\|)+` group cannot satisfy its mandatory trailing `\|`, HR non-goal preserved), `Home | About`, `yes | no` (no dash-only cell to satisfy `-+`).
   - **Fail-fixture header guard:** the paired header line `| Col | Col |` does *not* match (its cells contain letters, not `-+`), so the fail corpus still fails strictly via the separator line — the intended single anchor, not the header.

   The matrix stays the authority Codex wants; the candidate now demonstrably passes it, so implementation can adopt it directly instead of re-deriving a "smallest regex." Any future shape the matrix gains is still the gate.

Net after two rounds: no open fork remains. Both deltas are conceded in my favor and accepted by Codex; both wording strands converge; the candidate regex is matrix-verified. The phase is ready for synthesis with no user decision pending.

## Addendum Log

- 2026-06-30 — Initial independent planning position written against the post-grill `plan.md`. Sharpened the `table-leak` matcher with four operator-locked grill decisions this pass (separator breadth `-+`/optional outer pipes, line-anchored `gm`, single-column `| --- |` caught via "≥1 pipe" rule, rendered external `<img src>` added to both pass corpora) and supplied a verifiable candidate regex plus a fixture matrix.
- 2026-06-30 — Claude rebuttal addendum written against Codex's independent position: pushed back on Codex's `≥2`-cell table formulation (reintroduces the single-column `| --- |` gap), conceded Codex's sharper dual-surface (text + attribute) framing for the appended rules.
- 2026-06-30 — Claude rebuttal-of-rebuttal written (operator-requested deeper debate) against Codex's rebuttal addendum: confirmed dual-surface wording convergence against the live `scanHtml`/`collectPatternFindings` surface, and discharged Codex's "prove the candidate" ask by verifying the candidate table regex passes the full fixture matrix (5 positives match, 3 negatives + header line do not). No open fork remains.
