# Final-shape check brief, slot B: satellite-slugs, fork slug-rule, autopilot round 1

Reading rule: read process text by named section, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once. Sections you have not read, changed content and content lost to compaction stay readable. Name sections, never line ranges.

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-slugs/forks/slug-rule.md` section `## Findings`. A picked 1a and 2a under autopilot. Proposed final shape, corrections marked [new]:

- Q1 → 1a: one exported slug function in `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (NFKD, strip `\p{M}`, then today's lowercase ASCII rule and 50-char cut), used by `generate-sitemap.ts` (all its slug and site-id calls) and by `geoKey`. The `update-units.ts`/`prepare-briefs.ts` unit-id copies and `domain-purchase-core.ts` stay untouched. [new: adopts your K1 scope]
- Q2 → 2a: no stored per-network rule. [new] `dilutor-fit.ts --check`, once every site's `03-ia/sitemap.json` exists, hashes those disk pages through one function shared with `predeploy-dilutor-swap.ts` (moved into `dilutor-contract.ts`), and on a difference from the preview exits non-zero naming each differing site and slug. Before any sitemap exists, check is unchanged. Existing networks with accented names get the named refusal; no automatic rename.

Your R1 is recorded as standing dissent. Do not repeat it. Check only: does this shape break a consumer, contradict a lock or leave an implementer guessing? Name the line, the problem and evidence (path:line or doc URL). Reply `holds` per question if nothing.

Operator locks: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-slugs/slots/slug-rule-final-check-B.md`, under 400 words.
