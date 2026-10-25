# Issue: satellite-binding-seed

- [audit-ledger-seed](audit-ledger-seed/brief.md): the audit's identity binding re-derives each site's seed from the ledger `config_hash`, so a calibration edit no longer fails every site
- [update-cycle-seed](update-cycle-seed/brief.md): init, cadence, research previews and the update plan accept non-identity config edits on an update cycle and refuse identity and served-domain edits before the update plan's first mutation (A,B)
