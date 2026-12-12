# Where an update run takes each body client link's words

## Question

Q1 · On an update run of a live network, where does the plan take each body client link's words, so a page keeps the words it publishes?

### Carries

Signposts 1a 2a 3a 4a 5a 6a (forks/signposts.md). Earlier rule: `anchor-allocation.md` Anchor Words "An update run keeps each site's recorded words with its recorded link plan", whose reason in `issues/closed/satellite-client-links/client-link-texts/design.md` ("No code strips it: #1018 found the field never set") is false for live networks (#1059).

## Findings

Merged notes: slots/forks-merged.md (maps A, B, C). Rebuttals: slots/forks-rebuttal-B.md, slots/forks-rebuttal-C.md.

- Live look (5a): deployed commit ca21008b of MDConsultingNY/good-gene-medical, `seo/satellite-network/good-gene-chester-nj-2026-12/site-3/04-content/weave-manifest.json` client link "precision longevity medicine", partial_match, body (A, 2026-12-12). HEAD 77e8b8e7 holds pages rewritten to "Longevity Medicine" and no manifest client link (B).
- `deployed-snapshot.ts` copies the whole site root at deploy (A, B). `republish.ts` halts `REPUBLISH_BASELINE_MISSING` without a snapshot, so every republished site has one (C).
- `network-plan.ts` update branch copies the kept plan and changes only `url` (A, B, C). `bodyLinks` exists in `content-weaver-contract.ts` (A).
- Retained `briefs/home.json` hold the old URL and words; assembly takes the link from the brief (B, A).
- Client-host links under another URL are already told apart by host in `authoredClientLinkFindings` (C, `client-link-target/design.md`).

## Taken

A's pick under Full autopilot, 2026-12-12 (signpost 1a decided it):

The update branch of `network-plan.ts` reads each body-placed page of the deployed snapshot (`pages/<slug>.md`) with the existing `bodyLinks` parser and finds the links to the client's host. One link: its words go into that page's `client_link.anchor_text` and `body_link_planning.suggested_anchor`, beside the retargeted URL. No client-host link (refused or absent): the plan words stay. More than one: the run refuses with a named code naming the site and page. Footer links keep the plan words (they render from the plan). `anchor-allocation.md` Anchor Words is rewritten to say an update run carries each page's published words into the plan, not given an exception paragraph.

Reason: the published page is what the client sees (1a), copying exact words has one right answer, and the parser already exists. The deployed manifest holds the same words (C's D2 corrects A's earlier reason) but is a derived copy of the body.

Rejected: the deployed manifest (same value, derived record); evidence `client_anchor_text` (retired field); new judged words (1c not taken); matching only the exact kept URL (C: a trailing slash or www change would silently keep the shared words); B's fallback to the site-root page when no snapshot exists (republish refuses without a snapshot, so the branch would be dead).

Pitfalls removed: silent fallback on a URL variant (host match plus refusal on more than one link, done-criterion); damaged working trees like Good Gene's (the proof starts from a tree restored with the existing `admin-satellite-discard/scripts/discard-update.ts`, done-criterion, C's D3 route 2).

Dissent: none standing.

Correction 2026-12-12 (A, after the final-shape check, C X2): "links to the client's host" uses the existing subdomain-aware rule `isClientDomain` in `verify-network.ts` (`host === clientHost || host.endsWith('.' + clientHost)`), not plain equality, and the URL-variant done-criterion uses a `www.` link.

Correction 2026-12-12 (A, after leaf review B 1 and C R1): `isClientDomain` and its host helper move into `content-weaver-contract.ts`, exported, and `verify-network.ts` imports them unchanged; the match covers a `www.` link on a bare-host plan, not the reverse.
