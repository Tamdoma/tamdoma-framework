# Slot B focused final-shape check

F1. C2 prescribes an unreliable broken witness: restoring one unscoped
quit after migrating both checks to private runtimes need not close
the held private browser.

`page-measure.mjs::launchIsolatedBrowser` allocates a distinct runtime.
`bc` passes that runtime through BLEPSIS_RUNTIME_DIR, and closeBrowser
uses the owning browser's runtime. A restored call without that scope
does not establish that it addresses either private instance.
The proposed mutation could stay green even when the overlap witness
correctly checks that private owners cannot close one another.

Change the broken-witness requirement to restore shared ownership,
or deliberately direct the first owner's cleanup at the held owner.
Alternatively run the overlap witness against the old shared lifecycle
inside a private test namespace. Require the observed cross-owner
failure, rather than a particular unscoped call spelling.

Evidence: `.claude/skills/_shared/libraries/page-measure.mjs::bc`,
`launchIsolatedBrowser`, `closeBrowser`, source inspected Nov 11.
This is a source-based inference. No browser probe was run.
I proposed the same single-quit mutation earlier. The runtime scoping
shows that its promised red result is not established.
