# Blepsis Verify

## Purpose

Verify that each authority candidate is live and has a usable title.

## Procedure

1. Open or reuse a blepsis target from `list_tabs`.
2. For each candidate, invoke the approved browser connector against the blepsis operations `navigate <target> <url>`, `eval <target> 'document.title'`, and `network <target>`.
3. Retry once only for `websocket_dropped` or `connection_refused`.
4. Do not retry `action_failed`.
5. Treat network 4xx/5xx responses as `DILUTOR_CANDIDATE_VERIFY_FAILED` for that candidate.
6. Serialize calls per Chrome instance.

## Output

Return `{url, title, source, verified_at}` for verified candidates. Candidate-level failures are recorded but are not fatal unless runtime-discovered verified candidates cannot satisfy site demand.
