---
slots:
  a: { harness: claude, model: claude-opus-5-5, effort: medium }
---

# Issue: full-suite-load-flakes

- [step-commit-quiet-git](step-commit-quiet-git/brief.md): the step-commit test repo starts no background git, so its forced-failure case no longer cascades into four reds
- [suite-load-floors](suite-load-floors/brief.md): subprocess-chaining cases in three suites run under measured deadlines instead of bun's 5000 ms default
- [route-buckets-disposal](route-buckets-disposal/brief.md): route-buckets removes its fixtures inside each test, so no 5 s hook deadline applies
- [emdash-start-deadline](emdash-start-deadline/brief.md): the EmDash local-dev launcher no longer inherits Astro's fixed 30 s background start limit
