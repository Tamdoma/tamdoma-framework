# Brief: fidelity-state-specimens

## What

`verify-mockup-fidelity.js` keeps the root tag match and replaces the "ambiguous root" error with: the built root matches one of the specimens in the component wrapper. The "one data-section per file" rule gets a verdict with its source or no-source reason.

## Why

A correct korvat mockup with several state specimens of one root in a comp-wrapper raised 12 ambiguous-root errors and the phase could not close (#641). No source says a wrapper holds one specimen.

## Done-criteria

1. A wrapper holding two specimens of one root passes strict mode when the built component matches one of them, fails when it matches none, and fails when no component exists for the root. Proof: own test with a fail-first case from #641.
2. The report gives "one data-section per file" a verdict, kept with its source or removed with one formerly failing case passing. Proof: reviewing seat reads it; own test for a removal.
