# Map brief: area-facts-in-context (slots B, C)

You are a consultant on a chart in the framework repo `/home/ivan/Work/infra/tamdoma/framework`. Write an independent territory map. Do not read any other seat's map file under this chart's `slots/` folder.

## Task

Map the territory for turning the locked operator decision below into lifecycle leaves in the framework repo. Cover:

1. The material forks: each question whose answer changes what a leaf builds, with two or three options, what each could break or invite later, and your pick with its reason.
2. Practitioner questions: what an experienced implementer of this writer pipeline would ask before building.
3. Pitfalls over the work's lifetime, each with what removes it (a part of an option, a charting probe, a done-criterion, or a model's recorded choice).
4. The live surfaces: every framework file and function that states or enforces how `inputs.area_facts` rows are used on a page, with path and line.
5. Proof: how each outcome can be proven under the standing design (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, read whole), including whether a recorded model output replays any instruction file you would change, and so whether a paid re-record is needed.
6. Overlap with work already charted in other open charts (named below), and whether it is a real dependency (one leaf consumes another's output) or only file overlap.

## Intake and locks

- Intake (read whole): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/area-facts-in-context/INTAKE.md`
- Lock, the operator's decision (taken, never re-asked; findings against it only at the Fix bar, as facts with evidence and a concrete consequence): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/area-facts-in-context/forks/seed-decision-724.md`
- Session signposts (A's picks under full autopilot; they steer your picks): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/area-facts-in-context/forks/signposts.md`, section `## Taken` and the `Hard limits` paragraph. Notable: 3a fix where the wrong state is created, no new script gate on model output; 4a recordings, paid re-record only under an operator grant, deterministic work split from re-record work; 5a one leaf per independently checkable outcome; 6a consumer repos are evidence only, never edited.

## Live surfaces to start from (find others yourself)

- `.claude/skills/write-content/libraries/writer-brief.md` (framework copy; the consumer's local copy cited in the intake differs)
- `.claude/skills/write-content/subroutines/units/location-page.md`, `service-page.md`, `core-homepage.md`, `core-contact.md` (area rows rules)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 5b, `.claude/skills/write-content/scripts/allocate-area-facts.ts`, `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`
- `.claude/skills/write-batch/` and `.claude/skills/write-research-voc/` (facts/local.md producer)
- `.claude/skills/arch-create-wireframe/` (how a `local-area` section brief and operator topics reach the spec)
- Tests: `.claude/hooks/tests/local-area-facts.test.ts`, `area-facts-allocation.test.ts`, `client-voice-spine.test.ts`, `website-writer-context.test.ts`

## Other open charts touching the same text (read their named sections only)

- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/town-pages.md` (`## Taken`) and its leaf drafts under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-drafts/` (not handed off; they rewrite writer-brief § 4 and move an area rule into § 5).
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/place-pages/forks/area-facts.md` (`## Taken`) and `/home/ivan/Work/infra/tamdoma/framework/issues/chart/place-pages/slots/leaf-drafts/area-facts-follow-the-place/` (allocation, #719; not handed off).

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when you read process text. Cite evidence by path and line in your return.

## Return

Write your map to the exact path:

- slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/area-facts-in-context/slots/map-B.md`
- slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/area-facts-in-context/slots/map-C.md`

Keep it compact: numbered forks, pitfalls, surfaces with path:line, proof notes, overlap notes, and evidence tier and date for each outside claim. Do not edit any other file.

## Report step

After the return file is written, run: `hc send t1xr "done <your slot letter>: <your return path>"`
