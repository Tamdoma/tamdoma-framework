# Leaf final check: C

Read 2026-09-28, framework main. Paths are under `.claude/skills/` unless stated. One blocking problem.

F1. The rank-site link has no defined marker, so criteria 2 and 6 of one-client-link cannot be checked. Today the topn_list writer emits `[[BODY_LINK_HOST]]` in one blurb of the `entry-blurbs` section "only if natural" (`write-satellite-content/subroutines/targeted/page-kind-topn_list.md:12,26`). Injection replaces that sentinel wherever it sits and returns a `no_natural_host` refusal when the writer left it out (`scripts/content-weaver-contract.ts:178-193`). Nothing in the drafts moves the host to the `ranked-list` section or tells the writer which entry carries it, so verify cannot know whether a link sits "on the client's #1 rank item", and a writer who omits the sentinel gives a rank site zero client links through the refusal path.

Replacement, criterion 2 of one-client-link, after "A `rank` site's root top-N page carries one `position: body` link on the client's #1 rank item": "The page-kind instruction (`page-kind-topn_list.md:12,26`) sets `body_link_host` to `ranked-list` and tells the writer to emit `[[BODY_LINK_HOST]]` as the first numbered entry, in place of the client name. Assembly replaces it with the branded link. A `no_natural_host` refusal on a rank page is a verify failure, not a recorded refusal."

Replacement, criterion 6, for the rank clause: "a `rank` site has exactly one client-domain link, inside the first item of the numbered `ranked-list` section of its root top-N page, with the client name as anchor text, and none elsewhere."

Everything else in my draft review is either taken or dropped with a stated reason I accept. The new lines I checked hold: `link-allocator.ts:115-119`, `write-satellite-batch/SKILL.md:65`, `render-page.ts:42-66`, `finalize-network.ts:193-207`, `satellite-network-config.schema.json` const `0.5.0`, `link-resolution.ts:34` and `shutdown-core.ts:42-44` in the repair worktree.
