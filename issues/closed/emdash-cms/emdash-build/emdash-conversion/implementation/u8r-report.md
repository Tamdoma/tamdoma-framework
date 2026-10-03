# U8r worker return (landed as lane commit 829f330 + follow-ups)

Commit: 829f33060323cace54786a6337a41a3049aec8d7

## Delivered (C1-C5 hold, F1 closed)

- Kit `labels/hr.json` + `en.json`: 10 new keys each (`pages/locations/site/kind/page/location/site_name/header/footer/logo`), verified looked-up.
- `build-seed`: site label/singular + site fields via `labelFor`; `singularFor` for collection singulars; kind options `["standardna","odredišna"]`, default `standardna`. Labels/values only.
- `e2e.spec.ts`: full Croatian assertions (sidebar `Lokacije/Stranice/Web mjesto`, `Vrsta`, `Standardna/Odredišna`).
- Kit `block-map.test.ts` labels test updated (allows + requires the 10 keys, en/hr parity).

## Evidence

- `test:e2e:emdash-conversion`: 3 passed, 1m5s. Kit suite: 111 pass. Section 7 green.

## Limitations (accepted)

- Site `contact` field stays English (no catalog key; not asserted).
- Offer singulars fall back to English (dynamic slugs).
- EmDash chrome stays English per design 2a.
