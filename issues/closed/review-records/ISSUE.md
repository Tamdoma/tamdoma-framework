# Issue: review-records

- [records-tests](records-tests/brief.md): the review-records library's unit suite passes against the current P1-only record contract
- [envelope-one-path](envelope-one-path/brief.md): the rendered-review envelope has one path that the writer, the phase close, approval, STATUS, discard and the design acceptance record all use, and the gate log counts the envelope's repairs
- [status-facts](status-facts/brief.md): STATUS shows a site's halt from the outcome that covers it, and each site's hosting account from the approval's own derivation before purchase and from the deploy log after deploy

The three leaves are independent and run in parallel. `envelope-one-path` and `status-facts` both touch `gather-network-state.ts`; that is file overlap, not an order.
