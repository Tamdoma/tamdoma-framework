# clock-proofs merged (A), 2026-11-29

- Remove the 2500 ms busy loop and both `toBeLessThan(1800)` lines; prove "does not wait for the page task" by order, with the deliberate break hanging to the test timeout (A,B,C).
- Blocker options: hold `pageTask`'s `page.evaluate` through the file's `newContext` wrapper and release it from the `context.close` wrapper (C); `alert()` with an undismissed `dialog` listener, `goto` gated on the dialog (B, headless behaviour unverified); 20 s busy loop plus an end beacon (A, still two clocks per B O4, burns CPU per C 1b); sync XHR (B fallback, C 1c: adds a pending request and breaks the second test's "nothing pending" shape).
- Keep both tests: distinct branches, pending `/hang.txt` vs nothing pending (B Q2, C 1e).
- Assert the blocked path was reached (`taskEntered`, block seen) so an early bound cannot pass silently (B,C).
- Residual: the 500 ms bound starts at `commit`; under load the bound could fire before `pageTask` is entered (C Q2). It then fails loudly on `taskEntered`, never passes silently.
- Fold into the capture-sw-settle leaf; same file and functions (B Q3, C Q3).
- Differ: blocker choice (B alert vs C evaluate hold).
