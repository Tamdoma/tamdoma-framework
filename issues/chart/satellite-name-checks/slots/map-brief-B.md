# Opening map brief: satellite-name-checks, slot B

You are consultant slot B for the chart door (slot A) of chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-name-checks. Work blind: do not read any other slot's map file under that chart's slots/ folder.

## Task

Write an independent territory map for this chart's destination: satellite proper-noun and methodology checks accept sourced names and print the ranking criterion in reader form, so verify and content assembly stop rejecting sourced text (#318, #319, #328). Cover:
1. Whether the three reports belong together in this chart or should be regrouped, and whether any part is already fixed on framework main (check git history and the live code, not only the reports, which cite consumer copies at older releases).
2. The material forks: each decision that changes the outcome, with the options and what each could break or invite later, not only now. Examples to test, not to accept: what the reader-facing form of the ranking criterion is and who produces it (a label field written by arch-discover-providers next to the machine key, a framework-owned map from known keys to phrases, or a relaxed methodology check that accepts any description); whether the methodology check stays a verbatim string match at all; whether the criterion's capitalized runs enter the allowlist or the methodology sentence is exempt from the proper-noun check; which names inside provider facts may enter the allowlist (whole fact text, extracted capitalized runs, or a declared names field) and how that keeps the check from becoming a no-op; how already-prepared briefs pick up an allowlist change given that briefs bake proper_noun_allowlist at prep time and verify rebuilds it (writer and checker sharing one rule); and what happens to existing providers.json files that hold a key-only criterion or a prose criterion.
3. Questions an experienced practitioner would ask (named-entity gating for generated copy, frozen dossier contracts, migration of already-built networks).
4. Pitfalls over the work's lifetime and what removes each (a part of an option, a probe before handoff, a done-criterion, or an operator step).
5. Your recommended split into leaves (one independently checkable outcome per leaf) and any real dependency between them.
6. Evidence per claim with tier (operator, practitioner, better-than-training, model-knowledge), source path plus function name or URL, and date read.

Keep it compact. This repository's mechanism claims cite the inspected file and function.

## Inputs

- Intake (operator words and GitHub reports #318, #319, #328, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-name-checks/INTAKE.md
- Live surface (framework repo /home/ivan/Work/infra/tamdoma/framework, under .claude/skills/): write-satellite-content/scripts/content-weaver-contract.ts (buildReviewProperNounAllowlist, buildPageProperNounAllowlist, assertKnownProperNouns, assertMethodologyNote, the check list that calls them, the ranking type and its parser), write-satellite-content/scripts/assemble-page.ts (its per-paragraph proper-noun rule), prepare-briefs.ts, verify-network.ts, the writer instructions under write-satellite-content/ and write-satellite-batch/ that tell the model how to write the methodology note and which names it may use, arch-discover-providers/scripts/build-providers.ts and its subroutines (where ranking.criterion and provider facts are produced), dev-render-satellite/scripts/render-page.ts, and the tests beside these scripts.
- Lessons to weigh: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md, in particular any line about writer and checker sharing one rule, and any line about proper nouns or allowlists.
- Existing locks: none on this chart. Destination repo is framework; leaves edit only TypeScript (never .js) and markdown skill text, and never paths under issues/. Autopilot is on: no human approvals are available inside a leaf. Other open leaves on satellite surfaces live under /home/ivan/Work/infra/tamdoma/framework/issues/open/; say whether this chart's work collides with any of them.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the scripts and writer instructions above are the subject here). Name sections, never line ranges, when you read process text.

## Return

Write your map to exactly this path, and nothing else: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-name-checks/slots/map-B.md
Do not edit any other file.
