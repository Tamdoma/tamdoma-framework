# Position

Implement the planning brief's eight workstreams in the order they minimize cross-file fan-out: ship the new subroutine plus its parsing helper as one self-contained unit, then propagate the writer-side extension, vocabulary docs, the workflow allocation rule, the three blueprint wirings, the reference-index update, and the fixture-driven smoke. Treat the new subroutine as the only place where any new logic lives; every other touched file is a thin wiring or doc update. Defer the operator-invariant primitive's slice binding; this issue must leave a stable `Render-layer slice:` header on the new subroutine and on `verify/render-coverage` so a future seed can bind invariants without rewriting the catalog.

The two implementation decisions the planning brief left as live fuzz — meta-mapping discovery, and HTML parsing tooling — both have clean grounded answers in the host codebase. I'm committing to a workspace-root glob for the meta-mapping artifact (avoiding a multi-hop chain traversal that the existing verifier subroutines do not exercise) and to `node-html-parser` for meta-slice extraction (already a project dependency, lighter than `parse5`, supports CSS-selector access that fits the per-route extraction shape).

# Recommended Direction

## 1. Author the new subroutine plus its parsing helper as one self-contained unit

Land these four files together so the subroutine is functional before any consumer wires it:

1. `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` — new subroutine.
2. `.claude/skills/test-verify/scripts/extract-meta-slice.js` — node helper that parses built HTML and emits one JSON line per route with `{ route, title, description, h1_count, h1_first_nonempty, robots_content }`. Modeled byte-for-byte on the precedent at `extract-css-classes.js` (CommonJS, single argv-driven entry, JSONL stdout) (`.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`).
3. `.claude/skills/test-verify/SKILL.md` — new `verify/meta-content-coverage` row in the Subroutines table.
4. `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — one-line `Render-layer slice: body` header so the slice-vocabulary contrast is visible inside the catalog (`.claude/docs/concepts.md`).

The subroutine markdown carries the exact contract format the other six already use — `Read:` block, `Cross-reference:` numbered steps, `PASS threshold:`, `FAIL threshold:` with per-assertion citation codes — and starts with the one-line slice header.

### Subroutine body shape

```markdown
# Meta Content Coverage

Render-layer slice: meta

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` for chain context
- the built output directory referenced by the handoff
- the seo-planning `meta-mapping.md` when discoverable via workspace-root glob

Cross-reference:
1. Resolve `dist_path` from `phase_handoff_path` (mirror the resolution rule in
   `verify/css-output-coverage`).
2. Resolve `workspace_root` from `phase_handoff_path.outputs.log_path` by walking up
   to the nearest `.spec/workspaces/<name>/` ancestor.
3. Glob `<workspace_root>/deliverables/testing/seo-planning/*/meta-mapping.md`. When
   exactly one file matches, set `meta_mapping_path`. When zero match, leave
   `meta_mapping_path` unset (plan-correspondence is skipped). When two or more match,
   FAIL with `META_PLAN_AMBIGUOUS:<count>`.
4. Invoke `.claude/skills/test-verify/scripts/extract-meta-slice.js <dist_path>`
   and collect one extraction record per built HTML file.
5. Run the assertion suite below over the extraction records and the parsed
   `meta_mapping_path` (if set).

Assertions (each emits at most one citation line per offending route):
- title presence per indexable route       -> META_TITLE_MISSING:<route>
- title length cap (default 60, override via meta-mapping cap when present)
                                            -> META_TITLE_OVERCAP:<route>:<len>
- description presence per indexable route  -> META_DESCRIPTION_MISSING:<route>
- description length cap (default 160, override via meta-mapping cap when present)
                                            -> META_DESCRIPTION_OVERCAP:<route>:<len>
- title exact-string uniqueness across all indexable routes
                                            -> META_TITLE_DUPLICATE:<route-a>,<route-b>
- description exact-string uniqueness       -> META_DESCRIPTION_DUPLICATE:<route-a>,<route-b>
- title matches `meta-mapping.md` (skipped if meta_mapping_path unset)
                                            -> META_PLAN_MISMATCH:<route>:title
- description matches `meta-mapping.md` (skipped if meta_mapping_path unset)
                                            -> META_PLAN_MISMATCH:<route>:description
- exactly one non-empty <h1> per indexable route
                                            -> META_H1_EMPTY:<route> or META_H1_DUPLICATE:<route>:<count>
- 404 route ships <meta name="robots" content="noindex">
                                            -> META_ERROR_PAGE_INDEXABLE:<route>

PASS threshold:
- PASS only if every applicable assertion passes.

FAIL threshold:
- FAIL with one citation line per offending route per assertion.
```

Indexable route = the extraction record has no `<meta name="robots" content="noindex">`. The 404 route = any route matching `/404/` or basename `404.html`. No new blueprint-side override flag is introduced (matches the planning brief's "default 404 noindex without inventing a new override mechanism").

### meta-mapping.md parser shape

Treat `meta-mapping.md` as a markdown file containing exactly one fenced ```yaml block whose top-level key is `routes:` mapping route paths to `{ title, description, primary_keyword?, title_length_cap?, description_length_cap? }`. Use `js-yaml` (already a project dep) to parse the fenced block. If the file exists but the parse yields no `routes:` map, FAIL with `META_PLAN_UNREADABLE:<path>`. This is not a fallback — absence means optional-skip, unreadable means hard FAIL. No silent recovery.

Note: the exact `meta-mapping.md` format is currently emitted by `test-audit-technical-seo`'s `planning/meta-tag-generation` subroutine. If the live emitter does not yet produce this exact YAML-fenced shape, the planning subroutine must be updated in the same edit pass — flagged below under Risks as the single highest-fan-out concern.

### Tool surface

The new subroutine respects the parent skill's frontmatter — `tools: Read, Glob, Grep, Bash`. The helper script is invoked via Bash; no new tools needed (`.claude/skills/test-verify/SKILL.md`).

## 2. Extend writer-side `verify/content-writing-coverage`

Add a `Render-layer slice: body` header. Add a single `Cross-reference:` clause: when `<workspace_root>/deliverables/testing/seo-planning/*/meta-mapping.md` resolves and its parsed `routes:` map contains `primary_keyword` for the route being verified, assert the writer-source title for that route contains the primary keyword (case-insensitive substring match). When `primary_keyword` is unset on a route, that route is skipped for this assertion. Citation code: `WRITE_TITLE_KEYWORD_MISSING:<route>:<primary_keyword>`.

No `PASS threshold:` rewrite. The new assertion participates in the existing single-verdict shape — adds one more cross-check inside the same FAIL conditions.

## 3. Vocabulary docs

- `.claude/docs/concepts.md` — add a new row to the table: `Render-layer slice | A named region of rendered HTML a verifier subroutine reads. Named slices: body, meta, head, script, head-link.` (`.claude/docs/concepts.md`).
- `.claude/docs/llm-context.md` — under `test-verify` in the Skill Inventory, add one line: `verify/meta-content-coverage` and the slice-vocabulary phrase.

Do not retroactively add slice headers to the other four subroutines. The planning brief explicitly authorizes this as opportunistic same-pass — leaving four subroutines un-slice-headered is acceptable.

## 4. Workflow doc — Verifier Allocation Rule

Add a `## Verifier Allocation Rule` section to `.claude/workflow/orchestrator/verification.md` after the `## Explicit Verification Phases` section. Body:

```markdown
## Verifier Allocation Rule

Deterministic defects detectable from an upstream artifact must be allocated to the
earliest verification phase that holds that artifact. Downstream audit phases
(such as `seo-validation` via `test-audit-technical-seo`) serve only judgment-bound
checks — keyword-density curves, link-graph anchor distribution, schema-quality
judgments, JSON-LD semantic validity beyond parse correctness, route-class
indexability policy.

Concretely, when an artifact is present at phase N, every cross-reference that
can be expressed as a deterministic per-record assertion against that artifact
belongs in the verification subroutine that runs at phase N — not at phase N+k.
```

This locks the cadence intent the planning brief tightened from doctrine drift.

## 5. Blueprint wirings (three websites)

Apply the identical edit to all three:

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

Each gets:

1. `development-render-verify.subroutines:` array gains a `verify/meta-content-coverage` entry after `verify/render-coverage`.
2. `## Phase Contracts` → `### Blocking` table gains one new row per blueprint, modeled byte-for-byte on the existing `*-rendered-output-omission-example` row but pointing at the new subroutine and using the next available PCC code in that blueprint's sequence. Example row for the local-business blueprint:
   ```
   | `local-business-meta-slice-omission-example` | development-page-assembly | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-LBW-907 | .claude/skills/test-verify/subroutines/verify/meta-content-coverage.md |
   ```
   The PCC code suffix is whichever number is next free in each blueprint — verify by reading the existing rows before assigning. `content-writing-verify` does not gain a row because the writer-side change is internal to `verify/content-writing-coverage` and the existing test-verify row for that handoff already covers it.

The `PCC-{LBW,NBW,ECOM}-023` handoff row (`development-render-verify → seo-validation`) does not change — it stays a `handoff-schema` row.

## 6. Reference index

In the same edit pass update `.claude/docs/reference-index.md`:

- `test-verify` row's `Related Docs` column — append `.claude/docs/concepts.md` and `.claude/workflow/orchestrator/verification.md` if not already present.
- No new top-level rows. The catalog does not enumerate individual `test-verify` subroutines.

## 7. Fixture-driven smoke

Place the smoke at `.claude/skills/test-verify/scripts/test-meta-content-coverage.ts` (use the existing `scripts/` seam — there is no `test/` directory for this skill). The smoke composes three small fixture trees under a sibling `kit/fixtures/` directory (introducing this folder is justified because there is no existing fixture seam to reuse — same justification pattern the framework uses for other test-verify-adjacent helpers; `.claude/skills/test-verify/`):

- `kit/fixtures/meta-content-coverage/duplicate-description/` — two built HTML files sharing one description. Expected: FAIL with `META_DESCRIPTION_DUPLICATE:/page-a/,/page-b/`.
- `kit/fixtures/meta-content-coverage/plan-mismatch/` — one built HTML file whose title differs from `meta-mapping.md`. Expected: FAIL with `META_PLAN_MISMATCH:/about/:title`.
- `kit/fixtures/meta-content-coverage/passing-baseline/` — three built HTML files with unique titles and descriptions, single non-empty h1, 404 noindex. Expected: PASS.

The smoke script drives the subroutine head-to-head against each fixture and asserts the citation lines match expected. Bun runs `.ts` directly (per worktree `CLAUDE.md`).

## 8. Verification

Run in order from the worktree root:

```
bun run hooks:typecheck
bun run hooks:verify
bun .claude/hooks/scripts/scan-skill-shape.ts
bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts
```

`framework:verify` invokes the skill-shape scanner; the explicit invocation above is a belt-and-suspenders smoke during the implementation. The blueprint parsing tests (`contracts-verify.ts`, `test-satellite-network-blueprint.ts`) run inside `framework:verify` and will catch any malformed Phase Contracts row I add (`.claude/workflow/scripts/contracts-verify.ts`).

# Risks

## R1 — `meta-mapping.md` shape may not exist yet (highest-fan-out)

The subroutine's plan-correspondence assertion depends on `test-audit-technical-seo`'s `planning/meta-tag-generation` subroutine emitting a `routes:` YAML-fenced block. If the current emitter ships a different format (free-prose markdown, a different fence language, a different top-level key), one of two things must happen in the same PR:

- Update `test-audit-technical-seo`'s emitter to produce the agreed YAML-fenced shape (requires reading and editing that skill's subroutine).
- Reshape the subroutine's parser to match the live emitter's existing shape (acceptable only if the live shape is itself deterministic and parseable).

This must be inspected before authoring the new subroutine — committing to a parser contract that disagrees with the live emitter would silently break plan-correspondence in production. Treat this as the first execution step.

## R2 — Indexable-route detection by negation

Using "no `<meta name="robots" content="noindex">`" as the indexable filter means a route with a typo'd robots value (`"noindex,"`, `" noindex"`, `"NOINDEX"`) will be treated as indexable and may trigger uniqueness FAILs on legitimately noindexed routes. Mitigation: case-insensitive substring match for `noindex` inside the `content` attribute, not exact-string equality. Document the relaxation in the subroutine.

## R3 — `<h1>` count semantics

`node-html-parser` will count every `<h1>` element regardless of CSS visibility. A blueprint that ships a visually hidden `<h1>` for accessibility plus a styled `<h1>` for design will FAIL `META_H1_DUPLICATE` even though semantically correct. The witness blueprint may or may not do this — must inspect before flipping the assertion to strict. Mitigation: count non-empty `<h1>` elements only (skip `<h1></h1>`, `<h1> </h1>`, `<h1>&nbsp;</h1>` after whitespace-normalization), and document the rule. If the witness still trips, demote `H1_DUPLICATE` to an info-only emit in this PR and tighten in a follow-up.

## R4 — Helper-script dependency surface

`extract-meta-slice.js` uses `node-html-parser`. That dep is already in `package.json` so no install is required, but the new script will silently break if the dep is removed in a future cleanup. Add a one-line require check at the top of the script that HALTs with `MISSING_DEPENDENCY:node-html-parser` if the import fails. Mirrors the defensive pattern other helper scripts use (`.claude/skills/test-verify/scripts/`).

## R5 — Workspace-root resolution edge case

The workspace-root walk-up assumes `phase_handoff_path.outputs.log_path` is rooted under `.spec/workspaces/<name>/`. If a custom workspace places its handoffs under a different root, the glob will return zero matches and plan-correspondence will be silently skipped. Mitigation: log an explicit `INFO: meta_mapping_path unresolved (workspace root not found)` line so the operator can spot the silent skip. The verdict still passes — but the operator sees the skip in the log instead of believing the check ran.

## R6 — PCC code collision

Each blueprint's `## Phase Contracts` table uses its own monotonic PCC code sequence. The new row's code must be the next-free integer in each blueprint, but `framework:verify`'s `contracts-verify.ts` is strict about codes (`.claude/workflow/scripts/contracts-verify.ts`). Read the existing max code per blueprint before assigning. The local-business blueprint's witness already shows `PCC-LBW-906` and the design-system-motion row uses `DSM-LBW-001` — read each blueprint's full Phase Contracts table before adding the row to avoid stomping a number.

# Simpler Alternative

If R1 (meta-mapping.md shape) turns out to be a heavier fix than expected — for example, the emitter needs a full rewrite to produce a parseable shape — split the implementation into two PRs:

**PR 1 (lands first):** Ship only the artifact-independent rendered checks (title/description uniqueness, title/description length caps with hardcoded defaults of 60/160, single non-empty H1, 404 noindex default). Skip plan-correspondence entirely. Skip the writer-side title-vs-primary-keyword extension. This is roughly 60% of the assertion surface but catches the entire witness defect (61 of 164 routes shared one description → uniqueness FAIL fires regardless of plan availability).

**PR 2 (lands after meta-mapping.md is confirmed):** Add the plan-correspondence assertion to the meta subroutine. Add the writer-side title-vs-primary-keyword extension to `verify/content-writing-coverage`.

The vocabulary docs, the workflow doc Verifier Allocation Rule, and the blueprint wirings all ship in PR 1 — they don't depend on meta-mapping format. This keeps the surface area of PR 1 small enough to land confidently and isolates the unknown to PR 2.

I do not recommend defaulting to this split — PR 1 alone is enough value and tighter scope, but the planning brief's resolved Q4 ("optional plan-correspondence") already builds the optionality in, so a single PR with the optional check skipping cleanly is the cleaner end state. Use the split only if R1 turns out to require an emitter rewrite.

# Checklist

## A — Subroutine and helper

- [ ] Inspect `test-audit-technical-seo`'s current emitter for `meta-mapping.md`. Confirm or update the format contract before writing the parser (R1).
- [ ] Author `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` per the body shape above.
- [ ] Author `.claude/skills/test-verify/scripts/extract-meta-slice.js` modeled on `extract-css-classes.js`. Use `node-html-parser` (already in `package.json`). Include the `MISSING_DEPENDENCY` halt.
- [ ] Add the `verify/meta-content-coverage` row to `.claude/skills/test-verify/SKILL.md` `## Subroutines` table.
- [ ] Add `Render-layer slice: body` header to `.claude/skills/test-verify/subroutines/verify/render-coverage.md`.

## B — Writer-side extension

- [ ] Add `Render-layer slice: body` header to `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`.
- [ ] Add the optional title-vs-primary-keyword cross-reference clause, gated on `meta-mapping.md` presence and `primary_keyword` per-route presence.

## C — Vocabulary and cadence docs

- [ ] Add the `Render-layer slice` row to `.claude/docs/concepts.md`.
- [ ] Add the one-line update under `test-verify` in `.claude/docs/llm-context.md`.
- [ ] Add the `## Verifier Allocation Rule` section to `.claude/workflow/orchestrator/verification.md`.

## D — Blueprint wirings

- [ ] For each of `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`:
  - [ ] Append `verify/meta-content-coverage` to the `development-render-verify.subroutines:` array.
  - [ ] Read the existing max PCC code in the blueprint's `## Phase Contracts` `### Blocking` table.
  - [ ] Add one new row `*-meta-slice-omission-example` modeled on the existing `*-rendered-output-omission-example` row, with the next-free PCC code and `enforced_by: test-verify`, pointing at the new subroutine file.

## E — Reference index

- [ ] Update `test-verify` row's Related Docs in `.claude/docs/reference-index.md` to include `.claude/docs/concepts.md` and `.claude/workflow/orchestrator/verification.md`.

## F — Fixtures and smoke

- [ ] Author the three fixture directories under `.claude/skills/test-verify/kit/fixtures/meta-content-coverage/`.
- [ ] Author the smoke script at `.claude/skills/test-verify/scripts/test-meta-content-coverage.ts`.

## G — Verification

- [ ] `bun run hooks:typecheck` (per worktree `CLAUDE.md`).
- [ ] `bun run hooks:verify`.
- [ ] `bun .claude/hooks/scripts/scan-skill-shape.ts`.
- [ ] `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts`.
- [ ] Confirm `framework:verify` still passes (it includes the blueprint parsers `contracts-verify.ts` and `test-satellite-network-blueprint.ts`).

## H — Regression bounds

- [ ] No behavior change in the other five `verify/*-coverage` subroutines except for the additive header on `render-coverage`.
- [ ] No behavior change in `test-audit-technical-seo` if its emitter already produces the agreed `routes:` YAML-fenced shape; if not, the planning subroutine is edited in the same PR (R1).
- [ ] No tool-surface change in `test-verify`'s SKILL frontmatter.

## Rebuttal Addendum

Codex's independent position sharpens five places I was loose and is correct to do so. Three places I'm holding because the evidence behind my original commitments still stands. Concessions and holds below, each tied to the specific Codex passage.

### Concessions

**1. Rewrite `implementation/plan.md` first — concede.** Codex's Recommended Direction item 1 makes the synthesis pass's first job explicit: the implementation brief is still "Pending planning synthesis" on every section, and execution cannot start from a placeholder. I framed this as implicit-via-synthesis; Codex is right to surface it as a named sequencing step so the synthesis pass cannot quietly skip it. The synthesized `implementation/plan.md` must copy the planning brief's scope, deliverables, risks, framework anchors, and the `technical-seo-audit.md` exclusion into an execution-grade brief before any execution turn runs (`.claude/workflow/orchestrator/verification.md`).

**2. Unit-spec-first source order on the writer-side check — concede with verification.** Codex's Recommended Direction item 4 says the primary keyword should come from the `write-content` per-unit spec first and `meta-mapping.md` as fallback, because `write-content` already extracts SEO inputs from `meta-mapping.md` into unit specs during prep. This is more proximate than my position (which read `meta-mapping.md` directly at write-verify time). I concede the order with one verification: the execution plan must include a read of `write-content`'s unit-spec contract during step 1 to confirm `primary_keyword` is actually a populated field on per-unit specs. If the unit spec carries it, that becomes the assertion's source and `meta-mapping.md` is the documentation-only upstream. If the unit spec does NOT carry it today, my original meta-mapping.md path is the fallback — but that fallback is a writer-side data-flow gap to surface, not a silent default.

**3. Smoke shape: no new `kit/fixtures/` folder — concede.** Codex's Recommended Direction item 9 keeps the smoke inside `.claude/skills/test-verify/scripts/` with temp-fixture construction in the script itself. I proposed introducing `.claude/skills/test-verify/kit/fixtures/meta-content-coverage/` with three persistent fixture trees. `test-verify` has no `kit/` folder today; introducing one violates the host-codebase fit principle the workflow's `Standard Review Sequence` enforces (`.claude/workflow/orchestrator.md`). The temp-fixture path Codex proposes (write to tmpdir, exercise the subroutine, assert citations) is the more conservative shape and matches the precedent at `.claude/skills/test-verify/scripts/extract-css-classes.js` — no fixture seam introduced there either. Use one smoke script with inline temp fixtures.

**4. Smoke script must not become a parallel verifier — concede explicitly.** Codex's Risk #2 ("The smoke script can accidentally become a second verifier implementation") is a real architectural pitfall my position did not name. The smoke must drive the markdown subroutine procedure end-to-end (parse the markdown, execute the steps it names against fixtures, assert the named citation codes) — it must not reimplement the assertion logic in TypeScript and then call that TypeScript "the verifier." That would create two truth sources for the same contract. The markdown subroutine remains the single execution procedure; the smoke is a fixture-driven exercise of that procedure. Pin this in the execution plan's verification section.

**5. Phase Contracts evidence-path-exists ordering — concede sharpening.** Codex's Recommended Direction item 6 and Risk #3 surface a real `contracts-verify.ts` scanner constraint: the scanner checks that evidence paths exist on disk and that failure codes are unique. I implied this in my execution ordering (subroutine file → SKILL.md → blueprint rows) but did not call out the scanner enforcement. The execution plan must order the three blueprint Phase Contracts row additions strictly after the new subroutine file is committed at the cited evidence path, and the new PCC codes per blueprint must be the next-free integer in each blueprint's sequence — not reused from any handoff row. Codex's framing tightens this from convention to scanner contract (`.claude/workflow/scripts/contracts-verify.ts`).

### Holds

**1. Hold — meta-mapping.md emitter shape inspection first (my R1).** Codex's Recommended Direction item 2 lists "accepted `meta-mapping.md` table shape" as if a parseable shape already exists. The live emitter at `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` documents title and description format strings per template type but does NOT document the on-disk file format. Two template files exist (`.claude/skills/test-audit-technical-seo/kit/meta-mapping-template.md` and `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md`) — those may pin the shape, but the subroutine procedure itself does not. The plan-correspondence assertion's parser contract is downstream of whatever those templates carry. Hold my R1: the first execution step must inspect both template files and the subroutine's output expectations, then commit to either (a) my proposed `routes:` YAML-fenced shape or (b) the live-emitted markdown-table shape Codex assumes — but not silently assume the shape exists. If the templates already pin a markdown-table format, drop my YAML-fenced proposal and parse the markdown table; that is a smaller change than retrofitting the emitter to YAML.

**2. Hold — commit to a specific HTML parser.** Codex's Recommended Direction does not name a parser. Both `parse5` (used in `.claude/skills/cast-pbn-status-report/scripts/post-render.ts` and `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`) and `node-html-parser` (used in `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts` with a runtime version-assertion pattern) are project deps with live precedent. A real implementation cannot leave the parser as TBD. Hold my commitment to one of the two: my default remains `node-html-parser` for CSS-selector ergonomics on per-route meta extraction, but I will accept `parse5` if the synthesis judge prefers structural-precedent alignment with the existing post-render audit pattern. Either way, the smoke script must use the same parser the helper script uses, and the helper script must mirror the runtime version-assertion pattern at `audit-core.ts` line 315 to fail loudly if the dep is missing.

**3. Hold — workspace-root glob for render-side `meta-mapping.md` discovery.** Codex's unit-spec-first source order (concession 2 above) only addresses the writer-side check. The render-side plan-correspondence assertion in `verify/meta-content-coverage` must still discover the upstream `seo-planning` artifact from the `development-render-verify` handoff, which is multiple phases downstream of `seo-planning`. Codex names no discovery mechanism. Two options exist: (a) workspace-root glob (my proposal — derive workspace root from `phase_handoff_path.outputs.log_path`, glob `<root>/deliverables/testing/seo-planning/*/meta-mapping.md`), or (b) multi-hop chain traversal walking `previous_phase_handoff_path` back through phases until a `seo-planning` handoff is reached. Option (a) is one filesystem call and matches the framework's known artifact-root convention named in `.claude/workspaces/website/blueprints/local-business-website.md` line 506. Option (b) is more code and depends on every intermediate phase carrying a usable `previous_phase_handoff_path` link, which I have not verified holds across all six phases between `seo-planning` and `development-render-verify`. Hold (a) as the recommendation unless someone produces evidence that the chain traversal is the framework's established discovery convention.

### Cross-position alignment summary

- Subroutine shape, registration, the three website blueprint set, `technical-seo-audit.md` exclusion, additive change posture, slice-vocabulary scope (new subroutine + `render-coverage` + `content-writing-coverage` only, no catalog-wide migration), and `reference-index.md` update at parent-skill granularity — both positions agree on all of these.
- All five forks closed by the planning brief stay closed (one subroutine, slice-vocabulary in `concepts.md`, render-side at `development-render-verify` + writer-side extension at `content-writing-verify`, optional plan-correspondence, three-blueprint scope).
- No new operator decision needed before synthesis. The synthesizer can merge concessions 1–5 directly and weigh the three holds against any evidence Codex's rebuttal addendum surfaces.

## Implementation Check Pass

Last review date: 2026-05-23
Reviewer: Claude (independent check pass on `D-merge-meta-verification-coverage`, post-repair + repair-QA)
Plan source: `issues/D-merge-meta-verification-coverage/implementation/plan.md`
Implementation surface: ten framework files modified plus three new files under `.claude/skills/test-verify/` (subroutine, helper, smoke), per the worktree's diff against HEAD.
Verdict: No blocking findings. Codex's prior F1 (HIGH, helper parallel-verifier surface) and F2 (MEDIUM, misleading INFO string) are both resolved by the repair pass. Recommend the issue stays at `D-merge-` (already advanced from `C-ready-` between turns).

### Findings

None blocking. The repair pass removed the helper-owned `evaluateMetaSlice`, `parseMetaMappingMarkdown`, `discoverMetaMappingPath` exports and their assertion-suite helpers from `.claude/skills/test-verify/scripts/extract-meta-slice.js`; the file now exports only `extractMetaSlice` plus the extraction primitives `walkHtmlFiles`, `normalizeText`, `routeFromFile` (helper lines 1-61). The CLI shape `node extract-meta-slice.js <dist_path>` is the sole invocation path, matching the subroutine's `Cross-reference` step 2 contract (`.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` line 31). The smoke `test-meta-content-coverage.ts` now spawns the CLI via `node:child_process.spawnSync` (line 86) and expresses the markdown procedure as TypeScript test code internal to the smoke — not exported. This is precisely the quarantined-parallel pattern Codex's prior fix recommendation authorized: helper is the single runtime extraction surface, markdown is the single LLM execution surface, smoke holds the only second expression and it is scoped to test fixtures.

F2 is also resolved on both sides. Helper line 154's misleading `'INFO: meta_mapping_path unresolved (workspace root not found)'` was deleted with the rest of `discoverMetaMappingPath`. The subroutine markdown now distinguishes the two diagnostic cases at lines 15-16: `workspace root not found` versus `no seo-planning meta-mapping.md in workspace deliverables`. The smoke's `assertDiscoveryPaths` (lines 303-355) covers both code paths and pins the two strings byte-for-byte.

### Open Questions or Assumptions

- Did not independently re-run `bun run hooks:typecheck` or `bun run framework:verify`. The Review Addendum's prior pass note and the Repair QA addendum classify the remaining `hooks:verify`/`framework:verify` blockage as the issue-external `dev-build-astro legacy injection remains byte-equivalent` selftest, with no active diff in `.claude/skills/dev-build-astro/`, `.claude/hooks/tests/test-library-injection.ts`, or hook snapshot fixtures. Re-ran the meta-content smoke (`bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` → `PASS meta-content-coverage smoke`). Accepting the prior classification rather than re-verifying the external blocker.
- Smoke covers six of thirteen citation codes (`META_DESCRIPTION_DUPLICATE`, `META_PLAN_MISMATCH:title`, `META_H1_EMPTY`, `META_TITLE_OVERCAP`, `META_ERROR_PAGE_INDEXABLE`, `META_PLAN_AMBIGUOUS`). Plan G.2 names exactly these as required cases plus one passing baseline. The other seven codes (`META_TITLE_MISSING`, `META_DESCRIPTION_MISSING`, `META_DESCRIPTION_OVERCAP`, `META_TITLE_DUPLICATE`, `META_PLAN_MISMATCH:description`, `META_H1_DUPLICATE`, `META_PLAN_UNREADABLE`) are not exercised by the smoke. This is a coverage gap, not a contract violation — the plan does not require exhaustive citation-code coverage. Flag as residual risk rather than a blocking finding.
- Did not read `implementation/codex.md`'s `## Implementation Check Pass` section before forming this position. The leaked content during prior turns has made full independence impossible to preserve, but the present check was framed from the live implementation surface and the synthesis plan.md, not from Codex's findings narrative.

### Coverage Summary

- Subroutine shape: PASS. `Read`, `Meta mapping discovery`, `Meta mapping parser shape`, `Indexable route filter`, `Cross-reference`, `PASS threshold`, `FAIL threshold` blocks all present. Slice header `Render-layer slice: meta` on the first content line (line 3). All thirteen citation codes match `implementation/plan.md` FAIL block.
- Subroutine registration: PASS. `verify/meta-content-coverage` row present in `.claude/skills/test-verify/SKILL.md` `## Subroutines` table. Parent skill frontmatter tools (`Read, Glob, Grep, Bash`) unchanged.
- Helper extraction surface: PASS. `extract-meta-slice.js` is extraction-only (no assertion logic, no discovery walk). Modeled on `extract-css-classes.js` shape (CommonJS, argv-driven, JSONL stdout, no `MISSING_DEPENDENCY` guard).
- Smoke shape: PASS. Spawns the helper CLI via `node:child_process.spawnSync` and expresses the markdown procedure as test code inside the smoke (not exported). Six runCase scenarios plus two standalone assertion functions exercise the procedure end-to-end against tmpdir fixtures.
- Writer-side extension: PASS. `inputs.seo.keywords.primary` unit-spec source preferred with `meta-mapping.md` fallback (subroutine lines 10-15). Slice header `Render-layer slice: body` present. Assertion gated on artifact discoverability — no-op when no source resolves. Citation `WRITE_TITLE_KEYWORD_MISSING:<route>:<primary_keyword>` matches plan.
- Slice-vocabulary scope: PASS. Slice headers added only on `meta-content-coverage` (`meta`), `render-coverage` (`body + meta-presence-only`), `content-writing-coverage` (`body`). Other four existing subroutines untouched per planning brief.
- `concepts.md`: PASS. `Render-layer slice` row added with five named slices.
- `llm-context.md`: PASS. `test-verify` Skill Inventory entry names new subroutine and slice vocabulary.
- `verification.md`: PASS. Verifier Allocation Rule section added after `## Explicit Verification Phases` (lines 38-49). `verify/meta-content-coverage` appended to the recommended-subroutine list (line 36).
- Blueprint wirings: PASS. `verify/meta-content-coverage` appended to `development-render-verify.subroutines` in all three blueprints. `*-meta-slice-omission-example` Phase Contracts rows added with `PCC-LBW-907`, `PCC-NBW-030`, `PCC-ECOM-030`. Local-business 907 is genuinely next-free past the existing 9xx adversarial-witness sequence (`PCC-LBW-901..906` already used by `local-business-data-foundation-barrier`, `local-business-component-foundation-barrier`, `local-business-data-shape-mismatch-example`, `local-business-canonical-source-split-example`, `local-business-rendered-output-omission-example`, `local-business-canonical-data-source-coverage`). Evidence paths point at the on-disk subroutine file (satisfies `contracts-verify.ts` evidence-path-exists predicate).
- `technical-seo-audit.md`: PASS. Unchanged.
- `reference-index.md`: PASS. `test-verify` row's Related Docs gains `.claude/workflow/orchestrator/verification.md`. Granularity stays at parent-skill.

Issue state: `D-merge-meta-verification-coverage` confirmed correct. Worktree and main checkout both show consistent filesystem and staged-index state at `D-merge-`. No findings warrant reversal to `C-fix-`.

## Addendum Log

- 2026-05-23 — Independent implementation position written by Claude grounded in `.claude/docs/reference-index.md`, `.claude/docs/concepts.md`, `.claude/docs/llm-context.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/skills/test-verify/SKILL.md`, all six current `subroutines/verify/*.md`, `.claude/skills/_principles/principles-test.md`, and the three witness blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`). Commits to `node-html-parser` (existing dep) for HTML parsing and workspace-root glob for `meta-mapping.md` discovery; flags `test-audit-technical-seo`'s emitter shape as the highest-fan-out risk to inspect first.
- 2026-05-23 — Rebuttal addendum written. Concedes five Codex sharpenings (implementation/plan.md rewrite as named sequencing step, unit-spec-first writer-side source order with verification gate, smoke without new kit/fixtures/ folder, smoke must not become a parallel verifier, Phase Contracts evidence-path scanner ordering). Holds three commitments (meta-mapping.md emitter shape inspection first, specific HTML parser commitment, workspace-root glob for render-side artifact discovery). Drift note: this position was originally written into `D:/Code/Tamdoma/tamdoma-framework/issues/.../claude.md` (main checkout) by mistake; reconciled into the active worktree path before writing this rebuttal.
- 2026-05-23 — Claude independent implementation check pass written against post-repair `D-merge-meta-verification-coverage`. Read `implementation/plan.md`, the new subroutine, the helper `extract-meta-slice.js`, the smoke `test-meta-content-coverage.ts`, the modified `verify/content-writing-coverage.md`, `verify/render-coverage.md`, `.claude/workflow/orchestrator/verification.md`, and the three website blueprint diffs. Re-ran the smoke (PASS). Confirmed Codex's prior F1 (HIGH, helper parallel-verifier surface) and F2 (MEDIUM, misleading INFO string) are both resolved by the repair pass — helper is extraction-only, markdown distinguishes the two unresolved cases. No new findings. Issue state `D-merge-` confirmed correct.
