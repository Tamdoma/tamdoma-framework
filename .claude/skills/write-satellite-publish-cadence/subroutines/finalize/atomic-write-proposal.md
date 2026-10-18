# Atomic Write Proposal

Write the assembled proposal to a temporary file in `<networkControlRoot>`, then rename it onto `drip-proposal.json` at the path `networkProposalPath(network_id)` resolves. The rename is the only mutation.

Never write per-site artifacts, ledger, persona, sitemap, or the audit log. The engine owns `drip-cadence.log.jsonl` and every ledger update under `--apply`.

Refuse the write while the ledger holds an open `update_cycles` entry.
