# Rebuttal C: logo-favicon

Disagreements only. Main 042d4644d, 2026-10-21. No disagreement on the 1a pick or its attribution in the merge.

## One wording problem in A's asset constraint

A's constraint says the header mark is "the same recorded mark bytes as the favicon". Read literally, that already decides the asset form: only reusing `/favicon.png` gives identical bytes, since a hashed SVG redrawn from the recipe is the same mark but different bytes. Either the constraint means the PNG file itself (then say so, and the form is settled), or it means the same recorded recipe redrawn (then "bytes" is the wrong word and the plan still chooses). The fork should not leave its binding constraint ambiguous on the one point B and I asked to have settled.

The cost of the constraint deserves one line in the fork, because prepare mode is the hard case: the assets record already carries `favicon: null` in prepare and `/favicon.png` in final renders (`site-dist.ts:783-796`, read 2026-10-21). "Emitted in every render mode that writes pages" therefore means prepare and preview gain favicon production from the existing plan or assignment, work that does not exist today. That is buildable and I support the constraint, but it is not free, and a plan that misses it ships a header with a broken image in exactly the previews the operator uses at the gate.

## Where slots differ: my answer

- Asset form: accept A's constraint with the wording fixed to say which same thing is meant; my pick is `/favicon.png` itself, written in every page-emitting mode, because it adds no draw code or font to the frozen bundle.
