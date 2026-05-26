# Seeded Framework Issue

## User Intent Snapshot

The AI writing pipeline fabricated a founder name ("Dr. Desiree Pardi") instead of using the real founder ("Dr. Hyun Joon Lee, MD") despite the correct data existing in the framework's own business-data-discovery surface. The hallucinated name propagated across 136 files — service JSON, hub JSON, component defaults, spec deliverables, and writing deliverables — before being caught by the operator. The framework needs a contract that prevents content-generation skills from fabricating proper nouns (real people, credentials, affiliations) when the business data source either contains the correct data or is silent.

## Observed Symptom

The `write-content` skill generated service page copy, hub page copy, about page copy, and component defaults that referenced "Dr. Desiree Pardi" — a person who does not exist — as the founder and medical director of the practice. The real founder, Dr. Hyun Joon Lee, MD, was correctly documented in two framework business-data-discovery surfaces:

- `.spec/shared/business/team/overview.md` (full name, credentials, education, affiliations)
- `.spec/shared/business/business/info.md` (name, title, board certifications, education)

The design pipeline had separately resolved the correct name weeks earlier (commit `93ecd014`, May 12: "SB Team revisions: hero text, Dr. Lee bio"). The writing pipeline produced content on May 21 with the fabricated name. The dev-build consumed it on May 22 in a 474-file commit and baked it into 40+ service JSON data files and the `FounderSpreadImage` component's hardcoded defaults. No verification phase caught the discrepancy across 136 total files.

## Expected Behavior

1. The `write-content` skill should have resolved the founder's name from `business_data_path` via the Business Data Discovery algorithm (Step 0.5 of the skill) before writing any content that references the founder by name.
2. When the business data contains a proper noun (person name, credential, affiliation), the skill must use the sourced value verbatim — never generate, paraphrase, or substitute a plausible alternative.
3. When the business data is silent on a proper noun the skill needs, the skill must emit a flagged placeholder (e.g., `[FOUNDER NAME]`) rather than fabricate a real-sounding name. The `write-content` checklist already states "No invented data for missing inputs" — this contract was violated.
4. The `test-verify` phase or a post-write validation hook should detect proper nouns in content deliverables that do not appear in the business-data-discovery surfaces and flag them as potential hallucinations.

## Violated Framework Intent

The `write-content` skill's own checklist at SKILL.md contains two relevant contracts:

- **"No invented data for missing inputs"** — the skill fabricated a full name with title and credentials rather than using the real data or flagging the gap.
- **Step 0.5: Business Data Discovery** — the skill is required to discover business data per `business-data-discovery.md` before writing. The discovery algorithm specifies `<business_data_path>/team/overview.md` as the structural path for team data. This file existed and contained the correct founder identity.

The `principles-write.md` writing principles emphasize "Write for the Reader" and "Every Word Earns Its Place" but contain no guidance about sourcing factual claims (proper nouns, credentials, affiliations) from the business data surface rather than generating them. The anti-hallucination intent exists in the skill checklist but has no enforcement mechanism in the validation layer.

## Why This Is Framework-Owned

1. **The business-data-discovery contract is a framework mechanism.** The framework defines the discovery algorithm, the structural path patterns, and the fallback chain. The writing skill's failure to consult this surface is a framework-level execution gap, not an app-specific bug.
2. **The "no invented data" checklist item is a framework-level skill contract.** It lives in the `write-content` SKILL.md and applies to all consumer projects. It has no enforcement hook — it is a soft contract that the LLM can and did ignore.
3. **The validation layer has no proper-noun consistency check.** The `test-verify` phase checks for placeholder text and content coverage but does not cross-reference proper nouns in content deliverables against the business-data-discovery surfaces. This is a missing verification contract.
4. **The cross-phase consistency gap is framework-owned.** The design phase had "Dr. Lee" and the writing phase had "Dr. Desiree Pardi." No framework mechanism detected or flagged this contradiction between pipeline layers.

## Broken Systemic Contract

The `write-content` skill's "no invented data for missing inputs" contract is unenforced. It is a checklist item in `SKILL.md` with no corresponding validation hook, no post-write verification gate, and no cross-reference against the business-data-discovery surfaces. The framework relies entirely on the LLM honoring a soft instruction, which it did not.

## Scope Of The Framework Problem

This affects any consumer project where the `write-content` skill generates content that references real people, real credentials, or real affiliations. The pattern is not specific to founder names — it applies to any proper noun the writing skill might fabricate: team member names, physician credentials, university affiliations, professional memberships, publication titles, media appearances. The business-data-discovery surfaces exist precisely to prevent this, but the write-verify loop has no enforcement that the discovered data was actually used.

## Recommended Direction

1. **Harden the "no invented data" contract into an enforceable gate.** The `test-content-quality` skill or a new post-write verification subroutine should cross-reference proper nouns (person names, institution names, credential acronyms) found in content deliverables against the business-data-discovery surfaces. Proper nouns present in content but absent from business data should be flagged as `HALT: PROPER_NOUN_NOT_IN_SOURCE`.
2. **Add a proper-noun sourcing requirement to `principles-write.md`.** A new principle along the lines of: "Source all proper nouns — names, credentials, affiliations, institutions — from the business data surface. Never generate a proper noun. When business data is silent, emit a bracketed placeholder and proceed."
3. **Add cross-phase proper-noun consistency to `test-verify`.** When both design deliverables and writing deliverables reference the same entity (founder, team member, business name), a verification subroutine should confirm they agree. This catches the specific failure mode where two pipeline layers resolve the same entity to different values.

## Acceptance Criteria

- [ ] `write-content` skill consults `business_data_path` team and business info surfaces before writing any content that references people by name
- [ ] Proper nouns in content deliverables that do not appear in business-data-discovery surfaces produce a HALT or flagged warning during `test-content-quality` or `test-verify`
- [ ] `principles-write.md` includes explicit guidance against fabricating proper nouns
- [ ] Cross-phase proper-noun consistency is verifiable between design and writing deliverables

## Constraints And Exclusions

- This issue does not cover remediation of the specific consumer-project files that contained the hallucinated name (already fixed in the consumer repo).
- This issue does not require changes to the design pipeline — the design pipeline correctly resolved the founder identity.
- This issue does not cover general hallucination prevention (a much broader problem). It is scoped to proper nouns that have a deterministic source of truth in the business-data-discovery surface.

## Sanitized Evidence Summary

During the write-content phase of a consumer website project, the writing skill generated 40+ service page content blocks that referenced the practice founder by a fabricated full name with fabricated credentials suffix. The real founder's identity was correctly documented in two business-data-discovery surfaces (`team/overview.md` and `business/info.md`) and had been correctly resolved by the design pipeline weeks earlier. The writing skill's Step 0.5 Business Data Discovery contract requires consulting these surfaces, and its checklist explicitly states "No invented data for missing inputs." Neither contract was honored. The fabricated name propagated through the dev-build into 136 files across the website source, spec deliverables, and writing deliverables before the operator detected the discrepancy.

## Framework Context Anchors

### Skills
- `.claude/skills/write-content/SKILL.md` — Step 0.5 Business Data Discovery, "No invented data" checklist
- `.claude/skills/test-content-quality/` — post-write content quality gate
- `.claude/skills/test-verify/` — phase output verification

### Documentation
- `.claude/docs/framework-overview.md` — three-zone architecture, `.spec/` as project truth
- `.claude/docs/validation.md` — validation layers, placeholder detection, post-skill verification

### Workflow
- `.claude/workflow/skill-shape-contract.md` — skill contract enforcement

### Principles
- `.claude/skills/_principles/principles-write.md` — writing domain principles (no proper-noun guidance)

### Root Artifacts
- `.claude/skills/_shared/business-data-discovery.md` — discovery algorithm, `team/overview.md` structural path

## Doc/Code Tensions

1. **`business-data-discovery.md` defines the discovery algorithm but the `write-content` SKILL.md Step 0.5 only says "discover relevant business data per business-data-discovery.md"** — it does not specify which categories are mandatory for which content types. A service page that references the founder by name should require successful team-category discovery, but nothing in either doc makes this binding.
2. **The `write-content` checklist says "No invented data for missing inputs" but the validation layer (`validation.md`) lists no corresponding enforcement hook.** The checklist is a soft contract; the validation layer checks for placeholder text, handoff shape, and deliverable existence but not for proper-noun provenance. The gap between the stated contract and the enforced contract is the root cause.
3. **`principles-write.md` is comprehensive on voice, structure, and anti-AI-smell but silent on factual sourcing.** The principle "Every Word Earns Its Place" could extend to factual accuracy but does not. There is no principle that says "source facts from the business data surface" or "never fabricate a proper noun."
