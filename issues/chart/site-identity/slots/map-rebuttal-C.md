# Rebuttal C: site-identity

Disagreements only. Evidence read 2026-11-01.

## Fork 1: against 1a and 1b

Against 1b: the name is not an input the page weave consumed in any recorded byte. Grep over `sites/site-*/04-content/` finds today's names only in `chrome.json`; no body, brief or `00-network` file carries one. Re-recording pages and judgments pays the 11-session weave to regenerate bytes with no name in them.

Against 1a: two of its parts are not available as stated.

1. "Rebuild 07-build dists deterministically" has no existing command. The runner copies the recorded dist (`run-fixture-network.ts:674`) and declares the step external/recorded (`run-fixture-network.ts:1303`). Building through the real renderer is a step swap, and current renderer output would differ from the recorded dist in far more than the name, churning audit and review expectations outside this leaf.
2. A paid chrome re-record buys no proof for this leaf. Chrome is sourced from persona and sitemap titles (`prep.md:54`), but no cheap-check consumer compares chrome text with the persona name. The grant request should follow a fixture run showing what turns red, not precede it.

## Fork 2: reservation order, against B as stated

Pre-reserving every title over-reserves sites that will never hold theirs: fallback sites (failing title, pre-change ledger) draw instead. A reserved-but-unheld name still blocks candidates in `allocateBusinessName` and can exhaust a small pool for no holder. Pre-seed only titles of affected sites that will actually take them (valid title, no kept name, no override); reserve the rest when allocated (`site-draws.ts:797`).

## Fork 2: fallback key, against A's pre-cycle proposal

Cycle state misclassifies the case the lock protects. A ledger initialized before the change can open an update cycle later; its original site with a failing title and no snapshot redraws in update mode (kept names load only with a snapshot, `site-draws.ts:503-557`). Under A's key that site fails; under the lock it keeps its drawn name. Recorded-persona presence tests "a name was already drawn" directly; `cycles.length === 0` (`init.ts:141-146`) only proxies it.
