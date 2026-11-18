# Data-format leaf draft review (slot B)

Review as the implementer. Read only; write one file.

Drafts: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2a6e2c2c-fbec-47a6-aedf-7cd9add6587e/scratchpad/leaf-drafts-format/ (CHANGES-format.md first; leaves keyword-intent-geo, competition-read-skill, ia-skill-revamp, ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp, wireframe-readers-move). Compare with issues/open/<epic>/<leaf>/.
Source of truth: issues/chart/ia-revamp/forks/data-format.md (Operator round 1, Final shape (revised, taken)); do not reopen those.
Operator rules: framework patterns only, no new mechanisms; never open env files other than .env.example.

Disagreements only, file:line evidence: a line contradicting FS1-FS4/G1-G10, a named file/function that does not exist, a criterion that cannot pass, a field name that differs between two leaves (service, office, page, route, reads, required_sections, required_topics, prohibited_sections, prohibited_topics, pins). Also judge the drafter's four pinned choices: merge-office.ts writes pins; stale-key check inside verify-section-traceability.ts; saved read office/titles optional with office taken from place; strict keys reach competition only after the K20 rebase. Max 30 lines. Write issues/chart/ia-revamp/slots/format-review-B.md, then: hc send t1xr "done B: format-review-B.md"
