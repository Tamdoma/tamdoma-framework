# Brief: opening map, chart review-metadata-suffix

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question is settled, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `46f03ccc3a`).

## Task

Write your own territory map for this chart. Working statement: in a website copy review, the lane text says the reviewer keeps "the single `<!-- METADATA -->` delimiter and everything the brief places after it" byte-identical, and the check that runs after the review (`check-review-edit.ts`) only counts the delimiter lines. A changed value after the delimiter passes. The chart decides what happens to that gap.

Words: a "website page" is one markdown file a writer produced under the pages dir. The "suffix" is the text after the one `<!-- METADATA -->` line in that file. The "review" is the `write-review-copy` skill, which edits finished copy in place. The "review-edit check" is `check-review-edit.ts`: `record` stores what must stay before the edit, `check` compares after it.

The map holds, grounded in code and files you inspected:

1. The defect. Reproduce it with a pure-function call or a CLI run in a temp folder outside the checkout, and say exactly what `compareLane` returns when only a suffix value changes. Say what else in a website page the check does not compare (text between sections, heading lines, order of approved spans, a moved delimiter, a suffix that moved above the delimiter).
2. What the suffix holds and who writes it. Name each field the writer brief and the page contracts place after the delimiter (meta mapping, title, description, handoff notes, anything else), with the file and section that defines it.
3. Every reader of the suffix after the review. Who parses the text after the delimiter (extract steps, meta-tag steps, design or build steps, checkers, gates, hashes, staleness records), in which phase, and what each does with a changed value. Say whether any later check compares the suffix with an earlier copy or hashes it, so that a changed suffix is caught anyway. The report says this was not inspected.
4. The harm in a real run. Say what a site ends up with if a review changes a suffix value today, end to end. Then look at the evidence: the recorded review runs under `.claude/hooks/tests/fixtures/client-voice-spine/` hold before and after trees. Say whether any recorded review ever changed a suffix, and whether any recorded review left a suffix value wrong that its own body edit made stale (for example a body price or claim corrected while the meta description after the delimiter still repeats the old one). Say how likely a reviewing model is to touch the suffix, and from what you judge that.
5. The reviewer side. What the review skill and the website lane tell the model about the suffix (all places, not only Process step 3), and what the model sees when the check refuses (the finding line and the repair path). Say whether the instruction and the check state the same rule today for each of the four kept things (frontmatter, section markers, delimiter and suffix, approved spans).
6. Whether the rule earns its place. The session's direction (see signposts) is: a blocking check names the outcome it prevents and one valid variation it accepts, and a rule that does not earn its place is deleted with its check and its instruction text. Apply that to "the suffix stays byte-identical" and to the existing `metadata_delimiter` count finding. Name the outcome a byte-identical suffix would prevent. Name any valid review edit it would refuse: think of a claim the review removes from the body as unsupported while the same claim sits in a meta description after the delimiter. Say what still catches a damaged suffix if no check compares it.
7. The shapes a fix could take, with what each could break or invite later, not only now. At least: compare the suffix bytes in the check; compare only parts of the suffix; narrow the lane text so it promises only what the check enforces; let the review edit the suffix under a stated rule; delete the suffix promise and the delimiter count together. Name others you find. Say which shape removes the whole class (instruction and check disagreeing about what stays) rather than this one case.
8. Sibling gaps of the same class in this script and its lane texts: every "keep" or "never edit" promise in `lanes/website.md`, `lanes/landing.md`, `lanes/pitch.md`, `lanes/satellite.md` and the skill's SKILL.md, set beside what `comparePage` compares for that lane. List each promise with no comparison and each comparison with no promise, with file and function, and say whether it is a real gap.
9. Every test, fixture, recording and gate that pins the check's output or the record file shape (`before.json` with `metadata_delimiters`), and what each fix shape would turn red. Say whether any fix changes a model-facing input (lane text, SKILL.md, a finding line a repair worker reads) and whether that could make a recording stale. A changed model-facing input can require a paid re-record.
10. Sites already built or in flight. Say whether a stricter check could refuse a review that passed before, whether a stored `before.json` from an older run could meet the new check, and where such files live.
11. The material forks, the questions a practitioner would ask, and the pitfalls over the lifetime of the change.
12. The split you would propose, and whether the working statement is the right change at all. Name a simpler change if you find one. Say plainly if the gap is too small to be worth a change.

This is your own position. Mark each claim with the file and function you read, or say that you did not check it.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/INTAKE.md`. The report under `## Source: Tamdoma/tamdoma-framework#597` is unverified.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Cheap paid tests are allowed with operator approval per call, inside a USD 15 cap for the whole session. This repo only. A site still being built must be able to receive fixes, and a live one stays as it is. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- The check-retirement decision the signposts cite: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md`, section `## Taken`.
- Earlier charts that look related by name and were not read for this chart yet. Their taken decisions may stand as locks. Each is a folder under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` with a `CHART.md` whose `## Forks taken` section lists the settled answers: `writer-checker-rule-source` (its slot B map found this gap, section W4), `review-prep-contract`, `review-freshness`, `review-gate-log`, `copy-judgment-convergence`, `website-checkers`, `agent-latitude`. Leaves that built the review check may sit under `issues/closed/`. Say which decisions bind this chart and which this chart would have to change.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Search it for `METADATA`, `review`, `byte-identical`, `suffix`, `meta mapping`. Lessons are observations, not rules.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-review-copy/scripts/check-review-edit.ts`: `websitePage`, `comparePage`, `compareLane`, `recordLane` and the CLI.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-review-copy/SKILL.md` and `subroutines/lanes/website.md`, `landing.md`, `pitch.md`, `satellite.md`: the reviewer's instructions.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/constants/metadata-boundary.json` and `section-markers.json`: the delimiter and marker constants. Their other readers are part of the task.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-content/libraries/writer-brief.md` and `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-content/kit/contracts.md`: what the writer places after the delimiter.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/review-copy-edit.test.ts`, `check-review-edit-selection.test.ts`, `client-voice-spine.test.ts`, `local-area-facts.test.ts`: the tests.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/fixtures/client-voice-spine/` (`review/website/`, `local/recording/review/`, `review-plants.ts`, `scripts/capture-review.ts`, `scripts/capture-website.ts`, `scripts/capture-local.ts`): recorded review runs, their `before.json` records and the capture scripts.
- `/home/ivan/Work/infra/tamdoma/framework/package.json`: the verify lanes and the scripts they name.

These are starting points. Other readers and writers may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/map-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/map-B.md"
```
