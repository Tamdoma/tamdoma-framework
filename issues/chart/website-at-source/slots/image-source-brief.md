# Fork notes brief: website-at-source / image-source (slots B and C)

You are a consultant to chart door A (t1xr). Write blind notes for one fork. A and the other consultant work the same fork independently and see nothing of each other until all finish. You start with an empty context: this brief is all you are given.

## Permitted context

- Operator words: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/website-at-source/INTAKE.md` section `## Source: operator 2026-11-23 /chart-issues`.
- Sources of this fork: same INTAKE.md, sections `## Source: Tamdoma/tamdoma-framework#840`, `#841`, `#842`, `#845` and `#846`.
- The fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/website-at-source/forks/image-source.md` (`## Question` and `### Carries`).
- Carries and locks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/website-at-source/forks/signposts.md` sections `## Taken` and `## Needs` (binding: 1a, 3a, 4a, 5a, 8a); the seed decision forks `forks/seed-838.md`, `seed-839.md` (`## Taken`, locked: the fix verified on Buffalo becomes canonical, fixed at the step that makes the defect); CHART.md `## Destination` in the same chart folder.
- Opening map evidence, already shared across slots: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/map-merged.md` sections `## System model`, `## Groups and smallest change (removal first)` (G4 only) and `## Rebuttals applied` (any #838 or #839 line). Read no other file under any chart's `slots/`.
- Related forks in the same chart (read only to avoid overlap): `forks/kit-chrome.md` (taken 2026-11-23, read `## Taken` as a lock for this fork), `forks/page-copy.md`.
- Live surface: the framework repo at HEAD (`/home/ivan/Work/infra/tamdoma/framework`), its git history, and `learnings/LESSONS.md`.
- Port source, read only: the Buffalo walk at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators` (site under `website/src/`, walk records under `.spec/workspaces/website/` and `.temp/`, notably `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` `## Handoff Notes` and the final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md`).

## Question

The two questions Q1-Q2 in `forks/image-source.md` `## Question`. Also judge whether the deterministic pool pick in `image-slot-assignment.ts assign` (first unclaimed photo by `source_path` order) is itself a script standing in for a model's choice of which photo fits a slot, and what removing or keeping it costs. Think as a systems thinker: name the step that makes each defect and the later step that catches it today (the late sensor), and prefer the change that removes the fragile part over one that guards it. For each question say what the verified Buffalo fix is (file and lines) and which part of it becomes canonical in which framework file. Check every consumer of a contract you would change (composition contract and validators, `image-slot-assignment.ts` assign and check, `family-membership.ts`, dev-build-astro image-prop-wiring and media-asset-integration, test-audit-design-impeccable composition-slot-audit, design-create-components coverage verifier, recorded fixtures) before picking.

## Note format

Per question, five parts: your pick with reason and cost; each rejected option with its reason; evidence with tier (`operator`, `practitioner`, `better-than-training`, `model-knowledge`), source (path:line, commit, log line, URL) and date read; pitfalls with what removes each (a part of the option, a charting probe, a leaf done-criterion, or a named operator step); any question you would ask that the fork does not. Also say, per question, which leaf you would put it in and whether it depends on another question's leaf (only a real dependency, never file overlap). Removal before addition. No test as a fix beyond a done-criterion proof, no limit or timeout raise, no count, share, keyword or text-match proxy for a model's choice (standing design's model-choice line: a script decides only what has one right answer from a named source). Name any recorded fixture a change would make stale and whether its re-record needs a paid launch. At most 2000 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. No paid launches, live outside calls or full verify. Single focused test files are allowed.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/website-at-source/slots/image-source-<B or C>.md`, then run `hc send t1xr "done <B or C>: <return path>"`.
