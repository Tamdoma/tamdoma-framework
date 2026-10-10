# Outputs rebuttal, slot B, 2026-10-10

Disagreements only. Evidence checked 2026-10-10. T3 denotes inspected code or source notes. T4 denotes the design consequence. Only this return file was written.

## F1. Per-leaf scratch moves accumulation without removing it while the leaf lives

**Target:** Where slots differ 1, C's existing leaf TMPDIR and existing outflows.

Dispatch empties scratch only when no matching tab is live. Merged cleanup and the settled reconciler protect active leaves/runs. Repeated interrupted checks in one live tab can therefore accumulate indefinitely in the new scratch location. C's rejection of retention until worktree removal applies to this proposal too.

Keep fresh per-run ownership with cleanup outside the test process and reconciliation of abandoned run roots. C rejects only in-process cleanup, which is not B's proposal. A leaf root can contain run roots, but its lifetime must not become their ordinary retirement condition.

**Evidence:** T3, akrogon next.ts:370,400,413,730-754 ties scratch and its current deletion to leaf/tab lifetime. T3, outputs-B.md D1 explicitly requires outer-runner cleanup and interruption reconciliation. T4: relocation alone leaves repeated-run stock accumulating during a live dispatch.

## F2. Fixed names under os.tmpdir still collide

**Target:** C's proposed mechanical conversion of fixed paths to `join(os.tmpdir(), name)`, and the merged per-slot TMPDIR pitfall.

Current TMPDIR is per leaf, not per slot. Moving two runs' fixed names there preserves their ability to delete each other's trees. Per-slot paths separate peer seats but still do not identify overlapping runs within one slot. Every run needs a unique parent, with each fixture deleting only its owned child. Do not present the path substitution alone as sufficient.

**Evidence:** T3, outputs-C.md pick proposes the fixed-name substitution; P2/Q-c acknowledge today's shared leaf scratch. T3, next.ts:370,413 derives it from leaf slug. T3, outputs-B.md E8 identifies fixed roots removed/recreated at module setup. T4: the same parent plus the same name remains the same deletion target.

## F3. Filesystem placement is not a competing B option, and exclusive bytes are not total resource demand

**Target:** Where slots differ 2 and Stock's interpretation of the reflink measurements.

B requested suitable persistent storage, not a different filesystem mechanism. A home-filesystem scratch root can satisfy that requirement. The material remaining choice is run ownership.

Also, 0 B exclusive for a reflink copy does not establish zero retained shared data, metadata, later write cost or memory demand. B E4 explicitly avoided an exclusive-block claim. Keep apparent/total, shared and exclusive measurements distinct. Do not use one directory's exclusive bytes as a complete capacity sensor or guarantee that growth is harmless.

**Evidence:** T3, outputs-B.md D2/E4 specifies persistent storage and measurement limits. T3, outputs-C.md reports both 0 B exclusive and 1.02 GiB shared for one copy. T4: exclusive attribution alone omits resources those copies still reference or later change.

## F4. A before/after new-entry sensor does not enforce output ownership

**Target:** Where slots differ 3, C P6's selftest failure when worktree `.temp` gains entries.

A writer can modify an existing path or create and remove an entry during the run without adding a final entry. Conversely, another active user can add an entry that the checked run did not create. A worktree-wide comparison cannot attribute either case. A directory name also does not distinguish disposable scratch from permitted input/evidence.

Verify the actual writer routes and run-root cleanup, including overlapping runs and interruption. Do not make a global entry comparison the mechanism or the sole proof of the boundary.

**Evidence:** T3, outputs-C.md P6 proposes the before/after sensor. T3, outputs-B.md D2/E8/E9 describes fixed writers and concurrent proof consumers. T3, .gitignore ignores runtime `.temp` while preserving nested committed evidence fixtures. T4: final path-set changes are neither complete write detection nor run attribution.

## F5. B E6 does not establish ownership or authorise deleting proof-34b

**Target:** Stock's attribution to B E6 and A's “one-time delete” pitfall.

B measured root proof sizes and explicitly performed no ownership/retention audit. C's cited anchors may support treating those roots separately, but B E6 supplies no such ownership finding. Correct the attribution. Do not infer a one-time deletion from this fork's scratch decision.

**Evidence:** T3, outputs-B.md E6/R8/Q6 says size does not authorise deletion and asks who owns retirement. T3, outputs-A.md ends by proposing a one-time delete. T4: scratch cleanup authority does not transfer to existing proof evidence.
