# Opening territory map brief (slot B)

You are slot B, an independent consultant on a chart in the Tamdoma framework repo (/home/ivan/Work/infra/tamdoma/framework). Work blind: do not read any other slot's map file under /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/639db9dc-9d7e-4e0a-8527-ea2f5fbe0b79/scratchpad/chart-map.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Sections you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text. Code and kit files under the Live surface below are the subject of the work, so read them in full as needed.

## Task

Write a proportional territory map for this intake: the material forks (decisions that change the outcome), the questions an experienced practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later, not only now. Ground every claim in an inspected file (path:line) or a named outside source (URL, date read). Do not edit any repo file and do not run builds inside downstream repos; scratch experiments go under a fresh dir in /tmp/claude-1000/ or ~/.cache and must be deleted after.

Also say: should #421 and #422 be one chart or two, and why.

## Intake

Operator words, verbatim:

> If you need to do the fixes in the framework (Archival and these website are a downstream of the framework), please seed it all, so we can strengthen the framework. In fact, chart it out with slot b and c consultants (already active in this herdr tab) and fix it so that the framework also. | Stopsol - file the issue, yes.

> Basically, we need to make sure that the framework now uses this pattern all the time.

"This pattern" = loading the kit's CommonJS helpers in astro.config.mjs with `createRequire(import.meta.url)` instead of ESM `import`, as in Stopsol commit ea488f500 (/home/ivan/Work/personal/Stopsol, file website/astro.config.mjs; read it with `git -C /home/ivan/Work/personal/Stopsol show ea488f500`).

Seeds (full text):
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/421-astro-config-errors-are-masked-as.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/422-fresh-clones-of-kit-built-sites-cannot.md

## Live surface (start here, follow references one hop)

- .claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs
- .claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs
- .claude/skills/dev-build-astro/kit/pattern-build-origin.cjs, pattern-page-map-writer.cjs, pattern-sitemap-finalizer.cjs, pattern-site-url.cjs
- .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js (ensureImport calls)
- .claude/skills/dev-build-astro/kit/README.md, subroutines/phases/setup.md, whole-skill-default.md, post-build-gate.md
- every checker that asserts the exact import lines (for example site-url-check.js and sitemap-finalizer-check.js; see learnings/LESSONS.md entry dated 2026-09-13 about hasExactImport)
- test fixtures: .claude/hooks/tests/fixtures/{csp-spine/site,deferred-gates-enable/project,schema-spine/fixture-site}
- astro 7.3.3 config loader: node_modules/astro/dist/core/config/vite-load.js in /home/ivan/Work/personal/Stopsol/website
- kit env files: kit/pattern-env.development, kit/pattern-gitignore; deploy skills dev-cf-workers-deploy and dev-cf-pages-deploy for how SITE reaches a deploy build

Existing locks: none.

## Return

Write your map as Markdown to exactly: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/639db9dc-9d7e-4e0a-8527-ea2f5fbe0b79/scratchpad/chart-map/map-B.md

Shape: forks (each with options, what each breaks or invites later, your pick and reason), practitioner questions, pitfalls with what removes each, one-or-two-charts answer, and evidence lines (tier, source, date, finding). Keep it compact.
