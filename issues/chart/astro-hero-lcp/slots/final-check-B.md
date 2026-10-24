# Slot B: focused final-shape disagreement

## F5. The new exception would disappear from verification output

Evidence: `.claude/docs/browser-default.md`, “Documented Exceptions,” requires: “Documented exceptions stay visible in verification output so bypasses cannot quietly become a second standard.” In `.claude/hooks/infrastructure/default-browser-policy.ts`, `shouldAllowlist()` causes allowlisted paths to be excluded from `scannedFiles`. `scanDefaultBrowserPolicy()` reports violation and migration counts, but no sanctioned exception surfaces. Draft `brief.md` criterion 7 requires only a documentation entry and an allowlist comment. Those changes alone do not fulfill the visibility requirement that governs this correction.

Replace criterion 7 with:

> `.claude/docs/browser-default.md` “Documented Exceptions” holds an entry for the gate script with surface, reason, return path and review date. `.claude/hooks/infrastructure/default-browser-policy.ts` `ALLOWLIST_PATHS` names the gate script with a comment citing that entry. The default-browser-policy verifier's output also identifies this sanctioned gate exception and points to its documentation entry, while continuing to reject unapproved browser-control code.

Append to `design.md`, “Changed state and its consumers,” under the browser-policy consumer:

> `scanDefaultBrowserPolicy()` must keep the new sanctioned exception visible in its verification output. An allowlist match alone currently removes the path from scanning without identifying the exception in the returned summary. The leaf owns the focused reporting change in `default-browser-policy.ts`; it does not change the classification or treatment of other paths.
