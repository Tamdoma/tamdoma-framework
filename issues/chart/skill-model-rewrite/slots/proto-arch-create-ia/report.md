# Prototype: dense rewrite of arch-create-ia (2026-10-04)

Measurement run from fork-context-size (operator double-work question). Scratch worktree `worktree-agent-a40bec7047d5315bf`, nothing committed. Evidence here: `ledger.md` (fact → new location), `tables.md` (per file), `sizes-before.tsv`, `sizes-after.tsv`, `rewrite.patch` (full diff of the 28 files).

## Brief
Rewrite for Opus 5.5 and Sonnet 5.5 at maximum information density. Keep every rule, number, path, step, route, file name and output. Change no process. Run all existing tests before and after.

## Route sizes (inject-context output, characters)
| Route | Before | After | Cut | Under 30,000 |
|---|---|---|---|---|
| default | 36,670 | 29,442 | 19.7% | yes, by 558 |
| ecommerce | 65,908 | 47,984 | 27.2% | no |
| national-brand | 69,756 | 51,937 | 25.5% | no |
| targeted | 61,588 | 43,444 | 29.5% | no |
Whole skill 173,591 → 135,049 (22.2%). targeted loads all 7 libraries, about 33K of its 43K.

## Tests (same before and after, all exit 0, no test file edited)
hooks:verify full (selftest 2044/0, parity 17/0, verify-libraries, mojibake, image-prop-wiring), six arch-create-ia tests 197/0, test:content-quality 68/0, contracts:verify, skills:scan (COMPLIANT), sections:scan. Ready-core page-type slugs parsed from SKILL.md unchanged. The six-test command needs a `./` prefix per path under bun 1.4.2.

## Guidance applied (sources)
- G1 add only context Claude lacks; drop textbook explanations, keep every number, pattern, example. platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- G2 one term, each rule stated once (Category Pages Rule had 5 copies, now one in kit/contracts.md). Same page.
- G3 references one level deep; new pointers only to always-injected files. Same page.
- G4 SKILL.md under 500 lines (now 313). code.claude.com/docs/en/skills
- G5 dial back aggressive emphasis; "CRITICAL/Do NOT" became plain instructions. platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
- G6 keep one short reason per hard rule. Same page.
- G7 say what to do, not what not to do. Same page.
- G8 general instructions over prescriptive steps; checklists that repeat rules merged, JS pseudo-code became prose, step order and names kept. .../prompting-claude-opus-5-5
- G9 Sonnet 5.5 does more than asked; keep explicit dispatch limits. .../prompting-claude-sonnet-5-5
- G10 inline ceiling about 30,000 characters. code.claude.com/docs/en/tools-reference#output-limits
- Correction: the docs do not ban ALL-CAPS or MUST. The overtrigger warning is about when tools and skills fire.

## Found, left for the skill owner
- U1 Source contradictions kept, since fixing them changes behaviour: policy pages FUNCTIONAL vs SECONDARY; pillar length 2,000-5,000 vs 2,000-4,000 words; About page CUSTOM with the 📄 icon; Home CUSTOM in PLB-4 vs HOME in the checklist; business-type "Step 1" vs SKILL.md Step 2; two e-commerce depth tables differ; max depth "3, exception 4-5" vs "3, max 5"; B2C nav last item differs.
- U2 Content fix made: SKILL.md subroutine table input cells held output names and a stray URL; moved to outputs, `category_hub_pages` added as input.
- U3 Left unchanged on purpose: 5 architecture templates (output formats), apply-change.md, frontmatter and inject line (byte-identical), Classification rules table (parsed by `render-ready-core.ts`), "(BLOCKING)" headings.
- U4 Four site-tree examples kept word for word (strict output format).
- U5 Removed duplicate routing and classification tables from kit files because SKILL.md is always injected. Breaks if a route ever injects kit without SKILL.md.

## Pending
- B audits `ledger.md` against `rewrite.patch` for information loss (not run yet).
