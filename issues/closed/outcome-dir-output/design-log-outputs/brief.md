# Brief: design-log-outputs

## What

The design-satellite-homepage worker takes its log `outputs` from a script instead of deriving them (Tamdoma/tamdoma-framework#875):
- a new script `.claude/skills/design-satellite-homepage/scripts/log-outputs.ts <site_root>` (the same argument the final gate `check-site-design.ts` takes) reads `<site_root>/05-design-system/site-design/manifest.json` with `parseSitePackage` and prints one line per output: the design directory's `manifest.json` first, then every `declaredFiles` entry joined to the design directory with a normalized join, each line in the path form `resolveDeclaredPath` resolves;
- the `## Log` sections of `subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` tell the worker to run that script after the final gate exits 0 and copy its lines as the unit's `outputs`, replacing the instruction to list `manifest.json` and every file it declares by hand.

`check-site-design.ts` and the shared evaluator are not changed.

## Why

The worker retypes the manifest's file list into its log. The prose already forbade listing the package directory, and a repair worker still listed two `fonts/<family>` directories, which blocked the phase close (#875). `declaredFiles` already computes the list but returns package-relative paths without `manifest.json`, so it cannot be pasted raw.

## Done-criteria

1. For a valid site package, `log-outputs.ts` prints the design directory's `manifest.json` first and then each entry `declaredFiles` returns exactly once, joined to the design directory, each line a regular file, with no directory line. Proof: the script's own test on a committed site package fixture, comparing against `declaredFiles` read from the same manifest, never a hand-kept list.
2. For a site root whose design directory's `manifest.json` is missing or does not parse, the script exits non-zero and names the manifest path. Proof: the same test, one deliberate break.
3. A unit dispatch whose DONE log takes its unit's `outputs` from the script's lines records that unit `complete` in the outcome store. Proof: the same test running `evaluateAttempt` on the fixture.
4. Both `## Log` sections name the script command as the source of the unit's `outputs`, and neither asks the worker to list declared files by hand. Proof: the reviewing seat reads both sections.
