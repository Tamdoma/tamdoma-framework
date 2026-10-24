# Opening map, slot A (written before reading B)

## #378 pruned children keep a suspended parent blocked
Destination: recheck-completion completes a claimed dispatch whose worker's latest stop was recorded suspended while its launched children's agent_lifecycle entries were already pruned, when those children are in fact terminal. One chart.
Verified: message comes from recheck-completion.ts ledgerRefusal, reached via replayDeferred or replayForkCompletion (replayKind is not 'suspended' for a claimed record). ledgerRefusal reads the stored outcome and never re-judges. replaySuspended already re-judges via evaluateAgentStopBefore, which treats a missing child entry as child-not-terminal. pruneAgentLifecycle (c0e5b80de, in release 3cc13e17e) retains referenced entries forward only. hook-state-tracking.ts subagent transcript path rule: <dirname(transcript)>/<session>/subagents/agent-<id>.jsonl, so pruned children's transcripts are locatable. legacyTerminalEvidence + inspectWorkerTranscript already judge pre-ledger terminality from a transcript.
Forks:
- F378-1 evidence for a pruned child: (a) child transcript under the existing pre-ledger transcript rule; (b) treat a missing entry as terminal (wrong: a long-running child with only a start event >1h old is also pruned and may be running); (c) one-shot migration rebuilding pruned entries from transcripts (writes derived lifecycle state, a second evidence writer). Pick (a).
- F378-2 ledgerRefusal re-judge: claimed deferred/completion records re-judge a suspended latest stop through evaluateAgentStopBefore (shared with replaySuspended) instead of refusing on the stored outcome. Pick yes, one shared function.
Pitfalls: a child transcript missing on disk stays unresolved naming the child (no silent pass); a later SubagentStart on the worker still keeps it suspended; only events before the stop count.
External ops: none beyond local bun runs. A real-state fixture from dr-v-wellness would help but is not required (low confidence on whether the child transcripts still exist there).

## #379 hero-background tiles
Verified: framework 1.10.3 (commit 8d1ef2ae0, 2026-10-23, after release 3cc13e17e) renders hero-background as img.hero-bg with object-fit: cover (styles.ts .hero-has-photo .hero-bg); the reporter's 1.10.3 was a local cut of 1.10.2. Hero part delivered by closed leaf satellite-renderer-1-10-3. Uncovered: section-background photos still emit <section data-section style="background-image:url(...)"> (render-page.ts, sectionPhoto branch; frozen 1.10.3 render.js same) with no background-size/repeat rule in styles.ts, so they tile the same way.
Destination: section-background photos cover their section without repeat at every capture width in a fresh renderer patch version. One chart.
Forks:
- F379-1 which version carries it: fresh patch over the current RENDERER_VERSION at the leaf's base (1.10.4 now, or 1.11.x if design-render-path lands first) vs. riding in design-render-path 1.11.0 (other chart's emitted contract, cannot be edited). Pick fresh patch, independent leaf.
- F379-2 mechanism: CSS background-size: cover + no-repeat + center on [data-section] vs. img + object-fit like the hero. Pick CSS (smallest; no LCP stake for below-fold sections) — medium confidence.
- F379-3 photo gate minimum width / review misfiling as kind: photo: off route, cover removes the seam.
Pitfalls: frozen earlier versions byte-identical; consumers only get it via renderer_upgrade.
Close: #379 stays open as sources of the new leaf; hero part delivered by satellite-renderer-1-10-3 @ 8d1ef2ae0 noted.

## #380 info/QA pages state no topic fact
Verified: quickref.md Writing brief rule allows facts only from supplied_facts and provider_context; SuppliedFacts = author_name, narrator_headcount, background; provider_context = review geography. citations.schema.json items carry url, title, publisher, source_url, observed_at only: no claim text. Citations used by dilutor-fit only.
Destination: info_or_blog and local_qa pages state topic facts each backed by a checked source, and the checker refuses an unbacked fact. Likely an issue with 2-3 leaves: facts gathered and frozen, briefs carry page-matched facts, writer rule + checker accept them.
Forks:
- F380-1 where facts come from: (a) research session extracts claim + source per citation into a frozen facts file; (b) writer reads general knowledge (reopens #187 invented science); (c) writer fetches pages at write time (unfrozen, unchecked, costly). Pick (a).
- F380-2 matching facts to pages: reuse dilutor-fit's per-page citation judgement vs. new matcher.
- F380-3 checker: how a stated fact is verified against its claim (model judge vs. string trace).
- F380-4 already-written 13 batches of cvva: re-prep and rewrite is an operator run after landing, not leaf scope.
Pitfalls: brief hash/freeze invalidation on contract change; writer and checker share one rule; recorded model output for chain proofs.
External ops: WebSearch/WebFetch in the research session (model tool, no grant), paid model launches for live proof.
