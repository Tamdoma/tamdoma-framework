# Plan: exact-final-urls

Slot A synthesis from `brief.md` + `design.md` against worktree `/home/ivan/.akrogon/worktrees/framework/exact-final-urls` (branch `exact-final-urls`, base `b0af639281`).

## Decisions

- **D1 — `builtTargets` becomes two sets.** `exactUrls`: `x.html→/x`, `x/index.html→/x/`, `index.html→/` (no twin forms). `terminalFiles`: every non-`.html` dist file at its normalized path. `live-route` is valid iff `source ∈ exactUrls ∪ terminalFiles`; a `redirect`/`merged` internal target is valid iff `target-path ∈ exactUrls ∪ terminalFiles`; `external` targets skip the check (they pass a same-site check today via `https:` guard — kept). Errors that have an exact-URL suggestion end `; use <exact>`; suggestion computed by trying `src + "/"`, `src.replace(/\/$/, "")`, `src.replace(/\.html$/, "")`, `src.replace(/\/index\.html$/, "/")` against `exactUrls`. No suggestion keeps today's `not present`/`not terminal` wording (the "nonterminal targets … fail" test asserts it).
- **D2 — emitted-forms rule (one literal rule, two independent copies).** For a path-like source `S` (`isPathLike`: `≠ /` and last segment has no `.`): variants `[S.replace(/\/$/,""), S.replace(/\/$/,"") + "/"]`; drop a variant equal to the row's own target pathname when `disposition !== "external"`; drop the *twin* (the single variant `≠ S`) when the second input says it is built — emit uses `routes` from `collectAstroRoutes(pages_root)` (static routes only, never `patterns`), verify uses `exactUrls` from `dist/`. Non-path-like `S` gives `[S]`. Verify's copy (`expectedForms(source, entry, exactUrls)`) feeds both `expectedRuleSources` and `validateRedirectEntry`'s missing-rule loop; it never imports emitter code.
- **D3 — shadowing refusal.** An emitted rule whose `rule.source ∈ exactUrls` fails (`Emitted rule source shadows a built page: <src>`). Pages only; a rule source equal to a terminal file is out of scope (recorded limitation).
- **D4 — propose exact equality.** `live-route` only when `routes.has(source)` (drop the `|| routes.has(source.replace(/\/$/,""))` fold). For each `unresolved` source whose slash twin `∈ routes`, collect `{source, route}` into `slash_twins`; `buildProposedMap` returns `RedirectMap & { slash_twins: {source,route}[] }`; propose CLI and review CLI strip the field before writing the JSON (approved/proposed schemas keep `additionalProperties:false`, no schema change) and print it in the result line. `review-and-freeze.ts` strips identically before `freezeRedirectMap`/`writeJsonAtomic`.
- **D5 — emit CLI gains required `--pages-root`.** `renderRedirects(map, routes: Set<string> = new Set())` (optional so the fixture calls stay source-compatible), `emitRedirects(approvedPath, outputPath, pagesRoot)` required. The CLI collects routes via existing `collectAstroRoutes`.
- **D6 — extension wiring.** `extension.yaml` `redirect-map-emission` inputs gain `pages_root: website/src/pages`; `emit-map.md` declares `pages_root` required; `pretool-skill.test.ts` `emitHandoff` gains the input; `validate-handoff-schema.test.ts` `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` gains `dev-build-redirects/phases/emit-map:pages_root` (same pattern as `propose-map:pages_root` — subroutine-required, skill-optional).
- **D7 — `/` stays valid as a redirect target** (exact URL of `index.html`); `merged` gets every check `redirect` gets (target exactness, form skips, shadowing via its emitted rules). A `/` *source* is non-path-like → one form; a rule on `/` while `index.html` exists fails shadowing (consistent).
- **D8 — `[slug]` patterns never skip at emit.** Emit cannot expand them; verify refuses via the shadowing check when an emitted form is a built page (answers the design's open question).
- **D9 — committed fixture maps.** The two `dev-build-emdash` `approved-redirect-map.json` fixtures feed EmDash's own `redirect-split.ts` (explicitly out of scope), and the `href-gate` `dist/_redirects` fixtures feed a different gate — none pass through this verifier. No committed map needs correction (answers the design's open question).
- **D10 — open limitation kept.** Emit's twin skip reads `src/pages`; a `prerender = false` route produces no dist page, so verify demands the form emit skipped → verify blocks with `Missing emitted rule`; the agent rewrites the source (e.g. `/x/` → `/x`). This is by design: `dist/` is the judge.

## Read-first

- `docs/reference-index.md` (grounding index), `.claude/skills/AREA.md` entry for dev-build-redirects/test-verify
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` — `builtTargets`, `isPathLike`, `expectedSources`, `validateInventoryEntry`, `validateRedirectEntry`, `buildApprovedContext`, `detectChains`
- `.claude/skills/dev-build-redirects/scripts/emit-map.ts` — `sourceVariants`, `renderRedirects`, `emitRedirects`, CLI
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` — `buildProposedMap` route match, CLI line
- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts` — proposal write/freeze
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `collectAstroRoutes` (routes never end `/`; `patterns` for `[slug]`), `normalizeTarget`, `normalizeRedirectPath`
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — test suite + `createFixture`
- `.claude/extensions/redirect-continuity/extension.yaml` + `extension.md`
- `.claude/skills/dev-build-redirects/subroutines/phases/{emit-map,propose-map}.md`, `SKILL.md`, `test-verify/subroutines/verify/redirect-continuity.md`
- `.claude/hooks/tests/{pretool-skill,validate-handoff-schema}.test.ts` — handoff input lists
- `learnings/LESSONS.md` — no lesson directly applies; closest (input-prep divergence) reinforces keeping emit/verify input facts explicit (D10)

## Interfaces

- `emit-map.ts`: `renderRedirects(map: RedirectMap, routes?: Set<string>): RenderedRedirects`; `emitRedirects(approvedPath, outputPath, pagesRoot): RenderedRedirects`; CLI `--approved --output --pages-root`.
- `verify-redirect-continuity.ts`: `builtTargets(distRoot): { exactUrls: Set<string>, terminalFiles: Set<string> }`; `expectedForms(source: string, entry: MapEntry, exactUrls: Set<string>): string[]`; `buildApprovedContext(approved, exactUrls, errors)`; shadowing loop over parsed rules.
- `propose-map.ts`: `buildProposedMap(inputs): RedirectMap & { slash_twins: { source: string; route: string }[] }`.
- No schema changes; no credential or env names (`env_names: []`, no `Missing:` lines); no paid/live calls — `grants: []`, no count lines.

## Criterion → observation

Each criterion proves through the real code paths on synthetic `dist/` trees, `src/pages` folders and maps, per standing design. Command for all: `bun run test:redirect-continuity` (repo runner `AKROGON_BASE`, tsc + fixtures). Size: seconds. Rerun trigger: any change to the three scripts, `redirect-contract.ts`, the fixture file, or the two hook test lists.

| C | Boundary | State before → after | Product failure caught | Test (all in `verify-redirect-continuity-fixtures.ts`) |
|---|---|---|---|---|
| 1 | `verifyRedirectContinuity()` in-process on scratch site | file-built dist + `live-route /about/` or `/about.html` PASS (fold/any-file) → FAIL naming source and `use /about`; `live-route /about` PASS; dir-built mirrored | a non-final live-route ships a 307 hop undetected | "live-route sources must be exact final URLs derived from dist" |
| 2 | same | `/old` redirect `/new/` or `/new.html` accepted via dist-file set → FAIL `use /new`; `/new`, `/files/guide.pdf`, `/` targets PASS; dir `/new/index.html` FAIL `use /new/`; `merged` target `/new/` FAIL `use /new` | a 301 into a 307 (two hops) ships | "redirect and merged targets must be exact final URLs or terminal files" |
| 3 | emit CLI (spawnSync) + verify | `/blog/` redirect `/news` with `blog.astro` emits `/blog` rule shadowing the new page and verify passes → emit writes only `/blog/`, verify expects it and PASSes; emitted `/about/` rule on dir-built site refused | a `_redirects` rule shadows a live page | "emitted rule sources never shadow built pages; twin forms that are routes are skipped" |
| 4 | emit CLI + verify on the same scratch site | hand-written lines for the four rows disagree with emit's expansion and verify's expectation → byte-equal agreement | the two independent form-rule copies diverge silently | "emit and verify agree on hand-written _redirects lines" |
| 5 | propose CLI (spawnSync) on scratch `src/pages` | `/about/` folds to route `/about` and is marked `live-route` → `unresolved` + `slash_twins: [{source:"/about/",route:"/about"}]` | the agent is never told the non-final form needs a decision | "proposal marks live-route only on exact routes and lists slash twins" |

## Condition trace (decision → condition → case or traced reason)

- D1 exact live-route: folding violation caught by C1 test's `/about/` and `/about` cross-build cases; `.html` refusal by `/about.html` case; terminal file stays valid by `live-route /files/guide.pdf` pass case. Red: base run FAILs (folding exists at base).
- D1 exact/terminal target: `/new/`, `/new.html`, `/new/index.html` fail cases; `/` target and `.pdf` terminal pass cases; `merged` held to same rule. Red: base FAILs (any-dist-file acceptance at base).
- D2 same-site skip / external never: C4 rows `/about/`→`/about` (one line) and `/about` external (two lines). Twin definition is structural (`v !== source`), so the source form cannot be twin-skipped — traced, no separate case.
- D3 shadowing: C3 first-half case (emitted `/about/` on dir-built) + T3 verify asserts; rule-source-vs-page only (D3 scope note).
- D2+D3 twin skip: C3 second half — emit side by `routes` (`/blog` skipped), verify side by `exactUrls` (`/blog` not expected) — one test asserts both artifacts.
- D8 patterns: C3 `[slug]` sub-case — emit writes both `/post-1` forms (no pattern skip), verify refuses `Emitted rule source shadows a built page: /post-1/`.
- D4 exact-equality: C5 — `/about` live-route, `/about/` unresolved; twins only collected in the unresolved branch (traced: decided or non-route-twin sources never list).
- Chain/loop check and `detectChains` unchanged — the design's "target that is a rule-emitting row's source" clause is covered by the existing "chains and loops fail independently" test (stays green; the one skipped form equals the row's own target which verify requires to be an exact final URL).
- Verifier independence: verify implements `expectedForms` itself (no emitter import); the C4 agreement test is the proof both copies match.
- No credential, paid or live condition; no model-facing inputs → no recording consumers (standing design: no model or outside call).

## Waves (≤3 independent units)

Wave 1 (parallel, disjoint paths, no shared test resource, no intra-wave dependency):
- **U1** `emit-map.ts` — D2 emit copy + D5. Owns: `.claude/skills/dev-build-redirects/scripts/emit-map.ts`. Proves C3(emit), C4(emit).
- **U2** `propose-map.ts` + `review-and-freeze.ts` — D4. Owns: `.claude/skills/dev-build-redirects/scripts/propose-map.ts`, `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts`. Proves C5.
- **U3** `verify-redirect-continuity.ts` — D1, D2 verify copy, D3, D7. Owns: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`. Proves C1, C2, C3(verify), C4(verify).

Wave 2 (needs wave 1 landed):
- **U4** docs + hook-test lists — D6 + doc truth: `extension.yaml`, `extension.md`, `subroutines/phases/emit-map.md`, `subroutines/phases/propose-map.md`, `dev-build-redirects/SKILL.md`, `test-verify/subroutines/verify/redirect-continuity.md`, `pretool-skill.test.ts` (emitHandoff `pages_root`), `validate-handoff-schema.test.ts` (conflict whitelist). Depends on U1 (the `--pages-root` arg and required input it declares must exist). Commits touching the two test files carry `Test-Change` trailers.

## Test commit (before product code)

New tests T1–T5 + fixture adaptations in `verify-redirect-continuity-fixtures.ts`, all green-preserving for existing tests on base code:

- `scratchSite({distFiles, pagesFiles})`, `scratchContinuity(site, entries, rules)` (hand-written `_redirects`, never `renderRedirects` — verifier independence at the fixture level too), `verifyErrors(site, entries, rules)`.
- `createFixture` dist becomes file-built (`new/index.html` → `new.html`) — stays PASS on base; the "nonterminal … targets" test removes `new.html`.
- Chain test: decisions targets gain `/` (`/new/`, `/new2/` — dir-built is already correct), emit spawn gains `--pages-root pagesRoot`, assertions follow the `/new/` targets.
- T1–T5 as named above. T3 also asserts the `[slug]`-pattern sub-case; T4 rows: `/about/` redirect `/about` → `/about/ /about 301`; `/old` redirect `/new` → two lines; `/about.html` redirect `/about` → one line; `/about` external → two lines (dist without `about.html` so external row does not shadow).
- Commit message carries `Test-Change:` trailer naming the new cases and the createFixture dist-shape change.

Planned red evidence (`check plan-red: 1`, log `implementation/check-plan-red-1794524384289-2834858.log`; earlier run 1794524376412 was a `tsc: command not found` setup gap fixed by `bun install`):

- tsc stage: `Done in 756ms` (green); fixtures: `47 passed, 5 failed`, every pre-existing test PASS.
- C1 `FAIL live-route sources must be exact final URLs derived from dist: file-built /about/ should name the exact URL /about, got []` — folding accepts the non-final source at base.
- C2 `FAIL redirect and merged targets ...: slashed target should name /new, got ["Missing emitted rule for /to-slashed/", ...]` — the `.html`/slashed target is accepted by the any-dist-file set at base.
- C3 `FAIL emitted rule sources never shadow built pages ...: emit should write only /blog/ ..., got "/blog /news 301\n/blog/ /news 301\n"` — emit writes the shadowing twin at base.
- C4 `FAIL emit and verify agree on hand-written _redirects lines: ... got "/about /about 301\n/about.html /about 301\n/about/ /about 301\n/old /new 301\n/old/ /new 301\n"` — emit keeps the target-equal form at base.
- C5 `FAIL proposal marks live-route only on exact routes and lists slash twins: ... got {"outputPath":...,"entries":2,"unresolved":0}` — `/about/` folds to `live-route` and no `slash_twins` exists at base.

## Docs affected (one line each)

- `extension.yaml` — add `pages_root` to emission inputs. `extension.md` — exact-final-URL verification + twin-skip + exact-route proposal wording. `emit-map.md` — required `pages_root`, `--pages-root`, form-skip rules. `propose-map.md` — exact match, `slash_twins` listing, directory-build note. `SKILL.md` (dev-build-redirects) — emit-map inputs + final-form invariant. `redirect-continuity.md` (test-verify) — refuse non-exact live-route, non-exact/`.html` targets, shadowing. `kit/quickref.md` — reviewed, unchanged. Hook test files — input-list updates with `Test-Change`. No other agent or human doc affected (href-gate docs owned by `website-final-hrefs`; `dev-build-astro` unchanged).

## Implementation notes

- 2026-11-13 (B, F1): Apply the external-row exception to both form filters in emit and verify, retaining both forms even when the twin is a static route; brief What requires “an `external` row always writes its forms” and design Binding decisions requires “an `external` row keeps every form”. Keep the built-page shadowing refusal.
