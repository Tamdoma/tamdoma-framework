# Final-shape check: satellite-identity-spread, slot C

Agree.

Checked against the corrected forks and drafts, 2026-10-21:

1. The two new shapes rest on mechanisms that exist. Kept sites' identity ids join the existing reserved-id path, where the first draw runs under the config-order blacklist and only a hit redraws (`network-plan.ts` `planSites`, `reservedIdentityIds` and the retry at the `drawPersona` call), so the correction's "unchanged where no reserved id is hit" holds. Better-than-training.
2. The name failure now has somewhere exact to travel: `PreviewFailure` carries numeric `need` and `have` (`site-draws.ts` `PreviewFailure`), and a finite traversal of template slot combinations per `site_type` makes have-zero a real count, with candidate 0 still today's pick from `renderBusinessName` (`generate-persona.ts`). Better-than-training.
3. The draft files match the fork corrections: deployed-persona-keep `## Done-criteria` 4 and 5, sibling-name-distinct `## Done-criteria` 5 to 7 and its `blocked-by: [deployed-persona-keep]`, identity-topic-rewrite unchanged in shape. Better-than-training, draft files read 2026-10-21.

No remaining disagreement.
