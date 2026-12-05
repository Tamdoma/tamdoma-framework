# Brief: identity-text-truth

## What

Every identity field a page states (`site_reason`, `topic_focus`, `research_method`, `voice`) in `.claude/skills/arch-define-entity/data/editorial-identities.json` says how the site treats the sources it cites and names no kind of source, record or figure the site would have to show. Subject matter such as cost or pricing stays allowed. Promised evidence goes, for example price ranges, fee schedules, complaint records, documented cases, line-item breakdowns, "shows its math"; the rule sentence carries the rest. (A,B) All 20 ids keep their order, and only text changes. The rule is written once in `arch-define-entity/SKILL.md` Purpose, where the pool is described.

## Why

#1006: on network `360wellness-houma-la-2026-12`, site-5 (ed-06) told readers it "collects published price ranges and official fee schedules" and site-4 (ed-15) that it "works backward from documented complaints and failure reports". Neither site showed any. A frozen citation records url, title and publisher with no source kind (`_shared/scripts/site-draws.ts`), so no named kind is known true when the identity is drawn. The texts also reach prep: site-5's intents say "price the answer" (from ed-06's `site_reason` and `topic_focus`) and site-4's say "documented complaints". Fixing the pool fixes every later draw at the producer (signposts 1a, 2a).

## Done-criteria

1. Every field of all 20 identities meets the rule. The implementer decides per id and per field, and records each verdict (changed or kept) with its reason in the implementation report. The reviewing seat reads that record against the pool file.
2. `arch-define-entity/SKILL.md` Purpose states the rule once.
3. Draws are unchanged: all 20 ids keep their order, and the same seeds draw the same identity ids as before. Every rewritten field meets the pool's existing content bans and `site_reason` opening and distinctness constraints. (A,B,C)

Stays unproven, by design: personas already deployed keep their snapshot text (signpost 5a), so a rewrite of a site drawn before this change restates its old text.
