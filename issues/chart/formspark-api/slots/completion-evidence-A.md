# Completion evidence notes, Slot A
Date: 2026-10-08.
- Pick: API read-back + existing deterministic browser tests. After create/PATCH, GET /forms/{id} must show the expected workspaceId, spamProtection and settings; the receipt marks ready only then. Rendered pages are checked against formspark.yaml (right ID per page). This stays inside the 2026-09-18 lock.
- What it does not prove: that a real browser submission passes Botpoison and reaches the inbox. Report "delivery unverified" as today.
- Live submission per form would reopen the lock, add submissions:read/write scope, spend quota, put test leads in client inboxes (notification emails fire on arrival, deleting later does not unsend), and need Botpoison solved in a real browser. Reject as default.
