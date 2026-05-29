# file-class-conflict

## Scenario

A merge conflicts on both an issue-owned file and the shared `reference-index.md` registry. Resolution follows the file-class policy by class instead of a blanket strategy, and the `-X theirs` shortcut is banned because it would silently drop `main`'s registry row.

## Operator Actions

| action | covered_by |
|---|---|
| resolve each conflict by file class instead of one blanket strategy | merge:file-class |
| refuse the banned `-X theirs` blanket merge strategy | merge:ban-x-theirs |
