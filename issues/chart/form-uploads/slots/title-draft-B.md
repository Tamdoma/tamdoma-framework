# Slot B: title draft review

## F1 — The heading read-back is still pending, so the draft overstates its proof

**Files and exact lines:** `drawing-uploads/upload-form-declaration/design.md:108` says “the charting probes P5 and T1 proved the real path and the retention heading.” Its `readiness.yaml:56` instead records “email heading read-back pending operator” while also claiming “proves the heading text.”

**Evidence:** `issues/chart/form-uploads/forks/retention-notice.md:18` records a successful submission but a pending operator screenshot. Taken at `:27` explicitly requires that email read-back. A 302 and zero CSP violations establish submission, not the email's rendered heading. The failed footer experiment already demonstrates that distinction (`forks/storage-abuse.md:31`). Sources read 2026-10-15.

**Change:** mark heading rendering unproven in both draft statements until the operator reads the existing T1 email. Record that result before declaring the required probe complete. No additional submission is needed to inspect that email, and none remains within the four-submission grant.
