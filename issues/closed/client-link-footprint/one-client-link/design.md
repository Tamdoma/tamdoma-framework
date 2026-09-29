# Design: one-client-link

## Binding decisions, verbatim

### Client link rule (framework chart client-link-footprint, operator 2026-09-28)
- Q1: "there should be only one link (either in the body or in the footer) per the entire website. If it's in the footer, then it's on all pages. If body, just the homepage." Supersedes plan-script criterion 6.
- QH ("2 - Networks up to 5 -> 1 footer link, networks up to 10 <- 2 footer links. 1 footer link for every 5 batch"): ceil(sites / 5) footer sites. Replaces QE-O1's "1 or 2".
- QJ ("2 - only the client, which is #1, should be linked to from the rank list item"): a review site's one client link is the client's #1 item in the rank list on its root top-N page, pointing to the client website. No other rank list item links anywhere. Review sites are never footer sites.
- QK-O1 ("qk - o1", correcting QJ's wrong premise that a review site's `/` is a top-N list): every review site has a homepage and several top-N lists. The planner picks one top-N list per review site, and only the client's #1 item on that list links the client website. The homepage and other lists carry no client link.
- QF-O1 (round 2, "2a"), narrowed by QJ: review pages never link the client's website except that one rank list item. Facts about the client cite another source or carry no link.
- Q2-O1: keep the anchor-type mix over planned client links, drop exact_match from the default mix. The writer phrases partial anchors and `anchor-text-probe.md` judges them.
- Q3-O1: at most one client-domain link per page, citations counted.
- Q4-O1 with QI-O1 ("1a"): the rule is for new networks. No v2 network has been built, so v2 changes outright with no old-rule path.

### Excluded decisions
- Dilutor anchors, source rejection and provider citation form (outbound-anchors Q1-O1, Q2-O1, QG-O1) belong to `readable-outbound-links`.

## Merge notes
(B) and (C) mark lines taken from slots/leaf-draft-review-B.md and -C.md. (C) D8 footer anchors limited to branded or naked was taken over (B) R4 writer-resolved footer anchors, because a site-wide footer has no page for a writer to phrase against. (B) R4's writer-resolved text was kept for `home` sites (final check F2). The rank marker is (C) final check F1. (B) R1 dual policy was dropped by QI-O1.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: criterion 8 runs the real plan, brief, assembly, verify, render and audit code. Only the writing session is replaced by checked-in content.
- Negative and edge cases: criterion 8 lists them. Edge sizes 1, 5, 6, 10 and 11 sites.
- End to end: criterion 8's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` 0.6.0 and its loader.
- `arch-plan-satellite-network`: link-allocator, network-plan planned total, peer accounting and append path, the 0.2.0 link-plan schema, the anchor allocation doc, and the e2e test.
- `write-satellite-content`: prepare-briefs, assemble-page, content-weaver-contract, finalize-network, verify-network, page-brief and manifest schemas, post-weave and repair instructions, page-kind instructions that mention the client link, tests.
- `write-satellite-batch/SKILL.md` assembly command.
- `dev-render-satellite`: current source and a new frozen version. `renderers/1.0.0` is read-only.
- `test-audit-satellite-network/scripts/audit-core.ts` client-link checks.
- The shutdown-side plan reader delivered by `repair-shutdown-deploy`, its tests: 0.2.0 support only.

Interface: the 0.2.0 link plan owns each site's destination, placement and anchor type, and the text of branded and naked anchors. A `home` site's partial anchor text is the writer's, recorded in page evidence. Briefs, assembly, verify, render, audit and shutdown read it.

Dependencies: blocked by `repair-shutdown-deploy`, which creates the shutdown-side plan reader. `readable-outbound-links` runs in parallel and owns provider and dilutor links. This leaf's verify and audit counts catch any client-domain link it leaves.

Exclusions:
- No change to legacy `write-network-link-plan` or frozen 0.3.0 networks. `legacy-route-retirement` keeps that skill's 0.1.0 schema for them.
- No change to dilutor or provider citation wording.
