# Brief: content-prep-forecast

## What

Content prep can answer, without writing anything, which pages it would emit and which pages' files it would delete, given the plan files of a whole network. The answer is computed for the whole network's request and reported per site. Content prep's own run uses the same code for that decision.

The plan files may sit outside the network, in a location the caller names. The recorded outcomes are read from the network's real folder, and bodies and page evidence from each site's real folder.

Observable outcome: a caller gets the real content redo of a changed plan before anything is written. The first caller is the replan preview of leaf `predeploy-replan-route`.

Not in this leaf: the preview itself (leaf `predeploy-replan-route`), and the proof of the walk after a replan (leaf `replan-walk`).

## Why

The operator decided that a replan starts with a free preview that states the redo at the size each step really has. For content that size is decided inside content prep's run today (`.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`): it writes ranked-window data, deletes dropped pages, writes briefs and request data, and only then asks which units are unfinished, reading what it just wrote. No read-only answer exists, so a preview would have to copy the rule or guess.

## Done-criteria

1. With nothing changed, content prep's own run on a test network with finished pages produces the same files, byte for byte, as before this leaf. This arm runs first.
2. For a site whose plan files changed (one page's title changed, one page added, one page dropped), the read-only answer lists the pages to emit and the pages whose files would be deleted. Content prep's real run on the same state then emits and deletes exactly those.
3. The read-only answer includes every page the real run emits again, also pages whose own inputs did not change but which are emitted because the page list changed. This holds across sites: when one site's page list changed, the answer for a sibling site with unchanged plan files equals what the real run emits for that sibling.
4. The read-only call leaves every file of the network and the ledger byte-identical and leaves no file anywhere.
5. The read-only call works when the plan files sit in a directory outside the network and the recorded outcomes, bodies and page evidence sit in the network's real folders.
