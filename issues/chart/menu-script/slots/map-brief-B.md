# Map brief: menu-script (slot B)

You are slot B in a chart door's blind opening map. Map independently: do not read any other slot's map file under this folder (map-A.md, map-B.md, map-C.md, map-D.md) until you have written yours.

## Task

The intake is one mirrored report, Tamdoma/tamdoma-framework#623: the satellite renderer prints one byte-identical inline menu script on every page of every site, across networks of different clients. Write a proportional territory map:

1. Does it reproduce at framework HEAD (`git -C /home/ivan/Work/infra/tamdoma/framework log -1`)? The report was filed from a consumer's vendored copy (renderer 1.17.2). Check the current code path. Note every other fixed inline script or fixed literal the renderer emits on every page or site that belongs to the same failure class (for example the grouped desktop nav script in the same file), and say whether it belongs in this chart.
2. What behavior does each script give that native `<details>` lacks, who relies on it (tests, rubric, rendered-review captures, packages, accessibility rules in this repo), and what removing or changing it would break now and later.
3. How does a renderer change reach built and live networks (renderer version, frozen bundle, pin, republish)? Name the path and whether it is proven.
4. The material forks (each one precise question with its options), the questions a practitioner would ask (accessibility, footprint, CSP, search engines), and pitfalls over the work's lifetime, including what each option could break or invite later.
5. Name every external operation a leaf would call (API, CLI, paid call, browser run) and the cheapest real observation that would prove it before handoff.
6. Propose the split (one leaf or more, any real dependency).

Ground every claim in inspected files (path and function, no line numbers needed) or a named outside source with URL and date read; mark model-knowledge claims as such together with the searches you ran. Practitioner sources (named people or teams with a track record) first for anything outside the repo, such as disclosure-menu keyboard behavior or footprint detection. Keep it compact: numbered findings (F1, F2, ...), forks (Q1, Q2, ...), pitfalls, external operations, proposed split.

## Intake (verbatim)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/INTAKE.md (sections Scope, Provenance and Source).

## Live surface

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/scripts/site-package-render.ts, functions packageMenuHtml and packageNavLinksHtml, and their callers.
- Tests and other consumers: find them (for example `grep -rn "site-menu\|site-nav-group\|currentScript" /home/ivan/Work/infra/tamdoma/framework/.claude /home/ivan/Work/infra/tamdoma/framework/test`).

## Locks (binding; do not reopen)

- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/forks/signposts.md, section Taken (picks 1a to 7a). In short: remove whole failure classes, silent production loss first, then late run stops, then run time, then tokens; a fix other fixes depend on goes first; fewer parts win; replace a fragile or duplicated part with one simpler part doing the same job; fix producers before adding checks, and every change to what blocks is the operator's (needs sheet); outside behavior proven by recorded real replies; fix forward, no migration of live sites, but each leaf names the path that carries its fix to an already built network; one named record per internal fact.
- Same file, section Needs: N1 paid budget USD 15 (most already used by earlier charts), N6 anonymize client data in fixtures.
- The #503 decision, chart renderer-output-signatures (/home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-output-signatures/forks/, the output-signatures fork, section Taken): removed renderer-only text, kept a named list of standard-shaped items. Do not reopen the kept list; the inline script was not judged there.
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-13: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
- SECURITY (operator, whole session): never read .env files (.env.example included) or any token value. Name keys only.
- Do not edit any file in the repo. Charting only. Read-only commands; scratch writes only under /tmp/claude-1000/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/slots/map-B.md"
