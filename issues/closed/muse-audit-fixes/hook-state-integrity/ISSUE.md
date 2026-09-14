# Issue: hook-state-integrity

- [gate-surface-prune](gate-surface-prune/brief.md): unused gate helpers deleted, one getTiming (S18, S19)
- [locked-state-mutations](locked-state-mutations/brief.md): every hook-state writer takes the lock, withState deleted, reconciliation bounded (B1, P9, S11)
- [state-core-trims](state-core-trims/brief.md): checkpoint regex constant, lock threshold constant, dead STATE_PATH export, one lock buffer (S4, S9, S10, C3)
