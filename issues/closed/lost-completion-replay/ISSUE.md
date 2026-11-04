# Issue: lost-completion-replay

- [receipt-one-write](receipt-one-write/brief.md): posttool-skill persists each forked receipt in one hook-state write, with the bind rule in one shared in-memory helper
- [lost-receipt-replay](lost-receipt-replay/brief.md): recheck-completion closes a forked dispatch whose receipt write was lost, from the transcript receipt and proven terminal stop (blocked by receipt-one-write)
