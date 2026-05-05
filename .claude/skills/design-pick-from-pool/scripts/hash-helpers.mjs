import { createHash } from "node:crypto";
import { canonicalJson } from "./canonical-json.mjs";

/**
 * @param {unknown} value
 * @returns {string}
 */
export function sha256OverCanonical(value) {
  return sha256(canonicalJson(value));
}

/**
 * @param {string} tokensYamlString
 * @returns {string}
 */
export function dsSnapshotHash(tokensYamlString) {
  return sha256(tokensYamlString);
}

/**
 * @param {Record<string, unknown>} manifestObject
 * @returns {string}
 */
export function poolManifestHash(manifestObject) {
  return sha256OverCanonical(manifestObject);
}

/**
 * @param {{section_id: string, variant: string}[]} sectionSequence
 * @returns {string}
 */
export function structuralVarianceHash(sectionSequence) {
  return sha256OverCanonical(sectionSequence.map(({ section_id, variant }) => ({ section_id, variant })));
}

/**
 * @param {{page_slug: string, structural_variance_hash: string}[]} perPageHashes
 * @returns {string}
 */
export function networkStructuralVarianceHash(perPageHashes) {
  return sha256OverCanonical(perPageHashes);
}

/**
 * @param {string} text
 * @returns {string}
 */
export function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/**
 * @param {unknown} value
 * @returns {number}
 */
export function hashFraction(value) {
  const digest = sha256OverCanonical(value);
  const prefix = digest.slice(0, 13);
  return Number.parseInt(prefix, 16) / 0x10000000000000;
}

/**
 * @param {unknown} value
 * @param {number} modulo
 * @returns {number}
 */
export function hashIndex(value, modulo) {
  const digest = sha256OverCanonical(value);
  return Number.parseInt(digest.slice(0, 13), 16) % modulo;
}

