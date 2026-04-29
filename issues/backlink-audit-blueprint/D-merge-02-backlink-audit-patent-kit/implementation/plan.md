# Implementation Plan — 02 backlink-audit-patent-kit

## Inherited Intent Snapshot

**Requested change.** Execute the synthesized planning decision: ship the citeable primary-source kit at `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/` and `.claude/skills/test-audit-backlink-portfolio/kit/data-studies/`, with per-kit `INDEX.md` files as canonical resolvers, a root `kit/INDEX.md` as index-of-indexes only, and a kit-internal-consistency smoke-check script under `scripts/`.

**Execution outcome sought.** Five patent Markdown files, one data-study Markdown file, two per-kit INDEX resolvers, one root INDEX-of-indexes, and one ≤50-line Python smoke-check script. Every patent metadata field traces to USPTO. Every hook is honestly labelled `[grounded]` or `[interpretive]` against the claim-mapping cross-reference test. No SEO-blog citations anywhere.

**Why this implementation matters now.** [08] (patent detectors), [12] (report render), [13] (validators), and [16] (toxicity tiering) all consume `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md` as their citation resolver surfaces. None of those issues can land without these files. The Buffalo Exterminators retraction (a blog-sourced "Branded 35–55%" benchmark) is the structural failure this kit prevents; shipping the kit with weak authoring discipline reproduces that failure at smaller scale.

**Constraints and exclusions.**
- Content-only scope. No changes to `SKILL.md`, no changes to existing scripts in the skill, no consumer code in this issue.
- Five patents and one data study only. No scope creep.
- USPTO is the only authoritative source for patent metadata. The seed brief and both consultants' example values are non-authoritative until USPTO-confirmed.
- No `mapping_status` frontmatter field at the patent level.
- Root `kit/INDEX.md` carries zero citation_key rows.
- No SEO-blog citations in any kit entry.
- No private workflow notes. All authoring evidence lands in durable artifacts (kit body sections or this plan's addendum log).

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse the planning synthesis verbatim where it specifies the schema; do not re-debate settled decisions. Author content; ship one tightly-scoped smoke-check tool; touch nothing else.

**Execution trigger.** User approves before execution begins. After approval, advance the issue root from `I-synth-` to `I-ready-` in both the worktree and main checkout via `git mv`.

## Implementation scope

Ten files added; nothing modified outside `kit/` and `scripts/`.

```
.claude/skills/test-audit-backlink-portfolio/
├── kit/
│   ├── INDEX.md                                       (new — index-of-indexes)
│   ├── patent-reference/
│   │   ├── INDEX.md                                   (new — canonical resolver)
│   │   ├── us-6285999.md                              (new)
│   │   ├── us-7603345.md                              (new)
│   │   ├── us-8407231.md                              (new)
│   │   ├── us-8577893.md                              (new)
│   │   └── us-10235423.md                             (new)
│   ├── data-studies/
│   │   ├── INDEX.md                                   (new — canonical resolver)
│   │   └── ahrefs-anchor-study-2020-04-03.md          (new)
│   └── quickref.md                                    (existing — unchanged)
├── scripts/
│   └── kit-smoke-check.py                             (new — ≤50 lines)
└── SKILL.md                                            (existing — unchanged)
```

## Non-goals

- Do not implement detectors, renderers, or validators that consume the kit. Those are owned by [08], [12], [13], [16].
- Do not import the Buffalo Exterminators report as a fixture. Cross-checking the kit's citation_string against an existing report is deferred to [12].
- Do not interpret patents beyond what claim language supports. `[grounded]` is the exception; `[interpretive]` is the default.
- Do not invent percentage targets from the Ahrefs study. The Spearman table reports correlations, not prescriptions.
- Do not add patents that aren't in the seed list. New patents require a separate seed.
- Do not duplicate citation_key rows in root `kit/INDEX.md`.
- Do not add a per-patent `mapping_status` frontmatter field.
- Do not grow `scripts/kit-smoke-check.py` beyond static kit consistency. It must not call any consumer subroutine, render a report, or touch the network.

## Deliverables

### Patent file frontmatter (runtime contract)

```yaml
---
source_type: patent
citation_key: us-8577893
patent_number: <USPTO-published, with kind code if USPTO publishes one>
title: <USPTO-published>
inventors:
  - <USPTO-published, exact spelling, USPTO order>
assignee: <USPTO-published at issue>
filed: <ISO date from USPTO>
issued: <ISO date from USPTO>
citation_string: "<canonical format — see below>"
source_url: "<USPTO PatentCenter or PatFT permanent record URL>"
binds_to_subroutines:
  - analysis/patent-surge-detection
  - analysis/patent-context-fingerprint
---
```

Frontmatter is the runtime source of truth. No `mapping_status` field. `source_url` is always a USPTO permanent record; never Google Patents.

### Patent file body

```markdown
## Mechanism summary
[150–300 words. Open with 1–2 verbatim phrases from the patent's claims section as anchors, then paraphrase. Avoid abstract and marketing voice. The verbatim claim phrases are the durable artifact for the `[grounded]` enforcement test below.]

## Detection-pattern hooks
- [grounded|interpretive] hook_id=<patent-citation-key>-<hook-mnemonic-kebab> → <subroutine path>: <one-sentence rationale>

## Caveats
[What the patent does NOT say. Especially: any place a bound subroutine extrapolates beyond the claim. If USPTO contradicted the seed brief or either consultant's example metadata on this patent, record the contradiction here for the audit trail.]

## Citation string
<exact citation_string from frontmatter, byte-for-byte>

## Source
USPTO: <source_url>
Filed <filed>, issued <issued>.
```

### Data-study file frontmatter (runtime contract)

```yaml
---
source_type: data_study
citation_key: ahrefs-anchor-study-2020-04-03
study_name: "Anchor Text: A Data-Driven Guide"
publisher: Ahrefs
published: 2020-04-03
sample_size: 384614
citation_string: "Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03"
source_url: "https://ahrefs.com/blog/anchor-text/"
binds_to_subroutines:
  - report/render-team-report
  - report/render-client-report
---
```

### Data-study file body

```markdown
## Study summary
[brief description grounded in the source page]

## Findings
[Spearman correlation table copied verbatim from source. No reformatting, no rounding.]

## Caveats
This study reports observed correlations, not anchor-distribution prescriptions. The validator at [13] must reject any percentage target range that quotes this study as authority.

## Access record
Source URL pinned at: <URL>
Access date: <ISO date>
[If Ahrefs has updated the page since 2020-04-03, capture both the original and observed values here.]

## Citation string
Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03.

## Source
<source_url>
```

### Canonical citation-string format (documented at top of `kit/patent-reference/INDEX.md`)

```
US <comma-formatted number> [kind code if USPTO publishes one] — <USPTO-published title>
```

- Em-dash (`—`) separator between number and title.
- Kind code preserved verbatim from USPTO when USPTO publishes one. Per-patent kind code presence is determined at Phase 1, not assumed from the seed.
- Title preserved verbatim from USPTO, including capitalisation.
- Byte-for-byte identical across frontmatter `citation_string`, body `## Citation string`, and the INDEX row.

Data-study format (documented at top of `kit/data-studies/INDEX.md`):

```
<publisher>, <study_name>, <sample_size_with_commas> web pages studied, <published date ISO>
```

### Hook ID convention (documented at top of `kit/patent-reference/INDEX.md`)

```
hook_id=<patent-citation-key>-<hook-mnemonic-kebab>
```

The mnemonic is descriptive of the algorithmic operation, not of the patent (e.g. `rare-word-context-collapse`, not `8577893-h1`). Hook IDs are unique across the kit.

### `[grounded]` vs `[interpretive]` enforcement test

A hook is labelled `[grounded]` only when both:

1. The mechanism summary explicitly establishes the claim mapping using verbatim claim phrases as anchors, AND
2. The hook's one-sentence rationale references the same claim language the mechanism summary established.

Otherwise the label is `[interpretive]`. **No separate defense block.** The cross-reference between mechanism summary and hook rationale is the entire enforcement mechanism — readers (and reviewers) verify by re-reading the mechanism summary against the hook bullet, not by parsing a special section.

### Per-kit INDEX shape

`kit/patent-reference/INDEX.md`:

```markdown
# Patent Reference Index

## Citation string format
<the canonical format definition above>

## Hook ID convention
<the convention definition above>

## Patents

| citation_key | patent_number | title | citation_string | file | binds_to_subroutines |
|---|---|---|---|---|---|
| us-6285999 | ... | ... | ... | us-6285999.md | analysis/patent-branded-share |
| us-7603345 | ... | ... | ... | us-7603345.md | analysis/patent-source-topicality |
| us-8407231 | ... | ... | ... | us-8407231.md | analysis/patent-surge-detection |
| us-8577893 | ... | ... | ... | us-8577893.md | analysis/patent-surge-detection, analysis/patent-context-fingerprint |
| us-10235423 | ... | ... | ... | us-10235423.md | analysis/patent-source-topicality |

## Runtime lookup contract
Validators and renderers resolve patent citation_keys against this index. A missing key is a hard fail — the validator must refuse the report.
```

`kit/data-studies/INDEX.md` parallels with columns `citation_key | study_name | published | sample_size | citation_string | file | binds_to_subroutines`.

### Root INDEX shape (index-of-indexes only)

`kit/INDEX.md`:

```markdown
# Kit Resolver Index

This file is an index of per-kit resolvers. It does NOT duplicate citation_key rows. Runtime consumers read the appropriate per-kit index directly.

| kit              | resolver                  | source_types |
|------------------|---------------------------|--------------|
| patent-reference | patent-reference/INDEX.md | patent       |
| data-studies     | data-studies/INDEX.md     | data_study   |
```

### Smoke-check script

`.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` (≤50 lines, Python, PyYAML).

**Constraints (carried forward as the script's permanent contract):**

1. Static kit consistency only.
2. No consumer behavior. The script does not dispatch any subroutine, render any report, or validate any consumer claim.
3. No network dependency.
4. Optional tooling, not a subroutine contract. Not registered with any orchestrator.

**Asserts:**

- Each per-kit INDEX row resolves to an existing file under the same kit folder.
- Frontmatter `citation_key` matches its INDEX row's `citation_key`.
- Frontmatter `citation_string` matches body `## Citation string` byte-for-byte.
- Hook IDs are unique across the entire kit.
- Every entry has a non-empty `## Caveats` section.
- Every detection-pattern hook bullet starts with `[grounded]` or `[interpretive]`.
- Every entry has a non-empty `source_url`.
- Root `kit/INDEX.md` contains no `citation_key` column or rows.

Exits non-zero on any failure.

## Risks

Severity-ordered.

- **(High) USPTO record drift between seed and reality.** The two consultant examples on US 8,577,893 alone disagreed on inventors and filed date. The same risk applies to every other patent's kind code, assignee, and inventor spelling. Mitigation: Phase 1 USPTO gate is non-negotiable; nothing is authored from seed values; contradictions land in the kit body's `## Caveats` and in this plan's addendum log.

- **(High) `[grounded]` over-claim.** During authoring, `[grounded]` will feel more authoritative than `[interpretive]`. Without an enforcement test, labels drift toward `[grounded]`. Mitigation: the cross-reference test (mechanism summary establishes claim mapping AND hook rationale references the same claim language) makes over-claiming visible to any reader without inventing a new file-format section.

- **(High) Mechanism summary drifts toward marketing voice.** Patent abstracts read as marketing; claims read as operations. Mitigation: open every mechanism summary with 1–2 verbatim claim phrases as anchors, then paraphrase, then trim. Reviewer pass at the C-ready phase explicitly checks for marketing voice.

- **(Medium) Citation-string format drift.** Without an external anchor (the Buffalo report file isn't in the worktree), the format choice is internal-only. Mitigation: format documented at the top of `kit/patent-reference/INDEX.md`; smoke check asserts byte-for-byte parity across frontmatter, body, and INDEX row.

- **(Medium) Spearman table transcription error.** Ahrefs may have updated the source page since 2020-04-03. Mitigation: `source_url` pinned at the access-date URL; access date captured in the file body; original `published: 2020-04-03` preserved in frontmatter regardless of subsequent updates.

- **(Medium) Hook ID collisions or instability.** Without convention enforcement, two hooks could share an ID or an ID could change after refactor. Mitigation: convention `<patent-citation-key>-<hook-mnemonic-kebab>` documented in INDEX.md; smoke check asserts uniqueness.

- **(Low) USPTO URL rot.** USPTO has changed permalink structures historically. Mitigation: prefer PatentCenter URLs (more stable than PatFT). If a future link rots, fix forward at that point.

- **(Low) Author confusion between body sections and frontmatter.** Easy to write `citation_string` only in the body, only in frontmatter, or differently in each. Mitigation: smoke check asserts byte-for-byte match between frontmatter `citation_string` and body `## Citation string`.

## Ordered execution structure

Ten phases, ordered. Phase boundaries are gates: do not start phase N+1 until phase N's checklist is complete.

### Phase 1 — USPTO verification gate (single pass, all five patents)

Pull verbatim from the USPTO permanent record for each patent. No authoring may begin until all five records are captured.

- [x] Pull USPTO record for US 6,285,999. Capture: title, kind code, full inventor list (USPTO order, exact spellings), assignee at issue, filing date (ISO), issue date (ISO), source URL.
- [x] Same for US 7,603,345.
- [x] Same for US 8,407,231.
- [x] Same for US 8,577,893. Resolve the inventor and filed-date conflict between the two consultant examples (Patterson + Haahr vs Patterson + Tong; 2009-12-04 vs 2004-03-15) by USPTO.
- [x] Same for US 10,235,423.
- [x] For each patent, read the claims section and identify the verbatim phrase(s) that anchor the mechanism summary. These phrases are the durable artifact; they live in the eventual mechanism summary, not in a private note.
- [x] Where USPTO contradicts the seed brief or either consultant's example metadata, record the contradiction in the eventual entry's `## Caveats` (or a small `## Source verification note` paragraph) AND append a line to this plan's addendum log naming the field and the resolution. Never silently overwrite.
- [x] Use Google Patents only as a secondary convenience view when USPTO navigation fails. `source_url` is always the USPTO permanent record.

### Phase 2 — Author the canonical citation-string format documentation

- [x] Decide which patents have USPTO-published kind codes (some seed examples show `B1`/`B2`; others don't). The decision is per-patent, made from the Phase 1 capture.
- [x] Document the canonical citation-string format under "Citation string format" at the top of `kit/patent-reference/INDEX.md` (file authored in Phase 6; the format text is finalized now and applied uniformly there).
- [x] Document the hook ID convention under "Hook ID convention" at the top of `kit/patent-reference/INDEX.md`.
- [x] Document the data-study citation format under "Citation string format" at the top of `kit/data-studies/INDEX.md`.

### Phase 3 — Author patent kit entries

Authoring order is at the implementer's discretion (seed order or PageRank-first; both are acceptable since the substantive constraint is "verify all five before authoring any" — already satisfied at Phase 1).

For each `kit/patent-reference/<citation-key>.md`:

- [x] Frontmatter exactly: `source_type: patent`, `citation_key`, `patent_number`, `title`, `inventors` (list), `assignee`, `filed`, `issued`, `citation_string`, `source_url`, `binds_to_subroutines` (list). No `mapping_status`.
- [x] Mechanism summary 150–300 words, opening with 1–2 verbatim phrases from claims as anchors, paraphrasing from there. No abstract or marketing voice.
- [x] Detection-pattern hooks in the inline format `[grounded|interpretive] hook_id=<id> → <subroutine path>: <one-sentence rationale>`.
- [x] `[grounded]` only when the mechanism summary establishes the claim mapping AND the hook's rationale references the same claim language. Otherwise `[interpretive]`. No separate defense block.
- [x] `## Caveats` non-empty, enumerating what the patent does NOT say plus any USPTO-vs-seed contradictions captured in Phase 1.
- [x] Body `## Citation string` byte-for-byte equal to frontmatter `citation_string`.
- [x] Body `## Source` references the same `source_url` as frontmatter.

Detector binding fan-out (from seed; bind exactly):

- `us-6285999.md` → `analysis/patent-branded-share`
- `us-7603345.md` → `analysis/patent-source-topicality`
- `us-8407231.md` → `analysis/patent-surge-detection`
- `us-8577893.md` → `analysis/patent-surge-detection`, `analysis/patent-context-fingerprint`
- `us-10235423.md` → `analysis/patent-source-topicality`

### Phase 4 — Author data-study entry

- [x] `kit/data-studies/ahrefs-anchor-study-2020-04-03.md` per the schema above.
- [x] Re-verify `sample_size: 384614` against the live source page on authoring day. Capture access date in `## Access record`.
- [x] Spearman correlation table copied verbatim. No reformatting, no rounding. Implementation note: the current source page exposes the Spearman values as individual text statements rather than one literal HTML table, so the kit table preserves the source labels and values without rounding and records that normalization in the entry access record.
- [x] `## Caveats` explicitly states correlations are not anchor-distribution prescriptions; the validator at [13] must reject any percentage target that cites this study as authority.

### Phase 5 — Author per-kit INDEX resolvers

- [x] `kit/patent-reference/INDEX.md` opens with "Citation string format" and "Hook ID convention" sections, then a "Patents" table with one row per patent (all required columns), then "Runtime lookup contract" section.
- [x] `kit/data-studies/INDEX.md` parallels with the data-study format section, the "Studies" table, and the same lookup-contract section.

### Phase 6 — Author root INDEX

- [x] `kit/INDEX.md` per the index-of-indexes shape above. Two rows (`patent-reference`, `data-studies`). No `citation_key` column or rows. Disclaimer note in the body.

### Phase 7 — Author smoke-check script

- [x] `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` (≤50 lines, Python, PyYAML).
- [x] Implements the eight assertions listed under Deliverables → Smoke-check script.
- [x] No imports beyond the standard library + PyYAML. No network calls. No subroutine dispatch.
- [x] Exits 0 on success, non-zero on any failure, with a one-line failure message naming the failing assertion and the offending file/row.

### Phase 8 — Run the smoke check

- [x] Execute `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`.
- [x] All assertions pass (exit code 0).
- [x] Re-run after any subsequent edit during the implementation pass.

### Phase 9 — Cross-checks (recorded, not blocking)

- [x] Buffalo-report citation-string anchor check is deferred to [12] (report render). Record the deferral in this plan's addendum log. Do not let this open verification block `I-ready` advancement to checking.
- [x] If the Buffalo report is later imported as a fixture for [05] or [13], re-run the byte-for-byte check at that time. Deferred to those issues; no local fixture exists in this worktree.

### Phase 10 — Pre-check sign-off

- [x] All Phases 1–8 checklist items pass.
- [x] No SEO-blog domains appear in any `kit/patent-reference/` or `kit/data-studies/` file.
- [x] No `mapping_status` field anywhere in the kit.
- [x] Root `kit/INDEX.md` contains zero `citation_key` rows.
- [x] Issue advances from `I-ready-` to `C-ready-` for the checking pass.

## Review Addendum

- Last review date: 2026-04-30 (re-check after Codex C-fix repair pass)
- Checked by agent: Codex
- Checker LLM: Codex session based on GPT-5
- Addendum authored by: Codex
- Issue state: D-merge-02-backlink-audit-patent-kit
- Summary: Re-check clean. All prior Claude and Codex findings are repaired, smoke check exits 0, and the issue is merge-ready.

### Fix Checklist

- [x] **(High) Remove three out-of-scope consumer scripts.** They violate the non-goal "Do not implement detectors, renderers, or validators that consume the kit. Those are owned by [08], [12], [13], [16]" and the constraint "no consumer code in this issue." All three contain hardcoded `D:\Code\Mike\Buffalo Exterminators\...` paths and are functionally owned by [06] / [11] / [16].
  - [x] Delete `.claude/skills/test-audit-backlink-portfolio/scripts/anchor_analysis.py` (functionally owned by [06] anchor classification).
  - [x] Delete `.claude/skills/test-audit-backlink-portfolio/scripts/disavow_build.py` (functionally owned by [11] disavow build).
  - [x] Delete `.claude/skills/test-audit-backlink-portfolio/scripts/toxicity_report.py` (functionally owned by [16] toxicity tiering).
  - [x] Verification: `ls .claude/skills/test-audit-backlink-portfolio/scripts/` shows only `.gitkeep` and `kit-smoke-check.py`.
  - [x] Verification: re-run `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` and confirm exit 0.

- [x] **(High) Revert four cross-issue planning-plan back-edits.** Implementation of [02] must not modify other issues' planning plans. The appended addendum-log lines reference an unannounced sub-issue [17] and belong inside [17]'s own consult-issue cycle, not [02]'s commit footprint.
  - [x] Revert the appended `2026-04-29: Cross-reference back-edit from new sub-issue [17] backlink-audit-script-shape...` line in `issues/backlink-audit-blueprint/P-draft-05-backlink-audit-data-pulls/planning/plan.md`.
  - [x] Revert the same line in `issues/backlink-audit-blueprint/P-draft-06-backlink-audit-classification/planning/plan.md`.
  - [x] Revert the same line in `issues/backlink-audit-blueprint/P-draft-11-backlink-audit-disavow-build/planning/plan.md`.
  - [x] Revert the same line in `issues/backlink-audit-blueprint/P-draft-16-backlink-audit-toxicity-tiering/planning/plan.md`.
  - [x] Verification: `git diff issues/backlink-audit-blueprint/P-draft-05-... P-draft-06-... P-draft-11-... P-draft-16-...` is empty after revert.

- [x] **(High) Move the new [17] sub-issue folder out of [02]'s commit footprint.** The folder `issues/backlink-audit-blueprint/P-draft-17-backlink-audit-script-shape/` was created mid-implementation. Sub-issues are spawned via consult-issue from the main checkout, not as a side-effect of executing a different issue.
  - [x] Either (a) delete the untracked folder from this worktree and re-introduce [17] via a fresh consult-issue invocation from main; or (b) move the folder into the main checkout's `issues/...` and let it live as an independent draft. Pick (a) unless the user wants to keep the drafted content; either way, [02]'s diff to main must not contain [17]'s folder.
  - [x] Verification: `git status --untracked-files=all -- issues/backlink-audit-blueprint/P-draft-17-...` shows nothing in this worktree.

- [x] **(Medium) Expand every patent `## Mechanism summary` to 150-300 words** while preserving the existing claim anchors, no-abstract / no-marketing posture, and `## Caveats` content. Verified word counts after repair: us-6285999 = 189, us-7603345 = 174, us-8407231 = 165, us-8577893 = 165, us-10235423 = 151.
  - [x] `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/us-6285999.md` is 150-300 words.
  - [x] `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/us-7603345.md` is 150-300 words.
  - [x] `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/us-8407231.md` is 150-300 words.
  - [x] `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/us-8577893.md` is 150-300 words.
  - [x] `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/us-10235423.md` is 150-300 words.
  - [x] Re-run `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` after edits.

- [x] **(Low) Refresh the implementer self-QA "Verified" claim once overreach is removed.** After the deletions and reverts above, the prior implementer line "No runtime references to `kit-smoke-check.py` were found outside the maintenance pointer in `kit/INDEX.md`" is again accurate. No code change needed; the addendum log entry below records the closure.

### Verified clean (in-scope content, beyond the mechanism-summary length miss)

- All 10 plan-listed files exist with correct frontmatter and body shape: `kit/INDEX.md`, `kit/patent-reference/INDEX.md`, `kit/patent-reference/us-{6285999,7603345,8407231,8577893,10235423}.md`, `kit/data-studies/INDEX.md`, `kit/data-studies/ahrefs-anchor-study-2020-04-03.md`, `scripts/kit-smoke-check.py`.
- US 8,577,893 conflict resolved correctly (Patterson + Haahr, filed 2004-03-15) with the consultant-example contradiction recorded in the entry's `## Caveats`.
- US 6,285,999 assignee is the verbatim USPTO grant value "The Board of Trustees of the Leland Stanford Junior University".
- Hook IDs follow `<patent-citation-key>-<hook-mnemonic-kebab>`; uniqueness asserted by smoke check.
- Citation strings byte-for-byte identical across frontmatter, body `## Citation string`, and INDEX rows. Smoke check enforces this.
- `[grounded]` labels appear only where the mechanism summary establishes the claim mapping AND the hook rationale references the same claim language: us-8407231 (link-appearance-rate-shift), us-8577893 (rare-word-context-fingerprint, context-count-distribution-shift). Other patents default to `[interpretive]` — discipline holds.
- Root `kit/INDEX.md` is index-of-indexes only; no `citation_key` column or rows. Smoke check enforces this.
- `kit-smoke-check.py` is 49 lines, imports only `re`, `sys`, `pathlib.Path`, and `yaml`, no network or consumer-module imports, exits 0 against the current kit.
- `SKILL.md` and `kit/quickref.md` are unchanged versus `HEAD`.
- The `## Caveats` disclosure on each patent file ("USPTO PatentCenter and the USPTO PDF direct link were treated as authoritative records; Google Patents text was used as an accessible mirror for claim text...") is honest source-discipline disclosure and matches the plan's "Use Google Patents only as a secondary convenience view when USPTO navigation fails" rule.

## Regression checklist

Run before sign-off:

- [x] `.claude/skills/test-audit-backlink-portfolio/SKILL.md` is unchanged (compare against `HEAD`).
- [x] `.claude/skills/test-audit-backlink-portfolio/kit/quickref.md` is unchanged.
- [x] No new files outside `.claude/skills/test-audit-backlink-portfolio/kit/` and `.claude/skills/test-audit-backlink-portfolio/scripts/`.
- [x] No subroutines, hooks, or orchestrator entries reference the smoke check as a runtime dependency. The script is invoked manually or via a maintenance task only.
- [x] No imports in `kit-smoke-check.py` reach into consumer subroutine modules.

## Rollout notes

- The kit is data; no orchestrator registration is required.
- The smoke check is opt-in tooling. Document its existence in `kit/INDEX.md` or `kit/patent-reference/INDEX.md` as a one-line pointer for future maintainers; do not register it with any runtime dispatch.
- Downstream issues ([08], [12], [13], [16]) become unblocked once this issue lands. They consume the per-kit INDEX files via the runtime lookup contract; no further coordination is required from this issue.

## Done means

A subroutine in [08] can read `kit/patent-reference/INDEX.md`, resolve a `citation_key`, open the patent file, and use the frontmatter `citation_string` verbatim in its emitted finding. The validator at [13] can iterate every analytical claim in a rendered report and confirm each maps to a per-kit INDEX entry. If a kit entry is missing or malformed, validation fails closed. The smoke check at `scripts/kit-smoke-check.py` exits 0.

## Addendum log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
- 2026-04-29: Implementation synthesis written. Plan migrated from the [01]-scaffold placeholder to an executable contract for [02]. Synthesized after one rebuttal round plus a user-requested rebuttal-of-rebuttal round. Real forks resolved: (1) USPTO contradiction capture lives in durable artifacts (kit `## Caveats` and this plan's addendum log), not private workflow notes; (2) the smoke-check script ships in Python under four constraints (static kit consistency, no consumer behavior, no network, optional tooling); (3) `[grounded]` enforcement is a cross-reference test between mechanism summary and hook rationale, not a separate defense block; (4) citation-string format is template-shaped with USPTO supplying per-patent values, including kind code presence. All other points converged across both rounds: per-kit INDEXes canonical, root INDEX is index-of-indexes only, hook ID convention `<patent-citation-key>-<hook-mnemonic-kebab>`, `source_url` = USPTO permanent record, no `mapping_status` field, Buffalo-report byte-for-byte check deferred to [12].
- 2026-04-29: User approved the synthesized implementation plan. Issue root advanced from `I-synth-` to `I-ready-` in both the worktree and main checkout via `git mv`. Execution is next: an executor runs `implement-issue` against this brief, working through Phases 1–10 in order. Phase 1 (USPTO verification gate) is the first action.
- 2026-04-29: QA pass recorded the implemented US 8,577,893 conflict resolution: the entry's `## Caveats` names inventors Anna Patterson and Paul Haahr and filed date 2004-03-15, rejecting the alternate consultant example naming Simon Tong and filed date 2009-12-04.
- 2026-04-29: Post-QA verification closed the two open QA items. USPTO Open Data Portal PTBLXML bulk files confirmed metadata for the 2009, 2013, and 2019 patent grants; the official USPTO PDF front page confirmed US 6,285,999 metadata and corrected that entry's assignee to "The Board of Trustees of the Leland Stanford Junior University". The Ahrefs entry now records that the source page exposes Spearman values as individual text statements rather than one literal HTML table; the kit table preserves source labels and values without rounding.
- 2026-04-29: Implementation verification and QA completed. Issue root advanced from `I-ready-` to `C-ready-` for the independent checking pass.
- 2026-04-30: Codex review using Codex session based on GPT-5 found that all five patent mechanism summaries are below the implementation plan's 150-300 word requirement. Review addendum refreshed by Codex and issue state moved to `C-fix-02-backlink-audit-patent-kit`.
- 2026-04-30: Claude (Opus 4.7) re-check pass added three additional findings the prior Codex check missed: (1) three out-of-scope consumer scripts shipped under `.claude/skills/test-audit-backlink-portfolio/scripts/` (`anchor_analysis.py`, `disavow_build.py`, `toxicity_report.py`) — all hardcode Buffalo Exterminators paths and functionally belong to [06] / [11] / [16]; (2) four sibling-issue planning plans modified mid-implementation with back-edits referencing an unannounced sub-issue [17] (P-draft-05, P-draft-06, P-draft-11, P-draft-16); (3) a brand-new sub-issue folder `issues/backlink-audit-blueprint/P-draft-17-backlink-audit-script-shape/` created mid-implementation. Review Addendum refreshed to consolidate prior mechanism-summary length miss with the three new overreach findings. Issue remains `C-fix-02-backlink-audit-patent-kit` in both the worktree and main checkout.
- 2026-04-30: Codex C-fix repair pass completed all Claude and Codex review checklist items. Removed the three out-of-scope scripts, removed the untracked [17] issue folder from this worktree, reverted the four sibling-plan [17] back-edit lines, expanded all five patent mechanism summaries to 150-300 words, and re-ran the smoke check. Issue advanced back to `C-ready-02-backlink-audit-patent-kit` for another checking pass.
- 2026-04-30: Claude (Opus 4.7) re-check pass confirmed every Fix Checklist item complete. Verified `scripts/` contains only `kit-smoke-check.py` plus `.gitkeep`; verified `git status` shows no modifications to P-draft-05 / P-draft-06 / P-draft-11 / P-draft-16 planning plans; verified the [17] folder is absent from the worktree; mechanism-summary word counts re-measured (189 / 174 / 165 / 165 / 151, all within 150-300); `[grounded]` cross-references on us-8407231 and us-8577893 verified to still hold against the expanded text; smoke check re-run and exits 0. Issue root advanced from `C-ready-` to `D-merge-` in both the worktree and main checkout via `git mv`.
- 2026-04-30: Codex review using Codex session based on GPT-5 re-checked the repaired implementation. Verified the smoke check passes, `kit-smoke-check.py` remains 49 lines, all five mechanism summaries are within 150-300 words, the scripts folder contains only `.gitkeep` and `kit-smoke-check.py`, sibling planning plans and existing skill files have no diff, the temporary [17] folder is absent, and the worktree/main issue roots are both `D-merge-02-backlink-audit-patent-kit`.
