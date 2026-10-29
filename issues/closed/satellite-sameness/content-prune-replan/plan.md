# Plan: content-prune-replan (slot A, plan.synthesis)

Leaf: `issues/open/satellite-sameness/content-prune-replan`
Repo: framework — worktree `/home/ivan/.akrogon/worktrees/framework/content-prune-replan`
Branch: `content-prune-replan`

## Brief/design conflicts

None. Design's keep-set formula resolves the brief's open points; no `Open for the plan:` questions exist in design.md.

## Decisions

- **D1 — one keep-set function.** `keepSetSlugs(sitemapSlugs: Set<string>, ideas: readonly CycleIdea[], rejectedIdeaIds?: ReadonlySet<string>): Set<string>` is exported from `prepare-briefs.ts` and imported by `finalize-network.ts` (one shared function, per design; both owned surfaces stay owned). Keep-set = sitemap slugs ∪ `{ideaSlug(entry)}` for `new_article` ideas with `outcome.status === 'pending'` and not in `rejectedIdeaIds`. Finalize calls it with the open cycle's idea list, so prep's recorded rejections (outcome `rejected`) drop out by status alone — "after rejection resolution" means the persisted ledger state, not re-running resolution. Prep passes its same-run `rejected` id set so a TITLE_COLLISION rejection in this run does not keep the slug alive.
- **D2 — validate before any removal.** Prep already reads config and ledger before the site loop and loads each sitemap inside `siteInputs` during the resolution pass. New: `isNetworkLedgerSchemaValid(ledger)` check right after `readNetworkLedger`, halt `PREP_LEDGER_SCHEMA_INVALID: <ledgerPath>` (covers "update-cycle ledger state" — `readNetworkLedger` itself only JSON-parses). All pruning runs only after the per-site resolution loop completes, so any invalid sitemap or ledger halts with zero removals network-wide.
- **D3 — resolution exposes its keep-set; non-keep units are not emitted.** `resolveSiteIdeas` returns `keepSet`. Page-idea groups whose slug is outside the keep-set emit no unit and no brief this run (their ideas stay pending; on the next run the pruned page makes them reject `SOURCE_MISSING`). This is required, not optional: a unit emitted for a removed slug would have its freshly-written brief survive pruning and violate criterion 1. Cycle-null and first-build sites keep-set = sitemap slugs.
- **D4 — `pruneSiteContent(siteRootAbs, keepSet)` runs per affected site after the resolution pass, before ledger ops and before the `!resume` write block, so it runs on resume too.** For each of `bodies/*.body.md` (stem minus `.body.md`), `pages/*.md`, `evidence/*.json`, `briefs/*.json`, `briefs/repairs/*.json`: delete files whose slug is outside the keep-set, silently skipping absent dirs. `update-choices/` is never touched.
- **D5 — finalize admits only keep-set slugs.** Per affected site: `keepSet = keepSetSlugs(sitemapSlugs(site), openCycle?.site.ideas ?? [])`. The uncommitted-evidence assembly loop skips any evidence file whose slug is outside the keep-set (before the generation check — stamped stray files are skipped too). `loadSite(siteRootAbs, keepSet)` filters evidence and briefs by keep-set at collection. `slugOrder` becomes `order.filter(s => evidenceBySlug.has(s)).concat(pendingSlugs.filter(s => evidenceBySlug.has(s)).sort())` — sitemap order, then pending non-sitemap slugs sorted; the `extras` append is gone (stays green on any keep-set member, red only for non-members).
- **D6 — repair briefs are `briefs/repairs/<slug>.json`** (verify-network.ts writes per bucket slug); covered by the D4 file set.
- **D7 — choice files keep current handling.** `briefs/dilutor-choice-*.json` is exempt from brief pruning (it is not a page brief; the stale-choice deletion stays resume-gated exactly as today). This preserves the current behavior the brief names in criterion 3.
- **D8 — recorded limitation preserved.** A page whose `new_article` idea is applied but never appended to the sitemap leaves the keep-set at the next prep and is pruned; the renderer already refuses such a page (CONTENT_ORPHANED). Design records this; no code guards it.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — owned; resolution + write order.
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — owned; loadSite/slugOrder/assembly loop.
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `ideaSlug(entry)` for the effective slug (`planned_slug ?? idea.slug`); NOT owned (helper import only, do not edit — design names only the two scripts).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `CycleIdea`, `openCycleSite`, `affectedSites`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `isNetworkLedgerSchemaValid` export (used by D2); note `readNetworkLedger` does not schema-validate.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — fixture helpers (`writeSite`, `writeLedger`, `cycleSite`, `pendingIdea`, `runPrep`, `writePage`, `writeWeaveManifest`, `writeEvidence`).
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts` — finalize fixture helpers.
- `.claude/skills/write-satellite-content/SKILL.md` — route table row 104 (`phases/prep`) gains the stale-content removal clause.

## Interfaces

```ts
// prepare-briefs.ts — exported, consumed by finalize-network.ts
export function keepSetSlugs(
  sitemapSlugs: Set<string>,
  ideas: readonly CycleIdea[],
  rejectedIdeaIds?: ReadonlySet<string>
): Set<string>;

// prepare-briefs.ts — internal
function pruneSiteContent(siteRootAbs: string, keepSet: ReadonlySet<string>): void;
interface SiteResolution { /* existing fields */ keepSet: Set<string>; }

// finalize-network.ts — signature change
function loadSite(siteRootAbs: string, keepSet: ReadonlySet<string>): SiteContent;
```

## Checklist / waves

Serial-solo: one unit owns both product files plus the SKILL.md line. Splitting fails — finalize imports the helper prep exports, and a two-unit split yields two single-unit waves anyway.

### Wave 1 — U1 (only unit)

Owns: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`, `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `.claude/skills/write-satellite-content/SKILL.md` (one-line route description update).

Implements D1–D8. Test files already carry the committed criterion tests (see below); implementation runs the per-criterion commands until green.

Docs affected: `.claude/skills/write-satellite-content/SKILL.md` — `phases/prep` row gains stale-content removal. No other agent or human doc names this behavior (grep: `prepare-briefs|finalize` across `.claude/skills/**` docs and `docs/` shows only API-level mentions).

## Tests (committed before product code on `content-prune-replan`)

All new tests extend the existing `describe` blocks in the two test files using existing fixture helpers; no new runner or machinery.

### `prepare-briefs.test.ts` — `describe('content-prune')`

- **T1 `C1: re-plan drop prunes non-keep-set files; kept slugs and support files survive unchanged`** — site-1, no cycle; sitemap `[home, kept-page]`; stale files for `dropped-page` (body, page, evidence, brief, repair brief); kept files seeded for `kept-page` (body, page, evidence bytes snapshotted); plus a stray `update-choices/cycle-9/idea-x.json`, `briefs/dilutor-choice-cycle-9-idea-x.json`, and `04-content/` support files (link-plan, dilutors, editorial-direction — bytes snapshotted). `runPrep` → all five `dropped-page` files gone; kept body/page/evidence byte-identical; kept briefs all schema-valid; choice file and dilutor-choice brief unchanged; second `runPrep` on unchanged inputs → nothing further removed (criterion 4).
- **T2 `C2: pending new_article content survives; rejected idea keeps nothing alive`** — open cycle-1; pending `new_article` `idea-keep` slug `fresh-post` with seeded page/body/evidence; pending `new_article` `idea-collide` slug `dropped-page` colliding with a seeded page (plus body/evidence/brief). `runPrep` → `fresh-post` files and emitted unit survive; `idea-collide` rejected TITLE_COLLISION and all `dropped-page` files pruned; second `runPrep` → `briefs/fresh-post.json` mtime+bytes unchanged (C), `dropped-page` stays gone.
- **T3 `C6: invalid sitemap halts with nothing removed`** — two open sites; site-2 sitemap carries an uppercase slug; site-1 has `dropped-page` files. `runPrep` → exit 1 `SITEMAP_INVALID`; site-1 stale files intact; ledger bytes unchanged.
- **T4 `C6: schema-invalid ledger update-cycle state halts with nothing removed`** — ledger `update_cycles` entry missing `cycle_id`; site-1 stale files seeded. `runPrep` → exit 1 `PREP_LEDGER_SCHEMA_INVALID`; stale files intact.
- **T5 `C6: first build with no weave manifest prunes normally`** — open cycle-1, site-1 `ideas: []`, no weave manifest; stale `dropped-page` files seeded. `runPrep` → stale files gone, whole-sitemap units emitted.

### `finalize-network.test.ts` — inside `describe('finalize-network')`

- **T6 `C5: stray evidence outside the keep-set is neither assembled nor reported`** — sitemap `[home, page-01]`; keep-set member `page-01` with page+brief+stamped evidence; stray `ghost`: evidence with a refusal, no generation stamp, no body draft; stray `ghost2`: stamped evidence + page file + a refusal. `runFinalize` → exit 0; weave-manifest pages = `['page-01']` only; refusals.json empty (neither stray's refusals collected); `pages/ghost.md` not created.
- **T7 `C7: sitemap-appended new_article is listed and survives prep, pending and applied`** — open cycle-1, `new_article` `idea-new` slug `fresh-post` with `planned_slug: 'fresh-post'`, `fresh-post` appended to the sitemap; pages/briefs/evidence for `page-01` and `fresh-post`. `runPrep` while pending → `fresh-post` files survive; `runFinalize` → weave-manifest lists `[page-01, fresh-post]` (sitemap order), `idea-new` applied from its `applied_ideas` evidence; `runPrep` after applied → files still survive.
- **T8 `C5: pending non-sitemap new_article slug orders after sitemap pages`** — open cycle-1, pending `new_article` `idea-new` slug `fresh-post` (planned_slug set), NOT in the sitemap; `fresh-post` has page+brief+stamped evidence; `page-01` stamped. `runFinalize` → weave-manifest pages = `['page-01', 'fresh-post']`; `runPrep` → `fresh-post` survives (keep-set via pending idea). A stray `not-kept` stamped evidence+page for a slug no idea names asserts the manifest drops it on the same run (red on base).

## Criterion → proof mapping

| Criterion | Test | Proof command (via `akrogon run-check --name <label> -- …`) | Red on base | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 (B) + kept-negative | T1 | `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'C1: re-plan drop'` | Yes — `dropped-page` files remain | seconds | prep/finalize/update-cycle/sitemap changes |
| 2 (B,C) | T2 | same file, `-t 'C2: pending new_article'` | Yes — `dropped-page` not pruned | seconds | same |
| 3 | T1 (choice file, dilutor-choice brief, support files unchanged) + existing `stale choice file is deleted` test (`-t 'stale choice file'`) proving current handling intact | `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'C1: re-plan drop\|stale choice file'` | T1 portion red on base | seconds | same |
| 4 | T1 second-run assertions + existing `request.json match resumes` test (`-t 'request.json match'`) | same file, `-t 'C1: re-plan drop\|request.json match'` | T1 portion red | seconds | same |
| 5 (B,C) | T6 + T8 | `bun test --isolate ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t 'C5:'` | Yes — T6 exits 1 EVIDENCE_UNCOMMITTED on `ghost` and lists `ghost2` plus its refusals on base. T8's keep-set-membership assert is green on base (a paged slug already lands as an extra); T8 is kept as the ordering lock and for the pending-idea keep-set path. | seconds | same |
| 6 (B) | T3 + T4 + T5 | `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'C6:'` | T3 green on base (halt pre-exists; "nothing removed" holds trivially) — red part is T4 (base exits 0) and T5 (base leaves stale files) | seconds | same |
| 7 (A,B) | T7 | `bun test --isolate ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t 'C7:'` | Green on base (page in sitemap → extra) — kept as the cycle-spanning survival lock | seconds | same |

## Condition trace (per skill: each decision vs each criterion condition it can reachably break)

| Decision | Condition it could break | Case that fails on violation | Shown red by |
|---|---|---|---|
| D1 keep-set excludes rejected same-run ideas | C2: rejected idea keeps nothing alive | T2 `dropped-page` assertions | Base run (no pruning) |
| D4 prune set = 5 dirs, keep-set filter | C1/C4: removes nothing kept; C3: choice files untouched | T1 kept-byte + choice-file + second-run assertions | Temporary edit: stub pruner deleting all five dirs' contents unconditionally → T1/T2 kept-survival asserts red; edit discarded before test commit |
| D4 exempt `dilutor-choice-*` | C3 | T1 dilutor-choice brief unchanged | Same temp edit (stub deletes it → red) |
| D3 non-keep units emit no brief | C1: no brief remains for removed slug | T1 `briefs/dropped-page.json` absent | Base run |
| D2 global validate-before-removal | C6: invalid input halts, nothing removed | T3 site-1 files intact; T4 exit 1 | T4 red on base (exit 0); T3 green on base, locks halt ordering |
| D2 ledger schema check | C6 | T4 exit 1 + files intact | Base run (exit 0) |
| D5 assembly-loop keep filter | C5: unstamped stray not assembled/no halt | T6 exit 0 + `ghost.md` absent | Base run (exit 1 EVIDENCE_UNCOMMITTED) |
| D5 loadSite keep filter | C5: stray refusals unreported; manifest keep-set only | T6 refusals `[]` + pages `[page-01]`; `ghost2` excluded despite stamp+page | Base run (ghost2 listed, refusals collected → red) |
| D5 slugOrder pending-suffix | C5/C7: only keep-set pages, sitemap then sorted pending | T6, T7, T8 order asserts | T6/T8's stray-membership asserts red on base via extras; order assert green on base |
| D8 recorded limit (no guard) | — | None — documented in plan/design, renderer refusal unchanged | n/a |

Existing tests that keep proving criteria and are NOT modified: `request.json match resumes` (C4 resume), `rerun adds no duplicate units` (C4), `stale choice file is deleted so the unit re-emits` (C3), `AC6.5`/`AC6.3` finalize cycle tests (unchanged finalize semantics for keep-set members).

## Red evidence (recorded on base, tests run through `akrogon run-check`)

- `check C1-prepare: 1` — `bodies/dropped-page.body.md still on disk` after prep; criterion 1 red on base.
- `check C2-prepare: 1` — `bodies/dropped-page.body.md still on disk after rejection`; criterion 2's rejected-idea case red on base.
- `check C6-prepare: 1` — ledger-invalid case exits 0 (expected 1); first-build case leaves `dropped-page` files; sitemap-invalid case green on base (halt pre-exists, files trivially unremoved).
- `check C5-finalize: 1` — stray unstamped evidence exits 1 `EVIDENCE_UNCOMMITTED`; stray `not-kept` lands in weave-manifest pages `['page-01','fresh-post','not-kept']`; criterion 5 red on base.
- `check C7-finalize: 0` — green on base as planned (slug in sitemap already lands as an extra); kept as the cycle-spanning survival lock.
- `check C3-C4-prepare-existing: 0` — existing resume/choice tests green; they keep proving C3/C4's unchanged-input halves.
- `check temp-violation-negatives: 1` — temporary edit deleting all five dirs' contents unconditionally made kept-file asserts red (`bodies/kept-page.body.md pruned`, `bodies/fresh-post.body.md pruned`); edit discarded before the test commit. Negative conditions of D4/D1 proven failable.

Log paths: `implementation/check-<name>-*.log` beside this plan.

## Commit order

1. `plan.md` (artifact, not committed — leaf folder is outside the repo).
2. Test additions in both test files → run each proof command through `akrogon run-check`; record red outputs beside criteria above → commit tests on `content-prune-replan` (new-file additions only, no existing-file edits → no `Test-Change` trailer needed for new tests; `Test-Change` trailer required only if an existing test is edited — none are).
3. `akrogon phase content-prune-replan implement --slot A`.

## Env/credentials

`akrogon status content-prune-replan` reports no `Missing:` env names; `env_names: []`, `produces: []`, `grants: []` — nothing credential-bound.

## Implementation notes

- 2026-10-28 check.repair B: resolve dilutor source snapshots and existing-choice validity against the keep-set before pruning, as required by brief criterion 3 and the design's preserved choice handling (A/B F1).
