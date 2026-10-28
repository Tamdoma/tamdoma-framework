# Brief: reviewed-brand-publish

## What

`site-media-publisher.ts` resolves a reviewed assignment through the reviewed mockup bundle first. If it is not there, it resolves through the brand-assets lane by its exact path under `.spec/shared/business/brand/assets`, after checking the recorded hash against the source bytes. The assignment's verbatim identity maps to the same published URL as the brand item. Any other reviewed path still fails by name.

## Why

A reviewed fill of a product screenshot under `.spec/shared/business/brand/assets/screenshots/` fails `map` and `publish` with `SITE_MEDIA_DERIVATIVE_MISSING ... reviewed assignment is not in the reviewed bundle`. The brand lane would publish the same file when nothing assigns it. That blocks both the #442 template screenshots and the reporter's custom-page workaround.

## Done-criteria

1. A reviewed assignment whose identity is `/.spec/shared/business/brand/assets/screenshots/06-nalazi.png`, not in the bundle, with its recorded hash equal to the file bytes: `map` writes an entry under that verbatim identity with the same URL as the brand lane's item for the file, and `publish` writes the bytes once.
2. The same assignment after the file bytes change: `map` fails with `SITE_MEDIA_DERIVATIVE_MISSING` naming the identity.
3. A reviewed assignment to a file outside both the bundle and the brand-assets folder: `map` fails with `SITE_MEDIA_DERIVATIVE_MISSING` naming the identity, as today.
4. A reviewed assignment found in the bundle resolves through the bundle as today, even when a file with the same name exists in the brand-assets folder.
5. The media spine's site-publish stage runs real `map` and `publish` over a reviewed assignment to a brand-assets screenshot, and the stage's URL consumer resolves that identity to its published URL with the bytes present. (A,B)
