# Design: readable-project-name

## Binding decisions, verbatim

### Signposts (issues/chart/site-check-truth/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-17, not operator words: 1a 2a 3a 4a 5a.

1a by the operator's word "consolidate". 2a by the evidence. 3a and 4a by the operator's words quoted in Q3. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a a full process for a half-fixed report; 2a evidence lost while small work lands; 3a one more exception per token; 4a a second path kept in step forever; 5a leftovers at an outside service.

Nothing dropped.

What they mean here: 3a, build the name from facts the runner already reads and add no second config read or host parser. 5a, free local proofs only, no Prime call. 1a, 2a and 4a order or close other work and do not bind this leaf.

### Readable Prime project name, seed decision (issues/chart/prime-project-name/forks/name-decision.md `## Taken`)

## Operator decision (Rudolf Novak, 2026-12-17)

- The Prime Indexer project name must be human readable and follow a what-who(-when) pattern, for example `PBN - JC Signature Aesthetics - 12/2026`, or only what and who (`PBN - JC Signature Aesthetics`), because the project can be reused later to index additional pages.

seed decision from Tamdoma/tamdoma-framework#1084, taken at import on 2026-12-17, not asked, decided by CastrumS

Reason: the project can be reused later to index additional pages. Alternatives: not stated.

### Name source (issues/chart/prime-project-name/forks/name-source.md `## Taken`)

A's picks under Full autopilot, 2026-12-17, not operator words: Q1 1b with the Direct name supplied whole, Q2 2a.

- Q1. CSV quotes name each Prime project `PBN - <client.name>` from the network config the CSV check already reads; the runner halts a Prime quote whose config has no nonblank `client.name`, before the balance read or any record write. Sitemap quotes name it `Website - <canonical host>`. A Direct Mode Prime quote carries the whole name as `source.project_name` from the operator's words, required for Prime only. The name is fixed on each batch at quote time, stored in the record, shown in the quote's `batches` through `dispositionOf` and in each quote phase's summary beside the `quote_id:` line, and passed unchanged to `createProject` at submit. Monkey and none are unchanged. Reason: signpost 3a, facts the script already holds and cannot mistype, and the operator sees the name before paying. Rejected: 1a, an agent-typed label for every source with no business-name record to read; B's `URLs - <who>` for Direct, since `URLs` loses network against website.
- Q2. The second and later batches of one quote add ` - part <n>` from the chunk index. No date, no append, no lookup by name. `IndexingBatch` and `parseBatch` carry the name as optional, so old records load; submit checks every approved quoted Prime batch for a name before the first POST and refuses the run, changing nothing, when one lacks it, so the operator quotes again. Reason: the lock makes the date optional, and the check before any POST means a refusal never lands after a sibling paid. Rejected: 2b, a month that tells neither siblings nor same-month quotes apart, with an unobserved `/`.

Traps avoided: a name rebuilt at submit drifting from the approved quote; a refusal after a sibling batch already paid; a dropped field on reload.

Correction (A, 2026-12-17, leaf-review-1 F1 and F2, a restatement with no new mechanism): every name check runs after the existing sent-batch stop (`sentStop`), which stays first in quote and submit, so an unresolved charge is never answered with "quote again". "Before the balance read" means before any balance read the name check would otherwise reach. The submit check covers every approved quoted Prime batch before the first balance read, claim or POST.

Reading of the lock (A's, under Full autopilot, issues/chart/prime-project-name/forks/name-source.md `## Findings`): "because the project can be reused later to index additional pages" is the reason the date is optional. This leaf appends nothing to an existing project and looks up no project by name.

### Standing design

/home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: every criterion is mechanical and local. The kept file `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts` already drives `main` with a request file and records each fetch through `installMiFetchMock` (`_helpers/mi-rest-mock.ts`); its `route` argument answers the Prime calls, since the helper's defaults are Monkey replies. The Prime reply bodies (`GET /balance`, `POST /projects` 201) are replayed from the real recording `issues/chart/prime-indexer/direct/2026-12-14-indexer-replies.jsonl`, captured with Bun by `2026-12-14-capture.ts` beside it: a recorded run may read that path and names it in the report; a kept test commits the bodies it needs as a fixture beside the test, never reads `issues/`, and is never hand-patched. Names are checked on the outgoing request bodies, never on a simulated reply. Criteria 1 to 9 are new behavior, so their proof takes the proof-order line: a recorded run first, then a step in that kept file only under the keep rule (the name sent to an outside service and a refusal before money is spent are outside-contract and money kinds). Criteria 1, 2 and 7 submit by record path only, like the blueprint phases: `runSubmit` refuses a supplied `approved_quote_id` for CSV and sitemap records, so the proof uses an isolated hook state holding an approved `url-indexing-quote` checkpoint outcome for the quote's real ID, as the hook tests that write `checkpoint_outcomes` do (for example `.claude/hooks/tests/checkpoint-approval-skill.test.ts`). Criterion 1 builds a temporary network root, never a real network. Criterion 2 serves the sitemap through the same fetch mock. Criterion 10 is read by the reviewing seat. No Prime call is made: the name field itself was proven live on 2026-12-14 (readiness.yaml `proofs`). No machinery is built.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`: the `urls` branch of `sourceSchema` (optional `project_name`), `resolveSourceUrls` (returns the URLs with the name base), `runQuote` (after `sentStop`, halts a Prime quote without a name base before `balanceOf`; names each batch at chunking), `dispositionOf` and `BatchDisposition` (carry `project_name`; the quote's `batches` use `dispositionOf` in place of its own projection), `runSubmit` (after `sentStop`, checks every approved quoted Prime batch for a name before the first balance read, claim or POST, then passes the stored name to `createProject`).
- `.claude/skills/dev-index-urls/scripts/libraries/indexing-record.ts`: `IndexingBatch` and `parseBatch` carry an optional `project_name`, so it survives a save and load.
- `.claude/skills/dev-index-urls/scripts/libraries/page-sources.ts`: `readCsvUrls` gives the bound config's `client.name` from the config read `expectedCsvUrls` already makes; the sitemap host comes from `canonicalHostOf`, which `fetchSitemapPageUrls` already calls.
- `.claude/skills/dev-index-urls/SKILL.md` (the Request line, the quote ok line, the inputs list), `subroutines/phases/index-from-csv.md`, `index-from-sitemap.md`, `whole-skill-default.md`.

Literal interfaces:
- Batch record field: `project_name` (string), optional in `IndexingBatch`, set on every Prime batch a quote makes after this change, never on a Monkey batch.
- Name forms: `PBN - <client.name>` (CSV), `Website - <canonical host>` (sitemap, the lowercased host `canonicalHostOf` returns), `<source.project_name>` (Direct, trimmed). Batch `n` of a quote, `n` from 2, appends ` - part <n>`. The first batch has no suffix.
- Request: `source: {kind: "urls", urls, project_name?}`. Required for `indexer: prime`; ignored for `monkey` and `none`.
- `createProject(name, urls)` in `prime-indexer-rest.ts` is reused unchanged.

Consumers of the changed state:
- `sentStop`: stays the first step of `runQuote` and `runSubmit`. Every name check runs after it, so an unresolved charge is never answered with "quote again".
- `loadRecord` and `saveRecord`: old records with no `project_name` load and save as before.
- `confirmedUrlsOf` and `sentBatchOf`: unchanged; they read no name.
- `runResolve` (`not charged` returns a batch to `quoted`): the batch keeps its stored name and suffix. A legacy batch without a name returned this way is then refused by the submit check.
- The quote ok line consumers are the three quote phases, which parse stdout and write the log summary and handoff notes; they gain the names. The post-phase checkpoint shows the worker's handoff notes (`.claude/workflow/orchestrator/interaction-checkpoints.md`, Post-Phase Checkpoint Protocol), so the names go there.
- `hook-state-checkpoint.ts` reads the approved quote ID with an anchored `^quote_id: (q-[\da-f-]+)\r?$` match on the quote log. Nothing may be appended to that line, or submit finds no approved ID.
- Open for the plan: which existing `IndexerHaltCode` the submit refusal of an unnamed batch uses, and whether the CSV name check halts as `INVALID_INPUT` or `CSV_STALE`. Both must stop before any POST, balance read or record write.

Exclusions:
- Appending URLs to an existing Prime project, looking a project up by name, renaming projects already created, and a date in the name (forks/name-source.md `## Taken` Q2).
- Monkey and none, which create no named project.
- The blueprints' checkpoint wording outside the dev-index-urls skill.
- Any live Prime call.
