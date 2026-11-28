# U1 worker report — projection kind in the shared binding parser

Commit: b6068a3e7e (detached HEAD, on top of creation commit 2d98f6fb4c)

## Probe output (akrogon run-check --name u1-parser-probe)

check u1-parser-probe: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framing-plus-items/canonical-list-binding/implementation/check-u1-parser-probe-1795619880123-3016226.log

```
projection parse: {"kind":"projection","projection":"office-towns"}
dual key still ref: {"kind":"ref","refs":["x"]}
non-string projection is literal: {"kind":"literal","value":{"projection":42}}
resolvePropValue: {"units":[],"dangling":[]}
ref unchanged: {"kind":"ref","refs":["a#b"]}
literal unchanged: {"kind":"literal","value":[1,2]}
```

All six lines match the brief's expected output exactly.

## Section 8 lines

Changed files and reasons: .claude/skills/_shared/libraries/binding-resolution/index.js — the only owned file; added the projection branch to propBinding (after both ref branches, before literal) plus one comment clause, and the projection early return in resolvePropValue.

Tests run: no test files (brief: red tests are the correct state, run nothing); the akrogon-captured probe above covers criteria 1, 2, 3 and no-change evidence for 4.

Known limitations: none known.

Unverified criteria: criterion 4 partially — the probe proves no behavior change at the propBinding/resolvePropValue boundary, but consumers (candidate-binding.js, section-contract.js, check-extracted-entries.js) were verified by reading only, not executed; criterion 5 deliberately unverified (red tests must not be run or fixed in this unit).

## Full diff

```diff
commit b6068a3e7e383be0c359e2dc83a830daf1deb58b
Author: Ivan Juras <ijuras@gmail.com>
Date:   Wed Nov 25 16:18:14 2026 +0100

    feat: projection binding kind in the shared binding parser
    
    binding.props values carrying { projection: '<name>' } parse to
    { kind: 'projection', projection: '<name>' } beside ref and literal.
    resolvePropValue resolves projections to no writer value without
    iterating refs, so existing consumers keep working unchanged.
    
    Leaf canonical-list-binding, unit U1, plan decision D1.

diff --git a/.claude/skills/_shared/libraries/binding-resolution/index.js b/.claude/skills/_shared/libraries/binding-resolution/index.js
index 57a58cb195..5ddbb47184 100644
--- a/.claude/skills/_shared/libraries/binding-resolution/index.js
+++ b/.claude/skills/_shared/libraries/binding-resolution/index.js
@@ -52,7 +52,9 @@ function resolveRefTargets(ref, inventory) {
 }
 
 // {ref: "<source>[#frag]"} or the ordered list form {ref: ["a", "b#frag"]}
-// both normalize to kind 'ref' with refs[]. {literal: v} is a literal; any
+// both normalize to kind 'ref' with refs[]. {projection: "<name>"} is a
+// projection: the writer fills the prop from the named page-plan projection,
+// so it resolves to no writer value here. {literal: v} is a literal; any
 // other shape is treated as a literal so misfit checks still run.
 function propBinding(value) {
   if (value && typeof value === 'object' && !Array.isArray(value)) {
@@ -61,6 +63,7 @@ function propBinding(value) {
         value.ref.every((entry) => typeof entry === 'string')) {
       return { kind: 'ref', refs: value.ref.slice() };
     }
+    if (typeof value.projection === 'string') return { kind: 'projection', projection: value.projection };
     if (Object.prototype.hasOwnProperty.call(value, 'literal')) {
       return { kind: 'literal', value: value.literal };
     }
@@ -88,6 +91,7 @@ function valueBlank(value) {
 // the ref elements that resolved to nothing.
 function resolvePropValue(propSpec, bound, inventory) {
   if (bound.kind === 'literal') return { value: bound.value, units: [], dangling: [] };
+  if (bound.kind === 'projection') return { value: undefined, units: [], dangling: [] };
   const units = [];
   const seen = new Set();
   const dangling = [];

```
