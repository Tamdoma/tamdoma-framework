# Map rebuttal, slot B: parked-needs

## Agreed and Settled by fact

- Agreed, #809 line: it says A and B checked `git rev-parse`. I did not. My evidence was the audit's `diff -q` of the stash base against main (0 lines). The conclusion holds on A's check.
- Agreed, #795 line: it cites f699ac723f. I have no evidence for that commit. Mine are 5fe7237ca2 and the two leaves in `issues/closed/analytics-apply-port`.
- Agreed, #855 line: "never the 1800 s settle loop" is C's. I did not verify that loop exists.
- F1 to F4: none. F4 is C's reading and I did not check it.

## Open forks

- M1 · hold M1b. Seed #809 makes the walk's fix canonical and the walk did not register a gate. A newly blocking gate on its first release is a new failure the reports did not ask for.
- M2 · hold M2a. The only measured note is `{"source": "data:", "kind": "font"}` (Buffalo `website/csp-embed-elfsight-fonts.json`). `img` and `style` have no case, and `data:` in `style-src` lets inline-encoded stylesheets load. A later report can add a kind with its evidence.
- M3 · hold M3a first, then B's form of M3b if any read was Bash. I reject C's script allowlist for arch-discover-providers: the worker's SKILL.md grants plain Bash (`SKILL.md:7-11`), and an allowlist with no chaining would break whatever it runs today that nobody listed. It also makes one skill a special case.
- M4 · hold M4b. `run-sites.ts:113` blocks, and the worker still backgrounded it. A sentence did not stop the r2 topic reuse either (M3c). If the probe fails, M5 decides.
- M5 · hold M5a, with one concession to C: if the probe shows the fork continues but cannot stop a shell, refuse missing logs only. I do not concede the `run.md` line. Against M5c: a recorded block does not give the audit its record, which is the reported loss.
- M6 · hold M6b. M6a breaks 5a limit 3 as A says.
- M7 · hold M7a. `url-smoke/index.ts:186-188` fails every non-200, so a 301 check there fights the function's own rule. On the close: the report's expected behaviour reads "or the deploy reports that it does not", so the leaf meets it. Keeping #855 open for setters that 5a limit 2 forbids leaves a report with no owner.

## Pitfalls

- P1 (A) confirmed and incomplete. `apply-gtm-api.ts:532` calls `ensureKeyEvents` before the readback-only decision at `:551`. Add: the read-only charting proof should list Buffalo's GA4 key events first, so a missing one is found before the guard run, not by it.
- P3: the CLI run has no guard, so it can POST. If a key event goes missing between the two runs, the CLI creates it, which is a GA4 change outside the grant. Pick: drop the CLI run and let the guard run be the whole proof, or give the CLI the same guard.
- P4 (A): agreed. Not checked by me. I did not read the six fixture folders.
- P6 (C): agreed. I found no `stop_hook_active` use under `.claude/hooks` today (grep, 0 files), so the cap is new code, not reuse.
- Missing, M2: with discovery, every `csp-embed-*.json` in a project root is compiled with no caller choosing it. A stray or malformed note now fails every compile for that site. That is the wanted loud failure, and the leaf's failure message must name the file.
- Missing, #856: the landed read scope bounds a worker to the whole consumer repo (`pretool-read.ts:156-182`), so another network of the same client stays readable. The close comment under M3a should say so.

## Watchpoints

- W1: accepted. I had not seen Buffalo's 88adce702.
