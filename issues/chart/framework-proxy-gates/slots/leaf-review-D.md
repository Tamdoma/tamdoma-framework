# Leaf review D: framework-proxy-gates

Code read at main 5de547004a, 2026-11-17. (r) marks a reader's line I did not re-open. `S/` = `.claude/skills/`, `A/` = `S/dev-build-astro/`, `C/` = `S/design-create-compositions/`, `W/` = `S/write-satellite-content/`, `P/` = `S/arch-discover-providers/`, `T` = `.claude/hooks/tests/ia-spine.test.ts`.

## All leaves
- G1 Sources break the owner rule. One epic owns all 12 leaves, so every leaf carries every identity (shapes.md "state.yaml", "every leaf beneath that owner ... For an epic owner, that includes leaves of every child issue"). Six drafts carry `[]` and the rest carry only their own. Fix: all nine identities on all 12, or eight standalone issues with no epic. The epic form holds #643 open until wireframe-punished-evidence merges behind the serp-wireframing chain.
- G2 Replay tests run only at merge. `checks` is `framework:verify:cheap` (`issues/config.yaml:8-9`). `hooks:selftest`, `test:satellite-content`, the backlink fixtures and section-traceability sit in core and rest-b to rest-d (`package.json:181-185,225`). Leaves whose proof is a recording replay see a break only at merge: ia-thin-band, wireframe-punished-evidence, extraction-coverage-evidence.

## extraction-coverage-evidence
- X1 Wrong path. No content extraction file exists under `A/subroutines/finalize/`. The finalize caller is `A/subroutines/finalize/coverage.md:61`, which saves only "with zero findings". `A/subroutines/phases/content-extraction.md` has no line on unbound units (r).
- X2 Missed consumer. `C/scripts/check-candidate-bindings.js:94,629` runs the same `checkBinding` and exits 1 on any finding, so `unbound-unit` also blocks composition finalize. Criterion 2 names only the data-extraction model. The rule lists in `C/subroutines/finalize/composition-validator.md:362`, `C/kit/contracts.md:264` and `C/subroutines/build/page-composition.md:216,220` (r) are not owned.
- X3 Missed twin. `C/scripts/lib/action-check.js:41-48` imports `PROVIDER_MARKERS` and holds copies of the name regexes ("Keep in sync"). Not owned.

## section-field-authority
- F1 Missed consumer. `requiredSectionFieldErrors` also halts `SECTION_FIELD_EMPTY` in `A/scripts/extract-template-family.ts:596`, outside the gate.
- F2 The eyebrow code is named in `A/verification-gates.json:21`, `.claude/docs/validation.md:56` (r) and `S/write-content/kit/contracts.md:274`. The design excludes the last one, so it will cite a removed code.
- F3 Two files shared with architecture-source-checks, no order: `A/verification-gates.json` (`:21` here, `:40,49` there) and `A/kit/contracts.md` (`:357` here, `:108` there, r). Fix: architecture-source-checks blocked-by this leaf.

## architecture-source-checks
- H1 Wrong symbol. Check 13 at HEAD is "Component-map markdownFields render through md() / mdInline()" (`A/scripts/verify-astro-architecture.js:22,1148`, also `:96`). It reads a declared map field, not "raw markdown in source". Criterion 1's case does not describe it. Its readers are not owned: `A/subroutines/phases/post-build-gate.md:205,300`, `A/verification-gates.json:49` (r), and the `--self-test-markdown-fields` script (`package.json:105-108`, r).
- H2 Check 10's rule text is not owned: `A/kit/contracts.md:108`, `A/libraries/prohibitions.md:158`, `A/subroutines/phases/page-assembly.md:212,309,430`, `post-build-gate.md:168,261` (a PASS/FAIL line), `whole-skill-default.md:1272` (r). The design owns them or says the rule stays as guidance.
- H3 Criterion 2 joins two ratios. The 50% halt is extraction section coverage (`A/subroutines/phases/whole-skill-default.md:611,625`). Check 7's 80% is mockup component coverage (`:1333`). The halt needs its own criterion and decider.
- H4 blocked-by fidelity-state-specimens guards nothing. `A/SKILL.md` names no check number and no ambiguous-root rule (r). My final-check P3 was wrong. Replace it with F3's order.

## fidelity-state-specimens
- none. The open consumer question is answered: `.claude/workflow/scripts/run-internal-gate-function-proof.ts` and `A/test/internal-gate-function/fidelity-library-wrap-synth/fixture.json:6,10,25` (r).

## satellite-prose-pins
- N1 Criterion 1 names a merge-only command (`test:satellite-content`, `package.json:225`). Reword to the own-test form. Also: `W/test/chrome-label-context.test.ts:264-274` forbids "22" in two docs. It is a wording test on the cap satellite-spread-copy removes. Name which leaf deletes it.

## satellite-research-counts
- R1 Missed consumer. `.claude/workspaces/seo/satellite-network/lib/page-records.ts:4,41-44` throws on a smell hit in a title or slug, and `S/_shared/scripts/site-draws.ts:524-536` (r) records it as a collision. `P/subroutines/discovery/search-pools-citations.md:41,46` (r) instructs the ban. None owned.
- R2 Wrong fact. Something does stop a short group: `S/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:363,441-457` halts `PAGE_RECORD_GROUP_CAPACITY` (r, low). The design names it as the catcher.
- R3 The superseded record is operator words, not a pick: "the ban is a deliberate standing rule", 2026-09-28 (`issues/chart/pool-smell-freeze/forks/owner.md:17`, r). Copy it verbatim under binding decisions as superseded by W1.

## satellite-spread-copy
- C1 Criterion 3 cannot be met inside the owned files. The committed renderer still refuses both: `S/dev-render-satellite/renderers/1.17.3/render.js:15808-15810` (label over 22) and `:15657-15658` (over 3 lines). The leaf owns a renderer release, or the criterion stops at the check scripts and states the gap.
- C2 Missed consumers of the caps: `S/_shared/scripts/context-build.ts:404` tells the writer "Label limit", `S/dev-render-satellite/test/fixture-ctx.ts:27,751,760`, `W/subroutines/targeted/repair-display.md:25`, `W/kit/quickref.md:10`, `W/SKILL.md:97` (r). `A/scripts/social-card.ts:36` is a separate constant and no consumer (r).
- C3 `W/subroutines/phases/verify.md:84,88,91,94` holds the operator-answer text and the judge's verdict shape (`:64-76`, r). Not owned. `discard_state` is the recovery for an invalid state file (`:82`, r). The design says whether that operator choice stays.

## publisher-natural-names
- B1 Wrong path. The floor text is `P/subroutines/finalize/topic-facts.md:34` (r). `P/SKILL.md` has no floor line. It documents the `usable` flag (`:146`, r), which `P/scripts/topic-facts.ts:229` sets from the floor.
- B2 The name source already exists. `topic-facts.ts:469` (r) takes the citation publisher, then the capture's, then the hostname. Publisher is optional upstream (`P/schemas/citations.schema.json:75-78`, `P/scripts/build-pools.ts:634`, r). The fix likely needs those files and the discovery instruction. The schemas are not owned, and build-pools.ts belongs to satellite-research-counts.

## ia-thin-band
- T1 Criterion 1 names an impossible case. A thin read has under 3 competitors, so a thin pair shares at most 2 pages. "3 or more merge" cannot happen. Its proof also names a test.
- T2 Replay risk with no grant. `[ia-c1]` compares each pair decision with the recorded `page-plan.yaml` (`T:2595-2609`, r), and Buffalo has one thin read (`fixtures/ia-spine/ia/buffalo/run/log.md:28`, r). A changed reason or band fails at merge.
- T3 `T` is also edited by wireframe-punished-evidence (10 "punished" lines, r), with no order. Fix: that leaf is blocked-by this one. `S/arch-research-keywords/data/settings.yaml:30` says a thin read "cannot reach the merge band" and stays untouched, so the design states that line is still true.

## wireframe-punished-evidence
- P1 Missed consumers: `S/_shared/libraries/wireframe/wireframe.ts:52,70,150,181` (lock reason enum), `S/arch-create-wireframe/scripts/wireframe-scripts.ts:94-108`, `subroutines/finalize/section-traceability.md:47` (r).
- P2 Criterion 3 allows a broken replay. Stage 6 compares assembly output with the recording and requires the gate to pass (`T:3820,3843-3845`, r). That runs in `merge_checks`, so a break blocks the merge. The criterion needs an outcome.

## authoring-quotas
- A1 Criterion 1 cannot be met. No script counts words or items (r). The enforced bound is 200 characters (`.claude/schemas/skill.schema.yaml:22-23`, `.claude/hooks/validation/validate-yaml-frontmatter.ts:315-316`, r), so a 20-word description still fails. Reword to a text reading.
- A2 Owned list is short (r): "40-80" also in `.claude/schemas/skill.schema.yaml:25`, `agent.schema.yaml:21`, `.claude/agents/_template/agent.md:8`, `.claude/docs/creating-components.md:47,77,328`, `.claude/guides/creating-agents.md:32`, `S/meta-create-skill/kit/partitioned-skill-template.md:6`, `libraries/semantic-description-guide.md:169`, `subroutines/semantic/description-generation.md:53,61,65`. "3+" also in `S/meta-update-skill-subroutines/kit/quickref.md:15,70,100`, `kit/subroutine-spec-template.yaml:86`, `libraries/subroutine-spec-schema.md:249`.

## wording-match-removals
- M1 The 80+ gate is also stated in `S/_shared/libraries/digital-pr-angles/INDEX.md:31`, `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md:48` and `selected-angle.md:16` (r). Not owned. Also name the fixture that expects the proximity reject: `S/test-audit-backlink-portfolio/kit/fixtures/validation/source-citation-check/06-unsupported-target-range/expected.json:8,17` (r).
