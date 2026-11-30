# Compiler ports need the resolved release revision

## Case

The first Astro frontmatter lexer port in `motion-frontmatter-out` took Biome's slash classifier at `4eadd575`. The dependency lockfile resolved Astro's compiler to `@astrojs/compiler-rs` 0.4.1, whose release manifest pins Biome at `b88f1ea3`. The newer classifier read division after a comment-separated property named `yield` as the start of a regex. The gate then missed the closing fence and parsed a server-side string as a browser script.

## Evidence

The compiler accepted the modified criterion 1 fixture and the #889 consumer layout. Both failed the gate before the repair. On the fixed tree, the checked-in fixture and both versions of the consumer layout pass. See the F3 review, repair proof and consumer replay in the leaf's `review-B.md`. [Compiler 0.4.1 release manifest](https://github.com/withastro/compiler-rs/blob/v0.4.1/Cargo.toml).

## Lesson

When a port must mirror a compiler or parser, trace the consumer's lockfile to the exact release and its own dependency pins. Compare the port with the installed implementation on inputs where the revisions can differ.
