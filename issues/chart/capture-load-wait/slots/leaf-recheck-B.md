# Slot B leaf recheck

2026-10-28.

- **F13: resolved.** The correction limits coverage to requests observed through the stable page-task checkpoint and explicitly excludes later starts across asynchronous gaps. This removes the broader chain-coverage promise. Evidence: T2, “Correction after leaf review” in `forks/settle-signal.md` and draft `design.md`, plus draft `brief.md` “What”, read 2026-10-28.
- **New defects from the corrections: none.** The optional settle bound preserves the 30 s production default and allows the real failure-path proof to run with a shorter deadline. Revised criteria 1 and 3 remain within capture ownership.
