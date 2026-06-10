# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the research-article phase as a script-owned drafting/export lane — paired workspace scripts plus tests mirroring the press-release sibling's shipped conventions.

Execution outcome sought: One gated `browser-core` drafting turn produces a verified runtime `research-article.md`; a separate export step writes the frontmatter-stripped hard deliverable `seo/deliverables/pr/{client_slug}-research-article-mm-dd-yyyy.md` and checkpoint notes; execution stops at user checkpoint 5.

Why this implementation matters now: This is the owned-site half of wave 3A; `pr-journalist-pitch` consumes the approved article (handoff PCC-DLPR-007) and final review verifies the hard deliverable deterministically (barrier PCC-DLPR-011).

Constraints and exclusions: No website page, no HTML/PDF lane, no styling resolution. No new skills, schemas, or artifact contracts; no `_schema_version` bump. `browser-core` is the only browser automation lane; no Claude-in-Chrome MCP for this workflow. Do not automate login or bypass ChatGPT authentication. Blocked-data output stays runtime-only — nothing reaches `seo/deliverables/pr/` on that branch.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror the press-release sibling's script conventions (flags, helpers, error-code style, test harness), not its content contract.

Execution trigger: Operator approves this synthesized brief (I-synth → I-ready), then implement-issue runs it.

## Implementation Scope

- `scripts/research-article-draft.mjs`: prompt composition, optional `browser-core type` send, single-fenced-block normalization, article-specific verification, runtime artifact write, revision-request and blocked-data sidecar branches.
- `scripts/research-article-deliverables.mjs`: QA recheck, run-date consistency, frontmatter-stripped markdown export, hard-file re-scans, checkpoint/handoff notes JSON.
- `tests/research-article-scripts.test.mjs`: `node:test` + `spawnSync` cases against temp runtime fixtures, mirroring `tests/press-release-scripts.test.mjs`.
- One template edit: add `deliverable_run_date: "<FILL: yyyy-mm-dd captured at draft time>"` to `templates/runtime-pack/research-article.md` frontmatter without bumping `_schema_version` (press-release precedent).
- All paths relative to `.claude/workspaces/seo/data-led-pr-campaign/`.

## Non-Goals

- No animations, charts, components, layouts, or HTML — future-page readiness comes from structure only.
- No re-running research; evidence gaps route back through the research bundle/QA lane via the revision-request or blocked-data branch.
- No second QA verdict; `research-qa.md` `status` enum (`approved`/`revise`/`blocked`) is the only gate vocabulary.
- No PDF render, `styling_source`, `pdftotext`, or print template — those are press-release-lane behaviors.

## Deliverables

- `scripts/research-article-draft.mjs`, `scripts/research-article-deliverables.mjs`, `tests/research-article-scripts.test.mjs` under the campaign package.
- Updated `templates/runtime-pack/research-article.md` (one frontmatter field added, version untouched).
- This rewritten execution brief.

## Judge Synthesis

Both consultants converged through one rebuttal round on the full architecture: three target files in the existing package folders, the sibling's two-step `--chatgpt-target`/`--draft-markdown` flag flow, the `status: approved` entry gate, `press-release.md` as a required input (PCC-DLPR-006), one-fenced-block normalization, PHASE 17 nested inside `## Article Body`, citation bijection traced to the evidence ledger, calculation fidelity with unsupported-digit rejection, press-release-never-factual-authority continuity, the shared placeholder gate, a runtime-only blocked branch, the two-script seam at checkpoint 5, markdown-only hard output, and the draft-time recorded run date. Three forks were resolved:

1. **Blocked-brief home.** Codex's independent position wrote the `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` methodology brief into runtime `research-article.md` with a deliverables-side first-line rejection; Claude argued the contracted artifact must never be dual-mode and the sibling's failure convention is a sidecar file plus a throw (`press-release-revision-request.md`, confirmed live in `press-release-draft.mjs`). Codex conceded in rebuttal. Merged: on the blocked branch the draft script writes `research-article-blocked-brief.md` plus a revision request to the runtime root, throws `RESEARCH_ARTICLE_BLOCKED_DATA_NOT_CALCULATED`, and produces no runtime `research-article.md` and nothing under `seo/deliverables/pr/`; the deliverables script's rejection of a missing or blocked-labeled runtime article is kept as a defense-in-depth backstop, not the load-bearing discriminator.
2. **Sources heading level.** Codex pinned a terminal `## Sources` per the planning brief's citation wording; Claude pinned `### Sources` as the final ordered subsection inside `## Article Body`. The planning brief is internally ambiguous (its structure decision nests the sources footer inside `## Article Body`; its citation contract says `## Sources`). Resolved to `### Sources` inside `## Article Body`: the merged template's outer shape (`# Research Article` / `## Title` / `## Summary` / `## Article Body`) stays untouched with no version bump, and the sibling's shipped fixture enforces exactly this shape (`### Sources` inside `## Body`, confirmed live in the test file). Recorded under `## Doc/Code Tensions`.
3. **Export-time verification scope.** Codex had the deliverables script re-read `press-release.md`/`research-bundle.md` and recompute continuity at export; Claude held that export re-runs only self-contained checks. The sibling's export script confirms Claude's reading: it re-verifies QA status, placeholders, and run-date consistency, and records draft-time results as notes without recomputing content verification. Merged: export re-runs QA recheck, placeholder scan, and citation bijection on the hard file; the continuity result is carried from the draft-time record into the notes JSON.

Adopted from Codex across the merge: the `deliverable_run_date` template gap (verified live against both runtime-pack templates) and its no-bump resolution; the risk that valid `[1]` markers can mask unresolved citation notes, with the corresponding assertion that no non-numeric bracket markers remain in the body; the named-assertion decomposition (`assertResearchArticleShape`, `assertCitationBijection`, `assertSourcesFromEvidenceLedger`, `assertCalculationFidelity`, `assertPressReleaseContinuity`); richer source-entry parsing that matches ledger fields verbatim (publisher/source owner, title, URL or stable identifier, access status, usage notes) instead of name-matching alone; and the mirror-conventions-not-content-contract framing. Adopted from Claude: press release excluded from the numeric-support corpus; duplicate-heading rejection carried from the sibling's order check; the sibling's min-overlap continuity convention; the decorated-blocked-label brittleness test; and long-output continuation handled at the operator splice seam.

## Decision

Build the article lane as the press-release sibling's convention twin: `research-article-draft.mjs` (two-step browser-core flow, full article-specific verification, runtime artifact with draft-time `deliverable_run_date`, sidecar failure branches), `research-article-deliverables.mjs` (markdown-only export named from the recorded run date, self-contained re-scans, checkpoint-5/PCC-DLPR-007/PCC-DLPR-011 notes), and `research-article-scripts.test.mjs` (full branch coverage on temp fixtures). Sources footer is `### Sources` inside `## Article Body`. Blocked data produces sidecar runtime files and a thrown error, never a dual-mode artifact and never a hard deliverable. One template frontmatter field is added without a version bump. No other surface changes.

## Risks

- **Marker-regex false positives.** `[n]` collides with markdown link syntax and table cells. Define the marker as `[digits]` not followed by `(` and not inside a code span; keep parsing line-based like the sibling's extractors; test both false-positive directions.
- **Citation notes masked by numeric markers.** The shared placeholder scanner passes valid `[1]` markers, so unresolved citation notes can hide beside it. The bijection assertion plus the no-non-numeric-bracket-markers assertion must both run wherever the placeholder scan runs on article bodies.
- **Blocked-label brittleness.** Detection by exact first line fails if the model decorates it. The prompt states the exact line verbatim; a test covers a decorated variant being rejected as shape-invalid rather than passing as an article.
- **Continuity over- or under-blocking.** Mirror the sibling's min-overlap convention rather than inventing a threshold; keep the hard no-contradicted-figures assertion separate from the soft term-alignment assertion.
- **Spliced continuation defects.** Operator-spliced continuation turns can duplicate a `###` heading; the ordered-section assertion must reject duplicates as well as omissions (the sibling's join-comparison order check already does and is carried over).
- **Run-date drift.** Drafting and export on different days must not change the filename; `deliverable_run_date` is set once at draft time and the export script rejects `--run-date` and notes-file forks, exactly the sibling's guards.

## Ordered Execution Structure

### 1. Template field addition

- [ ] Add `deliverable_run_date: "<FILL: yyyy-mm-dd captured at draft time>"` to `templates/runtime-pack/research-article.md` frontmatter; `_schema_version: "1.0.0"` untouched.

### 2. `scripts/research-article-draft.mjs`

- [ ] Mirror `press-release-draft.mjs` structure, flag parsing, artifact helpers, and error-code style (`RESEARCH_ARTICLE_*`); same `--runtime-root`, `--chatgpt-target`, `--prompt-output`, `--draft-markdown`, `--browser-core` flow (run 1 sends the prompt via browser-core `type`; run 2 validates the saved block).
- [ ] Require runtime inputs: `business-context.md`, `selected-angle.md`, `research-bundle.md`, `research-qa.md`, and `press-release.md` (its existence is the PCC-DLPR-006 gate).
- [ ] Gate on `research-qa.md` frontmatter `status: approved`.
- [ ] Compose the prompt: one fenced raw markdown block rule; outer template shape (`# Research Article`, `## Title`, `## Summary`, `## Article Body`); ordered PHASE 17 `###` subsections inside `## Article Body` ending with `### Sources`; sentence-case headings; complete markdown tables for ranked/comparative data; closed-world citation rule (`[n]` markers, `### Sources` entries carrying evidence-ledger fields verbatim, no browsing, no new sources); PHASE 17 editorial and humanizer rules; client-expertise boundaries; forbidden unsupported causal/health/legal/financial/behavioral/endorsement claims; `REVISION REQUEST:` escape; exact `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` first-line escape.
- [ ] Normalize to exactly one fenced markdown block (sibling's `normalizeRawDraft` pattern); long-output continuation is spliced by the operator before the validation run.
- [ ] `REVISION REQUEST:` branch → write `research-article-revision-request.md` to the runtime root, throw `RESEARCH_ARTICLE_REVISION_REQUESTED`.
- [ ] Blocked branch → write `research-article-blocked-brief.md` and a revision request to the runtime root, throw `RESEARCH_ARTICLE_BLOCKED_DATA_NOT_CALCULATED`; no runtime `research-article.md`, nothing in the output root.
- [ ] `assertResearchArticleShape`: outer sections present; ordered PHASE 17 subsections inside `## Article Body` (SEO title, H1 headline, timely-hook intro, the short version, main ranking/comparison table, key findings — five by default, flexible when the evidence supports a different count — client expertise interpretation, practical implications, what the study does and does not say, full methodology, data limitations, suggested graphics as prose notes, media-ready hooks, `### Sources`); duplicates rejected; main ranking section contains a real markdown table.
- [ ] `assertCitationBijection`: every body `[n]` marker resolves to exactly one `### Sources` entry; every entry is referenced or explicitly marked background; no non-numeric bracket markers remain in the body.
- [ ] `assertSourcesFromEvidenceLedger`: parse each source entry into a record (publisher/source owner, title, URL or stable identifier, access status, usage notes) and match it against the `research-bundle.md` evidence ledger; reject entries outside the ledger.
- [ ] `assertCalculationFidelity`: numeric claims, rankings, table cells, denominators, and proxy labels supported by the corpus of `business-context.md` + `selected-angle.md` + `research-bundle.md` + `research-qa.md` only — `press-release.md` excluded so it can never become factual authority; unsupported digit-bearing claims fail (sibling's supported-claim precedent).
- [ ] `assertPressReleaseContinuity`: campaign name, index/phrase, headline numbers, rankings, and caveat strength must not contradict `press-release.md`; on conflict the bundle/QA verdict wins and the conflict is recorded as an article-specific gap. Use the sibling's min-overlap convention for term alignment; keep the figures assertion hard and separate.
- [ ] Run the shared `assertNoPlaceholders` on the body.
- [ ] Write the draft-time continuity record (result plus any article-specific gaps per PCC-DLPR-006) to `research-article-continuity.json` in the runtime root.
- [ ] Write runtime `research-article.md` from the template: shared header fields, `consumed_research_qa`, `placeholder_scan: clear`, `produced_by_phase: pr-research-article`, `source_inputs` including the press-release path tagged as continuity context in `handoff_notes`, and `deliverable_run_date` recorded once at draft time.

### 3. `scripts/research-article-deliverables.mjs`

- [ ] Re-check `research-qa.md` `status: approved`; read runtime `research-article.md`; reject when it is absent or its body begins with the blocked label (defense-in-depth backstop).
- [ ] Resolve the run date from frontmatter `deliverable_run_date` with the sibling's mismatch guards: optional `--run-date` and any existing notes file must agree or the script throws.
- [ ] Write the frontmatter-stripped body to `seo/deliverables/pr/{client_slug}-research-article-mm-dd-yyyy.md` (`--output-root` default `seo/deliverables/pr`).
- [ ] Re-run on the hard file: shared placeholder scan, citation bijection, no-non-numeric-bracket-markers. Do not recompute continuity; carry the result from `research-article-continuity.json`.
- [ ] Write `research-article-deliverable-notes.json` to the runtime root mirroring the sibling's notes shape: `run_date` + `run_date_source: 'research-article.md frontmatter deliverable_run_date'`, `run_id`, `client_slug`, `consumed_research_qa`, runtime and deliverable paths, `checkpoint: { number: 5, phase: 'pr-research-article', requires_operator_approval: true }`, `handoff: { id: 'PCC-DLPR-007', consumer: 'pr-journalist-pitch' }`, `final_review_barrier: { id: 'PCC-DLPR-011', enforced_by: 'deterministic-deliverable-verification' }`, and a verification block (placeholders, bijection, carried continuity result).
- [ ] No HTML, no PDF, no styling resolution anywhere in the script.

### 4. `tests/research-article-scripts.test.mjs`

- [ ] Same harness as the sibling: `node:test`, `spawnSync`, `mkdtempSync` temp fixtures, client `clearwater-solar`; fixture builder produces a full runtime pack including an approved `press-release.md` and a valid article draft with `### Sources` inside `## Article Body`.
- [ ] Draft rejections: QA not approved; missing `press-release.md` (PCC-DLPR-006); non-fenced or multi-block output; missing, out-of-order, or duplicated PHASE 17 subsections; missing main table; orphan `[n]` marker; unreferenced source entry without background mark; source entry outside the evidence ledger; non-numeric bracket marker in the body; unsupported numeric claim (both `%` and bare-digit cases); continuity drift on campaign name, headline numbers, rankings, or caveat weakening; placeholder in the body.
- [ ] Branch tests: `REVISION REQUEST:` writes the sidecar and throws; blocked label writes `research-article-blocked-brief.md` plus revision request, throws, and asserts no runtime `research-article.md` and an empty output root; decorated blocked label is rejected as shape-invalid, not accepted as an article.
- [ ] Happy path: runtime artifact frontmatter complete including `deliverable_run_date`; continuity record written; hard deliverable exists, frontmatter-free and placeholder-free; notes JSON carries checkpoint 5, PCC-DLPR-007, PCC-DLPR-011, and the carried continuity result.
- [ ] Deliverables rejections: run-date `--run-date` fork; notes-file fork; missing runtime article; blocked-labeled runtime article.
- [ ] Verify the suite passes with the same node test invocation used for `press-release-scripts.test.mjs`.

## Review Addendum

None yet — populated during the checking phase.

## Regression Checklist

- [ ] `press-release-scripts.test.mjs` still passes — shared helpers and the placeholder subroutine are untouched or compatibly reused.
- [ ] `templates/runtime-pack/research-article.md` keeps `_schema_version: "1.0.0"` and its existing headings; only the one frontmatter field is added.
- [ ] No file written under `seo/deliverables/pr/` on revision-request or blocked branches.
- [ ] Article remains markdown-only; no render lane artifacts appear.
- [ ] Article does not reopen the angle and does not invent sources; the closed-world corpus excludes the press release.
- [ ] Footnoted sources are preserved through export: `### Sources` survives frontmatter stripping into the hard file.
- [ ] No new skills, schemas, or browser lanes; `browser-core` only; no ChatGPT login automation.

## Rollout Notes

- The future website article blueprint consumes the hard markdown deliverable, not this issue.
- The two-script seam is the operator checkpoint: requested edits at checkpoint 5 happen between draft and export; the export script is rerunnable and its run-date guards make reruns deterministic.
- If the template field addition lands before any in-flight runtime packs are drafted, no migration is needed; existing packs without the field simply cannot export until redrafted (correct behavior — they predate the contract).

## Done Means

- All three files exist, the template carries `deliverable_run_date`, and the full test suite passes alongside the sibling's.
- Approved path and blocked path both behave per the acceptance criteria in `planning/plan.md`.
- Operator approval at checkpoint 5 is the live-campaign gate; this issue is execution-complete when the scripts and tests ship.

## Grounding Anchors

- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs`
- `.claude/workflow/orchestrator/verification.md`
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- The live `templates/runtime-pack/research-article.md` has no `deliverable_run_date` field while `templates/runtime-pack/press-release.md` carries one and the planning contract requires recorded-run-date naming (both templates confirmed live). Resolved in code: add the `<FILL>` field without bumping `_schema_version`, the press-release precedent.
- The synthesized planning brief is internally ambiguous on the sources heading level: its citation contract says "terminal `## Sources`" while its structure decision nests the sources footer inside `## Article Body` to keep the template's outer shape untouched. Resolved to `### Sources` as the final ordered subsection inside `## Article Body`, matching the sibling's shipped fixture (`### Sources` inside `## Body`, confirmed live in `tests/press-release-scripts.test.mjs`).
- The seeded brief's `## Grounding Anchors` cited a nonexistent `write-draft-pr-campaign` skill and `architecture.md`; both removed, anchors rebuilt from the surfaces actually consulted.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-10: Both independent implementation positions and one rebuttal round completed.
- 2026-06-10: Implementation synthesis: brief rewritten from both consultant files; blocked branch resolved to sidecar runtime files with a thrown error and deliverables-side backstop; sources footer resolved to `### Sources` inside `## Article Body`; export-time verification limited to self-contained checks with continuity carried from the draft-time record; `deliverable_run_date` template addition adopted without version bump.
