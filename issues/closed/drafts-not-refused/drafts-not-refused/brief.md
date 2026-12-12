# Brief: drafts-not-refused

## What

The draft tool (`handoff-resolver.ts draft`) stops refusing work that is fine:

- The operator can draft the built-site client review while an earlier phase still waits.
- A required list that was given empty on purpose is not called missing.
- A deploy prep in a blueprint says "no Cloudflare zone yet" by itself when nobody gave a zone id.

## Why

A site was deployed, but its walk waited for a Google tag id, so the tool refused the client's review link and the operator wrote the job file by hand (#1041). The same deploy was stopped by an empty file list the blueprint asks for, and by a zone id nobody was told to give.

The report's fourth fault, a stray `inputs.workspace`, is already fixed on main (c88cf1de3b).

## Done-criteria

1. With the walk at `analytics-apply-preflight`, a site-review draft with `--mode direct` resolves, stays direct and names no phase. So does a direct draft of a `repairs_with` phase that is current now. A match earlier than the current phase still runs as that phase.
2. `gate-repairs.ts run-dir` on a direct handoff that matches the current phase or a later one prints `NOT_REPAIRS_GATE` and exits 0.
3. A required list given as `[]`, with no filled list from any source, is kept as `[]` and not reported missing, for `affected_files` in a review deploy and `custom_domains` in a prep. A filled list still wins over an empty one from an existing handoff, and a list nobody gave is still missing.
4. A deploy prep draft given no zone id carries `zone_id: null`, in the four blueprints with a `deployment-prep` phase and in the extension phase `emdash-add-offer-prep`. A zone id that is given is kept.
5. Opening a site review round says that when a session already exists for the same host, its rounds, active round and round files are kept. The website blueprint's client review phase says the link may open while an earlier phase waits, with the Lens `site-review` step drafted direct, and that client fixes start when the phase is current.
