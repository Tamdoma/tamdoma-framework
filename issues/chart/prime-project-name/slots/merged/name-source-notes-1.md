# Merged: name-source-notes-1 (prime-project-name)

One consultant return, relabelling skipped. Seat B, address t6qd, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-prime-project-name--/2026-12-17T22-35-07-437Z_337147d4-1e26-4a23-9eec-d99277c3cea0.jsonl, collected 2026-12-17T22:37:28Z. Tags: [A] slots/name-source-notes-1-A-own.md, [B] slots/name-source-notes-1-B.md. Read at origin/main 09af4f9289.

## Q1. Where the name comes from

- N1 [A][B] Pick 1b. CSV: `PBN - <client.name>` from the config the CSV check already reads (page-sources.ts:123-132). Sitemap: `Website - <canonical host>` from `canonicalHostOf` (page-sources.ts:37-44). Name fixed on each batch at quote, shown in the quote, passed unchanged to `createProject` at submit. Cost: the two page readers return their identity beside the URLs; websites show a domain, not a trading name.
- N2 [A] Direct Mode Prime quotes carry the whole `project_name` from the operator's words. Cost: the "what" part is the operator's to write.
- N3 [B] Direct Mode Prime quotes carry `source.who` from the operator and the script writes `URLs - <who>`. Cost: one input; "URLs" stands for what the batch is.
- N4 [A][B] Reject 1a: no quote phase reads a business name today (business records hold office names only), and an agent-typed label cannot be tied to the URLs.
- N5 [B] Pitfall: the config is read as a generic object. Removal: take a trimmed, nonblank `client.name` from that same read and halt for a Prime quote without it, before balance or record writes; keep the sent-batch stop first; Monkey and none untouched.
- N6 [B] Pitfall: the quote JSON does not show the name at the checkpoint. Removal: the quote's `batches` use `dispositionOf` (run-index-urls.ts:281-288) with the stored name, replacing the duplicate projection at :274; the three quote phases and the Direct prompt show the names beside the `quote_id:` line.
- N7 [A] Pitfall: a name built at submit from a fresh read could differ from the approved quote. Removal: build it at quote only.

## Q2. Siblings and old records

- N8 [A][B] Pick 2a. First batch bare, second and later ` - part <n>` from the chunk index. No date, no append, no lookup by name, IDs unchanged.
- N9 [A][B] `parseBatch` drops unknown fields (B observed it with a synthetic record through `loadRecord`). Removal: extend `IndexingBatch` and `parseBatch` together, optional in the record.
- N10 [A][B] Old records load. A quoted Prime batch without a name is refused at submit and needs a fresh quote; sent and confirmed batches unchanged.
- N11 [B] Check every approved pending Prime batch for a name before the first POST, so a refusal never lands after a sibling paid. A named `not charged` retry keeps its suffix.
- N12 [B] Proof: the existing `main` request pattern and `installMiFetchMock` custom route (test/index-urls-runner.test.ts:66-78, test/_helpers/mi-rest-mock.ts:66-84). 501 distinct Direct URLs: both quote names equal the reloaded names and the captured POST bodies. An unnamed second pending batch: no POST, no state change. No live call.
- N13 [A][B] Reject 2b: the lock makes the date optional, a month tells neither siblings nor same-month quotes apart, and `/` is unobserved at Prime.

## Open question

- N14 [A] The lock's reason "the project can be reused later to index additional pages". A's reading: the reason the date is optional, not a demand to append to an existing project.

## A's leaning

N1, N2, N4 to N13. Q1 1b with N2 for Direct. Q2 2a. N14 as read.

## Not carried

- N3 [B]: "URLs" is not what the batch is. A Direct resubmission is for a network or a website, which the operator knows (whole-skill-default.md:4 calls it the route for resubmitting changed pages), so the operator's whole name can match the first project's name; one supplied field either way.

## Positions that differ

N2 against N3.

## Rebuttal: name-source-rebuttal-1 (2026-12-17)

Seat B, address t6qd, relabelling skipped, return slots/name-source-rebuttal-1-B.md, collected 2026-12-17T22:38:04Z.

- [B] on N2 against N3: no disagreement. One supplied whole name can keep the first project's what-who name, and a fixed `URLs` prefix would lose network against website. N3 withdrawn.
- [B] accepts every other point, the leaning and N14.
