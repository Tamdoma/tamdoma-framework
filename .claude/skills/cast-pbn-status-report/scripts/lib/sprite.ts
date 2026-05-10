export interface IconsJson {
  check: string;
  warn: string;
  info: string;
  cross: string;
  'expand-hint': string;
}

export function iconSprite(icons: IconsJson): string {
  return `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${Object.values(icons).join('')}</defs></svg>`;
}
