# Brief: retry-ownership

## What
A dispatch whose completion ends blocked keeps its admission baseline and a terminal output snapshot, and the snapshot survives when a retry of the same handoff replaces its window. A verified retry then owns the predecessor's pages whose bytes at the retry's admission match that snapshot and that the retry's accepted evidence covers. Those pages freeze with the retry's own outputs and commit, and every other page stays held with a hold that names the missing proof.

## Why
Blocked completions never freeze their outputs, and the retry's admission baseline counts the predecessor's pages as untracked. The retry then drops them as unmoved or holds them as "changed since baseline: untracked", and phase close holds them as "outputs never frozen". In one run 44 of 284 finished pages were never committed by any step commit, and the only way out was a manual commit outside the framework (#293).

## Done-criteria
1. A batch worker writes its declared pages and its completion ends blocked. A retry of the same handoff completes verified without changing those bytes. The pages commit with the retry's step outputs.
2. The same, but the retry rewrites the pages: the rewritten pages commit with the retry's step outputs.
3. Each of these stays held, with a hold naming the missing proof: a page that was already dirty before the predecessor started, a page whose bytes at the retry's admission differ from the predecessor's terminal snapshot, a page another attempt also claims, a page outside the retry's declared outputs, and a page from a predecessor recorded before this change, which has no snapshot.
4. A transferred page changed after the retry's verification is held by the existing commit-time drift check.
5. Holds unrelated to the transfer are still printed and still held.
6. After the retry replaces the predecessor's window, the predecessor's admission baseline and terminal snapshot stay readable in its attempt record.
7. A predecessor that never reached a terminal stop transfers nothing.
8. A page left under the same handoff path by an attempt of another phase entry, skill or workspace walk transfers nothing. (A,B)
9. A declared, hash-matching predecessor page whose work item the retry's verified result does not cover stays held. (A,B)
