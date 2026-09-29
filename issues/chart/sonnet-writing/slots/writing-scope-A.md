# Writing scope, slot A (independent) 2026-09-29

## Reading of the operator ask
"All writing skills and batches" reads as: skills whose output is text a reader sees, plus the batch workers that write that text. The other 9 batch workers write code, design and checks, so "batches" does not reach them.

## Candidates
- Copy producers (6): write-content (unit specs, whole-skill route pages), write-batch (site page bodies), write-draft-landing-copy (landing copy, high today), write-draft-pitch-copy, write-satellite-content (prep writes chrome.json copy), write-satellite-batch (satellite bodies).
- test-meta-tag-batch: writes title tags and meta descriptions, reached through test-audit-technical-seo `subroutine_path` (`test-audit-technical-seo/SKILL.md:265`). Text a reader sees in search results.
- Planners with write- prefix: write-network-link-plan (sources authority citations, allocates anchors by quota), write-satellite-publish-cadence (topic ideas only, `mapping/suggest-new-article`). Judgment and research, not prose.
- Not writing: cast-draft-changelog (deterministic render), dev-create-pitch, test-audit-technical-seo parent (routes, does not write the tags), `_template` default.

## Options
- S1 (recommended): 6 copy producers + test-meta-tag-batch = 7 skills.
- S2: 6 copy producers only. test-meta-tag-batch stays Opus.
- S3: all 8 write-* skills (adds the two planners), no test-meta-tag-batch.
- S4: S1 + the two planners = 9 skills.

## Why S1
- Matches "writing" by output, not by prefix.
- Planners do citation research and quota allocation. Anthropic says Opus stays stronger on open-ended judgment, so moving them buys price, not a writing gain.
- test-meta-tag-batch shares the same batch-routing problem as write-batch, so including it adds no new mechanism.

## Pitfall
- Any batch worker in scope forces the batch-routing fork: workers run inside Opus slots.
