# Issue: verify-flake-repairs

- [font-check-private-browser](font-check-private-browser/brief.md): the chain capture's font check and Chrome version read run in a browser they own and no longer close a browser another test uses
- [capture-observation-order](capture-observation-order/brief.md): the unchanged-output capture leaves a width on an order proof of request observation, with the fixed 100 ms quiet wait removed and the settle bound kept
- [kit-fixture-dispose](kit-fixture-dispose/brief.md): each emdash-kit local-dev test removes its own fixture folder inside its own time, and the shared cleanup hook is gone
