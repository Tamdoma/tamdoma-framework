# Brief: leaf review as implementer, trigger-build-variables (slot C)

The leaf was drafted 2026-11-21 and held on a live proof. The proof ran 2026-11-25 (forks/n3-proof.md `## Charting proofs`: PATCH with `is_secret: true` accepted, PATCH merges per key, per-key DELETE works). Main has moved since (head 8b090776f7 or later), including EmDash entry and deploy-core changes.

Review the draft as the engineer who must implement it, against current main in /home/ivan/Work/infra/tamdoma/framework (read-only for you except your return file):

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/leaf-drafts/bring-up-build-env/ISSUE.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/leaf-drafts/bring-up-build-env/trigger-build-variables/brief.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/leaf-drafts/bring-up-build-env/trigger-build-variables/design.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/leaf-drafts/bring-up-build-env/trigger-build-variables/readiness.yaml
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/leaf-drafts/bring-up-build-env/trigger-build-variables/state.yaml

Context you may read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/forks/ (build-variables.md, n3-proof.md, signposts.md), the code, tests and fixtures. Standards: /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md and /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/shapes.md section `## Preflight and validation` (the implementer audit paragraph).

Return only disagreements with evidence (path and section or function): a claim the current code no longer supports (main drift since 2026-11-21), a done-criterion that cannot be met within the owned surfaces, a missing owned surface or consumer, a criterion the audit would refuse (test file, assertion or count named as the result; a `merge_checks` command; repo health outside ownership), a binding decision with no home, or a missing pitfall. A preference is not a disagreement. If none, write "no disagreement".

Reading rule: read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

Write to: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/trigger-vars-review-C.md

Then run: hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/trigger-vars-review-C.md"
