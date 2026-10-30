# Slot B second final-shape check

HEAD `4561e7959c`, E2 source checked 2026-10-29.

1. **FC2-B1 — The live/unclaimed-only runner misses recordless inline recovery.** The Q3 correction refuses a missing or claimed dispatch, but pretool-skill.ts reconcileOneInline explicitly handles that case by calling completeDispatch(null, ...) (`:149-175`). effort-evidence-reconcile.ts has the same consumer (`:247-252`). PendingInlineCompletion.ctx currently retains only skillName, argsPath and toolOutput, not the original attempt identity. If consumption finds missing gate results here, the named worker-runner command cannot produce them under its new eligibility rule.

   **Replacement:** “Retain original attempt identity and replay inputs with pending-inline completion; recordless/claimed inline recovery must consume retained evidence or name an executable outside-hook recovery path using those inputs, rather than create an unrun obligation whose runner requires a live unclaimed record.”

2. **FC2-B2 — Session plus opened_at is an incomplete attempt identity.** The Q3 correction adds only those fields to GateRun. Existing replay identity includes window as well: recheck-completion.ts Selector (`:77-81`) and resolveSelector (`:162-179`). preserveAttemptRecord keys attempts by window plus opened_at (`hook-state-tracking.ts:407`). A millisecond timestamp is not a uniqueness guarantee across windows, and the current gateRunKey contains skill/gate/phase/unit scope, not the dispatch window (`hook-state-core.ts:141-145`). Artifact freshness is separate from proving which attempt executed a check.

   **Replacement:** “Stamp and match GateRun against the full session/window_key/opened_at identity captured when execution starts; retain the existing gate, unit and artifact/build checks, and revalidate that exact identity when publishing results.”
