# Brief 1: U1 — landing input branch of check-writing-pages.ts

## 1. Goal

`check-writing-pages.ts` reads landing copy deliverables through the landing census instead of a write-content manifest (plan D1–D5, brief criteria 1–3). The script exits 0/1/2 exactly as before; a landing-shape gate input (its write handoff carries `skill: 'write-draft-landing-copy'`) yields exit-1 findings for deliverable defects and never falls back to the manifest shape. Website manifest behavior is byte-for-byte unchanged.

## 2. Numbered acceptance criteria

From `plan.md` and the committed planned tests (already red on HEAD, recorded in plan.md):

1. `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` — **whole file green**, the 7 `landing copy-verify input` cases plus all 13 pre-existing manifest cases. The landing cases and their expectations are already written on HEAD; write and edit no test. A test that is wrong or stays red once the code is correct is a mismatch — return it, do not fix the test.

## 3. Read-first list

- `.claude/skills/test-verify/scripts/check-writing-pages.ts` — whole file; `readWritingPagesInput:35-43`, `checkWritingPages:45-63`, `structureIssues:65-82`, CLI main `:147-167`.
- `.claude/skills/_shared/libraries/landing-census.ts` — `readLandingCensus`, `LandingCensusError{code, file}`, file names `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md`.
- `.claude/skills/test-verify/scripts/proper-noun-core.ts` — `loadEvidenceRecords`, `buildProperNounAllowlist`, `requiresProperNounEvidence`, `validateProperNounSources`, `isAuthoredInScope`.
- `.claude/skills/test-verify/scripts/render-ready-core.ts` — `validateRenderReadyFields`.
- `.claude/hooks/tests/check-writing-pages.test.ts` — the committed `landing copy-verify input` block defines the expected finding shape.
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/` — the recorded real deliverable the green case reads (read-only).
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/04-copy-verify/handoff.json` and `03-copy-execution/handoff.json` — real gate and write handoff shapes.
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/.../prep/section-sequence.md` and `landing-page.md` — the census names and `## ` heading format.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-verify/scripts/check-writing-pages.ts` only (the test file is already committed and must not change). Shared test resource consumed read-only: `landing/happy` recording artifacts.

- `readWritingPagesInput(gateHandoffPath)`: after reading the write handoff, branch on `write.skill === 'write-draft-landing-copy'` (handoff JSON field, NOT shape-sniffing `inputs.output_path` — wireframe mode carries one too). Landing branch returns `{ deliverableDir, producer, evidencePaths }`:
  - `deliverableDir` = `write.outputs.deliverable_dir`, required + existing (else `WritingPagesInputError`, exit 2 — it is the check's run input).
  - `producer` = `'write-draft-landing-copy'` (literal from `write.skill`).
  - `evidencePaths` = for each of the writer's evidence input keys `campaign_brief_path`, `testimonials_path`, `voc_research_path`, `approved_copy_path`, `voice_path` present in `write.inputs`: resolved path, skipped silently when missing or empty; plus `/.spec/shared/business/customers/testimonials.md` when it exists on disk (via `resolveRepoPathField` + `existsSync`); plus the gate's `inputs.proper_noun_evidence_path` resolved when non-empty. A missing/unreadable evidence source contributes no records; it is NOT an exit-2.
- `checkWritingPages(input)` branches on input shape (`'deliverableDir' in input`). Keep `WritingPagesInput` assignable from the existing test's `{contentRoot, manifestPath, properNounEvidencePath}` literals — e.g. `WritingPagesInput = ManifestInput | LandingInput` with landing detected by a property only landing has.
- Landing check flow (`deliverableDir` = content root):
  - For each required file `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md` in census order: absent/unreadable → finding `{page: <rel file>, section: <file role: 'base page'|'legal page'|'section sequence'>, producer, check: 'section-missing', kind: 'missing_sections', detail: 'missing required <role> <file>'}`.
  - When the sequence exists, parse sections by reusing `readLandingCensus` on `deliverableDir` INSIDE a try/catch: `EMPTY_SECTION_SEQUENCE` → finding `{page: 'prep/section-sequence.md', section: 'section sequence', producer, check: 'section-missing', kind: 'missing_sections', detail: 'sequence declares no ordered sections'}`. A missing sequence is already reported by the per-file pass; catching `MISSING_LANDING_FILE` here must not double-report it.
  - Map census section names to the base page's `## ` headings in sequence order: normalize each heading (strip trailing " Section", lowercase, split on non-alphanumeric) and match when the census name's first alphanumeric token is among the heading's tokens. Proven mapping on the recording: Hero→`## Hero Section`, Proof→`## Social Proof Section`, `Form (CTA)`→`## Form Section`, `FAQ (objections)`→`## Objection Handling / FAQ`, `Final CTA`→`## Final CTA Section`. A census section with no heading → `{page: 'landing-page.md', section: <census name>, check: 'section-missing', kind: 'missing_sections'}`.
  - Section body = text from heading line to next `## ` heading or EOF. Blank (<40 non-whitespace chars) or containing a bracketed placeholder `[...]` that is not a markdown link (pattern `/\[[^\]]*\](?!\()/`) → `section-missing` finding naming the census section. `**Label:**` lines inside the body are field labels — content, never markers.
  - No `<!-- METADATA -->`, frontmatter, or `<!-- section: -->` rules on the landing branch — the landing page uses none.
  - `validateRenderReadyFields(file)` on the base page and both legal pages → `authoring-label-leak` findings (same as manifest shape).
  - Proper-noun: build a landing spec index `new Map([['landing-page.md',{content_origin:'authored'}],['disclaimer.md',{content_origin:'preserved'}],['privacy-policy.md',{content_origin:'preserved'}]])` keyed on deliverable-relative paths. `requiresProperNounEvidence(files, deliverableDir, specIndex)` on the existing base page; when true, allowlist = `evidencePaths.flatMap(p => { try { return loadEvidenceRecords(p) } catch { return [] } })` mapped through `deriveSourceRecordKey`/`generateAllowedSurfaceForms` (same as `buildProperNounAllowlist` but multi-source; reuse it per source — call `buildProperNounAllowlist(p)` in the try/catch instead, `flatMap`). When the page has candidates and the union allowlist is empty → emit `proper-noun-source`/`violations` finding `{page: 'landing-page.md', section: 'whole page', producer, detail: 'missing native evidence: <evidence paths or "none resolved">'}`. Otherwise `validateProperNounSources(file, deliverableDir, allowlist, specIndex)` → `proper-noun-source` findings; `section` for proper-noun findings = the nearest preceding `## ` heading text for that line, else `'whole page'`.
- `WritingPageFinding` becomes a union: `{page, unit_id, check, kind, detail}` (manifest, unchanged) | `{page, section, producer, check, kind, detail}` (landing). Update `WritingPageCheck`/`PageIssue` helpers to build both shapes without duplicating the checkers.
- Do not touch `gate-repairs.ts` (`copy-verify` correctly absent from `ROUTE_KINDS`).

## 5. Do-not, reasons and exceptions

- Do not edit the test file or any fixture/recording: the tests are the locked acceptance contract (A committed them red); a red or wrong test is a mismatch return.
- Do not change manifest-path behavior, exit codes, or the CLI arg contract: website verify cases must keep their results (criterion 4).
- Do not detect landing by `inputs.output_path`/`manifest_path` presence: wireframe-mode landing handoffs carry `output_path`; that misroute is the exact bug. Exception: none.
- Do not swallow errors silently: `MISSING_LANDING_FILE`/`EMPTY_SECTION_SEQUENCE` map to findings per above; a `deliverable_dir` that does not exist stays a `WritingPagesInputError` → exit 2.
- Do not add a repairs/repairs-emit path: `copy-verify` has no `repairs_with`.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Reasons restated: locked tests, unchanged website behavior, no shape-sniffing, findings not input errors for deliverable files, no repair units.

## 6. Ordered steps

Advisory size: ~1 source file, under 30 turns.

1. `check-writing-pages.ts`: extend `WriteHandoff` type (`skill?`, `outputs?`), add landing input type and the `readWritingPagesInput` branch (criteria 1).
2. Add the union finding type and the `checkWritingPages` landing branch: per-file missing pass, census sections, heading mapping, blank/placeholder pass, render-ready pass, proper-noun pass (criteria 1).
3. `bun test ./.claude/hooks/tests/check-writing-pages.test.ts -t 'landing'` → green on the 7 cases; then run the whole file → 20 pass.
4. `bun run hooks:typecheck` → clean.

## 7. Commands

- `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` (targeted, whole file)
- `bun run hooks:typecheck`

Install deps first if `node_modules` absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

All tests in section 2 pass; report pastes the `check <label>: <exit> <path>` lines for each `akrogon run-check`-kept command (`--name` e.g. `u1-landing-writing`), the commit ID, files changed and why. Commit only `check-writing-pages.ts`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
