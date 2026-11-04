# Rebuttal C (opening map), 2026-11-03

## Split
No disagreement, including A's #537 split (recorded-research input, paid capture under grant).

## 1. stale-dispatch-close

- **D1 — no disagreement.** I adopt B's `resolveHandbackOffer` guard over my own "accept final-reply" wording: `resolveHandbackOffer` already returns `offered`/`not-offered`/`unknown` from the worker transcript `legacyTerminalEvidence` already resolves (`effort-evidence.ts:715-759`), and an offered-but-silent worker must stay refused — my version left that case open. `ended` stays refused; open launches still refuse first.
- **D2 — no disagreement.** A's fuser evidence (recorded task output file held open by the live shell) answers my "task ids do not map to pids" rejection: the file path is derivable from `session_id` + recorded `background_tasks[].id` without pids. One carried pitfall, not a block: `fuser` absence or a killed-wrapper-survivor shape must degrade to a named refusal, never a pass — the check is "file exists AND no holder", which already fails closed. Killed attempts stay failed, units stay pending (B,C point stands).

## 2. copy-bound-accept

- **D3 — factual error in my own map; I withdraw C's pick.** A's binding argument is right and worse than stated: with the prior snapshot kept, `pending.snapshot_reference = Number(entry.ref.slice(1))` (`verify-network.ts:1984, :1995`) still writes indices into a snapshot that never advanced, so `rebaseCopyDecisions` rebases them against the *old* snapshot and the accept-skip at `:2046-2048` matches the wrong finding — the rerun re-routes an accepted finding or drops the acceptance silently. My "keep prior snapshot" option breaks decision binding as A said. Accept (A,B): exact replay of the persisted verdict (equal findings + `bound_evidence_sha256`) maps each finding to its own snapshot index before new-finding routing; baseline stays advanced.
- **D4 — no disagreement.** Supersession by a later clean same-skill completion (`advance-phase.ts:231-283`) already closes the halted record; B's extra leaf adds a second path to an existing one.

## 3. network-spread

- **#530 — no disagreement.** Diagnostic-first scale test is the pick; consumer evidence confirmed absent (A's tree read).
- **#536 axes — no disagreement, one clarification.** A's deterministic rule form (≥2 values per axis, no value over two thirds of sites for a 3+ site network) is the concrete version of my unspecified "must vary" — quotas make the validator deterministic, which I under-specified. On package stock lines I keep my pick, already adopted in the merge: the check belongs at the design-lane gate holding sibling packages (packages do not exist at content-verify; LESSONS 2026-10-29 receiving-layer rule). Extending the existing exact-sentence floor (A) lands the same comparison one gate earlier only if a surface exists there — it does not.
- **About-idea formula — no disagreement:** rule 4 + visual variety judge, no structural detector.

## 4. about-titles

- **No disagreement.** Per-network title pool, need = site count, `display_title` from the title not the slug; frozen plans keep titles (drift-lock lesson). Q4 (mine) stays a scope check inside the leaf, not a fork.

## 5. content-unit-change

- **Outcome identity — factual error in the merged notes; pick conceded anyway.** A's stated mechanism is wrong: an added unit *can* be recorded complete under a pinned request — `recordOutcomes` writes any `outcome.unit_id` (`unit-outcomes.ts:577-583`), `kindFor`/`unitPathOf`/`inputPathsOf` tolerate an absent manifest unit (`:329-344, :241-260`), and `revisionsMatch` judges artifact+input hashes, not membership (`:633-653`). The real defect in my pinning pick is different: `recordOutcomes` stores `request.manifest_path` from the *live* `handoff.inputs.manifest_path` (`:552-557`) and `liveRequestIds` recomputes `requestIdFor` on that file directly — it does not follow `request_manifest_path` (`:168-182`). So writing the successor manifest over the same path breaks liveness for every unit anyway. Pinning therefore only works in the new-path form: successor manifest file + `request_manifest_path` link, i.e. B's explicit inventory transition. Same destination as my pick; correct mechanism is A's check plus this one. Accept B's pick and the `content-inventory-proof` → `targeted-content-inventory` leaf pair.
- **Route — no disagreement.** Rewrite-mode add/retire (mine) and B's bounded reconciliation route are the same surface (prep owns spec/manifest/batch truth; apply-change hands off instead of LOG_RESIDUE). Q3 (B's re-entry/return path at lens-client-review) is a real fork question to carry.
- **119-pending anomaly** — no disagreement, recorded only.

## Open questions
- Q1: adopt B's guard answer — unknown stays unresolved (matches `evaluateAgentStopBefore` offer-unknown suspension, `hook-state-tracking.ts:1660-1664`).
- Q2 (mine): resolved in D1 — the leaf passes the final reply text as `lastAssistantMessage` (`effort-evidence.ts:415-435`).
