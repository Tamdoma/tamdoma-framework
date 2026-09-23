# Map A: design phase revamp + Opus 5.5 effort tiers

## How the design phase runs today
- Blueprints (local-business, national-brand, ecommerce, advertising-landing-page) run: design-system -> impeccable audit -> mockups (route variant-planner, then design-variant-batch builds) -> content verify -> impeccable audit -> Lens client review -> mockups-refine -> components -> compositions. `.claude/workspaces/website/blueprints/local-business-website.md:57-80`.
- design-create-design-system is already brand-identity only: colors, fonts, a11y, plus motion primitives (duration, easing, stagger). No spacing, radius, shadows. `design-create-design-system/SKILL.md:152,324`. But it carries ~30 lines of "commit to a BOLD aesthetic / pick an extreme tone" prose copied from Anthropic's frontend-design skill (`SKILL.md:114-150`) that contradicts its own "no aesthetic decisions" purpose, and it picks fonts itself (Google Fonts enforced, `subroutines/tokens/typography-scale.md`).
- variant-planner reads 1795-line `libraries/design-dna.md` (9 dimensions, named styles, 12-industry fit table), runs 2 WebSearches, then picks 3 fixed-category combos: industry-recommended, adjacent, unconventional (`subroutines/prep/variant-planner.md` Steps 5-7).
- Builders: design-variant-batch, `model: claude-opus-4-8`, effort medium, loads gsap(640)+motion(399)+animation-strategy(381) lines per worker (`design-variant-batch/SKILL.md`). Parent skill is pinned `claude-fable-5-1` but the creative HTML work runs on the batch worker, i.e. on Opus 4.8.

## Why variants repeat (diagnosis)
1. One worker builds all variants in one context. `units_per_agent_per_round: 8` (`design-create-mockup/SKILL.md` unit_execution) with 3 variants = one batch. Variant 2 and 3 are written with variant 1 in context. This breaks the skill's own isolation rule (`build/variant-builder.md:77`).
2. Mandatory reference site. `one_of: exactly_one [reference_site_path, reference_url]` on the skill and every subroutine, plus "Preserve reference section order and spacing treatment one-to-one" (`kit/contracts.md:59-67`). Every variant gets the same skeleton. Origin: website-run-defects A52-A54, a re-skin job where the client had already chosen a built reference. The operator's normal case (palette, logo, type only) has no such reference.
3. Fixed menu. The DNA taxonomy plus industry-fit table maps the same business type to the same "recommended" picks every project, and the fixed category trio produces the same spread every time.
4. Shared base template `kit/pattern-mockup-template.html` (224 lines) is every variant's starting skeleton.
5. Weaker builder model (Opus 4.8 medium) doing the creative step.

## Token cost drivers
design-dna.md ~25 KB in planner (and full/refine/page targets also load it), 1420 lines of animation libraries in every builder, 224-line template, per-variant tokens re-read. Planner's 2 WebSearches on "[industry] design trends" feed the same trend-listicle results every time.

## Opus 5.5 research (better-than-training, read 2026-09-23)
- Frontend: "Asked for frontend work without design direction, Claude Opus 5.5 falls back on a few default styles, and a general instruction such as 'avoid a generic AI look' mostly swaps one default for another. It responds well to instructions that name specific patterns to avoid ... Work iteratively: check which styles the first result used instead, and extend the list." https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5#frontend-design-defaults
- Anthropic Applied AI (Rajasekaran, Wei, Bricken), "Improving frontend design through Skills": distributional convergence; ~400-token aesthetics prompt; load context on demand because too many tokens degrade performance. https://claude.com/blog/improving-frontend-design-through-skills
- Effort: Opus 5.5 default medium; medium matches or beats Opus 5 at high on coding/knowledge work; low comes close on several coding evals; reserve xhigh/max for measured gains; low suits simple tasks such as subagents; xhigh for long-running agentic tasks over 30 min. https://platform.claude.com/docs/en/build-with-claude/effort
- Strengths: long agentic coding, code review (more bugs, fewer false alarms), knowledge work accuracy, reading screenshots and charts even at low effort (useful for visual QA). https://platform.claude.com/docs/en/models/opus-5-5/whats-new-opus-5-5

## Proposed shape (A view)
- Delete design-dna.md. Planner (one agent) writes 3-4 short art-direction briefs in prose, each committing to a different page architecture (section inventory and order), type hierarchy using the client's fonts, palette usage, imagery treatment and motion. Add a short named-avoid list (reuse impeccable-design-contract rules) extended from observed repeats.
- One variant per isolated worker (units_per_agent_per_round: 1).
- Reference site becomes optional; binding only when present.
- Design system shrinks to client inputs: palette -> scales, logo, client fonts, contrast. Drop aesthetic prose. Fork: motion primitives stay or move per variant.
- Drop shared template skeleton or reduce to head/Tailwind config only.
- Variant count 3-4 (blueprints say 7-10, planner says 3; fix both).
- E2E: medical aesthetics (injectables + lasers) fixture, 3-4 variants, Playwright screenshots, distinctness check, operator judges quality.

## Effort tiers (A view), all skills on claude-opus-5-5
- low: mechanical batch workers and status/admin (meta-tag, schema, check batches, extract, index-urls, status, deploy wrappers).
- medium (default): most writing, arch, build, compositions.
- high: creative and judgment work: art-direction planner, variant builder, design system, content strategy, audits that judge quality.
- xhigh: only whole-site long-horizon builds after measurement. max: none.
- Enforcement today: contracts-verify only checks "model pinned without effort" (`.claude/workflow/scripts/contracts-verify.ts:323`). Current pins: 63 opus-4-8, 11 fable-5-1, 1 sonnet, all medium. Operator decision 2026-09-12: pins stay per skill (website-run-defects/forks/model-effort-default.md).

## Forks
- Q: art direction mechanism (prose briefs by planner vs builder-free choice vs curated short style list).
- Q: reference site optional vs removed.
- Q: design system scope (keep font picking when client gives none? motion primitives?).
- Q: variant count fixed 3, 4, or input.
- Q: effort tier table and whether contracts-verify enforces model = opus-5-5 + allowed efforts.
- Q: E2E fixture source and pass criteria (who judges "great").
- Q: web research step keep or drop.

## Split
Chart 1 design-homepage-variants (design system slim, mockup revamp, E2E). Chart 2 opus-effort-tiers (all skill frontmatter). Independent; C2 owns model/effort fields for every skill including design ones, C1 does not touch them. E2E in C1 should run after C2 sets design skills to opus-5-5, or it tests the old model: real dependency for the E2E leaf only.

## Pitfalls
- Removing reference binding reopens the A52-A54 re-skin failure unless the optional path still binds when supplied.
- Section-inventory freedom vs mockup-content-coverage gate: every writer paragraph must still appear.
- Lens refine and components extract from the chosen variant; they do not read DNA, so they survive.
- Distinctness checks by exact metrics fail probabilistically; judge function (different section order/layout), operator judges quality.
- Changing effort does not change behavior of Claude Code forks unless frontmatter `effort` is honored for that harness; verify.
