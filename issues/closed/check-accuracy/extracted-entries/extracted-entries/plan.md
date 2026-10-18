# Plan: extracted-entries (#288)

Slot A synthesis. `debate: "no"`, so this plan integrates the brief, the locked design and the live surface directly. All three blocking leaves (`component-loader` D1, `gate-anchors-labels` D2, `coverage-roles` D3) are merged on the branch base, so the shared surfaces this leaf consumes already exist: `_shared/libraries/component-loader/index.js` (`componentPropsFor(componentId, mapEntry, componentRoot)`), `candidate-binding.js` (`buildInventory` with `role: 'label'` landing-copy units, `isLandingCopyMarkdown`, `checkBinding`), and `dev-build-astro/scripts/lib/composition/section-contract.js` (`FIELD_ROLES_BY_ROLE`, `declaredSectionRoles`).

Owned surfaces (design): `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` and its fixtures; the consumer doc `subroutines/finalize/coverage.md` (one line for the secondary list, the check's invocation surface). The shared loader, inventory and roles are NOT touched (their owner leaves).

## Read-first paths

1. `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — the sensor being fixed (659 lines).
2. `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — shared inventory + `checkBinding`; read-only for this leaf.
3. `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — `FIELD_ROLES_BY_ROLE` (Map<role, Map<path, copy|link|asset|structure>>), `declaredSectionRoles(section)`, `NARRATIVE_FIELD_PATHS_BY_ROLE`.
4. `.claude/skills/_shared/schemas/section-shape-contract.ts` + `.md` — the role/field/role-map authority.
5. `.claude/skills/_shared/libraries/component-loader/index.js` — state- and root-aware Props read.
6. `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` — `normalizeContentAuthority`, `consumerId`.
7. `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — consumer contract (member set at :59, check call at :61).
8. `.claude/skills/write-draft-landing-copy/kit/landing-page-copy.template.md` — label-heading contract (H2/H3 = structural labels).
9. `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` + `test/check-extracted-entries/` — runner and fixture house.
10. `.claude/hooks/tests/extracted-entries-regressions.test.ts` + `hooks/tests/fixtures/composition-spine/recordings/stage-6` — the recorded real extraction to preserve.
11. `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/` — REAL writer copy for the synthetic landing reproduction (`landing-page.md`, `privacy-policy.md`, `disclaimer.md`; real run provenance `happy/meta.json:44`).
12. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (:361-379) — the secondary contract: `data.meta.title` + `data.content` markdown rendered via `md()`.

## Symptom census (design's open question) — measured on the fixture, unmodified checker

The first `landing-full` run (manifest = all three units) dies at the second unit: `HALT: INVALID_INPUT: <root>/composition/privacy-policy.json: no composition for unit privacy-policy` (`check landing-full-red`, log `implementation/check-landing-full-red-1792281691812-2315557.log`). A landing-only-manifest diagnostic of the same inputs prints exactly 6 findings on the happy data:

- `landing form unresolved-ref form#link-1 -> privacy-policy.md` (relative `.md` href unresolved)
- `landing gallery props-misfit images` (vocabulary-declared extractor key not in Props)
- `landing footer-links unbound-unit footer-links#list-1 / list-2 / link-1 / link-2` (markdown label markup + `.md` hrefs uncertified)

Defect runs measured: `data-drop-note` adds `problem unbound-unit problem#paragraph-6` (+1 intended); `data-blank-label` adds `form blank-shown consentLabel` (+1 intended); `data-bad-props` adds `props-misfit ctaHref` + `unresolved-ref ctaHref=[object Object]` (+2); `data-broken-route` and `data-missing-media` add ZERO (nested `links[].href` / `images[].url` are never walked — a real check gap, fixed under D3); `data-missing-secondary` halts (S1).

Per-symptom verdicts: S1 REPRODUCES (the recorded halt; a second failure mode — a `{meta,content}` data file crashes `pageEntries[entry.cons]` — is fixed by D1's secondary branch plus an envelope guard). S2 ALREADY FIXED by D1's loader; the fixture proves it end-to-end (map under `deliverables/`, components under `src/`). S3 REPRODUCES in misfit form (measured `props-misfit images`; `unresolved-ref` for the `url` leaf reproduces only once leaves are walked — D3). S4 REPRODUCES (the `.md` link + markdown-label findings above). S5 PARTIALLY REPRODUCED: note bodies under `###` labels, the `**Bridge line:**` paragraph and the `## Notes` bullets all certify on current code (join-window + verbatim values); the heading half (`<section>#<section-heading>`) shows as the secondary H2s the halted S1 run never reached — covered by the secondary contract. S6 REPRODUCES (`props-misfit images`).

## Decisions

- **D1 — Secondary units get their own contract via a named set.** New optional flag `--secondary <file>`: a file of unit IDs, one per line (the planner `secondary_pages.pages` list). A unit in the set never reads a composition. Its extraction contract (from `page-assembly.md`): the data file carries `meta` and `content` (writer markdown for `md()`). Check: missing data file → `missing-unit`; non-object data or `content` absent → `props-misfit content`; `content` blank → `blank-shown content`; otherwise the writer file's WHOLE body (after frontmatter; one source id = the unit_id) builds the inventory, and every non-label unit's text must appear inside `norm(content)` → `unbound-unit <unit>`; `link-target` relations resolve against the page route set → `unresolved-ref <unit-id> -> <href>` / `placeholder-target`. A manifest unit with no composition file that is NOT in the secondary set keeps today's `INVALID_INPUT` halt — the guard is not weakened. `coverage.md` Step 4 gains one line: pass the resolved secondary list file as `--secondary`. The check fails per finding; no secondary outcome halts the run. Separately, a data file that resolves to neither a `sections` object nor a flat entry map halts `INVALID_INPUT: <file>: not a page-data object` instead of crashing inside `synthesize` (the observed TypeError).
- **D2 — Page routes cover the whole manifest.** `pageArg.routes` gains every manifest `unit_id` (normalized) and every writer-manifest `route`, on top of today's frontmatter `route`, unit id and `--ia` routes. A link to a sibling page resolves.
- **D3 — Field roles drive `collectValues`/binding emission, and leaf paths are target-checked.** For each section, leaf paths take their role from `FIELD_ROLES_BY_ROLE` via `declaredSectionRoles(section)` (atom roles from `content_atoms[].role`, else `shape`); wildcard `x[].f` paths match `x[i].f`. Leaf values under `asset` or `structure` paths are skipped in `collectValues`, omitted from synthesized `binding.props`, and excluded from the literal `valueBinding` pass. Target checks run on scalar leaf values inside arrays/objects — the gap `checkBinding`'s per-prop object walk cannot reach — inside `check-extracted-entries.js` as a local `checkLeafTargets` that mirrors `checkBinding`'s literal-target rule verbatim (same verdicts, same finding kinds): declared `link` leaves and any leaf named like a target (`href` suffix, `action`) resolve against `pageArg.routes` → `unresolved-ref <leaf-path>=<value>` / `placeholder-target`; declared `asset` leaves and media-named leaves (`media_path`, `mediaPath`, `src`, `image`, `photo`, `poster`, `url`) resolve under `--asset-root` per the media rule (`/.spec/` or `/public/` prefix + file existence). Undeclared, non-media/non-target leaves keep today's copy-comparison behavior.
- **D4 — `props-misfit` membership reads Props ∪ declared fields.** An entry key covered by a declared vocabulary field path (any role) is exempt from the "not in Props" finding; the check still emits `props-misfit` for shape/type mismatch against a declared `Props` entry (`ctaHref` given an object fails) and for `shown` props absent from Props. Keys covered by neither Props nor vocabulary fields stay exempt (extractor-owned envelopes); copy matching still certifies their values.
- **D5 — Markdown values compare as rendered copy and link relations.** `norm()` strips inline markdown (`stripInline`: images→alt, links→label) before comparison — symmetric on unit text and entry values. Writer-internal `.md` hrefs normalize to routes through the writer-manifest route map (e.g. `privacy-policy.md` → `/privacy-policy/`): applied to `unit.href`, `link-target` `relation.to`, and the embedded-pair extraction in `synthesize`. Link units still certify by label+href and claim through refs as today.
- **D6 — `blank-shown` fires on the entry's rendered value, not the resolved ref text.** A prop claimed only by link units resolves to empty text; `blank-shown` findings are dropped when the entry's own value normalizes non-blank (rendered copy). No change to `checkBinding`; the filter applies at the report boundary in `check-extracted-entries.js`.
- **D7 — Fixture layout mirrors the reported project root.** New case `test/check-extracted-entries/landing-full/`: `src/components/*.astro`, map at `deliverables/design/components/landing/_component-map.json` (matched-status entries), `data/` at the project root, compositions under `composition/` (custom dir layout). Writer copy is a fixture copy of the recorded real deliverable (provenance: `client-voice-spine/landing/happy`, `meta.json:44`) with three synthetic adaptations: `<!-- section: id -->`/`<!-- /section -->` markers, `<!-- METADATA -->` before `## VOC Sources Used`, and notes content (`###` note bodies + a `**Bridge line:**` line) under a bound `notes` section. `privacy-policy.md` and `disclaimer.md` are secondary units (footer `links[]` bind them). Synthetic adaptation is labelled in `fixture.json`'s description per the system rule.

## Interfaces

Unchanged finding surface: `unresolved-ref`, `unbound-unit`, `blank-shown`, `props-misfit`, `props-unavailable`, `missing-unit`, `binding-missing`, `placeholder-target`, `broken-relation`, `contact-mismatch`, `INVALID_INPUT`. New CLI flag: `--secondary <file>` (optional; absent ⇒ identical behavior to today). Runner extension: optional `fixture.json` fields `secondary` (filename of the unit-id list), `component_root` (path under the copied root, default `.`), `writer`/`writer_manifest` (paths outside the copied root when absolute). Existing cases pass `component-root: <root>` today and keep working.

## Waves

Serial-solo: one unit, one wave. All owned paths are held by the single unit below, so implement A does the work itself (no workers).

- **U1 — sensor fix.** Paths: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`, `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` (Step 4 line). Criteria 1–5. Depends on the planned tests committed at plan.synthesis (fixture + runner extension) — those are already on the branch.

## Criterion → observation map

| # | Criterion | Observation | Command | Size | Rerun trigger |
|---|-----------|-------------|---------|------|---------------|
| 1 | Complete landing + secondaries + images + markdown + notes/bridge passes, zero findings, project-root run, map in deliverables | `landing-full` happy run exits 0 with empty stdout; a pass that resolves `astroComponent` only under `src/components/` while the map sits in `deliverables/` proves S2's fix in situ | `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` (runs every case incl. `landing-full`) | minutes | any change under `dev-build-astro/scripts/check-extracted-entries.js`, the fixture, or `candidate-binding.js` matching |
| 2 | Secondary checked by its contract; missing secondary data fails; no halt | `landing-full` pass covers privacy/disclaimer; `data-missing-secondary` run exits 1 with `privacy-policy … missing-unit` and no `HALT` on stderr | same runner | minutes | secondary contract change |
| 3 | Five planted defects each fail for their own reason | `data-drop-note` → `unbound-unit` naming the note unit; `data-broken-route` → `unresolved-ref` naming the privacy link; `data-blank-label` → `blank-shown`; `data-bad-props` → `props-misfit`; `data-missing-media` → `unresolved-ref` naming the media path | same runner | minutes | any rule change |
| 4 | Image metadata + extractor keys give no `unresolved-ref`/`props-misfit` | the happy run's zero-finding stdout (asserted by `expectStatus: pass`, `expectCount: 0`) while carrying SectionImage fields and `blocks`/`heading`/`images` keys | same runner | minutes | D3/D4 changes |
| 5 | Recorded composition-spine extraction + regression cases keep results | `extracted-entries-regressions.test.ts` green (3 tests on stage-6 recording) AND all pre-existing `test/check-extracted-entries/*` cases pass unchanged | `bun test ./.claude/hooks/tests/extracted-entries-regressions.test.ts` + the runner | minutes | any sensor/inventory change |

New tests written at plan.synthesis and committed (`84dbab42f`): the `landing-full` fixture (7 runs covering criteria 1–4) plus the runner extension. Criterion 5 needs no new test (the recording tests exist). `cheap`/`verify` remain the configured `checks`/`merge_checks`; the plan adds no whole-suite criterion.

Red evidence (unmodified checker, `check landing-full-red` run 1331c2fb): `[FAIL] landing-full` — `HALT: INVALID_INPUT: <root>/composition/privacy-policy.json: no composition for unit privacy-policy`, stderr non-empty, every run exit 1. The expected post-fix per-run findings are encoded in `fixture.json` `expectIncludes`/`expectCount` (drop-note → `unbound-unit problem#paragraph-6`; broken-route → `unresolved-ref` ×2 (dead href + link unit's relation); blank-label → `blank-shown consentLabel`; bad-props → `props-misfit ctaHref` + `unresolved-ref ctaHref=`; missing-media → `unresolved-ref` ×1 (the missing `url` path); missing-secondary → `missing-unit` ×1).

## Docs affected

- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — Step 4 gains the `--secondary` invocation line.

No other agent/human doc is affected (the check's header comment gains the `--secondary` flag line inside the same file).

## Implementation notes

2026-10-18: check.repair adds secondary `meta.title` validation required by brief criterion 2 and page-assembly's prose wrapper, and consumes canonical SectionImage published `src` plus its singular alias required by brief criteria 1/4 and design system rule 1; these steps complete the producer contracts omitted from D1/D3 without changing shared owners.
