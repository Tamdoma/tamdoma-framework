# Issue: hook-resolution-reuse

- [blueprint-package-snapshot](blueprint-package-snapshot/brief.md): one package listing per blueprint resolution (P1)
- [browser-policy-scan](browser-policy-scan/brief.md): one walk per root, one token regex (P5, S13)
- [checksum-registry-io](checksum-registry-io/brief.md): one registry read per verifyAll, one store helper (P4, S20)
- [extension-schema-reuse](extension-schema-reuse/brief.md): one lazy schema parse per registry read (P3)
- [skill-name-index](skill-name-index/brief.md): name map for skill lookup, dead selftest branch removed (P6, S8)
- [subroutine-frontmatter-read](subroutine-frontmatter-read/brief.md): one tagged frontmatter reader behind both loaders (S12)
