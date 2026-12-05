# Map A: lean-astro-lane (2026-12-05)

## 1. Surfaces

- `.claude/skills/dev-build-astro/verification-gates.json`: 23 gates, all `blocking: true`, on routes default, build-verify, page-assembly-finalize (form-declarations build-verify only).
- `.claude/skills/dev-build-emdash/verification-gates.json`: 17 gates, all blocking; 15 call `../dev-build-astro/scripts/verify-*`; own: `gate-script-execution.ts`, `verify-emdash-compare.ts`.
- In-text checks with fix-rerun loops (not in the gates file): `verify-mockup-fidelity.js --strict` (subroutines/phases/fidelity-gate, whole-skill-default), `check-extracted-entries.js` with 100% coverage loop (subroutines/finalize/coverage, whole-skill-default step 4), `verify-mockup-prefix.js` (phases/build-mockup).
- `.claude/skills/dev-build-astro/SKILL.md` 40 KB; 46 subroutines; 18 libraries; 54 scripts; `test/` 52 fixture cases for check-extracted-entries alone.
- Churn 2026-10-03..2026-12-05: 919 commits touch dev-build-astro. File touches by folder: `scripts/fixtures` 1,333, `test/check-extracted-entries` 1,289, `test/extract-template-family-fixtures` 364, `subroutines/phases` 258, `test/emdash-kit` 150. Gate scripts by commits: architecture 29, href-gate 26, variant-parity 18, script-execution 17, composition-coverage 15, first-paint 13, consent 13, lighthouse 12, sitemap 11. So most churn is fixtures and tests of the extraction checkers, then gates.
- Client stops (`.claude/scoreboard/census.md`, 2026-12-04): `verification-gate` stops appear once in the whole census (consumer 5). Gates rarely stop client runs at the hook; their cost is the in-session fix-rerun work and framework fix rounds.
- Bench (`.claude/scoreboard/bench.ts`, `bench/baseline.md`): three jobs exist (page-brief, seo-plan, parallel-pages); no dev-build-astro job yet. S6 asks for one.

### Gate table (A's class and call)

| gate | class | call |
| --- | --- | --- |
| default-404 | objective fact (file exists, noindex token, no canonical tags) | keep |
| composition-coverage | objective coverage + `SECTION_DISCLAIMER_IN_NARRATIVE` text match | keep coverage; cut the disclaimer text match (4a) |
| thin-state | objective attribute on 0/1-member section | keep |
| data-granularity | shape (named central bundle files); emdash adds 200 KB cap | cut as shape check unless a reader of the cap exists (classes 2a, 1a) |
| architecture-compliance | mixed: prohibited files, overflow markup, CUSTOM file strategy (shape) + sitemap pair + same-site raster URLs (objective) | split by branch; keep objective branches |
| markdown-leak-dist | objective literal tokens in shipped HTML + authoring lexeme denylist | keep literal markdown and comment tokens; lexeme list is a fixed literal contract (TODO, FIXME) so keep |
| h1-meta-content | objective count | keep |
| motion-coverage | objective (hidden element has driver) | keep |
| sitemap-shape | objective parity | keep |
| page-map | objective parity | keep |
| archetype-intent | protection-like (noindex on thank-you pages) | keep |
| nav-closure | objective reachability | keep |
| href-gate | objective link resolution | keep |
| consent-lifecycle | protection (consent law) | keep |
| analytics-id-presence | objective | keep |
| form-declarations | objective two-way match | keep |
| csp-freshness | objective (CSP hash matches inline scripts) | keep, verify reader |
| schema-conformance | objective vs bound plan | keep |
| script-execution | objective runtime (container global exists), launches a browser | keep; share one browser with first-paint |
| first-paint | objective visible-at-paint, two passes, two viewports, browser | keep; share browser |
| lighthouse-floor | quality score threshold 85 | stop goes (classes 3a, 4a); number kept as evidence only if a review reads it |
| metadata-boundary | protection (internal metadata leak to client) | keep |
| parity | variant parity of rebuilt pages | open: read what it compares |
| emdash-compare | objective diff vs approved static build | keep |
| emdash-seed, emdash-queries | objective schema/static rules | keep |

## 2. Forks

- F1 Lighthouse floor: (a) stop goes, score written to the build report and read by the rendered review (rec, classes 3a, 4a); (b) keep 85 as a declared numerical contract (signposts-semi S5 D note); (c) delete the run entirely. (a) keeps the signal for the reviewer at the cost of one Lighthouse run; (b) keeps a flaky, slow stop on a score; (c) loses a regression signal on heavy pages.
- F2 In-text strict loops (`verify-mockup-fidelity --strict`, 100% coverage loop of `check-extracted-entries`): (a) keep the objective parts as stops (missing section, missing key), turn similarity and "classes parity" into evidence for a model's recorded choice (rec); (b) keep as is; (c) delete. Breaks later: (b) keeps the fixture churn that dominates commits; (c) lets dropped content ship.
- F3 Rendered gates cost (script-execution, first-paint, lighthouse each start a browser): (a) one served `dist` and one browser per run shared by all rendered gates (rec; cost criterion "one browser launch per run"); (b) leave separate. Invites later: a shared runner is one more module; but blepsis is already the browser owner (blepsis-browser-owner chart).
- F4 Mixed gate files (architecture-compliance, composition-coverage): (a) split by branch like lean-check-classes split 1a, objective branches stay (rec); (b) whole gate stays.
- F5 Emdash gates: (a) emdash takes the same gate decisions automatically since it calls astro scripts; only its own three gates are judged here (rec); (b) separate pass. emdash tests trimmed (semi Q2 operator).
- F6 X8 page assembly by script for standard pages: (a) no; the model assembles, scripts only check objective facts (rec, 4a; C rejected earlier); (b) script assembles legal and status pages only. (b) may cut tokens on low-value pages; risk: a second implementation path.
- F7 Bench job for S6: smallest dev-build-astro job = one `targeted/failing-checks` repair on a committed fixture site, or one page assembly unit. (a) one page assembly unit from a committed prep input, like parallel-pages (rec, reuses bench prep-input pattern); (b) full rebuild route (slow, expensive).
- F8 Fixture estate (`scripts/fixtures` 11 MB, check-extracted-entries 52 cases): owned by lean-tests test-cuts? (a) gate decisions here, fixture deletion follows each cut gate in the same leaf (a guard goes with its part, 8a); remaining trim stays lean-tests (rec).

## 3. Practitioner questions

- Which build checks should stop an agent vs report? Research line: pending search (Aug-Dec 2026) on agent site builders and CI gates (Vercel v0, Lovable, Astro team posts). Model-knowledge baseline: Lighthouse scores vary run to run by several points on the same build (Google's Lighthouse variability doc, docs, undated), which argues against a hard 85 stop.
- How do teams judge generated UI quality? Model-as-judge on screenshots with a rubric, deterministic checks for a11y and links. Pending search.

## 4. Pitfalls

- Cutting a gate removes the only catch for a real failure: each cut names what still catches it (classes 1a rule); proof per cut is a record (3a).
- Rendered gates flake: one shared browser, timeouts by file named in the leaf.
- emdash breaks when an astro gate script changes signature: emdash gate config is tested by one headless end-to-end on each lane (4a correction).
- Fixtures deleted before the gate they feed: delete in the same leaf as the gate.
- lean-skill-text 3a also edits dev-build-astro SKILL.md (ownership table, libraries headers): conflict; order the leaves or split by file section.

## 5. Fog

- What `verify-variant-parity.ts` and `verify-metadata-boundary.js` compare exactly.
- Which in-session fix rounds in client runs are caused by gates (transcripts of consumer runs).

## 6. Off route

- SKILL.md text shortening, `libraries:` headers, ownership table: lean-skill-text.
- Batch fan-out of page assembly: lean-batch-context.
- Test trim outside gates this chart cuts: lean-tests.
- Gate running inside the advance: lean-walk-control.
- emdash start flakes: emdash-start-flakes chart.

## 7. Needs

- Paid bench runs under the standing grant (cap 70, wait past 100).

## 8. Split

1. astro-bench: add a dev-build-astro job to the bench and record 5 runs on old code (S6). First.
2. astro-gate-cuts: lighthouse stop, data-granularity, disclaimer text match, architecture shape branches; tests and fixtures of cut branches go with them.
3. astro-rendered-runner: one browser per run for rendered gates.
4. astro-strict-loops: fidelity and extraction loops to objective stops plus recorded model choice; fixtures trimmed with them.
2-4 independent after 1 only if the bench is the before measure.
