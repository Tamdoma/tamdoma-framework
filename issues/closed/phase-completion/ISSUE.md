# Issue: phase-completion

- [phase-advance](phase-advance/brief.md): a completion advances only its own admitted phase inside one progression critical section, every other advance goes through `advance-phase --from <phase>` checking signals hook state already holds, and agent edits of the progression tuple are blocked.
- [session-lease](session-lease/brief.md): one live orchestrating session per checkout, held in a root lease file, taken at the first workflow Skill or workspace switch, released by command or after 30 idle minutes, and enforced at admission, binding and progression.
- [dispatch-scratch](dispatch-scratch/brief.md): each fork writes scratch under `<scratchpad_dir>/<agent_id>/`, and a fork's Write or Edit elsewhere in its session scratchpad is blocked with a message naming that directory.
