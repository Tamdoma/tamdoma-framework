/**
 * Live collections (src/live.config.ts).
 *
 * EmDash serves all content through one live collection backed by the
 * database the emdash() integration configures in astro.config.mjs.
 */
import { defineLiveCollection } from "astro:content";
import { emdashLoader } from "emdash/runtime";

export const collections = {
  _emdash: defineLiveCollection({ loader: emdashLoader() }),
};
