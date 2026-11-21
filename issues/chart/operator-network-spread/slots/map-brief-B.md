# Map brief, slot B: operator-network-spread

You are slot B, a consultant to the chart door (slot A) for the framework repo at /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, branch main). Work independently: you do not see A's or any other slot's map. Read only; edit nothing except your return file.

## Task

Write an independent territory map for two GitHub seeds from one operator who runs about 35 satellite networks, one consumer repo per client: Tamdoma/tamdoma-framework#730 (arch-discover-providers ranked another client of the same operator as a provider on this client's review pages; no config or ledger setting can exclude a business) and #732 (editorial identities from the fixed 20-record pool repeat across the operator's networks, so About-page H1s and site_reason sentences publish verbatim on sites in different networks; the reporter tested a partial patch: an `excluded_identity_ids` config field plus a 40-record pool). Both lack an operator-level, cross-network view. The map is proportional to the work and covers:

1. Each independently checkable outcome you would split these seeds into (one leaf per outcome; a seed bundling several defects splits; blocked-by only where a leaf consumes another's output), with the files on main it would change and whether it changes model-facing input (prompt, skill text, subroutine, handoff objective) or deterministic code (script, schema, data).
2. The material forks: questions whose answer changes what a leaf builds, each with 2-3 options, your pick, its reason and cost, and what each option could break or invite later. Likely candidates: where the cross-network knowledge lives (a hand-kept config list per network, a shared store all of the operator's repos can read such as the team hosting ledger that init already uses, or something derived at plan time); for #730, what is excluded (business name, domain, place id) and where it bites (search, build-providers.ts, acceptance checks) so a rerun or re-entry cannot bring the business back; for #732, whether a bigger fixed pool, an exclusion list, a cross-network draw record, or per-network generated identity text removes the problem class for dozens of networks, and what each does to recorded draw pins, deployed networks (PLAN_DRIFT, ledger config hash) and the within-network uniqueness checks.
3. Practitioner questions and pitfalls over the work's lifetime, each with what removes it (a part of the option, a charting probe, a done-criterion, the model's recorded choice, or an operator step).
4. For each seed's suspected cause and each "Not inspected" item: whether it holds on main today, with path:line evidence, or is stale, already fixed or owned elsewhere. The reporters read release copies installed in consumers; confirm against main. For #732, check the reporter's patch hunks against main (do the named functions, lines and test pins still match?).
5. Proofs the leaves need (recordings vs fresh runs, synthetic fixtures) and every external operation a brief would name (for example any hosting-ledger D1 read or write: the method, which library already calls it, and whether tests or recordings exist).

Cite inspected path:line for every claim about this repo. Evidence tiers: operator material, practitioner, primary docs or code on main, model knowledge only with the searches that found nothing stronger.

## Inputs

- Intake (both seeds verbatim, including #732's diff): /home/ivan/Work/infra/tamdoma/framework/issues/chart/operator-network-spread/INTAKE.md. Neither seed carries an operator decision section, so nothing is locked by a seed.
- Session signposts and hard limits (A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/operator-network-spread/forks/signposts.md. Binding here: 2a (consumer patches are evidence, adopted per mechanism after inspection on main, stale hunks dropped), 3a (fix where the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer), 4a (recordings and synthetic fixtures; re-record a model stage only when a leaf changes its model-facing input, under an operator grant), 5a, 6a (consumer repos read only; a producer adding a field makes its consumer fail loud with no old-shape fallback; satellite fixes apply to future plans and open cycles, live sites are not migrated). Hard limits: no live mutating outside call (Cloudflare, D1 hosting ledger); no paid DataForSEO call; paid model runs only inside an operator-approved grant. Needs row N5 (read-only hosting-ledger query) is pending.
- Standing design rules: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (script-check line: a script decides only what has one right answer; a model's choice is recorded, never a keyword or text match on model output).
- Repo conventions: /home/ivan/Work/infra/tamdoma/framework/CLAUDE.md.

## Live surfaces on main (start here, locate the rest yourself)

- #730: .claude/skills/arch-discover-providers/ (SKILL.md, subroutines/discovery/search-providers.md, scripts/build-providers.ts, schemas/, test/), .claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json, .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts (config readers), .claude/skills/arch-plan-satellite-network/scripts/init.ts (sibling-network hosting logic near line 116, `hosting_network_key`), and the hosting-ledger library it calls (locate it).
- #732: .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts (identity draw, `identityBlacklist`, `reservedIdentityIds`, `assertIdentityPoolFits` caller), .claude/skills/_shared/scripts/site-draws.ts (preview draw), .claude/skills/arch-define-entity/ (data/editorial-identities.json, scripts/generate-persona.ts, kit/quickref.md, tests), the cross-site repeat checks within a network (locate them), and where `about_title` and `site_reason` render (site-design library, renderer).

## Related work (do not re-chart it)

- #525 (sibling networks shared hosting accounts), #529, #544 (provider ranking repetition), #397, #325, #284 (identity pool framing). Search issues/closed/ and issues/open/ for leaves touching these files and name any open leaf or open chart (issues/chart/*/CHART.md whose last marker line is not Handed off, Closed or Held) that already owns part of this work, for example satellite-visual-design.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Name sections, never line ranges, when citing process text; cite code by path:line.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/operator-network-spread/slots/map-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/operator-network-spread/slots/map-B.md"
