export function viewBox(width, height) {
  return `0 0 ${width} ${height}`;
}

export function centerOf(width, height) {
  return {
    x: width / 2,
    y: height / 2
  };
}

export function insetBox(width, height, inset) {
  return {
    x: inset,
    y: inset,
    width: width - inset * 2,
    height: height - inset * 2
  };
}

export function baseline(y, size) {
  return y + size * 0.35;
}
