# Slot C: K2 scope, blind round

Read 2026-10-05 at main `852bf22ef`. Paths are under `.claude/` unless they start with another folder. Sizes are JavaScript string length of markdown.

Research note for all items: `workflow/orchestrator.md:71` forbids WebFetch for framework work. Sources marked "training" are from memory and were not re-read today.

## 1. Blueprints and workflow docs

Facts:
- B1 Blueprints: 13 files, 434,783 characters. The website workspace holds 265,792. The four largest are 82,000 to 89,000 each.
- B2 Workflow docs: 37 files, 279,299 characters. Largest: `workflow/orchestrator/handoff-schema.md` 39,211.
- B3 Reader: the main session. `inject-context.ts` uses the blueprint only to resolve a route (`skills/_shared/scripts/inject-context.ts:9`). No fork receives blueprint or workflow text.
- B4 Pins: 9 test files read blueprints and 7 read workflow docs (`hooks/tests/`). Blueprint frontmatter and tables are parsed by code (map E6).
- B5 #122 overlap has mostly landed. Since `debdc6494`, main changed 9 blueprints and 8 workflow docs. None of the 11 open branches differs from main on these files today.

Options:
- O1a Out. Skills, `_shared` and `_principles` only.
- O1b In, as their own leaves after all skills.
- O1c Out for rewording, in as the reference for contradiction fixes.

Recommended: O1c. The operator's words are "the skills and libraries and everything that is being injected". Blueprints and workflow docs are not injected (B3). They have no scripted judge and the most pins. They are still needed as the reference side: the blueprint names the IA companion `[project]-navigation.md` (`workspaces/website/blueprints/local-business-website.md:653`) and the skill kits say `navigation.md` (`skills/arch-create-ia/kit/process-local.md:131`). A skill contradiction fix that ignores the blueprint can fix the wrong side.

Research:
- better-than-training, Anthropic Opus 5.5 and Sonnet 5.5 prompting pages, read by C 2026-10-05 (map E3): existing prompts "should perform well without changes".
- practitioner, Shihipar, "The new rules of context engineering", 2026-07-24 (from `forks/conservation-proof.md`): contradictory instructions were a root problem. Supports O1c over O1a.

Pitfalls:
- P1 A main-session doc is compacted to its first 5,000 tokens (map E11). A rewrite could move a rule out of that window. Removed by O1c: no rewording.
- P2 Out of scope means blueprint contradictions stay. Removed by logging each one found during a skill leaf into the K4 list.

## 2. Authoring surface

Facts:
- A1 Sizes: `skills/meta-create-skill` 84,996. `skills/meta-update-skill-subroutines` 75,058. `skills/_template` 25,152. `skills/_principles/principles-meta.md` 3,719. `workflow/skill-shape-contract.md` 23,221.
- A2 The map list misses two authoring skills: `skills/meta-create-blueprint` 46,842 and `skills/meta-create-extension` 20,333.
- A3 `workflow/skill-shape-contract.md` changed on main since `debdc6494`. `scan-skill-shape.ts` enforces it (map E6).
- A4 These files hold two kinds of text. One is their own instructions. The other is the style they tell a model to write into new skills.

Options:
- O2a In, rewritten like any other skill.
- O2b In, split in two. Their own instructions get the 1a rewrite. The prescribed style is changed by a separate leaf that applies the K5 rule set.
- O2c Out.

Recommended: O2b. Changing the prescribed style changes what the authoring skill produces. That is a process change, and the 4a audit would mark each such hunk "meaning changed". It needs its own leaf and its own acceptance. O2c makes every new skill regress to the old style.

Research:
- better-than-training, SkillsBench, arXiv 2602.12670 (from `forks/conservation-proof.md`): self-generated skills scored below no skills (-8.1 pp). Model-written skill text needs checks. Supports a separate, checked leaf.
- better-than-training, Anthropic skills best-practices page (same source): "Concise is key".

Pitfalls:
- P3 The template is updated before a pattern is proven. Removed by K6 timing: after the pilot is accepted.
- P4 `skill-shape-contract.md` rules reworded while the scanner keeps the old ones. Removed by treating the contract as protected text (K3) and changing it only with the scanner.

## 3. Client-facing text inside skills

Facts:
- T1 `AskUserQuestion` appears on 18 lines in 15 skill files.
- T2 43 kit files have "template" in the name, 200,927 characters.
- T3 The probe left all five IA architecture templates unchanged (`slots/probe-repair-C.md`, per-file table).
- T4 Templates are also parsed downstream. The IA tree sits under a template heading (`skills/arch-create-ia/kit/architecture-template-service-area-business.md:34-36`).

Options:
- O3a Keep byte-stable: question wording, deliverable templates, report templates, fenced output examples.
- O3b Rewrite them.
- O3c Keep literal strings, rewrite model instructions that sit inside template files.

Recommended: O3a. This text is output, not instruction. The reason for the rewrite (model behaviour) does not apply to it. The 4a audit judges propositions, and it cannot judge whether a client question reads as well as before. Contradictions inside templates still get fixed, through K4 as their own commits. Example: the three pageType forms (`slots/ia-check-C.md` I1).

Research: none found that supports rewording client-facing output for a model change. Unverified.

Pitfalls:
- P5 The boundary is unclear inside one file. Removed by a mechanical rule: files with "template" in the name, fenced blocks marked as output, and quoted question text are frozen. Everything else is rewritable.
- P6 Frozen text lowers the reported percentage. Removed by reporting the cut on rewritable text as well as on the whole skill. 2a already makes the percentage a report, not a gate.
- P7 O3c lets a rewriter decide what is "instruction" inside a template. That is the judgement that lost 30 facts in the prototype.

## 4. Stale domain facts

Facts:
- S1 `skills/arch-create-ia/libraries/ecommerce-ia-guide.md:227` advises `rel="next"` and `rel="prev"`.
- S2 `skills/arch-create-ia/libraries/product-page-guide.md:21` gives "duplicate content penalty" as a reason.
- S3 `skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190` checks that both `rel=next/prev` tags are present. A stale fact here drives an audit finding sent to a client.

Options:
- O4a Wording only. Stale facts stay and are not recorded.
- O4b The rewriter corrects them in the rewrite commit.
- O4c The rewriter and the auditor record each suspected stale fact in a per-skill list. Each one is decided and fixed in its own commit, with a dated source, by the K4 authority.

Recommended: O4c. Under 1a every proposition stays, so O4b fails the 4a audit by definition. Correcting S3 changes what the audit reports, which breaks "without actually changing the skill process" (INTAKE.md). O4a throws away findings the rewrite produces for free.

Research:
- training, Google Search Central statement, 2019-03-21: Google no longer uses `rel=next/prev` as an indexing signal. Other engines were reported to still read it as a hint. Not re-read.
- training, Google Search Central blog, "Demystifying the duplicate content penalty", 2008-09-12: ordinary duplicate content is filtered, not penalised. Not re-read.
- better-than-training, SkillsBench (as above): unchecked model-written skill text can hurt. A model's memory is not enough to call a fact stale.

Pitfalls:
- P8 A fact is "corrected" from model memory and the correction is wrong. Removed by requiring a dated source per fix and operator approval.
- P9 The stale list grows without an owner. Removed by giving it the same owner and commit rule as contradictions (K4).

## 5. Scope items the map missed

- M1 Skill `description:` values. 25,707 characters across the SKILL.md files. The host loads them into every session and uses them to pick a skill. Section 3 freezes frontmatter keys, not these values. Recommended: out. A reworded description changes skill selection, and no test covers selection.
- M2 Model-facing text in code. `inject-context.ts` emits its own headings. Each SKILL.md on main now has up to nine `--page` inject lines (`skills/arch-create-ia/SKILL.md`). Four hook files emit text to the model. The operator's "everything that is being injected" covers this. Recommended: out, named as a gap. It is code with tests, not markdown.
- M3 Other model-read markdown with no decision yet: `agents/` (2 files, 1,570), `extensions/` (6 files, 14,411), `CLAUDE.md` (984), strategy reference packs under `workspaces/strategy/reference-packs/` (19 files), `integrations/` (15 files, 76,125). Whether extension text reaches a fork is unverified. Recommended: decide each in this fork. `docs/` (28 files, 290,968) is for people and stays out.
- M4 The two extra authoring skills in A2.
- M5 The baseline moved. Main went from `debdc6494` to `852bf22ef`, and 126 skill markdown files changed (paged injection and route work landed). The map's sizes, route counts and line references are stale. Recommended: re-measure the denominator at the first leaf, from git blobs.
- M6 The SKILL.md subroutine catalog table repeats each subroutine's purpose line (`skills/arch-create-ia/SKILL.md:206-212`). Rewording a subroutine purpose leaves the table out of step. Whether a test checks this is unverified. Recommended: the leaf brief names the table as derived text and regenerates it.

## 6. Result

Recommended scope: skills, `_shared` and `_principles` are rewritten. Blueprints and workflow docs are reference only (O1c). The authoring surface is in, with its prescribed style changed in a separate leaf (O2b). Client-facing text and templates stay byte-stable (O3a). Stale facts are listed and fixed in separate sourced commits (O4c). Descriptions and code-emitted text are out (M1, M2). The operator still has to decide M3.
