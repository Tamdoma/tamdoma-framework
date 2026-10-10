# Form settings notes, Slot A
Date: 2026-10-09.
## Q1 lead recipient
- Client conversion.md files: 19 found; 4 state a recipient (Modern Medical Aesthetics:23, Skinsation:25,29, Lilly & Oak:9), 2 say PENDING/TBD (Albert Yang:10, Archival Aesthetics:29), the rest say nothing. Free text, unreliable as the only source.
- Pick: per-client env `FORMSPARK_NOTIFICATION_EMAILS` (comma-separated), filled by the operator like the other three, matching the operator's per-client .env decision. Prep halts before any create when empty. Read back the list after create. One list per client for all its forms; per-purpose routing off route unless asked.
- conversion.md recipient, when stated, is shown to the operator as the suggested value, never written automatically.
- Omitted notificationEmails on POST: default undocumented. In a shared agency workspace it may go to the account owner or nobody. Never omit; probe the default at charting.
## Q2 spam defaults
- automaticSpamFilter: leave default true (false stores spam and burns quota).
- customHoneypot: off. Needs frontend wiring and Botpoison already covers bots; adds a second mechanism.
- customSpamWords: operator asked about it earlier. Option of one agency list in integrations/formspark/config.yaml (non-secret, framework-owned), applied to every new form and read back. Default: none unless operator supplies a list.
- emailThreading: provider default.
