# Fork: form settings

## Question
Q1. Who receives lead emails on each new form (notificationEmails), where does that address come from, and what happens when it is missing?
Q2. Which spam settings does every new form get beyond Botpoison: automaticSpamFilter (API default true), customSpamWords, customHoneypot, emailThreading?

## Carries
- spam-protection Taken (1a): Botpoison per client, per-form dashboard paste, PATCH + read-back.
- provenance Taken: per-client .env holds FORMSPARK_TOKEN, FORMSPARK_WORKSPACE_ID, BOTPOISON_PUBLIC_KEY; nothing in the framework. formspark.yaml per client.
- form-identity amendment: purposes come from goals/conversion.md; a lead notification address there feeds this fork only when explicitly stated.
- completion-evidence Taken (1a): read-back only, no live submissions.
- Shared agency workspace (account binding 1d): forms of many clients sit in one workspace, so a wrong or empty recipient can route one client's leads to the agency or nowhere.
- API (reference, 2026-10-08): notificationEmails max 100, replaces the whole list; automaticSpamFilter defaults true and false stores everything against quota; customSpamWords ≤2560 chars; customHoneypot ≤128 chars and needs matching frontend input; captcha secrets dashboard-only. Default notificationEmails on POST when omitted: not documented; to probe.

## Findings
- Merged: slots/form-settings-merged.md (A, B notes alongside). B rebuttal (slots/form-settings-rebuttal-B.md) holds conversion.md as the recipient source (one source, supports per-purpose routing, already named by the form-identity amendment) and keeps customSpamWords null; a shipped config list is the wrong holder. A switches its Q1 recommendation to conversion.md.

## Taken
2026-10-09, operator (verbatim): "1a - This is who the emails go to, am I correct? If yes, I'm leaning towards A. But we will need to include the botpoison private key, by default | 2 - here are the custom words that must be inserted every time: <list> . Put this into a library or something and use it when the formspark subroutine fires. |"
- Q1 (1a): notificationEmails = the people who get each lead email. Source is explicit lead routing in goals/conversion.md, bound per purpose; missing/PENDING/unclear halts before any create naming the purpose. Never omit on POST; full list read back and compared; rerun drift halts. Probe whether workspace team members also receive emails.
- Q2 (operator list): every new form gets customSpamWords from `.claude/skills/_shared/libraries/formspark/spam-words.txt` (operator list saved 2026-10-09, then filtered on operator request "remove all of the potential words that are not spam ... be very strict": 18 terms a real lead could write removed, 141 terms, 2266 of 2560 chars). Plus automaticSpamFilter true, customHoneypot null, emailThreading true, all read back. Provider matching on substrings means a real lead containing a listed term is dropped; operator accepted the list as mandatory.
- Q3 (operator "3a"): every new form gets Botpoison by default. Agent creates the form, pauses for the operator's per-form dashboard paste of the Botpoison secret, then PATCHes BOTPOISON and reads back. The secret never goes in .env or any file.

## Amendment 2026-10-10 (systems review, slots/system-review-merged.md)
Operator: "1a | 2 - let's test multiple emails. The clients usually want to add multiple receiver emails (not team member emails). emails to test: ijuras@gmail.com, tamdomadoo@gmail.com | 3a"
- D1 1a: rerun verification compares an existing form to the settings recorded at its creation, not the latest spam-word library or conversion.md. Re-applying a new policy to old forms is a separate operation the operator asks for. Real provider drift from the recorded settings still halts.
- D2: recipients are a list of client receiver emails per purpose (often several). Proven at configuration level by P11 (create with two, PATCH replaces the whole list, read-back exact). Delivery to recipients stays unverified under the 2026-09-18 lock. The team-member question is dropped.
- D3 3a: recorded in account-binding.md.
