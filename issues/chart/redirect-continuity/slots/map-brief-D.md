# Opening map, chart redirect-continuity, slot D

You are slot D, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanism that lets a website rebuild lose old URLs through the redirect-continuity extension. Three reports show it: (1) #598: the inventory phase only crawls a still-live old origin, so a rebuild whose old site is gone (a Wayback CDX export of 267 paths is all that remains) gets no redirects, and other URL sources (Search Console, backlink exports, archives) are forbidden; (2) #599: freeze blocks only on unresolved rows, a redirect row needs no reason, nothing shows how many old URLs share one target, and the proposal does no best-fit matching, so a map sending every old URL to `/` passes review, freeze, emission and verification (Google treats many-to-one irrelevant redirects as soft 404s); (3) #601: verify checks only `_redirects` and dist; nothing requests the deployed host (slash forms, http/www, one 301 hop to a 200), and there is no post-go-live recrawl step or keep-until date. Do not stop at the reported lines. The session prefers fixing the producer so the bad output cannot be made, and a removed mask counts as a change to what blocks (signposts 4a); it prefers the fix that leaves fewer parts and merges duplicated logic into one shared part (1a, 3a); judgments of intent and relevance stay with the producing or reviewing agent, not word lists or fixed thresholds (4a); feature asks are charted to the smallest version that delivers the reported outcome with existing skills and libraries, naming what is deferred (2a); outside behavior is proven with recorded real replies (5a); no live migration of built sites (6a).

## Inputs

- Intake (operator words and reports #598, #599, #601, verbatim, plus a cross-chart lock): /home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/INTAKE.md
- The session's direction (signposts, A's picks, needs rows): /home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/forks/signposts.md, sections "## Taken" and "## Needs". Row N4 has a redirect-continuity item (a redirect row needs a reason; the freeze shows the share of old URLs per target for the reviewing agent to judge, no fixed threshold). Row N8 covers the recrawl submission (A recommends an operator step in launch notes). No live or paid call is approved; free unauthenticated reads (public GETs, Wayback CDX API, public DoH) need no row.
- Live surfaces to inspect at HEAD ee56902b25 (all reports cite vendored consumer copies at release c5d1ea5ae872, so re-check each claim):
  - .claude/extensions/redirect-continuity/extension.md and extension.yaml (phase list, inputs, selection rule)
  - .claude/skills/test-audit-technical-seo/ route `redirect-inventory`: subroutines/prep/redirect-inventory.md, scripts/build-redirect-inventory.ts and its tests
  - .claude/skills/dev-build-redirects/: SKILL.md, subroutines/phases/, scripts/propose-map.ts, review-and-freeze.ts, emit-map.ts, redirect-contract.ts, schemas/*.json, kit/quickref.md
  - .claude/skills/test-verify/: subroutines/verify/redirect-continuity.md, scripts/verify-redirect-continuity.ts and its fixtures, schemas/redirect-coverage-report.schema.json
  - What already requests a deployed host: .claude/skills/dev-cf-workers-deploy/ and .claude/skills/dev-cf-pages-deploy/ url-smoke and liveness, and the handed-off deploy-lane leaves issues/open/public-liveness/ and issues/open/reconcile-forward/ (a shared public resolver and pinned fetch in .claude/skills/_shared/libraries/cf-transport/ is being built there)
  - Which blueprints or workspaces select this extension, and whether any consumer artifact (inventory, map) exists as a framework fixture
  - Precedents and history: closed #105, #267; open #593 (trailing slash at deploy); issues/chart/link-final-url/ (its lock: the website href-gate fails internal links to redirect sources; deployed-host redirect checks and emit-map belong to this chart); git log on the files above
- Official and practitioner references, with the date read: Google Search Central "Site move with URL changes" and "Redirects and Google Search" (many-to-one, soft 404, keep at least a year, old-URL sitemap), Cloudflare Workers static assets `_redirects` and `html_handling` / Pages redirects (rule order, trailing slash, status codes, limits), Wayback Machine CDX server API (fields, collapse, filters), Search Console URL export shapes, and how SEO migration practitioners (for example Aleyda Solis's migration checklist, Screaming Frog list-mode redirect audits, Glenn Gabe or Barry Adams case write-ups) build URL inventories from multiple sources and verify redirects after launch.
- Locks: the link-final-url lock in INTAKE.md "## Agent findings". The operator decides every change to what blocks (row N4). Never read .env files or token values (operator instruction, whole session).

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim still true or not, with file and function.
2. The underlying mechanism(s), in two or three sentences each. Is there one shared cause?
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason. Include: how supplied URL lists enter the inventory (format, provenance, merge with a crawl, normalization, which statuses count) and what replaces the "old origin must be reachable" rule; whether proposal does best-fit matching (by slug or title, by an agent) or leaves it to the reviewing agent; what a redirect row's reason is and how target concentration is shown versus blocked; whether a deployed-host check is a new phase, an extension of verify, or reuse of deploy url-smoke, and which identity, hosts and forms it requests; keep-until date and recrawl step, smallest version; what gets removed.
4. Practitioner questions and pitfalls over the work's lifetime (query strings, case, encoded paths, Wayback noise and robots.txt, 404s and spam in archives, redirect chains to old redirects, rule-count limits on the platform, splats, http/www, a redirect loop with the href-gate, a later rebuild dropping the map), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, with real dependencies only.
6. Outside operations the leaves would name, and the smallest real observation that proves each (free reads first).
7. Anything redundant that can go with the fix.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/slots/map-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/slots/map-D.md"
