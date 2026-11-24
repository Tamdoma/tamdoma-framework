# Plan: unit-complete-by-own-content

Scope per brief + design (locked): a `write-satellite-batch` page unit records `complete` today even when its declared `evidence_path` holds a placeholder, because `evaluateUnits` never puts `evidence_path` into `artifactPaths` and `domainCheck` only tests that `outputs`/`path` exist and are non-empty. The fix is one shared content check in `_shared/libraries` that unit-outcomes, finalize-network's EVIDENCE_UNSTAMPED preflight and verify-network all call; the evaluator also hashes the manifest unit's `evidence_path` whatever the worker log lists.

Verified live on `30429b1ff9`: `unit-outcomes.ts` `evaluateUnits` builds `artifactPaths = [...outputs, unitPath]` — `evidence_path` is absent (issue #800 root cause, exact). `verify-network.ts` `checkPage` runs its five inline evidence checks at lines ~630-676. `finalize-network.ts` preflight at lines ~392-431 tests `doc.generation !== undefined` only. `finding-records.ts` `generation_missing` remedy instructs hand-editing the draft. `akrogon status` `Missing:` lines are empty; no credentials needed.

## Decisions

- D1: New `.claude/skills/_shared/libraries/page-evidence.ts` exports `checkPageEvidence({slug, evidencePath, pageBodySha256}): {ok: boolean; reasons: string[]; doc: ParsedPageEvidence | null}` and `isSatellitePageUnit(unit)`. Reasons (stable strings): `evidence_missing` (absent, unreadable JSON, or schema-invalid — one reason covers all three), `slug_mismatch`, `generation_missing`, `body_hash_mismatch`, `anchor_judgment_body_mismatch`, `page_unreadable` (only when the caller passes `pageBodySha256: null`). The doc parses against `page-evidence.schema.json` compiled once at module load with the repo's AJV 2020 pattern; the schema path resolves from the library file to `../../write-satellite-content/data/page-evidence.schema.json`. `doc` is the schema-valid parsed object whenever it exists (ok or content reasons like `slug_mismatch`/stale hashes); `null` for absent, unreadable, or schema-invalid files. `isSatellitePageUnit(unit) = unit.skill === 'write-satellite-batch' && !['dilutor_choice','chrome','display'].includes(unit.unit_type ?? '') && String(unit.evidence_path ?? '').includes('/04-content/evidence/')`, and the unit's slug is the `evidence_path` tail between `04-content/evidence/` and `.json` (path-safe for nested slugs like `contact/thank-you`).
- D2: `unit-outcomes.ts` `evaluateUnits` computes `isSatellitePageUnit({...manifestUnit, skill})`; selected units append `evidence_path` to `artifactPaths` (so `artifact_revision` hashes it — the log can no longer hide it) and `domainCheck(kind, artifactPaths, artifactPath, pageEvidence)` gains a `pageEvidence?: {slug, evidencePath, bodySha256: string | null}` arg. `bodySha256` comes from `pageBodySha256(resolved unit path)` (imported from `content-weaver-contract`) or `null` on throw. `domainCheck` keeps its existing missing/empty checks first; when they pass and `pageEvidence` is set it calls `checkPageEvidence` and returns `{ok: false, missing: reasons, review: null}` on any reason.
- D3: `verify-network.ts` `checkPage` keeps its page parse, bodyHash and the evidence-file read+JSON.parse exactly as today (so `evidence` stays an `EvidenceDoc` for downstream checks), then replaces the five inline blocks (evidence_missing read block's adds, slug check, meta_description check, claim/topic non-array checks, generation_missing check, and the evidence legs of `staleGen`/`staleJudgments`) with one `checkPageEvidence({slug, evidencePath: evidenceFile, pageBodySha256: bodyHash})` call. Reasons emit via `add()` with reason-mapped codes and today's per-leg detail text: `evidence_missing→'evidence_missing: evidence_missing'`, `slug_mismatch→'evidence_slug_mismatch: <doc.slug>'` (doc passed back even on fail), `generation_missing→'generation_missing: <slug>'`, `body_hash_mismatch→'body_hash_mismatch: evidence body_sha256 stale: body=<bodyHash>'`, `anchor_judgment_body_mismatch→'anchor_judgment_body_mismatch: evidence anchor_judgments_body_sha256 stale: body=<bodyHash>'`, `page_unreadable→'page_unreadable: <parse error text>'`. `staleGen`/`staleJudgments` keep only their `manifest` legs, so the manifest leg of a both-stale run now emits its own item (`'manifest body_sha256 stale: body=…'`) beside the evidence item where today one merged `'evidence,manifest …'` item appears — the existing detail suffix is preserved per leg. `if (staleGen.length === 0)` still gates the binding block (D12). On fail, `evidence` stays `null` for the rest of `checkPage` even when the file parsed — schema-invalid docs no longer feed `evidence?.claim_bindings`/`anchor_judgments` fallbacks.
- D4: `finalize-network.ts` EVIDENCE_UNSTAMPED preflight keeps its keep-set file loop, but a keep-set evidence file is now checked by `checkPageEvidence({slug: file stem, evidencePath: file path, pageBodySha256: pageBodySha256(pages/<slug>.md) or null on throw})`; any non-empty `reasons` puts the slug into the same three-group routing as today's unstamped draft (manifest-selected → `rewriteUnits`; retained with drafts → `assembleCommands`; retained missing drafts → `missingDrafts`). Groups, ordering, halt shape and recovery text are unchanged; each printed line gains `(` + reasons.join(', ') + `)`. Nested-slug evidence files (`contact/thank-you.json`) keep today's flat-scan behavior: the file-stem slug fails the keep-set test and is skipped — no recursion added (out of scope).
- D5: `finding-records.ts` `generation_missing` remedy becomes `"rerun `assemble-page.ts` — it stamps `generation` (source 'session', session_id, tool_use_id, body_sha256) onto the evidence."` (per design §9; `claim_bindings_missing` remedy stays).
- D6: Test seeds that put evidence on satellite page units must write schema-valid files whose two hashes equal the assembled page body's sha256:
  - `prepare-briefs.test.ts` `writeEvidence` gains `claim_bindings: []` (its `generation` was already stamped); `recordOutcomes` writes evidence via `writeEvidence` for each seeded unit that has a `pages/<slug>.md` file (deriving site/slug from `unit_id`) before `evaluateAttempt` runs.
  - `expected-work.test.ts` `writeEvidence` gains `claim_bindings: []`.
  - `unit-outcomes.test.ts` `UnitSpec`/`writeManifest` gain `evidence_path`; a `writeSatellitePage` seed helper writes a serialized frontmatter page plus a computed-hash evidence file.
  - `verify-network.test.ts` `writeEvidence` already writes all schema-required fields including `generation` — unchanged; the `noGeneration` opt stays for its one `generation_missing` test.
  - `finalize-network.test.ts` `writeUnstampedEvidence` stays (its tests target unstamped drafts, which still halt — now by `generation_missing`/`schema` reasons).
  - `.claude/skills/write-satellite-content/test/fixtures/content-run-baseline/` is re-recorded twice: once in the test commit (new `evidence/*.json` files only — `unit-outcomes.json` is byte-identical pre-product since `evidence_path` is not yet hashed) and once inside the product commit (the same files plus `unit-outcomes.json` gaining `evidence_path` keys in `artifact_revision`). Re-record recipe: temporarily insert an env-gated dump after `const produced = treeFiles(repo.root, repo.root);` in the baseline test (`if (process.env.CONTENT_FORECAST_RECORD === '1') { fs.rmSync(FORECAST_BASELINE, {recursive:true,force:true}); for (const [rel,body] of produced) writeFile(path.join(FORECAST_BASELINE, rel), body); return; }`), run `CONTENT_FORECAST_RECORD=1 bun test --isolate -t 'content run baseline' ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`, revert the gate. The produced diff must be reviewed: first record adds only `evidence/` dirs; second record changes only `unit-outcomes.json`.
  - `unit-outcome/satellite-update` fixture needs no change: evidence lives in `artifact_revision` via worker-log `outputs`, hashes verified equal to the page body (f03fd30c…), slug/schema valid.
  - Audit sweep in-code: any `evidence/*.json` seed reachable by a page unit in `domainCheck`, the finalize preflight keep-set, or verify `checkPage` must satisfy `checkPageEvidence`; intentional-violation seeds keep exactly one named violation each.

## Interfaces

- `checkPageEvidence(opts)` — returns `{ok, reasons: string[], doc}`; `doc` is non-null whenever the file parsed and validated (lets verify print the offending `doc.slug` on `slug_mismatch`); `reasons` are the only pass/fail contract.
- `isSatellitePageUnit(unit: {skill?, unit_type?, evidence_path?}): boolean` — `evaluateUnits` calls it with `{...manifestUnit, skill: handoff.skill}`.
- `pageBodySha256(pageFile: string): string` — already exported by `content-weaver-contract.ts` (throws `FRONTMATTER_NOT_FOUND`/`FRONTMATTER_NOT_CLOSED`); callers catch to `null`.
- `domainCheck(kind, artifactPaths, artifactPath, pageEvidence?)` — the optional 4th arg only; all existing call sites keep working.

## Checklist (waves; config `implement: subagents`, ≤3 units/wave)

### Wave 1 — shared library

**U1 — page-evidence.ts**
- Owns: `.claude/skills/_shared/libraries/page-evidence.ts` (new file).
- Content per D1. Compile the schema at module load with `new Ajv2020({allErrors: true, strict: false})` (same pattern as verify-network.ts:173); `slug` comparison accepts `doc.slug === slug` verbatim (nested slugs carry `/` in real satellite evidence — the schema's `pattern` does not allow `/`, so a path slug is schema-invalid on purpose: verify/fixture evidence uses flat slugs; nested slugs must be checked by the sitemap-side owner, which no caller is today — record as known limitation).
- Returns early `['evidence_missing']` for absent/unreadable/invalid; validates `generation` presence and both hash comparisons on valid docs; `pageBodySha256: null` yields `page_unreadable` and skips hash comparisons.
- Depends on: none. No doc touched.

### Wave 2 — three call sites (parallel, disjoint owned paths, all need U1 landed)

**U2 — unit-outcomes.ts evaluator**
- Owns: `.claude/skills/_shared/scripts/unit-outcomes.ts`.
- Edits per D2 only. No behavior change for non-selected units; `evidence_path` appends to `artifactPaths` only when selected (keeps site-review units' declared-artifact parity in `unit-outcomes-declared.test.ts`).
- Depends on: U1.

**U3 — finalize-network.ts + finding-records.ts**
- Owns: `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `.claude/skills/write-satellite-content/scripts/finding-records.ts`.
- Edits per D4, D5.
- Depends on: U1.

**U4 — verify-network.ts**
- Owns: `.claude/skills/write-satellite-content/scripts/verify-network.ts`.
- Edits per D3 only; every other check in `checkPage` untouched.
- Depends on: U1.

(All test edits are committed by A with the test commit before Wave 1; every test file is A-owned in this leaf since workers may not write tests.)

## Done-criteria → observations

| Criterion | Observation | Boundary | Before → After | Failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 (placeholder overwrite before batch records → pending after sync; own test fails pre-change) | `unitStatus`/`sync` on a `write-satellite-batch` page unit whose evidence file was overwritten by `{slug, generation:{body_sha256:'<bogus>'}}` placeholder | real `evaluateAttempt` + `batch-lane sync` on temp manifest | sync keeps `complete` → `pending` | evaluator reads nothing about evidence content/revision | `bun test --isolate ./.claude/hooks/tests/unit-outcomes.test.ts` (new case T1) | seconds | any edit to `unit-outcomes.ts`, `page-evidence.ts` |
| 2 (overwrite after recording → pending) | same fixture, overwrite stamped after `evaluateAttempt` recorded complete; sync flips status | `readOutcomes` revision mismatch | `complete` → `pending` | `evidence_path` missing from `artifact_revision` | same file, T1 second half | seconds | same |
| 3 (untouched units of both batches stay complete) | sibling unit in same manifest + second manifest in same scenario dir both `complete` after both syncs | `batchLaneMain sync` on each manifest | n/a | over-broad invalidation | same file, T1 | seconds | same |
| 4a (finalize halts EVIDENCE_UNSTAMPED on wrong-hash evidence) | `finalizeMain` on a repo whose keep-set evidence is schema-valid but hashes a different body | `finalizeMain` real call | exit 0/weave written → exit 1 + `EVIDENCE_UNSTAMPED` naming the unit, no writes | stamped-but-wrong evidence slipping the preflight | `bun test --isolate ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` (new case T2) | seconds | edits to `finalize-network.ts`, `page-evidence.ts` |
| 4b (verify refuses evidence stamped with another body's hash) | `verifyMain` emits `body_hash_mismatch` and `anchor_judgment_body_mismatch` items on the unit when evidence carries valid schema but another body's hash | `verifyMain` real call | evidence legs absent from findings → items present | a stale-hash file read as fresh | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` (new case T3b); T3a covers schema-invalid placeholder → `evidence_missing` | seconds | edits to `verify-network.ts`, `page-evidence.ts` |

## Condition tracing (decisions vs. done-criteria)

- D2 can re-break criterion 1/2 by appending `evidence_path` to `artifactPaths` for all units (site-review/rendered units would record an extra revision key — `unit-outcomes-declared.test.ts` declared-artifact parity fails) or by checking evidence before the missing/empty short-circuit (a missing evidence file would emit `evidence_missing` alongside today's `missing` entry). Case: T1 asserts page units flip, a `dilutor_choice` unit in the same manifest stays `complete`, and `unit-outcomes-declared.test.ts` keeps passing verbatim. Red today: T1.
- D3 can re-break criterion 4b by dropping the `manifest` legs of `staleGen`/`staleJudgments` entirely (manifest staleness would go unflagged) or by leaving the evidence legs in (double `body_hash_mismatch` items). Case: T3b asserts `anchor_judgment_body_mismatch` is emitted for the evidence reason and existing manifest-stale tests keep `manifest` in detail. Existing tests in the same file pin the manifest-leg detail string.
- D4 can re-break criterion 4a by routing a *selected* unit to `assembleCommands` (re-assembling over a recorded-complete unit — the #634 regression this preflight exists to stop). Case: T2's seed unit is in `writeContentManifest` (selected) and asserts `EVIDENCE_UNSTAMPED` names it in the `rewrite` block (existing test `'an unstamped manifest unit halts EVIDENCE_UNSTAMPED…'` pins the rewrite path; T2 pins the wrong-hash reason reaching the same block).
- D6 can break criterion 3 by seeding an invalid hash into a "clean" helper — the audit sweep (D6 last bullet) is the check: every seeded evidence file on a reachable page unit must satisfy `checkPageEvidence`; intentional violations (stale-hash tests, `noGeneration` test, `writeUnstampedEvidence` EVIDENCE_UNSTAMPED tests) name their violation. Green-at-planning for kept seeds; T1-T3 are the red proofs.
- Schema-vs-slug conflict (brief says slug "can carry a path", schema pattern forbids `/`): resolved by reading the schema literally — a `/`-carrying slug is schema-invalid evidence, reported `evidence_missing`. No caller today feeds nested slugs (finalize flat-scans, evaluator derives slug from `evidence_path` tail which *does* support paths — tail derivation kept so future nested evidence gets slug-compared correctly and fails schema as written). Recorded as a review note, not operator-blocked: no design line requires accepting `/` slugs, only comparing them.

## New tests (written this pass, committed before product code)

- T1 `.claude/hooks/tests/unit-outcomes.test.ts` — `write-satellite-batch` page unit: placeholder overwrite before recording → pending; overwrite after recording → pending; sibling page unit + second-manifest unit stay complete; `dilutor_choice` unit untouched.
- T2 `.claude/skills/write-satellite-content/test/finalize-network.test.ts` — selected keep-set unit with schema-valid wrong-hash evidence → `EVIDENCE_UNSTAMPED` names it.
- T3 `.claude/skills/write-satellite-content/test/verify-network.test.ts` — (a) schema-invalid evidence → `evidence_missing` item; (b) valid-schema other-body-hash evidence → `body_hash_mismatch` + `anchor_judgment_body_mismatch` items.
- Seed repairs (kept-green, same commit): `prepare-briefs.test.ts` writeEvidence + recordOutcomes, `expected-work.test.ts` writeEvidence, `unit-outcomes.test.ts` UnitSpec helper, `content-run-baseline` regeneration, `verify-network.test.ts` remapped-code expectations (`claim_bindings_missing`-nonarray test → `evidence_missing`; the same for `meta_description`-empty and `topic_bindings`-nonarray cases where the doc is schema-invalid — these documents can no longer reach the granular checks; granular-code assertions only survive for schema-valid docs).

## Read-first paths

- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`evaluateUnits` ~L460-550, `domainCheck` ~L355-380, `revisionsMatch` ~L645, `resolveDeclaredPath` ~L210)
- `.claude/skills/_shared/scripts/batch-lane.ts` (`sync` ~L905)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`checkPage` ~L596-760, evidence emit paths ~L2840-2850)
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (preflight ~L386-470, `loadSite` ~L160, `selectedPageSlugs` ~L190)
- `.claude/skills/write-satellite-content/scripts/finding-records.ts` (L35)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`sha256` L106, `parseMarkdownDocument` L307, `pageBodySha256` L1496)
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (JSON-import precedent)
- Test files listed under D6.

## Red-at-planning log

All intended reds are the new criterion expectations themselves; no temporary edits were needed since current code already exhibits each violation. Kept runs (`akrogon run-check`):

- T1: `check t1-unit-outcomes-red: 1 .../implementation/check-t1-unit-outcomes-red-1795478912978-934369.log` — `unit-complete-by-own-content: page evidence decides the outcome` fails (recorded `complete` where `pending` expected); the other 26 tests pass.
- T2: `check t2-finalize-red: 1 .../implementation/check-t2-finalize-red-1795478917833-943902.log` — `a schema-valid evidence file stamped with another body's hash halts EVIDENCE_UNSTAMPED` fails (exit 0 today); the other 18 pass.
- T3a/T3b + remaps: `check t3-verify-red: 1 .../implementation/check-t3-verify-red-1795478923763-963011.log` — exactly the 5 intended reds: 2 new cases and the 3 remapped schema-invalid expectations (`meta_description`, `topic_bindings`, `claim_bindings`); 186 pass. The residual-swap brief test was re-seeded to `bodyHash: sha256(…)` (a schema-valid wrong-body stamp) so it is green both before and after — it passed on a standalone `-t` re-run (not a kept log; the recorded-seed change replaced the `metaDescription: ''` seed it was red under).
- Green keeps: `check prep-briefs-green: 0 .../implementation/check-prep-briefs-green-1795478983654-1048216.log` (62 pass incl. re-recorded baseline), `check expected-work-green: 0 .../implementation/check-expected-work-green-1795478987224-1052681.log` (7 pass).

Test commit: `07b30badcc` on the leaf branch — all five test files + the re-recorded `content-run-baseline` (new `evidence/` dirs only).

## Environment / grants

No `.env` reads, no `Missing:` names on `akrogon status`, no `grants[]` use, no paid or live operations. All proofs are local `bun test` runs.

## Implementation notes

- 2026-11-24 B: Brief criterion 3 and design Q2 require the two batch handoffs to share one request so T1 can detect cross-batch invalidation. Use the existing `evaluateAttempt` and `batchLaneMain sync` helpers with one cumulative manifest and assert an untouched page in each batch after both overwrites. The planned test command stays the same.
