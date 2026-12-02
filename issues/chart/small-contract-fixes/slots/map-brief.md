# Map brief: small-contract-fixes (slots B and C)

You are a consultant to a chart-issues door (seat A, hc terminal t1xr) under Full autopilot in /home/ivan/Work/infra/tamdoma/framework. Write your own independent territory map for this chart. Other seats map in parallel; you do not see their maps. Edit no file except your return file. Do not commit. This is a new chart; nothing from the emdash-suite-truth chart carries except the signposts.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Inputs

- Intake (two reports verbatim, operator words, A's findings): /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-contract-fixes/INTAKE.md
- Locks: the session's signposts, taken: /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-contract-fixes/forks/signposts.md (sections `## Taken` and `## Needs`). Binding here: 4a current product contract is truth, tests read the source; 5a fix at the owning boundary and remove the second copy, success derived from the result, the outcome check fixed before any preflight step is added; 6a reproduce on main first, close fixed reports; 7a no live outside changes, proofs use local runs, recorded output and read-only calls. Needs row N1 (VPS SSH env) is pending and conditional.
- Operator values (verbatim in INTAKE.md `## Source: operator door message 2026-12-01`): remove redundancy, no code stacked on code, reduce complexity, systems view.
- Live surfaces:
  - #949: `.claude/hooks/infrastructure/handoff-resolver.ts` (workspace injection into inputs), `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`, every other skill handoff schema that closes `inputs` (`unevaluatedProperties`/`additionalProperties: false`), resolver tests, and the history of #451 (git log -S / grep).
  - #952: `integrations/seo-spider/shared.ts` (doctor steps, `writeManifest`), `integrations/seo-spider/commands/{pull,doctor,resolve}.ts`, the seo-spider tests, and the consumer of the manifest/export in `.claude/skills/test-audit-technical-seo/` (its C2 `CRAWL_FAILED` check).
  - `issues/config.yaml` (checks), `learnings/LESSONS.md`.

## Task

Map the territory, proportional to two small defects:

1. Current state on main (HEAD 01b06a57e2 or later): does each report still reproduce? Show it with a local run or a code read with path and function.
2. #949: where is the one owner of "which inputs a skill's handoff accepts"? Which skills read `inputs.workspace`, which schemas reject it, and what is the smallest change that removes the class (the producer adds only what the consumer's schema accepts, or the workspace travels outside `inputs`, or the schema accepts it). Name what each option breaks or invites later.
3. #952: where should success be derived (manifest status, pull `ok`, both), what result fields prove a crawl reached URLs, and is a doctor DNS/HTTP step still needed once the outcome is derived (signpost 5a: outcome check first; N1 pending). Name any second copy of the "crawl reached nothing" rule (the skill's C2 check) that the fix should remove or reuse.
4. Material forks with options, your pick, and what each option could break or invite later.
5. Pitfalls over the work's lifetime and what removes each.
6. Proposed split into leaves (independently checkable outcomes; only real dependencies ordered).

Keep it under 100 lines, facts with path or command evidence. Keep logs under /tmp or your scratch, not in the repo.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/small-contract-fixes/slots/map-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
