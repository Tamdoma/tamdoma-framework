/**
 * WCAG contrast helpers for the admin logo check (pure).
 * contrastRatio takes CSS colors in the shapes the e2e actually reads:
 * hex fills parsed from the logo SVG plus computed-style rgb()/oklch()
 * strings from the admin header. Alpha composites over white. oklch
 * conversion follows Bjorn Ottosson's Oklab reference.
 */

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function parseHexColor(value: string): Rgb | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(value.trim().toLowerCase());
  if (match === null || match[1] === undefined) return null;
  const hex = match[1].length === 3
    ? match[1].split("").map((d: string): string => d + d).join("")
    : match[1];
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function splitAlpha(inner: string): { color: string; alpha: number } {
  const parts = inner.split("/").map((p: string): string => p.trim());
  if (parts.length === 1) return { color: parts[0] as string, alpha: 1 };
  if (parts.length !== 2 || parts[1] === undefined) throw new Error("bad alpha");
  const raw = parts[1];
  const alpha = raw.endsWith("%") ? Number.parseFloat(raw) / 100 : Number.parseFloat(raw);
  if (!Number.isFinite(alpha)) throw new Error("bad alpha");
  return { color: parts[0] as string, alpha: Math.min(1, Math.max(0, alpha)) };
}

function numbersOf(color: string): number[] {
  const cleaned = color.includes(",") ? color.replace(/,/g, " ") : color;
  const out: number[] = [];
  for (const token of cleaned.split(/\s+/).filter((t: string): boolean => t.length > 0)) {
    const num = token.endsWith("%") ? (Number.parseFloat(token) / 100) * 255 : Number.parseFloat(token);
    if (!Number.isFinite(num)) throw new Error("bad number");
    out.push(num);
  }
  return out;
}

function compositeOverWhite(c: Rgb, alpha: number): Rgb {
  return {
    r: c.r * alpha + 255 * (1 - alpha),
    g: c.g * alpha + 255 * (1 - alpha),
    b: c.b * alpha + 255 * (1 - alpha),
  };
}

function parseRgbFunction(value: string): Rgb | null {
  const match = /^rgba?\((.+)\)$/.exec(value.trim().toLowerCase());
  if (match === null || match[1] === undefined) return null;
  let color: string;
  let alpha: number;
  try {
    ({ color, alpha } = splitAlpha(match[1]));
    const nums = numbersOf(color);
    if (nums.length < 3) return null;
    const parsed: Rgb = {
      r: Math.min(255, Math.max(0, nums[0] as number)),
      g: Math.min(255, Math.max(0, nums[1] as number)),
      b: Math.min(255, Math.max(0, nums[2] as number)),
    };
    if (nums.length > 3 && alpha === 1) {
      const legacy = nums[3] as number;
      alpha = legacy > 1 ? Math.min(1, legacy / 100) : legacy;
    }
    return alpha === 1 ? parsed : compositeOverWhite(parsed, alpha);
  } catch {
    return null;
  }
}

function linearToSrgbByte(v: number): number {
  const clamped = Math.min(1, Math.max(0, v));
  const srgb = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, Math.round(srgb * 255)));
}

function parseOklchFunction(value: string): Rgb | null {
  const match = /^oklch\((.+)\)$/.exec(value.trim().toLowerCase());
  if (match === null || match[1] === undefined) return null;
  try {
    const { color, alpha } = splitAlpha(match[1]);
    const tokens = color.trim().split(/[\s,]+/).filter((t: string): boolean => t.length > 0);
    if (tokens.length !== 3) return null;
    const lightRaw = tokens[0] as string;
    const light = lightRaw.endsWith("%") ? Number.parseFloat(lightRaw) / 100 : Number.parseFloat(lightRaw);
    const c = Number.parseFloat(tokens[1] as string);
    const h = (Number.parseFloat(tokens[2] as string) * Math.PI) / 180;
    if (!Number.isFinite(light) || !Number.isFinite(c) || !Number.isFinite(h)) return null;
    const a = c * Math.cos(h);
    const b = c * Math.sin(h);
    const lRoot = light + 0.3963377774 * a + 0.2158037573 * b;
    const mRoot = light - 0.1055613458 * a - 0.0638541728 * b;
    const sRoot = light - 0.0894841775 * a - 1.2914855480 * b;
    const lLin = lRoot * lRoot * lRoot;
    const mLin = mRoot * mRoot * mRoot;
    const sLin = sRoot * sRoot * sRoot;
    const parsed: Rgb = {
      r: linearToSrgbByte(4.0767416621 * lLin - 3.3077115913 * mLin + 0.2309699292 * sLin),
      g: linearToSrgbByte(-1.2684380046 * lLin + 2.6097574011 * mLin - 0.3413193965 * sLin),
      b: linearToSrgbByte(-0.0041960863 * lLin - 0.7034186147 * mLin + 1.7076147010 * sLin),
    };
    return alpha === 1 ? parsed : compositeOverWhite(parsed, alpha);
  } catch {
    return null;
  }
}

export function parseColor(value: string): Rgb {
  const parsed = parseHexColor(value) ?? parseRgbFunction(value) ?? parseOklchFunction(value);
  if (parsed === null) throw new Error("CONTRAST_BAD_COLOR: " + JSON.stringify(value.slice(0, 80)));
  return parsed;
}

function linearChannel(v: number): number {
  const n = v / 255;
  return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(c: Rgb): number {
  return 0.2126 * linearChannel(c.r) + 0.7152 * linearChannel(c.g) + 0.0722 * linearChannel(c.b);
}

export function contrastRatio(fg: string, bg: string): number {
  const lums = [relativeLuminance(parseColor(fg)), relativeLuminance(parseColor(bg))];
  const light = Math.max(lums[0] as number, lums[1] as number);
  const dark = Math.min(lums[0] as number, lums[1] as number);
  return (light + 0.05) / (dark + 0.05);
}

export function assertLogoContrast(logoColor: string, headerBg: string, min: number): void {
  const ratio = contrastRatio(logoColor, headerBg);
  if (ratio < min) {
    throw new Error(
      "LOGO_CONTRAST_LOW: logo " + logoColor + " on " + headerBg
      + " has contrast " + ratio.toFixed(2) + ", below minimum " + String(min),
    );
  }
}

export function primarySvgFill(svg: string): string {
  const match = /fill\s*=\s*["'](#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?)["']/.exec(svg);
  if (match === null || match[1] === undefined) throw new Error("SVG_FILL_MISSING: no hex fill in svg");
  const hex = match[1].toLowerCase();
  return hex.length === 4
    ? "#" + hex.slice(1).split("").map((d: string): string => d + d).join("")
    : hex;
}
