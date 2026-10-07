# Child model evidence in live skill proofs

Date: 2026-10-07
Case: apply-change-routes, review B, head db3060f71cbc3912675d1a0664b8b9a1f782fd7b.

Evidence: compositions session 6d7b2b26-2bef-42b9-b50f-859c7c14f807 requested claude-sonnet-5-5 in the parent CLI. Child a7e6615f62e70dc3e used claude-opus-5-5 in every observed assistant entry. The runner persisted the requested model and discarded SessionRecord.dispatches. Its checker reported PASS. write-content's child used Sonnet as requested.

Learning: a CLI model pin proves only the parent's requested model. Skill frontmatter can choose the worker model independently. A worker-model criterion needs the captured dispatch linked to the child's actual assistant model, retained with replay evidence. Check observed child evidence before recording a proof as complete.
