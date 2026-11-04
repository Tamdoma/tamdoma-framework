# Plan: footer-link-block

Slot A synthesis from `brief.md` + `design.md` (locked). Red-first bug fix: every `{{{client_link}}}` in `chrome.html` must sit alone in its own block — the nearest non-inline ancestor holds no text other than the slot and no non-inline child elements — enforced unconditionally in the site-design save check under `SITE_PACKAGE_CLIENT_LINK`.

## Read first

- `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_RULES`/`sitePackageRules` (fact-rendered statement, `-- site-package-rules begin/end --` markers), `checkPackageRender` (parses chrome: `{{{nav}}}` count + `navHost`/`closest` precedent at ~line 660), `PAGE_KIND_BINDINGS.chrome`.
- `.claude/skills/_shared/scripts/check-site-design.ts` — save-check pipeline: `validateSitePackage` → `checkPackageRender` → `checkPackagePagesRender`.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — `stageSite`/`stageFooterSite` staging off the homepage-chain seed + site-packages fixtures; new `client-link own-block rule` describe (committed this pass).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `checkSubroutines` fenced-block verbatim agreement.
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — new own-block rule-text assertion (committed) + `published ... bindings` synthetic chrome (edited).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` — the two verbatim rule blocks to resync (the first fenced block in each).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `HTML_BINDING_RE` (allows `{{{ client_link }}}` whitespace), `packageClientLinkHtml` (empty on rank/home), `evaluateClientLinkPlan` (rendered payload rules, unchanged).

## Decisions

- **D1** — The own-block check lives in `checkPackageRender` in `site-design.ts`, in the existing `chrome !== null` block, as the `navHost` precedent already parses chrome for binding placement. It runs for every visible `{{{client_link}}}` occurrence with no placement input: `checkPackageRender(packageDir, pkg)` signature unchanged, so `check-site-design.ts` and `site-package-render.ts` (`emitPackagePages` halt) need no caller edits. (Design leaf architecture A–D.)
- **D2** — Mechanism, mirroring the `navHost` precedent: scan `[root, ...root.querySelectorAll('*')]` for elements whose direct text-node children contain `/\{\{\{\s*client_link\s*\}\}\}/` (spaced binding included because `checkBindings` trims and `HTML_BINDING_RE` expands it). The host is that element; the block is the host when it is non-inline, else its nearest non-inline ancestor via `parentNode` (falling back to the parse root, which has no `tagName` and counts as non-inline). Inline set `CLIENT_LINK_INLINE_TAGS = ['a','span','small','strong','em','b','i']` (design's verbatim list), compared against `tagName.toLowerCase()`. A block violates when (a) `block.rawText` minus every client-link-binding occurrence, trimmed, is non-empty, or (b) `block.childNodes` contains an element node whose tag is non-inline. One `SITE_PACKAGE_CLIENT_LINK` push per offending slot block naming the block tag and the offending shape.
- **D3** — `rawText` (not `text`) is the text leg: both include descendant text and neither decodes entities into whitespace, so `&nbsp;` stays violation text and `©` stays text (verified live: `amp`/`©` probes, `rawText` == `text` for this purpose). Whitespace-inside-binding tolerated via the regex; whitespace around the slot tolerated via `trim()` (newline-delimited chrome formatting is legitimate, criterion-3 case).
- **D4** — Rule text replaces the `SITE_PACKAGE_CLIENT_LINK` line inside `sitePackageRules`, adding `clientLinkInlineTags` to `SitePackageRuleFacts` + `ruleFacts` (review-B F2 precedent: enumerable conditions render from fact constants). New line: `SITE_PACKAGE_CLIENT_LINK: rendered pages carry the link plan's client link — a footer-placement site's chrome carries {{{client_link}}} in its footer, and every sitemap route's client-anchor count, position, text and target match the audit's link payload rule. Every {{{client_link}}} slot in chrome.html sits alone in its own block: the nearest non-inline ancestor holds no text other than the slot and no non-inline child elements (inline wrappers a, span, small, strong, em, b, i allowed).` Both subroutine docs resync verbatim.
- **D5** — `design-instructions.test.ts` `published ... bindings` synthetic chrome already moved `{{{client_link}}}` into its own `<p>` under `<footer>` (test commit `afe4ca9f0`); no implementation work, recorded here so the delta is read as rule fallout, not scope creep.
- **D6** — No design "Open for the plan" questions exist. Exclusions kept: no `footer_line` binding, no wording lists, no migration, `evaluateClientLinkPlan` untouched. Conflict note for review: none — brief and design agree.

## Waves

Serial-solo (one unit, one wave): all code lands in `site-design.ts`, both doc resyncs are text derived from the same edit, and the only test-side edits are already committed. A runs it inline per implement-issue's serial-solo rule.

- **U1** — Own-block rule + resync. Owns: `.claude/skills/_shared/libraries/site-design.ts`, `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md`. Shared test resource: none (tests already written; they stage temp copies). Lands first: nothing.

## Criterion observations

Each criterion's proof runs through `akrogon run-check`; existing suites cover what no new case does. All checks are the repo's `bun test` runner on `./`-prefixed paths (bun-test-path lesson).

### C1 — labelled slot fails `SITE_PACKAGE_CLIENT_LINK` (brief 1)

- **Boundary**: `check-site-design.ts` exit code + `rule: detail` lines. Before: a labelled chrome exits 0. After: exits 1 printing `SITE_PACKAGE_CLIENT_LINK`.
- **Product failure caught**: #527's shape — designer attribution beside the client anchor on every route.
- **Proof command**: `akrogon run-check --name client-link-block -- bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts` — new cases `designer text beside the slot in its block fails on a footer site` (plain label; label inside an inline wrapper; label beside a spaced binding). Size: seconds. Rerun trigger: any edit to `checkPackageRender`, the inline set, or the binding regex.
- **Red at planning**: `check client-link-tests-red: 1` — all three shapes exit 0 today (`Expected: 1, Received: 0`). Log: `implementation/check-client-link-tests-red-1793663244119-59799.log` (earlier run `-59799` predates the loop split and is superseded; kept as the first red record).
- **Condition trace**: "text beside the slot" must see text inside inline children → D2 uses block `rawText` (descendant text), covered by the `label inside an inline wrapper` case (red). A label hidden inside an inline wrapper must not evade → same case. Whitespace inside `{{{ client_link }}}` must still count as the slot (else `Greenwich location:` remains as leftover text and the spaced-binding case would falsely pass on any implementation) → regex-spaced binding, red case. Design (A,C): the rule fires where the slot renders empty → `designer text beside a slot that renders empty fails the same on a home-placement site` (red) — the payload rule cannot see an empty slot, so this isolates the own-block leg.

### C2 — slot loose in `<footer>` beside other blocks fails (brief 2)

- **Boundary**: same save-check exit. Before: `<footer><p>©…</p>{{{client_link}}}</footer>` exits 0 (slot renders a valid footer anchor; the payload rule is satisfied). After: exits 1 `SITE_PACKAGE_CLIENT_LINK`.
- **Product failure caught**: "own block" read at the container level — the slot must own a block, not just sit in the footer.
- **Proof command**: same `client-link-block` run — `a slot loose in the footer beside sibling blocks fails (text sibling block)` and `(empty non-inline sibling)`. Size: seconds. Same rerun trigger.
- **Red at planning**: `check client-link-tests-red: 1` — both shapes `Expected: 1, Received: 0`.
- **Condition trace**: sibling *text* in the host block → text leg on `rawText`, covered by `text sibling block` (red). A sibling *block with no text* (`<hr>`) can only be caught by the element leg → `empty non-inline sibling` (red) is the leg's isolated case; a text-leg-only implementation leaves it green.

### C3 — slot alone in its own block passes (brief 3)

- **Boundary**: save-check exit on the full rendered pipeline (`checkPackagePagesRender` still runs after). Before and after: exits 0 silently — green both sides because the rule doesn't exist yet; it is the guard against over-refusal.
- **Product failure caught**: an over-broad implementation that refuses legitimate chrome (the slot in `<p>`, `<p><span>…`, or a newline-formatted block while sibling `<p>` blocks hold footer text; also verifies sibling text doesn't trip the rendered carrier rule).
- **Proof command**: same `client-link-block` run — `a slot alone in its own block passes with other footer text in sibling blocks`. Size: seconds. Same rerun trigger.
- **State at planning**: pass (expected — guards the boundary the new code must not cross).
- **Condition trace**: "other footer text in sibling blocks" must not re-flag the slot's block → D2 checks only the slot's own block, covered by the sibling-`©` shapes. Formatting whitespace must not read as designer text → the `\n  {{{client_link}}}\n` shape, covered by D3's `trim`.

### C4 — rule text states the own-block rule; both docs carry it verbatim (brief 4)

- **Boundary**: `SITE_PACKAGE_CLIENT_LINK` line content + `checkSubroutines` fenced-block agreement. Before: the line names only the rendered payload rules and the docs carry that old text. After: the line states the own-block clause and both docs equal the new block.
- **Product failure caught**: designer-facing instructions that lag the validator — a worker writes #527's shape because the published rules never forbade it.
- **Proof command**: `akrogon run-check --name client-link-instructions -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — covers the verbatim agreement (`the subroutines' rule block equals SITE_PACKAGE_RULES verbatim`, `an existing validator rule changed alone breaks the subroutine agreement`) and the new `the published client-link rule states the own-block contract`. Size: seconds. Rerun trigger: edits to the `CLIENT_LINK` line, `SitePackageRuleFacts`, or either doc.
- **Red at planning**: `check instructions-tests-red: 1` — `Expected to contain: "own block"` on the current line. Log: `implementation/check-instructions-tests-red-1793663246788-60446.log`. The verbatim agreement is green on head (docs match the old text) and goes red under D4's text change until the docs resync — that red is expected mid-implementation, not evidence of defect.
- **Condition trace**: "states the own-block rule" must mean the enforced values, not a paraphrase → D4 renders the inline list from `clientLinkInlineTags` fact, so a later inline-set change drifts the docs and the agreement test catches it (that path is proven by the existing `changed alone breaks the subroutine agreement` case, which mutates `externalAttributes`).

## Verification and docs

- Proof commands: the two `akrogon run-check` invocations above after implementation — both suites fully green.
- No `merge_checks` additions; the brief names no whole-suite run.
- Doc checklist: `units/site-design.md` and `repairs/site-design-repair.md` — resync the `SITE_PACKAGE_CLIENT_LINK` line verbatim (D4). No agent doc or other doc is affected.
- Env: none (`env_names: []`); no credential, grant or paid stage in this leaf.
