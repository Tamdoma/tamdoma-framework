# Issue: resumed-agent-completion

- [slot-worker-identity](slot-worker-identity/brief.md): a slot dispatch's worker identity comes from its handoff, so late and resumed completions check logs against the same skill as the log-route hook (#314)
- [late-failure-supersede](late-failure-supersede/brief.md): a late failure stops blocking once a clean run of the same worker proves its units current (#314)
- [refused-handback-terminal](refused-handback-terminal/brief.md): a refused SubagentHandback call withdraws the offer, so a resumed child can stop terminal (#315)
