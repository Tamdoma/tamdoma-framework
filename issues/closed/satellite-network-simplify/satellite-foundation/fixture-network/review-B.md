# Review B: fixture-network (check.review)

Base: `c537b316dc603a61bf259a506c3009df3b5bb916`
Reviewed head: `15c336672` (worktree clean; no `issues/` paths on the branch)
Blind review: peer review not read. No debate artifacts exist (`debate: no`), as expected.

## Verdict: fix

One wrong-claim doc Fix (one line). Three Nits. All acceptance criteria hold on live evidence except the
cited doc line.

## Acceptance evidence (checked live, not just from the report)

- A1/A2/A3: `test:satellite-fixture-network` + `test:satellite-vocabulary-enums` are in
  `framework:verify:core` (package.json diff is exactly the two scripts plus the chain append).
  B-owned runner run: 17/17 steps pass, kind/run printed per step, `tool_checks` names lighthouse,
  browser_core, exiftool "not run". Real/recorded phase split matches brief criterion 3 (research
  obs+pools replay as recorded inputs; status runs as two real steps — granularity only).
- A4: per-step `validateSchema` calls present (providers, persona, sitemap, image manifest, front matter,
  purchase, tokens, schema, link-plan, dilutors); no comparison of real outputs against checked-in
  goldens (determinism compares run1 vs run2 only, 334 files, 0 mismatches); ledger/audit/STATUS outside
  the compare set; no timestamp/Date additions in the producer diffs.
- A5: route-keyed lookup confirmed (`filePathByRoute.get(planned.route)`); remaining `slugForHtml` uses
  are emitted labels or same-encoding comparisons, never cross-key lookups. B-owned concrete scenario on
  run-1 outputs: 4 distinct persona_ids/archetypes (disruptor, luxury, local_expert, master_practitioner);
  site-4 local_qa has 44 pages / 37 depth-2 (e.g. `/pipe-materials/question-detail-default-pick-05`) and
  the audit passes over them. Depth-2 dist paths exist checked in.
- A6: route-keys file deleted with zero references; voice-seed schema rewritten (persona schema agreed);
  manifests carry config `site_id` (contract test enforces `MANIFEST_SITE_MISMATCH`); sitemap reads
  `persona_id` (producer type imported, no adapter); enum check rerun by B: `ENUM_CHECK PASS files=17
  enums=67`. Owner list in the implement report matches the diff.
- A7: `pool_paths` required with no `?`/default in either producer; `skillPoolPaths` passed by the IA
  orchestrator route (no production persona-handoff builder exists; persona routes construct handoffs per
  the updated SKILL docs); `personaId`/`assignPersonaCell`/`requiredPoolCounts` exported; pool-free
  boundary test green (`needs_checked=23`).
- A8: front matter 2.0.0 + `url_path` in recorded pages; manifest pages carry both body hashes (sampled
  site-4 page: exact D7 key set, hashes equal); contract test green over 88 pages plus the body-mutation
  negative naming the page.
- A9: B-owned `NEGATIVE_SUITE PASS` names all seven with step+reason.
- A10: README states the D17 sentence exactly once (grep count 1) plus the step table (verified against
  `buildSteps()` output).
- A11: blueprint, audit, typecheck green per worker-6 evidence on identical code (only README prose
  changed after); `framework:verify` green except 8 lint errors each proven pre-existing at base
  (validate-handoff-schema.test.ts error exists at base, shifted +2 by our warning-free catalog hunk;
  the other 7 files untouched). Zero new lint errors in touched lines.
- Design exclusions hold: no workflow engine, no goldens, no sha/hash manifest over recorded files, no
  config/ledger contract change (those schemas untouched), blueprint test file untouched and passing.
- No AREA.md in the diff (nothing to path-check). No mocks of units under test; negatives drive real
  executors with injected faults. quickref.md needs no change (no front-matter key enumeration).

## Fix

- F1: `.claude/skills/arch-differentiate-satellite-anatomy/process.md:20` still documents the canonical
  PRNG seed as `sha256(persona.id + ...)`. Code reads `persona_id` (criterion 6 / plan D4). The doc page
  describes the changed behavior and its claim is now wrong. Fix: `persona.id` -> `persona_id` on that
  line. (Only occurrence repo-wide in docs; code sweep for `persona.id` consumers is clean — bootstrap's
  `model.persona.id` is its own internal shape mapped from `persona_id`.)

## Nits

- N1: weaver runtime still speaks the old voice shape. `voiceSeedPromptFragment` /
  `personaPromptFragment` (`content-weaver-contract.ts:404-428`) and their test consume
  `sentence_length_target_cv`/`sentence_starter_avoidance`/`idiom_preference` while
  `voice-seed.schema.json` is now the producer shape. Handoff note for content-batch (design excludes
  batch content from this leaf; the fixture records content, so nothing breaks here). No action this leaf.
- N2: runner child-failure path prints `RUN n FAILED` plus empty stderr; the failing step id and reason
  live only in `run-N/report.json` (the child catch writes the report but prints nothing). Suggest
  printing the fail row to stderr. The criterion-bound negative path already names step+reason.
- N3: `audit-core.ts:925` attaches a finding label named `route` holding a bare `slugForHtml` slug.
  Labels only (halt evidence at :966 likewise); never used as a lookup key. Optionally rename to avoid
  misreading next to the route-keyed fix.

## Observations (not findings)

- Trap restores `fetch`/`http.request`/`https.request` but leaves `http.get`/`https.get` patched:
  fail-closed for a test process, acceptable as-is.
- `package.size: 5` with 4 declared sites is the correct resolution (schema enum locked, design forbids
  contract changes, foundation-init never runs here); recorded in the implement report with grep evidence.
- hvac qa `slug` collapse and the no-sitemap audit fallback are recorded limitations, both out of this
  leaf's consumption path.
