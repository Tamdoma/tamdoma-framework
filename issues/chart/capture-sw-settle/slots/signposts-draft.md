# Signposts draft (A), session 2026-11-29, charts capture-sw-settle then emdash-start-flakes

1. Scope beyond the two handed tests? 1a (rec) fix the two handed tests at their root cause; another 48 h flake joins only when the map shows it has the same cause and the same fix removes it; every other flake is recorded only. 1b chart every flake of the last 48 h. Steers: leaf count and which flakes get leaves.
2. What kind of fix counts? 2a (rec) remove the cause: wait on a real event instead of a clock, give each test its own resources, end every handle the test opens; no raised timeouts, no retries, no global `--timeout` (operator foreclosed 2026-10-10). 2b allow raised deadlines where a measured floor exists. Steers: every fork's option set.
3. How is "fixed" proven? 3a (rec) a red-first reproduction that forces the race on purpose (a held response, a delayed event, an injected slow start), red on main and green after, plus the existing merge verify. 3b many repeated runs under load. Steers: every done-criterion.
4. Where may the fix land? 4a (rec) wherever the cause lives, product code included, when the product has the same race a user could hit; 4b test files only. Steers: owned surfaces.
5. Can a test be deleted instead of fixed? 5a (rec) yes, when a second test still catches the same bug and is named; 5b never. Steers: the cheapest fix per test.
6. Chart order: 6a (rec) capture-sw-settle, then emdash-start-flakes (handed order, no dependency between them); 6b reverse.

Needs sheet (draft): none. Both charts run local `bun test` only; no key, account, paid launch or outside write foreseen.
