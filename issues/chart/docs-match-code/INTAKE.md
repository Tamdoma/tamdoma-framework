# Intake: docs-match-code

## Scope

The framework's own pages and the local-business blueprint say what the code does today.

Grouping (A): eight reports, three destinations. site-check-truth (#1078, #1080, #1081, #1082, #1083), prime-project-name (#1084), docs-match-code (#1085, #1079).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1085
- GitHub: Tamdoma/tamdoma-framework#1079
- Operator: door message 2026-12-17 (switch-on)

## Source: Tamdoma/tamdoma-framework#1085

# Three statements in the framework's own docs contradict the code: renderer version, the bash lease hook, and the services folder

Source: Tamdoma/tamdoma-framework#1085
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1085

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

1. `.claude/skills/AREA.md` says site-package-render.ts renders "on renderer 1.14.x". `RENDERER_VERSION` in `.claude/skills/dev-render-satellite/scripts/render-sites.ts` is 1.19.0.
2. `.claude/hooks/README.md` line 38 describes `pretool-bash-lease.ts` as "Session lease refresh (non-blocking)". The hook calls `exitBlock` in `refuseCommand`.
3. `.claude/docs/architecture.md` lists `.claude/services/` as a framework folder. No such folder is tracked.

## Location

The three pages above, at origin/main 09af4f9289.

## Reproduction

Open each page beside the named source. Every time.

## Expected behavior

The pages say what the code does.

## Urgency

Agents use these pages to find files and to know which hooks can stop a command. Workaround: read the code.

## Suspected cause

The code changed and the copies of the fact on these pages were not searched for. For the services folder the cause was not found.
Whose view: agent.
Files read: the three pages, render-sites.ts, pretool-bash-lease.ts, the tracked tree of .claude/.
Not inspected: other pages of the framework's docs.
Related reports: none found in Tamdoma/tamdoma-framework, query "hook README lease", all states, limit 5.

## Source: Tamdoma/tamdoma-framework#1079

# Local-business blueprint and keyword research hard-code DataForSEO English/US inputs, blocking Croatian projects

Source: Tamdoma/tamdoma-framework#1079
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1079

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

The `arch-research-keywords` skill defaults to English (`language_code: en`) and its handoff defaults point to US SERP and Ads location lists. The `local-business-website` blueprint prescribes `--country us`, `locations-us.json` / `locations-ads-us.json`, and English for business-info lookups. Its local-business setup requires DataForSEO credentials and uses the resulting GBP profiles and office coordinates as business facts; keyword research then uses DataForSEO before competition research and information architecture. In this Croatian local-site project, DataForSEO was unavailable and the operator had chosen not to use it; the blueprint path consequently could not proceed through the expected keyword/IA/wireframe sequence, and later blueprint steps require a page plan not available through that route.

## Location

`.claude/skills/arch-research-keywords/SKILL.md` and `data/settings.yaml`; `.claude/workspaces/website/blueprints/local-business-website.md`, Phase 0 business facts and Phase 1k keyword research; project state recorded in `STANJE.md` (14–16 December 2026).

## Reproduction

Use the local-business blueprint for a Croatian project without DataForSEO credentials or US-market data. The blueprint's prescribed business-facts and keyword-research path requests US location lists and English language inputs and has no documented alternative route. Project-specific occurrence is recorded in `STANJE.md` 16 December 2026. Frequency beyond this project: Not provided.

## Expected behavior

A local-business project can use location and language inputs appropriate to its market, and the blueprint documents a viable path when DataForSEO is unavailable, so it can proceed to information architecture and wireframing without requiring unsupported US/English data.

## Urgency

The prescribed sequence blocks a Croatian project from following the local-business blueprint into its downstream IA and wireframe workflow when DataForSEO is unavailable or the configured US/English inputs are unsuitable. The project used an out-of-band keyword-research path and Direct mode; this did not supply the blueprint's expected page-plan artifact for later steps.

## Suspected cause

Supported hypothesis: the keyword skill's language is framework-wide (`data/settings.yaml` sets `language_code.value: en`) and the local-business blueprint supplies US location lists and English business-info tasks directly. The skill frontmatter also defaults `serp_list` and `ads_list` to US lists. The blueprint describes no no-DataForSEO or market-localized alternative in the inspected sections.

Whose view: reporter and agent.
Files read: `.claude/skills/arch-research-keywords/SKILL.md`, `data/settings.yaml`, `subroutines/prep/local-offerings.md`, `subroutines/discovery/keyword-volume.md`; `.claude/workspaces/website/blueprints/local-business-website.md` (business facts, Phase 1k); `STANJE.md` dated 14–16 December 2026. These are consumer-installed framework copies, not the destination source.
Not inspected or would disprove: upstream framework source at current HEAD, whether other blueprint extensions or documented overrides provide an alternative for non-US markets or projects without DataForSEO, and full downstream page-plan validators. A documented, usable route covering these constraints would narrow or disprove the report.
Related reports: Tamdoma/tamdoma-framework#1076 (closed; reports English keyword tasks and English seeds on a Croatian ecommerce project, closely related language-default issue but does not cover the local-business blueprint's US-list/DataForSEO dependency or downstream phase blockage). Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `DataForSEO Croatian`, limit 8. #1076 is closed and does not cover this broader blueprint dependency; no open covering report found.

## Source: operator door message 2026-12-17 (switch-on)

I just pulled the 8 issues. I need you to consolidate them and chart them out. Easiest, most elegant solutions that won't pollute the codebase. Simplicity, clarity, elegance. Slot b consultant: pi gpt 6.3 astra high. Full autopilot mode. After every chart, run akrogon next.

## Agent findings

- #1085 confirmed on origin/main 09af4f9289: `.claude/skills/AREA.md` says "renderer 1.14.x" and `RENDERER_VERSION` is 1.19.0; `.claude/hooks/README.md` calls `pretool-bash-lease.ts` "non-blocking" and the hook imports and calls `exitBlock`; `.claude/docs/architecture.md:13` lists `services/` and `git ls-files .claude/services` is empty.
- #1079, country and language: fixed on main. The blueprint uses `--country <country the research covers>` and `locations-<country>.json`, and keyword research decides the search language from the records (chart research-language, #1076, 2026-12-17). Checked free on 2026-12-17: `bun run integration dataforseo locations --country hr` and the same with `--list ads` both return files at cost 0.
- #1079, what is left: business-info lookups still say `language_code` `en` (kept on purpose, research-language Off route), and no route exists for a project that chooses not to use DataForSEO.

2026-12-17, after the map: map point P32 (state the DataForSEO requirement) is already true on main. `local-business-website.md:767` and `:843`, `national-brand-website.md:797` and `ecommerce-website.md:811` say both DataForSEO names must be in the project `.env`, and line 767 says to run `doctor` first. So #1079 may need no change at all.
