# Browser-Core Verify

## Purpose

Verify that each authority candidate is live and has a usable title.

## Procedure

1. Open or reuse a browser-core target from `list_tabs`.
2. For each candidate, invoke the approved browser connector against the browser-core operations `navigate <target> <url>`, `eval <target> 'document.title'`, and `network <target>`.

3. Retry once only for `WebSocketDroppedError` or `ConnectionRefusedError`.
4. Do not retry `ActionFailedError`.
5. Treat network 4xx/5xx responses as `DILUTOR_CANDIDATE_VERIFY_FAILED` for that candidate.
6. Serialize calls per Chrome instance.

## Output

Return `{url, title, source, verified_at}` for verified candidates. Candidate-level failures are recorded but are not fatal unless runtime-discovered verified candidates cannot satisfy site demand.
