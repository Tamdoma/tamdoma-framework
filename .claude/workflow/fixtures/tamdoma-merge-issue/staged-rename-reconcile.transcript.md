# staged-rename-reconcile

## Scenario

NORMALIZE finds the primary `main` checkout carrying this issue slug's own pure staged rename to `D-merge-<slug>`, so it reconciles that checkout with a scoped restore and continues. If the staged rename has a content delta, names a different slug, or spans multiple slugs, it stops and emits the exact scoped stash remedy instead of restoring potentially content-bearing state.

## Operator Actions

| action | covered_by |
|---|---|
| reconcile the slug's pure staged rename or stop with the exact scoped stash remedy | normalize:staged-rename-reconcile |
