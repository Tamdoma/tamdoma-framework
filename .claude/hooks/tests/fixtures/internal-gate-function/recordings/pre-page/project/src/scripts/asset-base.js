/* global document */

export function assetUrl(path) {
  const carrier = document.documentElement.dataset.assetBase;
  return carrier ? new URL(carrier + path, document.location.href).href : new URL(path, document.location.origin).href;
}
