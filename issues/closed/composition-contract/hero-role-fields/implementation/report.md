# Implementation report: hero-role-fields (slot A)

Base: 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416. Head: a4fea6a2b856ae8fbdaecd92e4ee2757c85715c3. 10 lane commits, all units U1-U7 landed.

## Execution mode

Config says `implement: subagents`, but delegation was mechanically impossible: three wave-1 workers (sa-1..sa-3) and one relaunch (sa-4) all completed with zero tool calls, each reporting no file or shell tools in the child session. Transcripts:
- /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-hero-role-fields-u1--/2026-10-08T17-39-22-306Z_01a11c99-2a41-775d-8bbe-bba85e748d5c.jsonl
- .../hero-role-fields-u2--/2026-10-08T17-39-22-324Z_01a11c99-2a54-775d-8bbe-bbaa0c496c7e.jsonl
- .../hero-role-fields-u3--/2026-10-08T17-39-22-376Z_01a11c99-2a88-775d-8bbe-bbad66ca0a45.jsonl
- .../hero-role-fields-u1--/2026-10-08T17-43-39-626Z_01a11c9d-176a-775d-8bbe-bbaf7ec8c58f.jsonl

A implemented all units inline in wave order (worker worktrees removed unused; brief-1..3 kept as the unit record). U7 ran ahead of the U6 slow run per cheap-proof-first; it depends only on U1/U4.

## Changed files and reasons

- U1 `docs(write-content)` cfb462ad1: kit/contracts.md (H1 plus display-line rule, bound-value purity), kit/quickref.md (H1 row), units/{service,location,industry,solution}-page.md (display-line mapping), prep/extract-unit-specs.md (Step 2.6c drops eyebrow emission), kit/templates.md (framing blocks drop 8 eyebrow lines).
- U2 `docs(design-create-compositions)` 9e7d8562b: page-composition.md Step 6b (eyebrow-label and CTA literals by real prop names, missing-or-conflicting reporting) plus 6c eyebrow-optional; template-composition.md (design_evidence_path input, worker evidence, hero CTA binding, 4.5 eyebrow-optional).
- U3 `feat(composition)` c1689912b: composition-validator.md Gate 9, verify-canonical-section-coherence-fixtures.js (required framing headline plus subhead), new positive-framing-no-eyebrow fixture, canonical-data-sources.md, canonical-sections/{client-gallery,service-area-grid}.md (eyebrow optional), section-shape-contract.ts/.md (hero display rule prose; vocabulary and required_fields byte-identical). No fixture required eyebrows, so none was deleted.
- U4 `feat(hero)` 34b286812: section-contract.js (bound-value H1 purity, eyebrow carrier, shown-gating), 3 new purity fixtures (2 pass, 1 fail; old eyebrow-prefix fails kept: bound values still impure), new hero-check.js plus verify-hero-check-fixtures.js with 6 fixtures and 4 component stubs, .claude/docs/validation.md (bound-value text).
- U5 `docs(impeccable)` 86f0a9abf: craft-floor, finish-reviewer, documenter, routing allow the approved small-H1 hero.
- U7 `test(hero)` 2424f97de: hero-small-h1/e2e.spec.ts plus .gitignore, package.json (`test:hero-check`, `test:e2e:hero-small-h1`, both added to framework:verify:rest).
- Repair 02d0880c5: shape-inline-trace receipt re-recorded (my U3 skill-tree edit broke the pinned replay; Test-Change trailer per precedent).
- U6 fix 81e449df5: stubs render the recorded `body` display prop (live evidence: composer shows body, not subheadline).
- U6 `test(spine)` a14613893: writer/planner/composer re-recorded at 02d0880c5; stage 8 real tests replace the stand-in.
- chore a4fea6a2b: checksums regen (forced by selftest side effect; includes 3 true-value base-drift entries).

Diff scope: 116 files, all docs, tests, fixtures, recordings, package.json, checksums. No approved designs touched (C7).

## Commands run with results and artifact paths

Slow runs (wall time recorded):
- `bun .claude/workflow/scripts/run-shape-inline-trace.ts`: pass, 6m09s. Receipt bound to 2424f97, skill tree e993d4af. Run dir: .temp/shape-inline-trace/2424f97-20261008T180045Z (worktree .temp, ignored).
- `bun .claude/workflow/scripts/record-composition-spine.ts`: pass, ~18m (18:04-18:22 UTC). Census preserved (5 service members). Log: /tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/tmp.Ki0y2RfxDC/record-spine.log. Metas: skip_permissions false; writer child claude-sonnet-5-5/high; composer child claude-opus-5-5/medium; rev 02d0880.
- `bun run hooks:selftest`: 2620 pass, 0 fail, 181 files, 1m54s (final); pre-record run was 2614/1 (the shape-inline tree mismatch, repaired by re-record).

Gates (all exit 0): hooks:parity, contracts:verify, hooks:typecheck, skills:typecheck, skills:scan (91 compliant), sections:scan COMPLIANT, test:composition-rules, test:section-required-fields, test:section-content-purity (14), test:canonical-section-coherence, test:hero-check (6), test:extract-template-family, test:audit-design-impeccable (5), family-membership-spine file (21, incl. 6 new stage-8), check-shape-inline-trace file (9).

Browser proof: `bun run test:e2e:hero-small-h1`, 3 passed (1.5s). Traces: .claude/skills/dev-build-astro/test/hero-small-h1/.e2e-evidence/*/trace.zip (3 files).

Red/green evidence: hero-check verifier exit 1 with 1 FAIL on deliberate stub swap, exit 0 after revert (/tmp/red-proof.log, /tmp/green-proof.log); e2e exit 1 with 1 failed on #cccccc H1 color, 3 passed after revert (/tmp/e2e-red.log); U4 fixtures caught a real carrier/display overlap bug fixed before commit.

Criterion links: C1/C2 e2e.spec.ts (structure, contrast 4.5:1 computed, 200% zoom overflow 0, negative stubs); C3 purity fixtures (eyebrow-carries-h1 pass, carrier-impure fail, unshown-heading-skipped pass); C4 stage-8 service/about replays plus hero-h1-unbound mutation; C5 coherence no-eyebrow fixture, audit suite, zero-match eyebrow grep over prep/templates; C6 recorded rationale ("missing CTA target reported, not invented") plus no-cta-props assertion; C7 regular-hero e2e case, no-display skip fixture, untouched-design diffstat; C8 metas (skip_permissions false, effort-writing children), tier checks, stage 8 inside hooks:selftest.

Slow-run record: in-branch fixes: stub body coverage (81e449df5), shape-inline receipt (02d0880c5). Reused stages: none (full re-records). Blocked checks: none after repair; selftest ran green only after both re-records landed. Restart boundaries used: none (both slow runs completed first try except a worktree-dirty refusal fixed by moving my log dir out of the lane).

## Known limitations

- Custom-named H1 props need fragment refs to the H1 unit, else hero-h1-unbound; custom display names work via whole-source claims. Composer guidance uses conventional names, so the spine never hits this.
- Shown-but-empty hero values (including CTA) rely on the existing blank-shown rule; hero-check asserts render targets only.
- Component scan is a string heuristic (documented ponytail ceiling); conditional H1 branches would need parse5 regions.
- The new composer recording carries no artifacts log (recorder behavior); transcript.jsonl holds the evidence.
- An empty `unit-outcomes.json.lock` copied by the recorder was removed as runtime residue, not evidence.
- Checksum commit includes 3 true-value base-drift entries; manifest-deterministic.test.ts regenerates the file on every selftest run, so surgical-only is not sustainable.

## Unverified criteria

None. All 8 done-criteria have passing proof above. `akrogon status hero-role-fields` shows no Missing lines; the design names no credentials.

## check.fix repair (2026-10-08, slot A)

B handed all four Fixes to A; no operator actions. Before: 03911b21e. After: 8edc66fff.

- F3 first (independent): replaced string-rendered e2e with a real Astro fixture site (site/ with astro.config, package.json astro 7.3.3, bun.lock; pages import the committed SectionHeroSmallH1 stub), run.js (install, astro build, static serve, playwright spec, trace assertion), playwright.config.ts, e2e/hero.spec.ts. Package script now runs run.js. Red proof: DivH1 stub swap fails tests 1-2, regular-hero unaffected; green after revert. Commit 94b761e93.
- F1: hero-check.js gains unit mapping (display resolves to paragraphs with extractor positional slots, CTA to link units or literals; new hero-display-missing and hero-cta-missing rules; custom names need fragment refs) plus 4 fixtures; extract-template-family.ts strips H1 lines in splitUnits (root cause of subheadline '# ...' leak on the recorded writer contract) and skips writer-bound hero display overrides when parsed values are empty (WARN HERO_DISPLAY_OVERRIDE_SKIPPED, then named SECTION_FIELD_EMPTY halt); content-extraction.md agrees in Steps 3/3b; 2 new extract fixtures (H1-strip golden, props-skipped halt). Shared tag scan moved to _shared/scripts/hero-render-scan.js. Commit d14f19778.
- F2: entry purity resolves H1 carriers through the approved component render (shown props interpolated in h1; shared scan); no-binding keeps extractor-slot backstop; no-evidence skips with Gate 12 owning the gap. Coverage verifier resolves componentSource via the component map at both call sites; composition-coverage gate now passes --component-library-path. Purity runner materializes a component library per fixture component field. New EyebrowH1 stub; 2 new purity fixtures (B's exact custom-title and eyebrow-H1 cases); 3 earlier fixtures re-pointed at stubs. validation.md updated. Old-spine parity and required suites green (skip preserves them). Commit 38d4837a9.
- F4: planner manifest/checklist/docs gain design_evidence_path (convention: _component-library.html beside component_map) and optional mockup_path input with the custom-unit rule; design-compose-batch reads.create gains design_evidence_path; page-composition consumes evidence for custom; live/mockups/about.html added; record script passes mockup_path and the evidence pointer. Re-record (~18m, census preserved, skip_permissions false, sonnet-5-5/high writer, opus-5-5/medium composer) proves consumption: planner manifest carries both keys, about hero binding carries eyebrow literal 'Our story' with the CTA conflict reported and unbound, transcript holds explicit Read tool_uses for both evidence files. Stage 8 gains 3 tests (H1-only named missing, mockup literal + conflict, manifest + transcript reads). Batch-fixture fallout repaired (batch-size-fit keys, oversized manifest null key). Commits 5fdc86169, cc78f6f24, 5c30fa6d1, 8edc66fff (checksums).
- Final proof: hooks:selftest 2623/0 (1m58s); typechecks, scans, all 7 fixture suites, e2e 3/3 with 3 trace.zip, spine file 24/24, test_changed exit 0.
- Known new limitations: custom hero props need fragment refs for slot classification (documented in hero-check.js); entry purity skips bound heroes without component evidence (Gate 12 fail-closes the same gap earlier); single-mockup planner mapping (multi-custom multi-mockup out of scope); stage-8 transcript test parses committed JSONL structure.
- Unverified criteria: none.

## check.fix repair 2 — merge TOCTOU race (2026-10-08, slot A)

Newest review-B entry (solo merge attempt 7e7bc4f3) is a red merge check, so its failing output is the finding. Before: c6beb3188 (rebased head; lane worktree already there). After: b51efde9f.

- Cause: framework:verify runs test:audit-satellite-network and test:cf-workers-deploy in parallel. The audit's closed-set discovery walks live skill trees and reads every enumerated file unguarded; the workers suite deletes its transient `.contracts-negative-*` fixtures mid-scan. ENOENT crashed the audit (merge verify.log). No cause in the leaf diff (neither suite touched); B triaged it as a real race requiring repair and assigned it here, so this went the repair path, not the base-run stop (a single base run cannot establish a timing race either way).
- Fix: new test/transient-fs.ts with ENOENT-only tolerant readdir/read/walk; run-fixtures.ts discovery uses it (walkFiles moved there, filter skips vanished files). Other reads target manifest-listed committed paths and stay strict. Non-ENOENT errors still throw.
- Regression test: test/transient-fs.test.ts (4 tests: dangling symlink skipped, deleted root empty, deleted read null, deleted readdir empty), all deterministic on mkdtemp scratch with no repo writes. Fail-before evidence: node primitives demo showing statSync/readFileSync throw ENOENT on disappeared files (the exact merge crash). New test file green 4/4.
- Proof: test:audit-satellite-network exit 0 solo (2m14s, 18 tests incl. new file); racing pair run together in parallel exit 0/0 (7m17s); test_changed exit 0; hooks:selftest exit 0 (2812 pass, 193 files, 170s). Lane clean.
- Deliberately not done: moving the workers suite's transient fixtures (producer-side churn; reader tolerance fixes the crash class), serializing verify slots (slows everyone; treats the symptom).
- Unverified criteria: none (leaf C1-C8 proof stands from the prior pass at the same content head; this repair touches only the audit harness).

## check.fix repair 3 — F5 lint type (2026-10-09, slot A)

Newest review-B entry (solo merge attempt 132b4f9a) is a red merge check: biome error-level lint rejects `let entries;` in transient-fs.ts. Before: eccd40aaf (rebased head; lane worktree already there). After: fc19d9a12.

- Fix: typed as `Dirent[]` with a type import; 2-line diff, no behavior change.
- Proof: repo-wide error lint exit 0 (1312 files); transient-fs.test.ts 4/4; test_changed exit 0. Lane clean.
- Unverified criteria: none.

## check.fix repair 4 — F7 stage-11 scaffold dirs (2026-10-09, slot A)

Newest review-B entry (solo merge attempt 9751af29) is a red merge check (selftest 4 fail), so its failing output is the finding. Before: 803ec8a01 (rebased head; lane worktree already there). After: 5c40e082a.

- Cause: agent-content-extraction's stage11-site scaffold never committed src/data/_approved/services and src/pages/services (empty dirs don't commit; verified absent in 0c5d1d7cb tree). spineBuild copyFileSync fails ENOENT on fresh checkouts. No cause in the leaf diff; assigned as merge repair by B.
- Fix: mkdirSync recursive for both destination dirs before copying (4+/1- in composition-spine.test.ts). Stage 11/12 build and coverage assertions untouched.
- Proof: composition-spine.test.ts 66/66 (fail-before in merge log: 4 ENOENT fails at line 1448); hooks:selftest exit 0 (2963 pass, 203 files, 173s). Test-Change trailer in the fix commit. Note: main removed checksums.json enforcement, so no regen applies.
- Unverified criteria: none.
