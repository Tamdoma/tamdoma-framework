# Brief: readable-project-name

## What

Every Prime Indexer project the runner creates gets a readable what-who name instead of `indexing-<quote id>-b<n>`. The name is fixed when the quote is made, stored on each quoted batch in the indexing record, shown in the quote, and sent unchanged in the `POST /api/v1/projects` body at submit. A satellite network quote names it `PBN - <client.name>` from the bound network config. A website sitemap quote names it `Website - <canonical host>`. A Direct Mode Prime quote carries the whole name from the operator in `source.project_name`. The second and later batches of one quote add ` - part <n>`. Monkey and none are unchanged.

## Why

Tamdoma/tamdoma-framework#1084. Submit names every Prime project `indexing-${batch.id}` (`run-index-urls.ts`, `runSubmit`), a UUID label, so the operator cannot find a client's or network's project in the Prime dashboard. The operator decision on the report requires a human-readable what-who(-when) name.

## Done-criteria

1. A Prime quote from a satellite network CSV whose bound config has `client.name` `JC Signature Aesthetics` stores the name `PBN - JC Signature Aesthetics` on its batch, shows it in the quote output's `batches`, and the submit of that approved quote sends it as `name` in the `POST /api/v1/projects` body.
2. A Prime quote from the sitemap of `https://www.example.com` stores, shows and sends `Website - www.example.com`.
3. A Direct Mode Prime quote with `source.project_name` `PBN - JC Signature Aesthetics` stores, shows and sends that name. With no unresolved `sent` batch in the record, a Direct Mode Prime quote with no `source.project_name`, or a blank one, halts `INVALID_INPUT` before any balance read and leaves the record file unchanged.
4. With no unresolved `sent` batch in the record, a Prime CSV quote whose bound network config has no nonblank `client.name` halts before any balance read and leaves the record file unchanged.
5. A record holding an unresolved `sent` batch still stops every quote and submit first with `SENT_BATCH_UNRESOLVED`, as on the base revision, before any name check, also when a later quoted batch has no name.
6. A Prime quote of 501 distinct URLs makes two batches named `<name>` and `<name> - part 2`. After the record is saved and loaded again the names are unchanged, and the two `POST /api/v1/projects` bodies carry those two names.
7. A record whose approved current quote holds a named first Prime batch and an unnamed second Prime batch, both `quoted` and no batch `sent`, makes submit read no balance, send no POST and leave the record file bytes unchanged, with a halt that names the second batch and says to quote again.
8. A record written before this change, with a `sent` batch and a `confirmed` batch that hold no name, loads; after the `sent` batch is resolved, a new quote still leaves the confirmed URLs out.
9. Monkey and none quotes and submits need no name and send the same request bodies as on the base revision.
10. `SKILL.md` and the three quote phase files (`index-from-csv.md`, `index-from-sitemap.md`, `whole-skill-default.md`) state where the name comes from. The CSV and sitemap phases put each batch's project name in the handoff notes the post-phase checkpoint presents before approval, and Direct Mode puts it in the printed quote the operator answers. The `quote_id: <id>` line stays alone on its own line. `whole-skill-default.md` documents `source.project_name` as required for a Prime quote.
