# Runtime-proof rebuttal C

One position changed, no misattribution found.

- Q3, `modelUsage` key set. I withdraw the rule that the keys must be exactly the session model plus the pin. The permission-modes doc (read 2026-09-29, "The classifier runs on Claude Sonnet 5 by default rather than on your `/model` selection", and "classifier calls count toward your token usage") confirms B's fact: under `--permission-mode auto` a `claude-sonnet-5` key is expected classifier usage. The merge's rule stands: only child transcript entries decide drift, and `modelUsage` is recorded for D5 only. Under bypass runs no classifier runs, so a `claude-sonnet-5` key there is still a signal worth logging, not a pass or fail.
