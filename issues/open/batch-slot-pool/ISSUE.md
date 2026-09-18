# Issue: batch-slot-pool

- [subagent-stop-completion](subagent-stop-completion/brief.md): close a background fork's write window when that worker stops or its launch fails, not when the Skill call returns
- [slot-pool-dispatch](slot-pool-dispatch/brief.md): fixed pool of thin slot skills so N batch handoffs run as N concurrent fresh-context workers
