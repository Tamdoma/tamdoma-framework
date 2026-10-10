# Brief: voc-research-step

## What
A new phase, `info-gathering-research`, runs right after `info-gathering` in the local, national and ecommerce website blueprints and in the landing blueprint. One new single-purpose skill owns it, named under the `[prefix]-[name]` convention and pinned to claude-opus-5-5/medium.

The skill:
- Finds where the target customers talk. That means the client's and competitors' reviews, forums, Reddit and other places they gather, local only when the business is local.
- Saves verbatim customer quotes to `/.spec/shared/business/voc/research.md`. Each entry has the quote, source URL, context, retrieval date, source tag (client, competitor, market) and Copyhackers bucket (pains, desired outcomes, what else they tried, triggers to buy, objections).
- Records the offer, audience and market scope the file was built from. It reuses the file when they are unchanged, refreshes on change or on operator request, logs which, and keeps the old file until a replacement succeeds.
- Records the sources tried and why when it finds no usable quotes. Writing then stops for the operator.

It saves the file through the write rule and the exact `outputs.business_paths[]` window from business-output-authority, (B) with `voc/research.md` in its own `produces`. Website prep (from website-writing-brief) lists the file in `source_paths`, and the landing writer (from landing-writing-brief) reads it, so writers get the quotes whole. Testimonials live at one path, `customers/testimonials.md`. Landing's inference paths and its owner-written `voc/` inputs go away.

## Why
The client folder has owner voice but zero customer words (`media/testimonials.md` says "none"). Wiebe's method starts from mined customer language, and nothing in the framework produces it (`skill-dependencies.yaml:43-55` producer null).

## Done-criteria
1. LBW, NBW, ECOM and landing each run `info-gathering-research` directly after `info-gathering`. It is `checkpoint: false` on the website blueprints and `checkpoint: true` on landing. journey-strategy-buildout's anchor sits after the new phase, and its R0 harvest reuses the file.
2. A real run on the website fixture writes `voc/research.md` with every entry carrying all six fields and the scope snapshot. A second run with unchanged scope reuses the file and logs reuse. A changed offer refreshes it, and the old file stays until the new one is complete.
3. A run that finds nothing usable saves the sources tried and why. Website prep and the landing writer then stop for the operator, and continue without customer words only with the operator's recorded approval.
4. Website prep lists `voc/research.md` in `source_paths`, and a batch worker reads it. The landing writer reads it through a `voc_research_path` row in business-data-discovery, with its own producer. `business_data_path` keeps producer null.
5. Testimonials are read from `customers/testimonials.md` only. The LBW tree no longer lists `media/testimonials.md`, and landing no longer lists `voc/testimonials.md`. Landing's inference paths (write-draft-landing-copy SKILL.md `### Step 2: VOC Research Assembly` "If `voc_data` NOT provided" branch and the `extraction/voc-phrases` row's "or infer from context", `voc-research-synthesis.md:16-17,25`) (C) and its owner-written `voc/` inputs (advertising-landing-page.md:385-395) are gone. domain-routing.md:54 no longer gives VOC research to landing copy.
6. Phase 1 text in all four blueprints says the business inputs come from the operator, or from the agent when asked. The user-phase-gate header and message match.
7. `voc-mining.md` is the one method file. It holds the entry fields and keeps its :76 rule that inferred phrasing is a labelled hypothesis, never a quote. The skill names source types, not tools, so a later `integrations/dataforseo/` plugs in with no change to the skill, its tests or the file format.
8. The new skill is pinned claude-opus-5-5/medium, with an oracle row on basis `operator-2026-10-07`. Adding or removing a pinned skill or phase needs no hand-edited skill count, effort count or phase index. (A) New PCC rows are added without renumbering.
9. Spine stage 2 (research, default route) and the stage 3 research entry in `source_paths` are recorded from one real run on the website fixture at claude-opus-5-5/medium, with the child's model and effort proven from its transcript, (C) and replayed in `bun run hooks:selftest`. The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)
