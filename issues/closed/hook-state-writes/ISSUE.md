# Issue: hook-state-writes

- [agent-ledger-files](agent-ledger-files/brief.md): the agent ledger moves out of the shared hook state file into one small file per event, written without the state lock, so an agent event cannot be lost to that lock
