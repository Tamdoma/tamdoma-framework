# lookalike-15 attempt history (preserved under renewed G2 stop line)

- `9a1bb5f7-8416-4550-b409-cbb702025a1e` — first launch, 05:33 local, original
  defective case (site-2 two-col-left/grid). Session HALTed at the end: the
  log write was blocked with `log-facts-context-missing` (`.spec/config.md`
  template-copy bug, fixed by `6619fa39a`/`d8a1a8770`). No verdict was
  recorded; the launch was discarded on an infrastructure failure, not a
  verdict outcome.
- `5de023dc-2d9f-4174-874e-ec4608176d07` — recorded pass verdict, 05:45
  local, same original defective case. Committed recording was later
  replaced when the case was rebuilt to give the pair identical slots
  (`4b72bafcb` build, `e96573280` recording `cb50e0ce-...`, judged fail).
- Corrected-case recording (distinct module draws): pending this same pass,
  under the renewed grant's single-attempt bound.
