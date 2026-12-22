# Brief: shared-root-edit

## What

Shared promotion (`.claude/hooks/infrastructure/shared-promotion.ts`, `promoteSharedDeliverableForHandoff`) accepts a shared-scope handoff whose `outputs.deliverable_dir` names the shared root `.spec/shared/deliverables/<category>/<name>/`, or a folder under it, of a deliverable the active workspace already promoted. It treats that handoff as an edit already in place: when the shared record names this workspace's local root, the local root holds nothing of its own, and every declared output is present at shared, it returns already promoted and the handoff finishes. Any other state is refused with its reason and nothing moves. Handoffs that name the workspace root keep today's behaviour.

## Why

Tamdoma/tamdoma-framework#1086. A targeted `design-create-design-system` edit to the promoted design system, with `deliverable_dir` at the shared root, passed deliverable verification and was then blocked with `shared-promotion-failed: Non-canonical shared deliverable path`, because promotion recognises only workspace paths. The handoff schema and the targeted edit both use the shared path, so the edit had no way to finish.

## Done-criteria

"Shared declaration" below means a handoff whose effective output ownership is shared (`resolveEffectiveOwnership`) and whose `outputs.deliverable_dir` names `.spec/shared/deliverables/<category>/<name>/` or a folder under it, such as a direct `targeted` `design-create-design-system` dispatch. "Valid log" means a log whose facts parse and declare at least one output relative to `inputs.output_path`, the way deliverable verification collects it.

1. A direct `targeted` shared declaration with a valid log, over a shared root whose `promotion.yaml` names the active workspace's local root and whose declared outputs exist, finishes: `evaluateVerificationDisposition` returns `finalize-ready`, promotion returns already promoted, the shared files, `promotion.yaml` and its `consumers` are byte-unchanged, and `promoted-to.txt` exists in the local root naming the shared root, also when the run starts with no `promoted-to.txt` (the marker names the root, never the nested folder). On the base revision promotion returns `Non-canonical shared deliverable path` for the same input.
2. A dispatch of that kind that was blocked by the refusal, rechecked after the change with `recheck-completion.ts --step design-create-design-system`, exits 0 and records the step passed.
3. A shared declaration naming a folder under the shared root finishes the same way, and the shared root's other folders are byte-unchanged.
4. For a shared declaration, a relative declared output counts as present only when it exists under the shared root: with the file removed from the shared root, promotion refuses naming it, also when a file of the same relative name exists at the repo root.
5. A shared declaration is refused with its reason, and no file under the shared or local root changes, when: no workspace is active; the shared root is missing; its `promotion.yaml` is absent, unreadable or names another local root; the local root holds output or stray entries as workspace reruns already judge them (root `promoted-to.txt` and `promotion.yaml` are bookkeeping, not output; the message names both roots); a declared output is missing under the shared root. None of these refusals names `archive-unrecorded-shared-root.ts`.
6. `archive-unrecorded-shared-root.ts --handoff <shared declaration>` over an existing shared root with no `promotion.yaml` refuses and leaves that root's bytes in place.
7. A handoff whose `deliverable_dir` names the workspace root gets the same results as on the base revision: first promotion moves the root and writes the marker, a rerun with fresh local output replaces the root or the named subtree, and a rerun with no local output returns already promoted.
