# Plan: authoring-quotas

Brief: remove sourceless count quotas from skill/agent authoring text (7+/3+ check items, `INSUFFICIENT_VERIFICATION`, 40-80 description words) and write the named-source rule where checks are authored. The 200-character schema bound stays (literal contract).

Decisions are D1..Dn below. Where brief and design disagree, design wins (none found — brief and design agree; design's "the leaf covers every path the issue names" resolves its own open question, verified below).

## Read-first paths

- `issues/open/skill-authoring/authoring-quotas/brief.md`, `design.md` — leaf contract.
- `docs/reference-index.md` — grounding index; relevant areas: Skills (`.claude/skills/`), Schemas (`.claude/schemas/`), Agents (`.claude/agents/_template/agent.md`), Docs/Guides.
- `.claude/skills/test-audit-deliverable/libraries/rules/meta.md` — the audit rule pack carrying the quotas.
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` — primary authoring route.
- `.claude/skills/meta-update-skill-subroutines/{SKILL.md,subroutines/spec/validate-schema.md,libraries/subroutine-spec-schema.md,kit/subroutine-spec-template.yaml,kit/quickref.md}` — the spec-validation route carrying `INSUFFICIENT_VERIFICATION`.
- `.claude/docs/creating-components.md`, `.claude/docs/llm-context.md`, `.claude/guides/creating-agents.md` — human authoring docs.
- `learnings/LESSONS.md` — relevant lines: 2026-09-12 doc-rewrite/selftest pin risk; 2026-09-13 `bun test` needs `./` prefix; 2026-09-18 stale authoring guidance regenerates defects (justifies covering every authoring surface); 2026-09-27 grep-absence self-match (test literals must be constructed); 2026-10-24 `Test-Change:` trailer single-line.

## Decisions

- **D1 — Quota inventory.** Every live quota statement found on the leaf surface is removed; nothing is reworded into a different number. Live hits (verified by grep on this head):

  7+/3+ checklist items:
  `.claude/skills/meta-create-skill/SKILL.md:34` (input description "3+ domain-specific verification items"), `libraries/skill-quickref.md:23,39`, `subroutines/phases/whole-skill-default.md:232,416–421,434,558–559`, `meta-update-skill-subroutines/SKILL.md:237,364`, `meta-update-skill-subroutines/kit/quickref.md:70`, `meta-update-skill-subroutines/libraries/subroutine-spec-schema.md:24,249`, `meta-update-skill-subroutines/subroutines/spec/validate-schema.md:95,171`, `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml:86`, `test-audit-deliverable/libraries/rules/meta.md:40`, `.claude/docs/creating-components.md:77,328–329`.

  40-80 description words:
  `meta-create-skill/SKILL.md:128`, `kit/skill-template.md:6`, `kit/partitioned-skill-template.md:6`, `libraries/semantic-description-guide.md:169`, `subroutines/phases/whole-skill-default.md:123,254,545`, `subroutines/semantic/description-generation.md:53,61,65`, `_template/SKILL.md:11`, `agents/_template/agent.md:8`, `schemas/skill.schema.yaml:25`, `schemas/agent.schema.yaml:21`, `test-audit-deliverable/libraries/rules/meta.md:20`, `docs/creating-components.md:47`, `docs/llm-context.md:146`, `guides/creating-agents.md:32`.

  `INSUFFICIENT_VERIFICATION`: `meta-update-skill-subroutines/SKILL.md:423`, `meta-update-skill-subroutines/subroutines/spec/validate-schema.md:171` (plus its step-11 check at :95, which collapses into `MISSING_REQUIRED_FIELD` since `verification` stays a required non-empty array).

  Advisory word-band rows in `semantic-description-guide.md` ("Under 30 / 40-80 / Over 80") and "Returns ... (40-80 words)" in `description-generation.md` also go — a band that says "usually too vague" still states word bounds and would seed the next quota.

- **D2 — What replaces each quota.** Counts are dropped, never substituted:
  - Checklist requirements become "the `validation-checks` input plus the structural checks" (whole-skill-default :232/:421), "Binary checks" (quickref :23), and "verification is a non-empty array of binary checks" (validate-schema :95, spec-schema :24/:249, template.yaml :86, `meta-update-skill-subroutines/SKILL.md:237`, its own checklist :364, quickref :70, meta.md rule :40).
  - Description guidance becomes sentence- and quality-based: "2-4 sentences, specific, discoverable" wherever a word count appeared. `semantic-description-guide.md` keeps qualitative length guidance ("dense enough to carry the 6 principles; trim repetition") with no numbers. Sentence counts are kept — the criterion bans word counts and check counts, not sentences, and templates already teach "2-4 sentences".
  - `creating-components.md:328` table loses the `Validation checklist items | 7+` and `Domain-specific checks | 3+` rows; keeps `Process steps | 5-10`, `Quality criteria`, `Total lines` (unchanged requirements outside this leaf's scope).
  - `skill.schema.yaml` / `agent.schema.yaml`: `(40-80 words)` dropped from `format:` text only; `min_length: 200`, `max_length: 600` untouched (200-char literal contract, brief criterion 1).

- **D3 — Named-source line placement (criterion 2).** Written where checks are authored, three spots:
  - `whole-skill-default.md` step 7 (Build Validation Checklist) — the authoring subroutine's checklist instruction.
  - `meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` `verification` section — the field where a spec author writes subroutine checks.
  - `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` `verification:` comment — the template authors copy.

  Text (adapted per location): "When a check is a mechanical (script) check, name the source that gives it one right answer — operator words for that outcome, an outside standard or provider limit, or a schema/literal contract. Without a source, the call is the model's: the author records the decision and its reason instead of inventing a threshold." Mirrors the standing-design interpretation line and brief wording; no wording test per scope-and-remedy 1a.

- **D4 — #674 open question answered (design's "Open for the plan").** #674 names: meta-create-skill, meta-update-skill-subroutines, meta-create-blueprint, `_template`, test-audit-deliverable `meta.md`, orchestrator `verification.md`/`parallel.md`. Verified on this head: `meta-create-blueprint/SKILL.md` and the two orchestrator files contain no check/item quota and no description word count (its `test-verify` insertion guidance and `description: 20+ characters` input bounds are unsourced-free/char-bounds outside the removed set — char bound is a literal-contract class like the schema's). `docs/llm-context.md:146` is the one authoring text #674 did not enumerate; it is added to owned paths (same file family as `creating-components.md`; the leaf's criterion-1 surface cannot otherwise be green). No further authoring route exists.

- **D5 — Keeps (sourced or out-of-scope, recorded so review does not re-litigate).**
  - Schema `min_length`/`max_length` char bounds — literal contract.
  - `meta-create-blueprint` `description: 20+ characters` — char bound, not a word count.
  - `creating-components.md` `5-10` process steps, `80-150` lines, meta.md `80-150` line advisory — outside the removed quota set (counts, but the leaf removes "minimum number of checks, verification items or description words"; audit-C named only check/verification/description counts).
  - `subroutine-spec-schema.md` `procedure_steps` "at least 3" — process-step count, not a verification count; same class as `5-10` steps.
  - `meta.md` blueprint rules (checkpoint ≥1, phases ≥2, field presence, parallel-with validity) — schema/contract class.
  - `creating-components.md` "Term Frequency Boost 3+ times", "3+ steps"/"3+ skills" refactor heuristics — authoring heuristics, not required minimums on produced artifacts; deleting them is out of scope. Recorded as a candidate for a future audit if review disagrees.
  - `_template/SKILL.md` three `[Domain-specific check N]` placeholders — examples, not a stated minimum.
  - "verify all 3 items" in whole-skill-default stub rule pack (Handoff Notes Completed/Decisions/Open — a three-key fixed contract, not a quota).

- **D6 — Proof form.** Both done-criteria are file-content criteria proven by the reviewing seat reading the files (brief names this proof; criterion 2 explicitly forbids a wording test). One mechanical scan test is still added as the criterion-1 regression guard and the plan's fail-first evidence: a bun test asserting the quota vocabulary is absent from every authoring file. Its literals are constructed (`['4','0']+'-80'`-style and char-class `+` joins) so the test file never self-matches — per the 2026-09-27 lesson. Criterion 2 gets no test (locked by scope-and-remedy 1a / brief). No new proof machinery: bun:test exists.

- **D7 — Condition tracing (done-criterion conditions).** Criterion 1 conditions: (a) no minimum check/verification count remains, (b) no description word bound remains, (c) `INSUFFICIENT_VERIFICATION` gone, (d) 200-char bound stays. The scan test covers (a)(b)(c) by file scan; (d) is covered by a positive pin on `min_length: 200` in skill.schema.yaml inside the same test file (a literal contract pin, sanctioned by the repo's own repair-rule-text precedent of pinning literal contracts only). Between-conditions risk: none — files are static text, read once at test time; the only "freshness" is that edits land before implementation ends, guaranteed by test-commit-then-product ordering. Criterion 2 condition: the named-source sentence exists in the two named authoring surfaces — proven by review-read only (no test, locked).

- **D8 — Serial-solo run.** One wave, one unit: all edits are surgical text removals in one coherent pass across 19 files; splitting authors across quota families creates parallel edits in the same files (`whole-skill-default.md` holds both count and word quotas) for zero gain. Per the skill rule, when every wave holds exactly one unit the run is serial-solo and A implements the plan itself.

## Interfaces needed

None new. Files are markdown/yaml text; edits are in place. `bun test` runner (exists at `AKROGON_BASE`), `akrogon run-check` for kept output.

## File / criterion checklist (wave 1, serial-solo)

Unit U1 — all edits, one pass:
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` — :123, :232, :254, :421, :434, :545, :558–559 + named-source line in step 7.
- `.claude/skills/meta-create-skill/SKILL.md` — :34 input description, :128 universal rule.
- `.claude/skills/meta-create-skill/libraries/skill-quickref.md` — :23, :39.
- `.claude/skills/meta-create-skill/libraries/semantic-description-guide.md` — :168–170 length band.
- `.claude/skills/meta-create-skill/subroutines/semantic/description-generation.md` — :53, :61, :65.
- `.claude/skills/meta-create-skill/kit/skill-template.md` — :6.
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — :6.
- `.claude/skills/_template/SKILL.md` — :11.
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` — :237, :364, :423.
- `.claude/skills/meta-update-skill-subroutines/subroutines/spec/validate-schema.md` — :95, :171.
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` — :24, :249 + named-source note.
- `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` — :86 + named-source comment.
- `.claude/skills/meta-update-skill-subroutines/kit/quickref.md` — :70.
- `.claude/skills/test-audit-deliverable/libraries/rules/meta.md` — :20, :40.
- `.claude/schemas/skill.schema.yaml` — :25 (word count only; bounds stay).
- `.claude/schemas/agent.schema.yaml` — :21 (word count only; bounds stay).
- `.claude/agents/_template/agent.md` — :8.
- `.claude/docs/creating-components.md` — :47, :77, :328–329.
- `.claude/docs/llm-context.md` — :146 (D4 addition).
- `.claude/guides/creating-agents.md` — :32.
- New: `.claude/hooks/tests/authoring-quotas.test.ts` — the D6 scan (committed red first).

Agent/human doc lines: `creating-components.md` (author guide, quota lines + requirements table), `llm-context.md` (component reference, description bound), `creating-agents.md` (agent guide, word count), `_template/SKILL.md` + `agents/_template/agent.md` (templates), `subroutine-spec-schema.md`/`subroutine-spec-template.yaml`/`quickref` docs of meta-update-skill-subroutines, `meta.md` audit rule pack, `semantic-description-guide.md`/`description-generation.md`/`skill-quickref.md`/`skill-template.md`/`partitioned-skill-template.md`/`whole-skill-default.md`/`SKILL.md` of meta-create-skill, both schema `format:` descriptions. No `learnings/` or `README.md` change.

## Verification per done-criterion

| Criterion | Observation | Proof command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (no count quotas; `INSUFFICIENT_VERIFICATION` gone; 200-char bound stays) | Reviewing seat reads the owned + D4 files and judges no quota statement remains; schema still pins `min_length: 200` | Reviewer reading of the owned files (brief proof); the file `bun test --isolate ./.claude/hooks/tests/authoring-quotas.test.ts` (via `akrogon run-check --name authoring-quotas-scan`) pins only the 200-char literal contract, not the absence judgment | seconds | any edit to an owned authoring file |
| 2 (named-source authoring line in meta-create-skill + meta-update-skill-subroutines) | The two skills' check-authoring surfaces carry the source/model-decision sentence | Reviewing seat reads `whole-skill-default.md` step 7, `subroutine-spec-schema.md` verification section, `subroutine-spec-template.yaml` — no test (locked) | seconds | any edit to those sections |

Plus the configured `cheap` check (`checks.cheap` = install + `akrogon guard own-modules` + `bun run framework:verify:cheap`) run once after implementation as the leaf's general regression surface; no `merge_checks` beyond the brief.

## Red record (pre-product)

`.claude/hooks/tests/authoring-quotas.test.ts` run via `akrogon run-check --name authoring-quotas-scan -- bun test --isolate ./.claude/hooks/tests/authoring-quotas.test.ts`:

- First run exit 1 with `Cannot find package 'js-yaml'` — worktree had no `bun install`; setup run (`bun install --frozen-lockfile --backend=copyfile`), then:
- `check authoring-quotas-scan: 1 ...check-authoring-quotas-scan-1794936118884-1536654.log` — 19 of 20 file scans fail (quota literals present), `subroutine-spec-template.yaml` false-passed because `At least 3 binary` needed `at\s+least`; pattern widened.
- `check authoring-quotas-scan: 1 ...check-authoring-quotas-scan-1794936129576-1540194.log` — intended red: all 20 file scans fail, e.g. `meta-create-skill/SKILL.md ... check-count quota`, `whole-skill-default.md ... check-count quota`, `creating-agents.md ... description word bound`; the positive `min_length: 200` pin passes. Deliberate-break evidence: the same assertions fail on today's quota text, so a reintroduced or surviving quota fails identically.

## Implementation notes

- 2026-11-17 check.repair B: Remove the remaining minimum-check instructions in `whole-skill-default.md` input validation, the `meta-update-skill-subroutines/SKILL.md` required-fields table, and the index-linked `.claude/guides/creating-skills.md`; brief done-criterion 1 requires no minimum check or verification-item counts in authoring text, including this guide omitted from the original inventory (review-B F1).
- 2026-11-17 check.fix A (review-B F2, proof-command correction + expectation correction): D6/D7's prose scan is a model-choice proxy — matching quota phrases in authoring prose substitutes regex matching for the reviewer's judgment the brief names as criterion 1's proof; its own evidence showed the defect (false red on token-proximity text, false green while F1's quotas survived). Model-choice reading recorded beside criterion 1: whether a passage imposes an unsourced quota is the reviewing seat's judgment, not a regex verdict; no test, case or deliberate break holds an expected value for it. Old command unchanged but descoped: `bun test --isolate ./.claude/hooks/tests/authoring-quotas.test.ts` now keeps only the `min_length: 200` literal-contract pin (a named-source value, not a choice); the FORBIDDEN prose/count patterns are removed from the test file. Old proof: scan-of-20-files assertion suite; new proof: reviewer reading per the brief, plus the bound pin. Evidence in `implementation/report.md`.
