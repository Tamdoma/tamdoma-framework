# Final-shape check: installed-site-recovery, fork recovery-shape (autopilot pick 1)

You are a consultant on a chart door (chart-issues skill). Your slot letter is in the prompt that sent you here (B, C, D or E). Work read-only: edit no repo file except your own return file.

## Task

Read only `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/forks/recovery-shape.md`, section `## Taken`. A's pick changes two mechanisms against the merged options. Check only these two corrections, marked here:

1. **[changed] Q1 chain scope.** Duplicate, chain and loop checks apply to any path containing a region line; foreign-only duplicates, chains and loops are not judged. The budget counts the whole file.
2. **[changed] Q3 mechanism.** No installer and no migrate-to-baseline change. The `GATE_DIST_ROOT_FOREIGN_BUILD` refusal for a missing record names `kit/README.md` `Existing-site canonical repair` step 3 and a rebuild; a stale record gets its own message. `verify-page-map.js` and `verify-composition-coverage.js` take a recorded skip (never a pass) when the project has neither `.page-bindings.json` nor `.page-map.json`, through one shared predicate. Evidence: `migrate-to-baseline.js` preflight halts on non-kit sitemap, site and CSP shapes; `pattern-page-map-writer.cjs` `readBindings` throws when bindings are absent, so writer-installed-but-bindings-lost fails the build before any gate.

For each: does it hold at head `def6a2465a`? Name any concrete case where it leaves a dead end, breaks a caller, or contradicts a lock, with file:line. Say "holds" when it does. 100 to 300 words. Do not reopen other picks.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges, for process text.

## Return and report

1. Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/slots/recovery-shape-final-check-<your slot letter>.md`.
2. Then run: `hc send t1xr "done <your slot letter>: <your return path>"`
