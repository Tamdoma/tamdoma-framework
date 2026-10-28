# Design lane rebuttal, Slot B

Disagreements only, based on `design-lane-merged.md` and source evidence already inspected for my blind notes. No additional source or peer files were read for this exchange.

## Q1. Ignoring handoff identity does not prove what the worker consumed

A's claim that a handoff/manifest disagreement “cannot complete anything” is incorrect.

**Input and state:** the manifest unit points to spec A and output X. A stale handoff for that unit points to spec B, which also exists. The worker reads B, writes X and logs done. The evaluator ignores the item's dependency fields, reads the manifest, and hashes A plus the newly written X.

**Wrong result:** completion is recorded as if X were produced against A, although the worker followed B. Making the manifest authoritative is necessary, but does not establish worker-input provenance.

**Evidence:** merged **Q1 path authority** explicitly removes the refusal on this premise. Previously inspected `_shared/scripts/unit-outcomes.ts`, `evaluateUnits` and `inputRevisionFor`, records dependency hashes at evaluation time. `write-satellite-batch/SKILL.md`, **Work**, tells the worker to read its handoff item's spec_path. Generic existence/schema checks do not establish that those two dependency sets agree. Source inspected 2026-10-27, tier `better-than-training`.

**Required correction:** establish that a dispatched item's dependency identities are the canonical manifest projection. This can be guaranteed by one immutable prepared-unit construction shared by producer and dispatch, or checked at the existing admission boundary. It need not become another evaluator check if that upstream invariant is actually established. Merely declining to read the item's fields does not establish it.

## Q2. A plan fingerprint is missing an input and cannot identify replacement work

There are two concrete gaps in A's proposed planner identity. Neither requires a global generation ledger, but both require more than the listed fingerprint.

**Different input, same id:** Q3 passes the invalid old directions file to the planner so valid steering can be preserved. A's enumerated fingerprint contains config, sitemaps, validation reasons and contract revision, but not that old file's bytes. Two files can carry different valid direction text while both lack the same kind ideas and produce identical violations. They therefore get the same planner id despite requiring different work. With a pending handoff the identity fails to distinguish the changed input. With its previous DONE log the new task is blocked.

**Replacement work, same id:** a completed planner generation produces valid directions. Later that artifact is lost or an older invalid copy is restored while config, sitemaps and contract remain unchanged. The replacement task can have the same listed fingerprint and validation reasons as an earlier completed generation. Q3 emits the necessary planner unit, but the unchanged collision guard refuses its old DONE log. The file remains invalid and no site work can proceed. Calling this refusal correct leaves the repair path incomplete.

**Evidence:** merged **Q2 attempt identity** lists the fingerprint and deliberately refuses completed identical work. Merged **Q3 directions** requires invalid existing data to enter the planner with the old file as input. Previously inspected `design-prep.ts`, `planHandoff`, and `pretool-skill.ts`, `runAdmission` log-collision branch, establish the resulting dispatch block. Source inspected 2026-10-27, tier `better-than-training`. Intake #433 supplies the same operational symptom, tier `operator`.

**Required correction:** fingerprint all actual planner inputs, including the retained invalid directions when supplied. Distinguish an outstanding request from a newly admitted replacement of completed work. An existing request/cycle identity or a small binding in the existing prepared spec can do that. Keep repeated prep for one outstanding request idempotent and leave the collision guard unchanged. A content hash alone does not provide both properties.

## Q6. A forward-only change leaves the reported contact contradiction intact

**Input and state:** an already-written contact body and meta say there is no form. The operator selects that site for package redesign. Design adds the required form, while A updates only the brief/writer contract for future writing and stages no repair of retained copy.

**Wrong result:** the existing body and meta remain unchanged and render beside the form. This is the actual #440 failure. The save check verifies package structure and rendered carriers, not the meaning of retained contact prose. No new writer invocation occurs to consume the corrected fact.

**Evidence:** merged **Q6 contact copy** explicitly makes retained copy the consumer's manual repair or content-review reentry. Intake #440 reports existing contradictory bodies/meta on five sites and passed rendered reviews. Previously inspected `prepare-briefs.ts`, `briefJson`, produces future brief data; `site-package-render.ts`, `checkPackagePagesRender`, does not repair copy. `targeted/repair-paragraphs.md`, **Evidence, judgments, assembly**, owns the existing safe body/meta repair procedure. Sources inspected 2026-10-27, tiers `operator` and `better-than-training`.

**Required correction:** provide a narrow, sanctioned repair of the selected retained contact units with the new form fact before the transition completes. Reuse the writer repair lane and its assembly/evidence procedure. This need not be a new subsystem or a network-wide review. A direct manual edit is not an equivalent workflow fix because body hashes, evidence and meta must remain consistent.
