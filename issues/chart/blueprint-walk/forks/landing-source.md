# Landing source

## Question
Q1: copy prep, copy verify and composition maps require a wireframe, an IA file and a write-content manifest that the advertising-landing-page walk never produces (#259, #260, #273). Where do they get section structure and the page list?
- (a) Native landing inputs: the prep packet and section sequence plus one landing census.
- (b) Add wireframe or IA phases to the landing blueprint.
- (c) Make landing write write-content-style IA, spec and manifest artifacts.
- (d) Make the fields optional, or alias the campaign brief as the wireframe.

## Findings
See [merged](../slots/forks-merged.md) System view and Q1, Q4, and B's map F2 to F4.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Option (a) (A,B). Copy prep takes campaign, business and research inputs and writes `prep/section-sequence.md`. Execution, section drafting, named-proof checks and repair read that sequence as the single section authority. A supported direct wireframe call stays an explicit mode, never a silent pick of whichever file exists (B).
2. One landing census reads the landing deliverables: the base page, the variants present, the declared legal pages as SECONDARY, and the section sequence. Verify and composition both use it, and composition feeds it into the existing family rule (`family-membership.ts:49`, `:75`) (B, A adopts).
3. Scope (B, A adopts): no variants is a valid empty variant scope. A missing base page, sequence or required legal page fails. Routes follow the existing offer contract (`dev-build-astro/subroutines/prep/offer-reservation.md:84-85`), never filenames.
4. Rejected: (b) (A,B: the blueprint omits these phases on purpose, `advertising-landing-page.md:1355-1357`), (c) (B: it changes the separate landing pipeline and adds redundant artifacts), (d) (A,B: body and section procedures still need a wireframe, `write-draft-landing-copy/SKILL.md:201`, `sections/hero.md:19`).

Dissent: none open.

2026-10-17 correction to items 2 and 3, A's under autopilot after [B's leaf review](../slots/leaf-review-B.md) F3, F4 and F6:
- Variant pages leave this chart (A). The landing writer writes no variant pages and no alternatives bundle (`write-draft-landing-copy/SKILL.md:300-303`), though the blueprint lists `landing-page-variants.md` (`advertising-landing-page.md:553`, `:567`). No input selects which variant IDs publish, and reservation needs at least one (`dev-build-astro/scripts/reserve-offer.ts:108`). The census reads the base page, the legal pages and the sequence, and reports no variant pages. Composition plans the base page and the legal pages. The variant chain goes to the operator as a new seed, and producer-walk-check lists the bundle as an output with no producer (A).
- Offer routes come from the existing route calculation in `reserve-offer.ts:72-80`, shared as a pure function, so composition never reserves and no second route list exists (A,B).
- Copy verify fails with findings naming page, section and the landing producer. No landing repair loop is added: the landing writer has no repair entry and the copy-verify phase declares no `repairs_with`, so a repair loop is new work (A). The writing checks that read the write-content manifest, coverage and proper-noun consistency, read landing pages through the census (A,B).

## Proofs
- Operation: a `claude -p` session launched with the argv `launchSkillSession` builds (`.claude/workflow/scripts/lib/session-trace.ts:162-172`, `skipPermissions: false`).
- Command: `claude -p --output-format json --model claude-haiku-5-5 --effort low "Reply with the single word READY." --allowedTools Skill`, cwd a fresh scratch git folder.
- Identity: the operator's local Claude Code login, run by slot A. Version: Claude Code 2.1.302. Date: 2026-10-17T20:30:27Z.
- Result: exit 0, `is_error: false`, `subtype: success`, result `READY`, 1369 ms, $0.0043, session 8d77ba5d-b19d-42be-b450-890de8ccb235. Saved at [probes/claude-p-launch.json](../probes/claude-p-launch.json). Stderr held only the no-stdin warning.
- Cleanup: the scratch folder was removed. No resource was created.
- Limits: it proves the launch flags and login work on this host version. It does not prove a skill run inside a consumer copy, the capture scripts, or model output quality. The landing recordings (`landing/happy/meta.json`, Claude Code 2.1.294) are the earlier real skill runs.
