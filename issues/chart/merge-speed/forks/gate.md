# Fork: gate content

Question: does test:browser-owner stay in cheap?

## Findings

- test:browser-owner is about 13.8 s of cheap's 26 s and is a browser suite (C).
- cheap is the leaf-level check (`issues/config.yaml` `checks.cheap`), run at every leaf check; `merge_covers: [cheap]` so merge runs it once inside verify.
- browser-owner is the shared browser library every browser test uses; moving it to core means a leaf breaking it is caught only at merge, a red verify and a bounce.

## Taken

O1 (operator, 2026-10-20, "o1"): test:browser-owner stays in cheap. Reason: 14 s is small next to a merge red and bounce when the shared browser library breaks.
