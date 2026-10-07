# Implementation report: status-page-generation

Base: `09f8b8047` | Head: `74ab2a1d2` | Branch: `status-page-generation` (worktree clean, worker worktrees removed)

## Commits

| Commit | Unit | Contents |
|---|---|---|
| `861ffcd48` | U1 | `kit/status-lead.js` (new canonical `initStatusLead({transport,forms})`, stamped transport, no DOM sniff); `kit/thank-you.astro` dead `BAKED_FORM_KEY`/`dataset.formKey` block removed, seed kept byte-identical (#170.1 fixture); `mpa-navigation` `FormKeyScript.astro` deleted, page usage + `data-form-key` spec assertion removed (Test-Change trailer). |
| `469b5c973` | U2 | `scripts/generate-status-pages.mjs` (new, node stdlib only, `--self-test`: 24 checks); `page-assembly-finalize.md` Step 8 rewritten to invoke the generator (offer_slug/per-offer tokens kept, frontmatter + checklist updated); `SKILL.md` catalog row updated. |
| `2a227f62d` | U3 | `test/lead-trigger` rebuilt: static `site/` graft retired; three Astro projects `projects/{shared-gtm,distinct-ga4,owned-none}` get pages from the generator at run time, `astro build`, local HTTP + POST `/formspark-stub` 302, Playwright chromium specs + `helpers.ts` (Test-Change trailer on run.js/.gitignore). |
| `907bebd7e`, `78a1e4331`, `cebc729dd`, `da4192a1c`, `74ab2a1d2` | — | Trailer-only commits (sanctioned exception): `Test-Change:` citations for every M/D/T file under test paths across the range. Note: git trailer parsing reads only the last contiguous block — `-m` per trailer splits paragraphs and drops all but the last; consecutive lines in one `-m` parse correctly. |

## Done-criteria → evidence

| # | Evidence |
|---|---|
| 1 extra-prop layout + different main id | `shared-gtm` layout requires `orgName`, `<main id="content">`; spec `through-the-project-layout` green. |
| 2 localized copy | `distinct-ga4` fr `lang` + French page-data copy rendered via `StatusPanel` branch; spec green. |
| 3 attribution | shared path: `?form=quote` lead has `form_name=quote`, no first-form default; distinct `/merci/*` paths each attribute own form; specs green. |
| 4 lead semantics | gtm once-per-form-per-session, reload→0, direct→0; deferred consent (`defer_gtm` sink key, second build) lands lead after accept; ga4-direct counted via `dataLayer` `generate_lead` entries; owned-none: zero lead events. 6/6 tests green. |
| 5 noindex via layout | specs assert `meta[name=robots][content=noindex]` on every served status route. |
| 6 owned page preserved + reported | run.js asserts authored `thank-you.astro` byte-identical post-generation and report carries `STATUS_PAGE_REPAIR:…thank-you.astro:initStatusLead:page-batch`. |
| 7 generated output, not kit | `run.js` calls `generate-status-pages.mjs` per project before `astro build`; kit graft deleted. |

Bug fix (attribution, design :211): before = shared path misattributes via `BAKED_FORM_KEY` first-entry-wins (kit machinery, retired); after = `?form=` submission param only, proven green by the shared-path spec.

## Commands run (this lane)

- `node scripts/generate-status-pages.mjs --self-test` → `[PASS]` (24 checks) — seconds.
- `bun run test:lead-trigger` → `lead-trigger: ok`, 6/6 tests, 4 serve phases, exit 0 — ~3 min wall (installs + 4 astro builds + playwright). Traces: `.claude/skills/dev-build-astro/test/lead-trigger/test-results/**/trace.zip`.
- `bun run test:mpa-navigation` → `ok`, 15 gates pass incl. `nonindexable-archetypes`, `analytics-id` — ~1 min. Traces under `test/mpa-navigation/test-results/`.
- `AKROGON_BASE=09f8b8047… bun run hooks:parity && bun run contracts:verify` → 17/17 pass; contracts ok (warnings pre-existing in `test-audit-backlink-portfolio`, unrelated) — seconds.
- Deliberate break (worker, AC10): flipped `form_name` quote→newsletter → spec red `Expected "newsletter", Received "quote"`, reverted green.

## Slow runs

`test:lead-trigger` is the leaf's slow run: per-project boundary install → generate → build → serve → spec; rerun restarts at the fixture level. `defer_gtm` phase toggles the sink and rebuilds shared-gtm; sink restored in `finally`. No in-branch fixes were needed during the run; all stages reused from committed head `2a227f62d`.

## Known limitations

- Layout `Props` read by regex (`ponytail:` ceiling noted in the generator); an exotic Props shape yields `STATUS_PROP_UNSATISFIED` findings instead of a page.
- Preserved-page owner resolves to the binding `sources[0]` in `.page-bindings.json` when present, else `page-batch`.
- Deferred consent is modelled by the fixture's own `Analytics.astro` honoring `defer_gtm` in the sink (one extra ~200 ms build vs a fourth cloned project).
- GTM `generate_lead` tag/trigger itself is container config (`analytics/gtm.md`), unchanged scope.
- `run.js` declares generated targets per project explicitly to keep repeats deterministic.

## Unverified criteria

None.
