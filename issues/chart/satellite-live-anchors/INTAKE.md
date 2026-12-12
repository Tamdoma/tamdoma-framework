# Intake: satellite-live-anchors

## Scope

#1059: update runs keep live client-link words. One issue, two parallel leaves (update-keeps-live-anchors, update-skips-link-word-fit).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1059
- Operator: door message 2026-12-12 (switch-on)

## Source: Tamdoma/tamdoma-framework#1059

# Satellite update run rewrites per-site client link text on live pages to the recorded link-plan words: 3 Good Gene homepages go back to one shared "Longevity Medicine"

Source: Tamdoma/tamdoma-framework#1059
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1059

Origin repo: MDConsultingNY/good-gene-medical

Unverified intake.

## Observation

Network `good-gene-chester-nj-2026-12` is live (10 sites). During the original walk the operator gave every site its own client link text (#1018). Sites 3, 8 and 9 are partial_match home sites, and their live homepages carry:

| Site | Live link text (deployed snapshot `04-content/pages/home.md`) |
|---|---|
| site-3 | precision longevity medicine |
| site-8 | longevity medicine in Chester, NJ |
| site-9 | personalized longevity medicine |

Those per-page words were carried by the `client_anchor_text` field in each page's `04-content/evidence/home.json`. Each site's recorded `04-content/link-plan.json` still says `anchor_text: "Longevity Medicine"` for all three.

On release `239a6ae8`, the relink route from #1048 ran (client_target_url set, `/satellite-republish` on all 10 sites, plain blueprint entry). content-finalize first halted `EVIDENCE_UNSTAMPED` on those 3 home pages, because the current evidence schema rejects `client_anchor_text`. The documented recovery for retained keep-set pages removed the field and set the anchor to the planned words. Result: all three homepages now link with the same text, "Longevity Medicine". That is the repeat #1018 was filed to remove. The walk is paused at content-review, and nothing has been redeployed.

In the same walk, network-research froze new judged `client_links` words for sites 2, 3, 4, 8, 9 and 10 in `00-network/dilutor-eligibility.json` (for example site-3 "hormone testing and optimization clinic"). Per `anchor-allocation.md` ("An update run keeps each site's recorded words with its recorded link plan"), the update plan does not use them. So neither the live words nor the new judged words reach the page.

## Location

satellite-network-v2 update cycle on a network recorded before the #1018 fix: `write-satellite-content` finalize (`subroutines/phases/finalize.md`, EVIDENCE_UNSTAMPED recovery), `arch-plan-satellite-network/anchor-allocation.md` (Anchor Words), `scripts/link-allocator.ts:346`.

## Reproduction

1. Take a live network whose page evidence carries `client_anchor_text` that differs from `link-plan.json` `anchor_text`.
2. Open an update cycle (`/satellite-republish`) and walk to content-finalize.
3. Finalize halts `EVIDENCE_UNSTAMPED`, and the documented recovery swaps the live words for the link-plan words.

Frequency: every live network that took per-page anchor words before the #1018 fix.

## Expected behavior

An update run keeps the link text each live page actually publishes, or moves those words into the recorded link plan. It should never fall back to the shared pre-#1018 words.

## Urgency

Blocks the Good Gene relink (#1048 route). The client wants the PBN links on the location page. Workarounds are hand-editing link-plan.json and the pages (framework files), or accepting duplicate link text on 3 sites. The operator rejected both and is waiting for a fix.

## Suspected cause

Suspected: #1018's fix moved anchor words into the plan (`dilutor-eligibility.json` `client_links` for fresh plans) and removed the per-page `client_anchor_text` evidence field. Update runs keep the recorded link-plan words, which on pre-fix networks are the old shared words. Nothing migrates the live per-page words into the recorded link plan.

Whose view: agent.
Files read: `arch-plan-satellite-network/anchor-allocation.md` (Anchor Words), `write-satellite-content/subroutines/phases/finalize.md:32,44`, the finalize log `.spec/workspaces/seo/logs/writing/write-satellite-content/2026-12-10-content-finalize-relink.md`, deployed snapshot vs current `pages/home.md` for sites 3, 8 and 9, and `link-plan.json` for all 10 sites. These are vendored copies at release `239a6ae8`.
Not inspected: the evidence schema source, and whether verify would also flag the changed words.
Related reports: Tamdoma/tamdoma-framework#1018 (closed; the original anchor repeat, whose fix removed the per-page field), Tamdoma/tamdoma-framework#1048 (closed; the relink route this run used).

## Source: operator door message 2026-12-12 (switch-on)

Check all the issues that I just pulled but remember where we stopped. Consolidate and discuss with the subagents, please. Full autopilot mode. Run akrogon next after each handoff. For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view. Full autopilot, I'm going to sleep.

## Agent findings

Shared opening map 2026-12-12: slots/map-A.md, map-B.md, map-C.md; merged forks slots/forks-merged.md. Live look: Good Gene deployed commit ca21008b site-3 manifest holds "precision longevity medicine"; HEAD 77e8b8e7 pages already rewritten to "Longevity Medicine" (B).
