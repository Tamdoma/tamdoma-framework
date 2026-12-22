# Name source: where the Prime project name comes from

## Question

Q1. Where does a new Prime Indexer project's name come from, and when is it fixed?
Research: better-than-training, `.claude/skills/dev-index-urls/scripts/run-index-urls.ts` at origin/main 09af4f9289, read 2026-12-17. Submit names every project `indexing-${batch.id}` (:353), the only caller of `createProject`. The quote request (:35-39) carries `record_path`, `indexer`, `source` and `include_paid`; the CSV source already reads the network config (`libraries/page-sources.ts:127`), whose schema requires `client.name` (`satellite-network-config.schema.json`, `client.required`); the sitemap source has only `canonical_domain`; the Direct `urls` source has no identity. `parseBatch` (`libraries/indexing-record.ts:34-57`) rebuilds each batch field by field, so a new batch field is lost on load unless it is parsed. Submit carries only the record path by design (SKILL.md:98). Changed: the question asks for one source per route that the quote fixes and the operator sees before paying.
- 1a. One required `project_name` in every Prime quote request, written by the phase from the records it already reads (network config `client.name`, the website's business name, the Direct operator's words). Stored on each quoted batch, printed in the quote, used at submit. Reason: one path for three sources. Cost: one new required field for Prime quotes. A label typed by an agent can differ from the records.
- 1b. The script builds the name from facts it already holds: `PBN - <client.name>` from the network config (CSV), `Website - <canonical host>` (sitemap). Direct Mode supplies who it is for in its quote request. Stored on each quoted batch, printed in the quote, used at submit. Reason: no agent-typed label where the script knows the facts. Cost: two forms (derived and supplied), and a host, not a business name, for websites.

Q2. What tells sibling projects of one quote apart, and what about old records?
Research: better-than-training, the same file :87 and :252-259, read 2026-12-17. Prime batches split at 500 URLs, so one quote can make several projects. Records written before this change hold quoted batches with no name.
- 2a. Second and later batches of one quote add ` - part <n>`. No date, no append to an existing project, no lookup by name. A stored quoted batch without a name is refused at submit and needs a fresh quote; sent and confirmed batches load unchanged. Cost: repeated quotes for one client make projects with the same name.
- 2b. Add the month to every name. Cost: a `/` form is unobserved at Prime, and the lock makes the date optional.

### Carries

- Lock: [name-decision](name-decision.md), seed decision by CastrumS: human readable, what-who(-when), for example `PBN - JC Signature Aesthetics - 12/2026` or `PBN - JC Signature Aesthetics`, "because the project can be reused later to index additional pages".
- Signposts: [signposts](signposts.md) 1a 2a 3a 4a 5a. 3a: remove the cause with what the repo already has. 5a: small free local runs, no paid or live call.
- Map: issues/chart/site-check-truth/slots/merged/map.md points P23 to P28 and its rebuttal section.
- Operator words, verbatim: "Easiest, most elegant solutions that won't pollute the codebase. Simplicity, clarity, elegance."

## Findings

- Notes and rebuttal: slots/merged/name-source-notes-1.md (one return each, relabelling skipped, seat B at t6qd). No standing dissent: B withdrew N3 in the rebuttal.
- Evidence: the CSV check already reads the network config (`libraries/page-sources.ts:123-132`), whose schema requires `client.name`; `canonicalHostOf` (`page-sources.ts:37-44`) already gives the sitemap host; no quote phase reads a business name today, and business records hold office names only (admin-add-business-records SKILL.md `facts/`). B observed on 2026-12-17, locally, that `loadRecord` drops an unknown `project_name` batch field (`indexing-record.ts:34-57`).
- Earlier recorded Prime sends accepted names with spaces, `&` and hyphens (prime-indexer forks/provider-choice.md Charting proofs, 2026-12-14). A `/` and a duplicate name are unobserved; no live call under signpost 5a.
- Reading of the lock (A's, under Full autopilot): "because the project can be reused later to index additional pages" is the reason the date is optional. The other reading, that the leaf must append to an existing project, is not taken: it adds a lookup and a second Prime call the lock's words do not require.

## Taken

A's picks under Full autopilot, 2026-12-17, not operator words: Q1 1b with the Direct name supplied whole, Q2 2a.

- Q1. CSV quotes name each Prime project `PBN - <client.name>` from the network config the CSV check already reads; the runner halts a Prime quote whose config has no nonblank `client.name`, before the balance read or any record write. Sitemap quotes name it `Website - <canonical host>`. A Direct Mode Prime quote carries the whole name as `source.project_name` from the operator's words, required for Prime only. The name is fixed on each batch at quote time, stored in the record, shown in the quote's `batches` through `dispositionOf` and in each quote phase's summary beside the `quote_id:` line, and passed unchanged to `createProject` at submit. Monkey and none are unchanged. Reason: signpost 3a, facts the script already holds and cannot mistype, and the operator sees the name before paying. Rejected: 1a, an agent-typed label for every source with no business-name record to read; B's `URLs - <who>` for Direct, since `URLs` loses network against website.
- Q2. The second and later batches of one quote add ` - part <n>` from the chunk index. No date, no append, no lookup by name. `IndexingBatch` and `parseBatch` carry the name as optional, so old records load; submit checks every approved quoted Prime batch for a name before the first POST and refuses the run, changing nothing, when one lacks it, so the operator quotes again. Reason: the lock makes the date optional, and the check before any POST means a refusal never lands after a sibling paid. Rejected: 2b, a month that tells neither siblings nor same-month quotes apart, with an unobserved `/`.

Traps avoided: a name rebuilt at submit drifting from the approved quote; a refusal after a sibling batch already paid; a dropped field on reload.

Correction (A, 2026-12-17, leaf-review-1 F1 and F2, a restatement with no new mechanism): every name check runs after the existing sent-batch stop (`sentStop`), which stays first in quote and submit, so an unresolved charge is never answered with "quote again". "Before the balance read" means before any balance read the name check would otherwise reach. The submit check covers every approved quoted Prime batch before the first balance read, claim or POST.
