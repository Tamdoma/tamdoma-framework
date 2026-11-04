# Plan: writer-part-lists

Slot A plan.synthesis. Sources: `brief.md`, `design.md` in this folder; live surfaces in the worktree.

## Decisions

- D1 Templates: all 15 `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` lose the `required_sections`, `optional_sections` and `body_link_host` input lines and the "Cover these parts" lists. Each kind's real duties are restated as duties without part names (design Q1·1a, lock list in brief criterion 1). `direction.section_intents` stays the only outline; the reader-facing headings rule, `dilutor_link_count`, sentinel rule and disclaimer pointer stay.
- D2 Part-label mirror: delete `scripts/page-kind-parts.ts`; in `scripts/assemble-page.ts` delete the `partLabelsFor` import, the `normalizeLabel` helper and the heading loop that emits `part_label_heading`; in `scripts/verify-network.ts` drop the `part_label_heading: 'paragraphs'` `ITEM_KIND` entry; in `subroutines/targeted/repair-paragraphs.md` drop the `part_label_heading` repair line.
- D3 Schema mirror: in `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` `$defs.page_kind_anatomy`, drop `required_sections`, `optional_sections`, `body_link_host` from `required` and `properties`; keep `dilutor_placeholder_count_range`, `target_word_count_band` and the 15-kind `page_kinds.required` list (`test-satellite-network-blueprint.ts` reads only that list). Example fixture fields drop in the test commit.
- D4 Review lane: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` Input "Page job" drops the restore sentence; the line now points at the template's duties and the brief's `direction.section_intents`.
- D5 Client-link rule (design Q2·2a): `kit/quickref.md` `## Writing brief` gains one bullet: the client link never sits in a paragraph where the publisher describes itself or its method, and copy never presents the client as the one provider the site reads or recommends. No new check. `write-satellite-batch/SKILL.md` page-unit step: "at the injected subroutine's host spot" becomes "where the writing brief's client-link rule allows"; the never-host refusal sentence stays; the stale `(subroutines/phases/per-site.md step 3)` pointer is dropped (no per-site.md exists).
- D6 Required facts (design Q3·3a): `subroutines/phases/prep.md` Editorial direction states `required_facts` are facts the site must carry, placed where relevant, never stock wording and never an instruction to repeat a disclosure on every page; an operator-required scope fact stays a required fact.
- D7 Tests: `direction-instructions.test.ts` drops the part-label/required_sections assertions, keeps coverage/order/direction checks, and gains the mandate-absence and named-code scans. `assemble-page.test.ts` replaces the part-label refusal describe with one clean-assembly case. `content-weaver-contract.test.ts` drops anatomy reads of the removed fields. `client-voice-spine.test.ts` `(e-untouched)` and `expectSatelliteVerifies` assert real assembly's outcome without `part_label_heading`. Fixture `page-kind-anatomies.example.json` drops the three fields; fixture READMEs/meta.json consumers text updated.
- D8 No credentials, no paid work: `env_names: []`, `Missing:` empty on `akrogon status`; design Q5·5a new writes only, deterministic proofs. Open limitation preserved: heading floor unchanged; #530's uncovered part stays open on GitHub.

## Read-first

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` (all 15)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`, `scripts/page-kind-parts.ts`, `scripts/verify-network.ts` (ITEM_KIND ~L140)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`
- `.claude/skills/write-satellite-content/kit/quickref.md` (`## Writing brief`)
- `.claude/skills/write-satellite-batch/SKILL.md` (page-unit step, ~L74)
- `.claude/skills/write-satellite-content/subroutines/phases/prep.md` (Editorial direction)
- `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` + `test/fixtures/page-kind-anatomies.example.json`
- `.claude/skills/write-satellite-content/test/{direction-instructions,assemble-page,content-weaver-contract}.test.ts`
- `.claude/hooks/tests/client-voice-spine.test.ts` ((e-untouched), expectSatelliteVerifies) + `fixtures/client-voice-spine/{satellite-write,review/satellite}` README/meta.json consumers lines
- Grounding: `docs/reference-index.md`; `learnings/LESSONS.md` (no lesson binds this leaf; the 2026-11-01 plant-visibility note confirms deterministic proofs)

## Needed interfaces

- `findBodyH1s`, `findBodyHeadings` from `shared/satellite-markdown/body-h1` — `findBodyH1s` stays in assemble-page; `findBodyHeadings` stays for the heading-lines downcase set.
- `injectClientLink`, `BODY_LINK_SENTINEL`, `assertClaimBindings` unchanged — the sentinel contract (count 0 or 1, injection anywhere) is untouched.
- `buildDryRunReport` `noHostKinds`/`BODY_LINK_HOST_INFEASIBLE`: caller-supplied input, no non-test caller; unchanged.
- Ajv schema pair (schema + example fixture) validated by `content-weaver-contract.test.ts`.

## Waves

All units have disjoint owned paths, no shared test resource, no ordering need — one wave of 3.

### Wave 1

- U1 Templates. Owns: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` (15 files). Work per D1.
- U2 Code + schema mirror. Owns: `scripts/page-kind-parts.ts` (delete), `scripts/assemble-page.ts`, `scripts/verify-network.ts`, `subroutines/targeted/repair-paragraphs.md`, `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json`. Work per D2, D3.
- U3 Instructions. Owns: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`, `.claude/skills/write-satellite-content/kit/quickref.md`, `.claude/skills/write-satellite-batch/SKILL.md`, `.claude/skills/write-satellite-content/subroutines/phases/prep.md`. Work per D4, D5, D6.

Docs: no human doc affected. Agent docs changed: the 15 templates, repair-paragraphs.md, satellite.md lane, quickref.md, SKILL.md (batch), prep.md — one line each as above.

## Done-criteria → observation

- C1 (no template names part lists/host; duties remain). Boundary: the committed template files. Before: all 15 carry `required_sections`/`optional_sections`/`body_link_host` lines and "Cover these parts" lists. After: none do; duty tokens remain. Failure caught: a template still mandates stock parts, or an edit silently drops a duty. Proof: `bun test --isolate .claude/skills/write-satellite-content/test/direction-instructions.test.ts` (existence at AKROGON_BASE; planned test edits assert absence patterns `/required_sections|optional_sections|body_link_host|Cover these parts/` plus kept-duty tokens per kind). Size: seconds. Rerun: any `page-kind-*.md` change. Decision-condition cases: (a) mandate absence — red already at planning since current files violate it; (b) kept duties — deletion of `direction.section_intents` (splice test) and `Sentinel count` (sentinel regex) shown red below and discarded.
- C2 (`page-kind-parts.ts`/`part_label_heading` gone; "## Who writes it" assembles). Boundary: `assemble-page.ts` real assembly on a home brief+body. Before: `part_label_heading` refusal on label-colliding headings. After: clean `ASSEMBLY_OK`. Failure caught: reintroduced mirror or refusal. Proof A: `bun test --isolate .claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'who writes it'` — new case, red at planning (the live check still refuses). Proof B (repo naming): `sh -c 'if git grep -n "PART_LABELS\|part_label_heading" -- . ":(exclude)**/*.test.ts"; then exit 1; fi'` — red at planning (live code/fixture docs name them). Proof C: bounded literal scan inside `direction-instructions.test.ts` over the three write skills' product files plus fixture docs and the anatomy schema. Size: seconds. Rerun: `assemble-page.ts`, `verify-network.ts`, fixture doc changes. Condition cases: violation = the current code (check still lives), shown red by Proof A; scan violation = current literals, shown red by Proof C run below.
- C3 (lane no longer restores parts). Boundary: `satellite.md` Input block read by the reviewer lane. Before: "restore it as its own section". After: points at template duties and `direction.section_intents`. Failure caught: review lane re-adds mandated sections. Proof: token assertions in `direction-instructions.test.ts` (`/required_sections/` absent, `section_intents` present) — red at planning. Size: seconds. Rerun: satellite.md edits.
- C4 (quickref rule + batch sentinel placement). Boundary: quickref `## Writing brief` bullet and SKILL.md page-unit step text. Before: per-template host spots + stale per-site.md pointer. After: one placement rule + "client-link rule allows", never-host refusal kept. Failure caught: fixed host mandate returns or dead pointer stays. Proof: assertions in `direction-instructions.test.ts` — quickref section contains the rule; SKILL.md lacks `/host spot|per-site\.md/`, keeps `/never host(s)? a body link/i`, gains `/client-link rule/`. Red at planning. Size: seconds. Rerun: quickref/SKILL.md edits.
- C5 (prep required_facts rule). Boundary: prep.md Editorial direction paragraph. Before: bare "the `required_facts` the site must carry". After: adds facts-not-stock-wording rule + operator-required scope fact stays. Failure caught: prep instructs verbatim disclosure repetition. Proof: assertion in `direction-instructions.test.ts` — prep contains `/never stock wording/i` and `/never an instruction to repeat/i`. Red at planning. Size: seconds. Rerun: prep.md edits.
- C6 (spine recording still assembles+verifies; captured bytes untouched). Boundary: recorded writer/reviewer bytes replayed through real `assemble-page.ts`/`finalize-network.ts`/`verify-network.ts`. Model-facing inputs: `fixtures/client-voice-spine/satellite-write/recording/` (session transcripts, bodies, evidence, briefs) and `fixtures/client-voice-spine/review/satellite/` recorded trees; recording: those committed fixture trees; real consumer replaying them: `client-voice-spine.test.ts` stages 4–5. Before: `(e-untouched)` and the untouched satellite lane assert exit-1 `part_label_heading`. After: assert exit-0 `ASSEMBLY_OK` (and lane verify) — the outcome real assembly gives once the mirror is gone. Failure caught: captured bytes drift or a new mask check appears. Proof: `bun test --isolate --timeout=240000 .claude/hooks/tests/client-voice-spine.test.ts -t 'untouched|stage 5'`. Red at planning. Size: minutes. Rerun: assemble/finalize/verify scripts, fixture trees, the test's expectations. Byte-integrity: `git diff` on fixture trees shows only README/meta.json consumers lines changed; `client-voice-spine-adaptations.test.ts` still replays declared transforms. Condition trace: no decision edits recorded bytes or adds a replacement heading check — the `expectOk` assembly assertions fail any new refusal, so a violating decision is caught by the test itself (shown red at planning).

No `merge_checks` additions; `checks` cheap (`akrogon guard own-modules` + `framework:verify:cheap`) stays as configured. Not a slow-run leaf; no restart boundaries needed.

## Planned test edits (committed before product code)

1. `direction-instructions.test.ts` — drop `PART_LABELS` import; `KIND_FILES` from `CANONICAL_PAGE_KINDS`; `REQUIRED_TOKENS` = `dilutor_link_count`, `[[BODY_LINK_HOST]]`, `direction.`, `disclaimer-instruction.md`; add `MANDATE_PATTERNS` absence asserts; sentinel-count regex; per-kind duty patterns (ranked-list heading/methodology for topn_list+comparison; `claim_bindings`+`google_business_profile` for review kinds; `children` for hub+cluster; `contact_form_fact`; `noindex`; never-host patterns for the five null-host kinds); delete part-label-agreement test; add named-code scan test; add lane/quickref/SKILL.md/prep assertions (C3–C5).
2. `assemble-page.test.ts` — replace the `part-label heading findings refuse` describe with one test: home brief + `## Who writes it` body assembles `ASSEMBLY_OK`.
3. `content-weaver-contract.test.ts` — drop `body_link_host` assert in lockstep test; drop anatomy-read gate in subroutine test (assert `[[BODY_LINK_HOST]]` token everywhere); delete the form/receipt anatomy test (asserted only removed fields); `fixtureBodyForKind`/`validateGeneratedBodyForKind` rewritten to fixed sections, strict word band, never-host sentinel via subroutine text.
4. `client-voice-spine.test.ts` — `(e-untouched)` asserts `ASSEMBLY_OK` per slug; `expectSatelliteVerifies` untouched label runs assemble+finalize+verify like compat; comments/label updated.
5. `test/fixtures/page-kind-anatomies.example.json` — drop the three fields per kind.
6. `fixtures/client-voice-spine/{satellite-write/README.md,satellite-write/recording/meta.json,review/satellite/README.md,review/satellite/meta.json}` — consumers text updated to the new outcome.

## Red at planning

Each run via `akrogon run-check`; logs under `implementation/`.

- C1/C3–C5 `check plan-red-c1-direction-instructions: 1` (`check-plan-red-c1-direction-instructions-1793663358747-67509.log`): 20 fail — all 15 templates still carry mandate patterns; lane still names `required_sections`; quickref lacks the rule; SKILL.md still says `host spot`/`per-site.md`; prep lacks the stock-wording lines. (Two earlier invocations of this check were setup noise: missing `./` path prefix, missing `bun install`.)
- C2 `check plan-red-c2-assemble-page: 1` (`check-plan-red-c2-assemble-page-1793663365232-72806.log`): `ASSEMBLY_FINDING paragraphs frozen-pipes paragraph-0 part_label_heading: Who writes it at body line 3` — the live check still refuses. (Earlier `-t 'who writes it'` matched 0 tests; `-t` is case-sensitive.)
- C2 `check plan-red-c2-naming: 1` (`check-plan-red-c2-naming-1793663367558-78095.log`): `git grep` shows `PART_LABELS`/`part_label_heading` in `assemble-page.ts:404`, `page-kind-parts.ts:12,76`, `verify-network.ts:140`, `repair-paragraphs.md:29`.
- C2 `check plan-red-c3-readme-scan: 1` (`check-plan-red-c3-readme-scan-1793663397348-90448.log`): bounded scan catches `assemble-page.ts` first.
- C2/C3 `check plan-red-c2-schema-anatomy: 1` (`check-plan-red-c2-schema-anatomy-1793663376404-86926.log`): fixture validates false — live schema still `required`s `required_sections`/`optional_sections`/`body_link_host`; the 5 rewritten-helper tests pass green now.
- C6 `check plan-red-c6-spine: 1` (`check-plan-red-c6-spine-1793663379662-87862.log`): untouched about body still refused `part_label_heading: What it covers` (+3 more) at stages 4 and 5.

Violation demos (edits made, shown red, discarded):

- `check plan-violation-direction-splice: 1` (`check-plan-violation-direction-splice-1793663382305-88286.log`): deleting `direction.section_intents` from page-kind-home.md fails the splice test.
- `check plan-violation-dilutor-token: 1` (`check-plan-violation-dilutor-token-1793663392236-89121.log`): deleting the `dilutor_link_count` token fails `missing coverage token dilutor_link_count`. Same first-failure mechanism covers the sentinel-count assert; the standalone sentinel-line demo (`check plan-violation-sentinel-line: 1`, log `...-88415`) is masked by the earlier mandate-pattern assertion — the case order is fixed, so any post-state deletion reaches the sentinel assert once mandate patterns are absent.
- C6 byte-integrity: no demo — no decision edits recorded bytes; `client-voice-spine-adaptations.test.ts` replay plus `git diff` on fixture trees prove it. The condition "any new refusal" is traced: `expectOk` on every untouched slug fails on any finding, shown red above.

## Note for review

Design-vs-brief: none found. Brief criterion 4's "no longer points at a per-site phase file" matches design's drop of the dead `per-site.md` pointer.
