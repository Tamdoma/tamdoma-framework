# Slot A: existing-sites
Evidence: `subroutines/phases/whole-skill-default.md:1035` loads the kit layout only while generating the consumer's `BaseLayout.astro`; the result lives in the client repo. A leaf branch cannot edit client repos.
1a (recommended): out of leaf scope. The new gates flag each old site on its next workflow build; the operator repairs and rebuilds sites. 1b: leaf adds a repair step for existing layouts. 1c: operator rebuilds every live site now (still outside leaves).
