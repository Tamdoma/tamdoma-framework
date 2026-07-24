# Resume State Fixtures

These fixtures document the ceremony cases for `admin-create-resume-state`.

| Fixture | Expected result |
|---|---|
| `clean-park-resume.md` | Replaces `resume-state.md`, parks workspace state, and logs success. |
| `missing-artifact.md` | Resume validator blocks when `resume-state.md` is absent. |
| `stale-prepared-at.md` | Resume validator blocks when `prepared_at` is older than workspace `last_updated`. |
| `schema-invalid-artifact.md` | Resume validator blocks malformed frontmatter. |
| `missing-next-handoff-path.md` | Resume validator blocks a missing parked handoff path. |
| `parked-handoff-proceed-true.md` | Resume validator blocks handoff JSON with `user_confirmation.proceed: true`. |
| `parked-handoff-digest-mismatch.md` | Resume validator blocks digest drift. |
| `operator-authorized-final-dispatch.md` | The next session can dispatch after a fresh artifact and explicit operator authorization. |
| `judgment-placement-recheck.md` | Documents a boundary-touching placement judgment and the runbook re-grounding obligation; it does not prove semantic rejection. |
