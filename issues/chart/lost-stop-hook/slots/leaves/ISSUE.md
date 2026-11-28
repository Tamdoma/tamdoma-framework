# Issue: lost-stop-hook

- [close-lost-stop](close-lost-stop/brief.md): recheck-completion closes a finished forked worker whose SubagentStop hook was lost, and the hook writes the stop before touching the lease
