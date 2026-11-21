---
slots:
  a: { harness: claude, model: claude-opus-5-5, effort: medium }
---

# Issue: phase-stamp-race

- [phase-stamp-fixtures](phase-stamp-fixtures/brief.md): Test fixtures stamp phase entry early enough that the file clock's lag cannot make a same-instant handoff look stale, ending #740's intermittent phase-sequence block
