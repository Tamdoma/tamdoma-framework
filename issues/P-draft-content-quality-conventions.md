# Seeded Framework Issue

## User Intent Snapshot

While running the `content-quality-check` phase (`test-content-quality`) of a `local-business-website` blueprint, the gate produced a flood of false-positives against the project's own legitimate, source-backed content. The operator asked for a critical, honest diagnosis of whether these are genuine framework defects worth seeding (not just a local app quirk). They are framework-owned. This report captures the gate's **content-rule calibration** failure: its checks are calibrated against assumptions the rest of the framework does not actually follow when it produces evidence and content. The path-resolution crash that initially blocked the same run is a distinct cross-skill discipline defect and is seeded separately (`P-draft-skill-path-resolution`). The consumer-side workarounds applied to keep the run moving are explicitly out of scope.

## Observed Symptom

Once the gate could run, a single `content-quality-check` phase surfaced four distinct content-rule misbehaviors in `test-content-quality`, all rooted in the gate's rules/loaders diverging from the conventions the framework actually uses to author evidence and content:

1. **Proper-noun evidence loader cannot read the framework's own business-data formats.** `scripts/proper-noun-core.ts` builds its allowlist only from `- key: value` bullet fields and credential/honorific markdown headings. But Phase 0/1 business evidence stores the business name in **YAML frontmatter** and team/collaborator rosters in **markdown tables** — neither of which the loader parses. Result on one ~100-page run: ~450 `proper-noun-source` false-positives against the business's own name, its own staff, and its own documented external collaborators, all genuinely source-backed.

2. **Proper-noun candidate extractor captures punctuation as part of names.** The extraction regexes treat a trailing sentence period, a possessive `'s`, and cross-sentence spillover as part of the surface form (e.g. `Dr. Yao.`, `Dr. Ahmed's`, and a match spanning a sentence boundary such as `Japan. Dr. Osman Ahmed, MD`). These never resolve against any allowlist, so normal prose produces residual false-positives.

3. **Paragraph-structure rule flags designed data blocks despite its own documented exception.** The `structure/paragraph-validation` contract states (Step 4 / rhythm rules) that designed blocks such as tables already provide visual separation and are exempt from paragraph word-count limits. The live `paragraph-structure` check has no markdown-table detection, so it flagged comparison-table rows as `paragraph_too_long`. The exemption required manual per-block suppression markers.

4. **Render-ready taxonomy-particle rule flags conventional page titles (lower confidence).** `scripts/render-ready-core.ts` flags any H1 whose leading tokens equal the page's route-slug segment — which fires on standard titles such as "Privacy Policy" / "Terms of Service" / "Conditions We Treat" on their natural routes. This may be intended strictness rather than a defect; it is surfaced as a tension, not asserted as a bug.

The common thread: each check is calibrated against a narrower convention than the framework itself uses when producing evidence and content, so the gate fails the framework's own correct output.

## Expected Behavior

A deterministic content-quality gate should:

- Recognize proper nouns that are already source-backed in the framework's own evidence formats, rather than flagging the project's own business name and staff as unsourced.
- Treat sentence-final punctuation and possessives as outside the proper-noun surface form, and not let a match span a sentence boundary.
- Honor its own published designed-block exception for tables without manual suppression.
- Emit deterministic findings that distinguish real content defects from artifacts of the gate's own assumptions.

## Violated Framework Intent

- **Deterministic verification of the framework's own output.** Verification phases exist to check upstream deliverables against the framework's own conventions. A gate whose checks are calibrated against assumptions the producing skills do not follow inverts that intent: it fails the framework's own correct output.
- **Source-backed proper nouns.** The writing standard requires proper nouns to resolve to evidence. The evidence loader must therefore be able to read the evidence formats the framework itself produces (frontmatter, tables); otherwise the standard is unenforceable in practice and degrades to noise.
- **Published rule exceptions are binding.** The `structure/paragraph-validation` contract documents a designed-block exception. A live check that ignores its own documented exception breaks the contract its own spec asserts.

## Why This Is Framework-Owned

Every defect lives in framework-owned scripts and rule contracts (`test-content-quality` scripts and the `structure/paragraph-validation` / render-ready contracts). The framework can fix all of them without any knowledge of consumer-app internals: teach the evidence loader the framework's own authored formats, tighten the extractor, honor the designed-block exception, and decide the conventional-title policy. No consumer-app contract is involved in the defect itself.

## Broken Systemic Contract

A deterministic verification gate must validate the framework's own deliverables and evidence **using the same conventions the framework uses to produce them** — the canonical business-evidence formats (frontmatter, table rosters), real prose punctuation, and the gate's own published block-handling exceptions — and that alignment must be guarded by an end-to-end exercise against real blueprint evidence and content. `test-content-quality` encodes a narrower, divergent set of assumptions and has no integration coverage binding its rules to real framework-authored evidence, so it false-positives against the framework's own correct output.

## Scope Of The Framework Problem

In scope (framework-owned):
- Proper-noun evidence loader format coverage (`scripts/proper-noun-core.ts`): YAML frontmatter and markdown-table evidence.
- Proper-noun candidate extraction robustness (trailing punctuation, possessives, sentence-boundary spillover).
- Paragraph-structure designed-block (table) detection vs the documented `structure/paragraph-validation` exception.
- Render-ready taxonomy-particle strictness on conventional titles (decision: confirm intended-vs-defect, record either way).
- Gate-level integration coverage: a fixture that exercises the rules against real framework-authored business evidence and content end-to-end.

Out of scope:
- The leading-slash path-resolution crash and the cross-skill resolver-discipline question — seeded separately as `P-draft-skill-path-resolution`.
- Any consumer-project remediation applied to keep the run moving.

## Recommended Direction

- Extend the proper-noun evidence loader to read the framework's canonical business-evidence shapes (frontmatter fields and table rosters) so source-backed nouns resolve without a parallel hand-authored evidence file.
- Trim trailing sentence punctuation and possessives from extracted surface forms and prevent matches from spanning sentence boundaries.
- Give the paragraph-structure rule real designed-block (table) detection so its documented exception is enforced automatically.
- Decide whether the taxonomy-particle rule should exempt conventional/legal page titles; record the decision in the rule contract either way.
- Add an integration fixture that drives the gate against real framework-authored business evidence (frontmatter + tables) and content, so convention-calibration regressions are caught before a real phase run.

## Acceptance Criteria

- Proper nouns that are source-backed in the framework's native evidence formats (frontmatter + tables) resolve without a parallel evidence artifact.
- Sentence-final punctuation, possessives, and cross-sentence spillover no longer produce proper-noun findings.
- Markdown tables are not reported as `paragraph_too_long` without manual suppression.
- A documented decision exists for the taxonomy-particle rule on conventional titles.
- An end-to-end fixture exercises the rules against real framework-authored evidence and content and would have caught the original false-positive flood.

## Constraints And Exclusions

- Do not encode consumer-project specifics (business names, page slugs, app file paths) into the fix or its fixtures; use synthetic canonical artifacts.
- Do not treat the consumer-side workarounds (a hand-authored parallel proper-noun evidence file, manual suppression markers on tables, copy edits) as part of the framework fix; they are local mitigations only.
- Do not fold in the path-resolution crash; it is a separate seeded report.
- Preserve the gate's deterministic, never-rewrites-content behavior; these are detection corrections, not authoring changes.

## Sanitized Evidence Summary

During a `content-quality-check` phase, a single ~100-page run produced ~450 `proper-noun-source` findings against the project's own source-backed business name, staff, and documented collaborators — caused by an evidence loader that cannot read the framework's frontmatter/table evidence formats — plus extractor artifacts on sentence-final punctuation and possessives, and `paragraph_too_long` findings on comparison tables that the rule's own documented exception should have skipped. The volume collapsed once the conventions were honored manually, confirming the findings were artifacts of gate/convention divergence rather than real content defects.

## Framework Context Anchors

### Skills
- `.claude/skills/test-content-quality/SKILL.md`
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`

### Documentation
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`

### Workflow
- None consulted for this issue (the path-resolution / handoff-normalization workflow surfaces belong to the separate `P-draft-skill-path-resolution` seed).

### Principles
- `.claude/skills/_principles/principles-write.md` (source-backed proper nouns; referenced via reference-index)

### Root Artifacts
- `.claude/workspaces/website/blueprints/local-business-website.md` (Verification Strategy + `content-quality-check` checkpoint phase)

## Doc/Code Tensions

- **Paragraph-structure designed-block exception.** `structure/paragraph-validation` documents that designed blocks (tables) are exempt from paragraph word-count limits, but the live `paragraph-structure` check has no table detection and flags table rows as `paragraph_too_long`. The doc claims a contract the code does not honor.
- **Source-backed proper-noun intent vs loader capability.** `principles-write.md` requires proper nouns to be source-backed, but the evidence loader cannot read the framework's own frontmatter/table evidence formats, so genuinely source-backed nouns fail the check — the principle is not enforceable against the framework's own authored evidence.
