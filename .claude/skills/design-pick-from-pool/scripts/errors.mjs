export class PickerError extends Error {
  /**
   * @param {string} code
   * @param {Record<string, unknown>} details
   */
  constructor(code, details = {}) {
    super(code);
    this.name = "PickerError";
    this.code = code;
    this.details = details;
  }
}

/**
 * @param {string} code
 * @param {Record<string, unknown>} details
 * @returns {never}
 */
export function halt(code, details = {}) {
  throw new PickerError(code, details);
}

