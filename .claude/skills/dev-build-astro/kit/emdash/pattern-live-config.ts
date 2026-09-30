/**
 * Live collections pattern (src/live.config.ts).
 *
 * EmDash serves all content through one live collection backed by the
 * database the emdash() integration configures in astro.config.mjs.
 * Without this file every loader throws `LiveCollectionError:
 * Collection "_emdash" is not a live collection` at boot.
 *
 * Copy byte-unchanged; the conversion places it at src/live.config.ts.
 */
import { defineLiveCollection } from "astro:content";
import { emdashLoader } from "emdash/runtime";

export const collections = {
  _emdash: defineLiveCollection({ loader: emdashLoader() }),
};
