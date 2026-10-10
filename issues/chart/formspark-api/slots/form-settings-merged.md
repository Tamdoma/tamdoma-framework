# Form settings merged view
Date: 2026-10-09. Sources: form-settings-A.md, form-settings-B.md.
## Q1 lead recipient
- M1 Never omit notificationEmails on POST; the omission default is undocumented. Send the full list, read it back and compare before ready. (A,B)
- M2 Missing recipient halts before any form is created, naming the purpose and the operator action. (A,B)
- M3 Source disagreement:
  - A: per-client env FORMSPARK_NOTIFICATION_EMAILS filled by the operator, like the other three vars. conversion.md is free text, 4 of 19 client files state a recipient, 2 say PENDING.
  - B: read explicit lead-routing statements from goals/conversion.md, bound per purpose; no new env var. Supports per-purpose routing.
- M4 Reruns compare read-back to the declared list; drift halts for an explicit correction, never silent replace. (B, A agrees)
- M5 Probe needed: whether notificationEmails is the full recipient set or workspace team members also get emails. In a shared agency workspace this decides whether agency members see client leads. (B)
## Q2 spam defaults
- M6 New forms send explicit automaticSpamFilter true, customHoneypot null, emailThreading true (docs default), and read back. (A,B; threading explicit from B)
- M7 customSpamWords: B null by default; A offers an optional agency list in integrations/formspark/config.yaml if the operator supplies one. (A offer, B default)
- M8 Docs conflict: reference says automatic filtering is not configurable, OpenAPI accepts automaticSpamFilter. Charting probe must settle it. (B)
- M9 Rerun drift on settings halts, no silent reset. (B)
