# R1. The runtime comparison would reject the observed correct install

Taken 4 requires equal revision hashes, but the recorded correct install has package hash `620b50f` and runtime hash `620b50f6a`. Those strings are unequal. Define the package hash as an abbreviated revision and compare it against the corresponding runtime prefix. Likewise, compare the declared package version with the installed version after accounting for its build metadata, rather than requiring literal equality. Verify that the recorded correct install passes and a different package or revision fails with the named error.

Evidence: `issues/chart/merge-gate/slots/load-flakes-final-shape.md:5` records the installed package and runtime revisions, while `:12` requires equality. Tier: better-than-training, recorded repository observation and proposed contract. Date: 2026-10-10.
