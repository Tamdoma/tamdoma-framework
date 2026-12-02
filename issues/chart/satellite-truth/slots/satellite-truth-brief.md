# Brief: satellite-truth fork notes (blind)

You are a consultant on chart satellite-truth in the framework repo /home/ivan/Work/infra/tamdoma/framework. Write your own blind notes on the fork below. Other seats work independently; you see none of their notes for this fork.

## Read

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/INTAKE.md (reports #998, #999, #990, #994, verbatim).
- The fork, with its four questions, options and carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/forks/satellite-truth.md (sections `## Question` and `### Carries` only).
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/forks/signposts.md `## Taken` and the correction line at the end of `## Needs`.
- Live surfaces to inspect yourself (all under /home/ivan/Work/infra/tamdoma/framework/.claude): `skills/write-satellite-content/scripts/content-weaver-contract.ts` (`urlHost`, `providerByWebsiteHost`, `PROVIDER_WEBSITE_LINKED`), `skills/arch-discover-providers/scripts/build-providers.ts` (`matchField`, `stripWww`), `skills/arch-discover-providers/scripts/build-pools.ts`, `skills/arch-discover-providers/scripts/dilutor-fit.ts`, `skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`, `skills/_shared/scripts/site-draws.ts` (`readPlanCitations`), the consumers of `00-network/citations.json` (topic-facts, prepare-briefs, verify-network), `skills/admin-satellite-approve/scripts/resolve-gate.ts`, `workspaces/seo/satellite-network/scripts/satellite-ledger.ts`, `skills/test-audit-satellite-network/scripts/audit-core.ts` (`satelliteConfigSchemaDefault` use), `workflow/scripts/check-satellite-live-replay.ts` (`checkTrap`), `workflow/scripts/lib/satellite-replay-fetch-trap.ts`, `workflow/scripts/lib/satellite-replay-consumer.ts` (`readTrapHits`), and the two lesson histories under /home/ivan/Work/infra/tamdoma/framework/learnings/history/ named in the carries.

## Task

For each question Q1 to Q4, write notes in five parts: your pick with its reason and cost; each rejected option with its reason; the evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date; the pitfalls with what removes each; and any question you would ask that the fork does not ask. Weigh each option by the operator's words in the carries: remove the complexity that causes the issue first, add code only when complexity is not the cause. You may propose an option the fork does not list. For Q1, say whether any citation consumer legitimately needs a provider-site URL (for example topic-facts excerpts or review pages), since that decides whether citations can drop them at the source.

Free probes are welcome (bun 1.4.5 is installed). Run every probe in the background in a scratch folder outside the repo, never inside the framework checkout, and open no visible window. Paid launches are not needed.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/slots/satellite-truth-<your slot letter>.md (B writes satellite-truth-B.md, C writes satellite-truth-C.md). Then run:

hc send t1xr "done <your slot letter>: <absolute return path>"
