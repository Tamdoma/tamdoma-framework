import { createHash } from "crypto";

export type SitePRNG = {
  next: () => number;
};

export type SitePRNGDerivation = {
  siteHash: string;
  stream: SitePRNG;
};

export const sha256Hex = (value: string | Buffer): string => createHash("sha256").update(value).digest("hex");

export const sha8 = (value: string | Buffer): string => sha256Hex(value).slice(0, 8);

export const derivePRNG = (
  persona: string,
  niche: string,
  geography: string,
  seed: string,
  subkey = "dom-anonymizer:v1",
): SitePRNGDerivation => {
  const material = `${persona}\u001f${niche}\u001f${geography}\u001f${seed}\u001f${subkey}`;
  const hash = sha256Hex(material);
  let state = Number.parseInt(hash.slice(0, 12), 16) || 1;

  return {
    siteHash: hash.slice(0, 16),
    stream: {
      next: () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 0x100000000;
      },
    },
  };
};
