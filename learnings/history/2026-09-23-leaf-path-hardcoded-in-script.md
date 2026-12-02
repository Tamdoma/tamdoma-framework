# 2026-09-23: leaf-named artifact path hardcoded in a permanent script

## Case

`verify-variant-parity.ts` `selfTest()` writes self-test artifacts to `.temp/homepage-variant-process/variant-code-carry/variant-parity-selftest` — the leaf's own slug path baked into a script that outlives the leaf. The next leaf's parity artifacts land under this leaf's name.

## Evidence

variant-code-carry review-A nit N2, head `2c712b2aa`: `const outRoot = path.join(repoRoot, '.temp', 'homepage-variant-process', 'variant-code-carry', 'variant-parity-selftest')`. Works because `.temp/` is gitignored, so it stayed a nit.

## Learning

A permanent script's self-test output path must derive from the script or a flag (`--out`, `import.meta.dir`-relative), never from the leaf that authored it. When reviewing new scripts, grep for the leaf slug or issue folder name in the diff.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/976
