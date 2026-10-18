# Slot B: blind fork map, product-facts-intake (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/product-facts-intake/INTAKE.md` (#205). Open fork: `forks/intake-shape.md` (required product fields vs guided intake). Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md` `## Cross-chart rules`, corrected by `sysmap-rebuttal-B.md` R2, R3. Repo at origin/main e8668e9fc.

Questions:
1. Where product facts enter today: the ecommerce-website blueprint's info-gathering step, the product data schema or catalog file it writes, and the product-page content step (`write-content` or its product subroutine). Name the stock (which file holds per-product facts), its inflow (who writes it) and its outflow (who reads it into copy).
2. Q-shape: how pack count, storage and handling, and bundle shipping split get captured. Options: required schema fields, a conditional "applies when" field set (packs, temperature-sensitive, bundle), a guided question the intake model asks, or a mix. What does each break for products where the fact does not apply (a single item, shelf-stable goods, no bundle)? How is "not applicable" recorded so it is not confused with "unknown"?
3. Q-sensor: which check notices a product page that lacks a fact its product record holds, or a product record whose fact is unknown. Is there an existing content verifier or catalog validator to extend? What target should it check against, the record or the page?
4. Q-existing: how existing stores (Face Med Store and others already built) get the new facts, if at all.
5. Any further fork, pitfall or wrong target.

Cite path:line for every claim. Write to `issues/chart/product-facts-intake/slots/forks-map-B.md`. Do not edit repo files. Do not open, grep or list `.env*` files (use `--exclude='.env*'`), and skip `.spec/orchestrator`.
