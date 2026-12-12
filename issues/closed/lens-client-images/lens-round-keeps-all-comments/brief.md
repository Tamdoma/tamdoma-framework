# Brief: lens-round-keeps-all-comments

## What

`bun run integration lens pull` with no `--status` fetches the project, calls `status=open`, then `status=resolved`, then fetches the project again, and writes one snapshot holding both responses with `filters.status: all`. It fails with a typed error and writes no snapshot when the project's `annotations_updated_at` differs between the two project reads, or when any list call, in the default or with `--status`, returns 500 rows (the Lens page cap) (C). `--status open` and `--status resolved` make the one filtered call as today; any other `--status` value fails before any call, naming the value. The model-run readers act only on open comments: `whole-skill-mockup-refine.md` Step 2 and its two coverage rules, `apply-site-annotations.md` Step 1 and Step 3's disposition rule, and `local-business-website.md` `site-client-review` step 2.

## Why

#1061: after the operator resolved 53 of 57 comments in Lens, a re-pull in the same round replaced `round-001/annotations.json` (a byte copy of `annotations.latest.json`, `connectors/pull.md` Step 2) with the 4 open comments, and the closed comments' uploads were recoverable only with `--status resolved`. Signpost 1a: the round's record holds everything the client sent. The Lens list call is one query capped at 500 rows with no paging, and two calls are not atomic, hence the stamp and cap failures.

## Done-criteria

1. A pull with no `--status` over a fake Lens returning one open and one resolved comment, with the same project `annotations_updated_at` on both project reads, writes `annotations.latest.json` holding both comments with their own `status` and `filters.status: all`, and `annotations.latest.md` shows `- Status filter: all`.
2. The same pull where the second project read returns a later `annotations_updated_at` fails with a typed error naming both values and leaves no new `annotations.latest.json` or `.md` (an existing one stays byte-identical).
3. A pull where any list call returns 500 rows, in the default and with `--status open` (C), fails with a typed error naming that status and the cap and writes no snapshot.
4. `--status open` and `--status resolved` each make exactly one list call with that filter and write `filters.status` equal to it; `--status all` (or any other value) fails before any request, naming the value.
5. `whole-skill-mockup-refine.md` Step 2 selects `status: open` comments before any disposition and its "Never silently drop an annotation" and "Every annotation in the snapshot appears in the round block" rules say every open annotation; `apply-site-annotations.md` Step 1 selects open comments (in batch mode, those of them listed in `repair.items`) and Step 3 records one disposition per open annotation; `local-business-website.md` `site-client-review` step 2 puts the round's open annotation ids in `items`. Proof: B's reading of the edited sections.
