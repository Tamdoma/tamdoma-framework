# Intake: research-language

## Scope

Keyword research, and every later step that reuses its search language, runs in the language the business's customers search in, for any language. The model works the language out from the business records, and the operator can set it.

Grouping (A): two independent causes, two charts. research-language (#1076) first because it blocks a client, then slice-refs (#1075).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1076
- Operator: door message 2026-12-17 (changed list)

## Source: Tamdoma/tamdoma-framework#1076

# arch-research-keywords always searches DataForSEO in English with English record headings as seeds, so a non-English market (Croatia, hr) gets useless keyword ideas

Source: Tamdoma/tamdoma-framework#1076
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1076

Origin repo: Tamdoma/flexadur

Unverified intake.

## Observation

Planning an ecommerce keyword run for a Croatian-language store (primary locale `hr`, market Croatia) produced one keyword-ideas task with `"language_code": "en"` and English seeds taken from department record headings: `departments`, `children's playrooms`, `exterior & playgrounds`, `garages`, `sport / gym`, `industry / workplace`, `pvc doormats`, `stables / animals`. The area resolved correctly (`area: Croatia 2191`). Croatian buyers search in Croatian (for example "podne pločice za garažu"), so the paid keyword-ideas and search-volume calls would return near-zero volumes and off-topic ideas. The run was stopped before any paid call.

## Location

`.claude/skills/arch-research-keywords/` (plan step, route `ecommerce`), used by the `ecommerce-website`, `national-brand-website` and `local-business-website` keyword phases and as the `keyword_run` input of `live-site-audit`.

## Reproduction

1. Business records with a non-English primary locale (`.spec/shared/business/i18n.md` says `hr` primary) and `facts/market.yaml` with `read_place: Croatia`.
2. `bun run integration dataforseo locations --country hr --out .spec/shared/dataforseo` and the same with `--list ads`.
3. `bun .claude/skills/arch-research-keywords/scripts/plan-keywords.ts --business <biz> --route ecommerce --serp-list .spec/shared/dataforseo/locations-hr.json --ads-list .spec/shared/dataforseo/locations-ads-hr.json --out <run>`
4. `ideas-tasks.json` holds `language_code: en` and the English headings as seeds. Every time.

## Expected behavior

A project whose market language is not English can run keyword research in that language, with seeds a searcher in that market would type. Not provided: how the language and seeds should be supplied.

## Urgency

Blocks DataForSEO keyword research, and therefore `live-site-audit` (needs `keyword_run`), for every non-English client. Workaround: call `bun run integration dataforseo keyword-ideas` / `search-volume` directly with hand-written task files, which yields no `phrases.yaml`.

## Suspected cause

Supported hypothesis: the language is a single framework-wide setting and seeds come only from record headings.
- `data/settings.yaml` sets `language_code.value: en` with source "Tamdoma client sites are written in English". There is no per-project or per-record override.
- `scripts/keyword-research.ts` `ideasTasks()` (around line 709) and the volume task builders (around lines 800 and 838) write `settings.language_code.value` into every task.
- `namedOfferings()` (around line 264) builds seeds from each record's `#` heading and `Categories` bullets, so seeds are in whatever language the records are written in (English here, while the site is Croatian).
- Contributing, possibly project data: `products/departments/README.md` is not in `list_files` (`[categories.md, overview.md]`), so it was read as an offering and seeded `departments`.

Whose view: agent.
Files read: `.claude/skills/arch-research-keywords/SKILL.md`, `subroutines/prep/ecommerce-offerings.md`, `subroutines/discovery/keyword-volume.md`, `data/settings.yaml`, `scripts/keyword-research.ts`, `.claude/skills/admin-add-business-records/SKILL.md` (market.yaml shape). These are the installed copies in the consumer repo after `framework:update` to b69c141a2, not the framework source.
Not inspected: `cut-ideas.ts`, `build-phrases.ts`, and whether `check-business-facts.ts` would accept a Croatian setup.
Related reports: Tamdoma/tamdoma-framework#782 (closed; asked for a DataForSEO live-site audit blueprint, which now exists and depends on this skill's output). Searched Tamdoma/tamdoma-framework, all states, limit 8-10: "language_code keyword", "arch-research-keywords language", "keyword research Croatian", "research-keywords seeds", "non-English", "locale DataForSEO", "language en hardcoded", "README offering", plus own reports since 2026-12-14.

## Source: operator door message 2026-12-17 (changed list)

A asked: "Want me to chart #1076 and then #1075 the same way as before, on full autopilot with slot B, running `akrogon next` after each handoff?"

Operator answered, verbatim:

Yes, full autopilot. We need to be able to choose the language, or even better, based on the business info that's in the shared folder, the LLM should know what language it is. We need to be able to do kw research for any language.

Instructions from the same door still in force, verbatim:

- I just pulled 5 issues. Consolidate them and conuslt with slot b (pi gpt 6.3 astra high effort). Full autopilot mode. Less code is always better. Approach it like a systems thinker.
- When you're done, run akrogon next after each chart handoff.

## Agent findings

- `akrogon pull` ran 2026-12-17T00:10:40Z. Neither seed holds an operator decision section.
