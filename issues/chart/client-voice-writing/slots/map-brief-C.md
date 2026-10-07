# Opening territory map brief (slot C, blind)

You are slot C, an independent consultant in a chart-issues door. Slot A (the door) and the other slot map the same territory at the same time. Do not read any file named map-A.md, map-B.md or map-C.md in this folder. Edit no file except your return file.

## Operator intake (verbatim, 2026-10-07)

"Okay, look at the latest issues that were pulled, not the ones that are already in the process. This is the category of issues that has to do with content writing and the problem of over constraining the new modern models like Opus 5.5 and onnet 5.5. I want you to go through all these issues, analyze them, and then basically follow my intent, which is this: All of the constraints and for example the library and the blueprints or everything else around the writing aspect of the framework were written for older models. I realize that Im over constraining them now, which produces terrible results. I want to go through everything and remove all the constraints that are there. Basically, my thought is that the content should be written from the client's voice, which is in the shared business folder. Later on, I will add an actual framework on what sections actually need to be on the page from the SEO aspect, but I dont want to touch the mechanical parts of the sentences anymore as long as they are clear. So the voice will come from the client and the writing style we will use Joanna Wiebe's voice of customer type of writing based on her copyhackers teachings. For everything else, there will be no constraints like the SEO conversion blueprint or all these deterministic stops that make the model be expensive and slow And produce terrible slop that it does right now.I need you to create a detailed mapping of the territory because this is the very important change we are introducing."

## Seeds in scope (read in full)

- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/187-write-content-service-copy-repeats-one.md (the main report, with revision log R1-R27 of a site-local test of this exact intent)
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/189-write-content-fact-checking-runs-as.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/188-write-satellite-publish-cadence-cannot.md (decide whether it belongs to this category or is off route)
- Also scan the other newest seeds 176-194 in the same folder and name any other that belongs to this category.

## Live surfaces

- Framework (destination, registered repo): /home/ivan/Work/infra/tamdoma/framework. Writing surface includes, at least: .claude/skills/write-* and cast-*, .claude/skills/write-content (SKILL.md, kit/, libraries/, subroutines/), .claude/skills/_shared/libraries (copywriting, conversion-copy.md, persuasion-doctrine, humanizer-contract, humanizer-validator, seo-conversion-manual.md, r1-r7-execution-method.md, usability-readability.md, journey-strategy-*), .claude/skills/_principles/principles-write.md, .claude/skills/test-audit-deliverable/libraries/rules/writing.md, the blueprints that schedule writing and content-quality phases, writing hooks (for example a paragraph-rhythm pre-write hook), and package.json validators/test scripts (validators:*, test:content-quality). Find the rest yourself, including design and dev skills that impose sentence rules on copy.
- Consumer repo holding the site-local test of the intent (read only): "/home/ivan/Work/personal/MDConsultingNY/Archival Aesthetics". Its vendored .claude carries the stripped v2 writing brief (write-content/kit/quickref.md v2.0.0) and the R11 removals. Compare it against the framework to see what the test removed and kept, and what it broke.
- Client voice source: .spec/shared/business/ in a consumer (brand/voice.md, goals/audience.md and so on).

## Locks (in-flight leaves that touch the same files; do not plan to redo their work)

- workflow-point-repairs/apply-change-routes: retires write-content's mixed targeted route and adds an apply-change route.
- composition-contract leaves (agent-content-extraction, candidate-binding-check, finished-site-review, family-membership-resolver, hero-role-fields): change write-content kit/contracts.md:331-342, kit/templates.md:289-296 and read the writer manifest and H1 contract.
- analytics-setup/privacy-context-record: write-content legal-page.md and extract-unit-specs.md:593.
- placeholder-scope/placeholder-binding-scope: test-audit-deliverable completion judgment.
- repair-owners/gate-run-receipts: the content-quality gate keeps working through receipt readers.
Leaf contracts are under /home/ivan/Work/infra/tamdoma/framework/issues/open/<issue>/<leaf>/.

## Task

Write your own territory map. Ground every claim in inspected files with path:line. Cover:
1. An inventory of every constraint on writing: rule, file:line, what it forces, and your class: remove, keep as structural necessity (downstream parser or render needs it), or unclear. Include scripts, hooks, phases and audits, not only prose rules.
2. What must stay so the pipeline still works (frontmatter, section markers, manifest, JSON shapes and so on), with the consumer that needs each.
3. The material forks the operator must decide, each with options, what each option could break or invite later, and your pick.
4. Practitioner questions: what Joanna Wiebe / Copyhackers voice-of-customer method actually needs as input (customer words, reviews, interviews), what the shared business folder holds today, and what happens when it holds no customer words (#187 R12). Cite outside sources with URL and date read, or say the search found nothing stronger.
5. Pitfalls over the work's lifetime, including what the R1-R26 log shows about over-correction and ban generalization, the cost/loop problem in #189, and the operator's planned later SEO section framework.
6. How the work splits into destinations and leaves, and which dependencies are real.

Be detailed; this is the most important change in the framework right now. Use codes F1.. for findings, K1.. for forks, P1.. for pitfalls.

Write to /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b689b695-5ee7-422b-bbeb-ff7594f7056d/scratchpad/content/map-C.md. Reply only "done".
