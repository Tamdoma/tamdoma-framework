# Brief: free charting proofs, chart in-flight-plan-upgrade

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). All four forks of this chart are taken. Before the work orders are written, the door needs real observations of the things the work orders will rely on that exist today. Your earlier probes used some hand-made ledger rows. This step uses only the repo's own scripts.

Repo root: `/home/ivan/Work/infra/tamdoma/framework`. Record the HEAD commit you run on.

## Task

Run free local observations on a new temp copy of `test/fixture-network/homepage-chain/seed` (or another committed fixture if it fits better, and say which). Use the repo's real commands to create every record. Do not write a ledger row by hand. If a state can only be reached with a paid, model, network or deploy call, stop at that state and say so.

Observe and report each of these:

1. Early repair records made by the real opener. On a never-deployed network that has a finished plan, open a predeploy repair through the repo's own entry (the command or script that today creates a `baseline: 'none'` cycle and a dilutor swap). Reach as many of these states as the free scripts allow: a withdrawn dilutor link with no replacement chosen yet (open choice), a chosen replacement applied by a plan run, and a sibling site with no repair idea. For each state, report the exact ledger fields that hold it: where the cycle and its baseline sit, where the withdrawn link's identity sits, where the chosen replacement sits.
2. Whether the withdrawn link's identity can be read from the ledger alone in each state, so a fresh full plan could keep it out. Name the field path. Say plainly if it cannot.
3. What today's plan run does on that ledger: which sites it processes and which files change.
4. That this network is "not live" by today's evidence: the result of `deployedSiteIds` for it, and that no `09-deploy/deploy_pending.json` exists.
5. The opposite evidence, read-only: on a copy where one site has a completed `09-deploy` ledger entry (made by the repo's own test helper or fixture, not by hand, if one exists), the result of `deployedSiteIds`. If only a hand-made row can produce it, say so and skip.
6. The existing steps a new renderer release uses: the command or script names that freeze a renderer version and that pin a network to it (`renderer-upgrade.json` adoption). Read-only. Name them and where they are documented. Do not run them.

## Return format

For each observation, one block with these lines: `operation`, `command` (exact, as run), `inputs` (fixture, temp path pattern, clock or env values), `identity` (local user, no credential), `version` (HEAD commit and any tool version that matters), `date`, `result` (what you saw, with the field paths or file names), `cleanup` (what you deleted and how you checked), `limits` (what this call does not prove).

Then a short list: anything surprising, contradictory or relevant beyond these six points.

## Limits

- Read-only in the repo. The one repo file you write is the return file named below.
- Probes run only in a new temp folder outside the repo. Delete it at the end and say you did.
- No subagents and no other agents. No paid call, no model call, no outside call, no network, no deploy. No git write.
- This repo only.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Return

Write your report to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/proof-records-B.md`.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/proof-records-B.md"
```
