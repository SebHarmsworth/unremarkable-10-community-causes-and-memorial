import { presets } from "./brand/src/brand-presets.mjs";
import { deriveTheme } from "./brand/scripts/theme-contrast.mjs";
import { themeColour } from "./brand/scripts/theme-colour.mjs";

type ThemeSettings = {
  preset?: string;
  brand?: string;
  accent?: string;
  pairing?: string;
  corners?: string;
  spacing?: string;
};

const fonts: Record<string, string> = {
  inter: '"Inter", sans-serif',
  "source-sans-3": '"Source Sans 3", sans-serif',
  "work-sans": '"Work Sans", sans-serif',
  "source-serif-4": '"Source Serif 4", serif',
  "dm-serif-display": '"DM Serif Display", serif',
};
const corners: Record<string, number[]> = { sharp: [0, 2, 4, 6, 8, 12], soft: [2, 4, 8, 12, 12, 16], round: [4, 8, 12, 16, 20, 24] };
const spacing: Record<string, number[]> = { compact: [48, 64], normal: [64, 96], airy: [80, 112] };

export function brandSettings(settings?: ThemeSettings) {
  if (!settings?.preset) return undefined;
  const preset = presets.find(({ id }) => id === settings.preset);
  if (!preset) throw new Error("Site settings → Theme: choose a listed theme preset.");
  const pairing = presets.find(({ id }) => id === settings.pairing);
  // A typed or out-of-date value would otherwise fall back to the preset without telling anyone.
  const check = (value: string | undefined, allowed: string[], label: string) => {
    if (value?.trim() && !allowed.includes(value.trim())) {
      throw new Error(`Site settings → Theme → ${label}: "${value}" isn't one of the choices (${allowed.join(", ")}). Pick one in the editor, or leave it empty to use the preset.`);
    }
  };
  check(settings.pairing, presets.map(({ id }) => id), "Font pairing");
  check(settings.corners, Object.keys(corners), "Corners");
  check(settings.spacing, Object.keys(spacing), "Spacing");
  try {
    const brand = settings.brand?.trim() ? themeColour(settings.brand.trim(), "brand") : preset.brand;
    const accent = settings.accent?.trim() ? themeColour(settings.accent.trim(), "accent") : preset.accent;
    const { contrast, ...colours } = deriveTheme({ ...preset, brand, accent });
    const values = Object.entries(colours).map(([name, value]) => [name.replace(/[A-Z]/g, c => "-" + c.toLowerCase()), value]);
    const [heading, body] = (pairing ?? preset).font;
    values.push(["heading-font", fonts[heading]], ["body-font", fonts[body]]);
    const radii = corners[settings.corners ?? ""] ?? corners[preset.radius];
    ["xs", "sm", "md", "lg", "xl", "2xl"].forEach((size, i) => values.push([`radius-${size}`, `${radii[i]}px`]));
    const [section, wide] = spacing[settings.spacing ?? ""] ?? spacing[preset.density];
    values.push(["section-space", `${section}px`], ["section-space-wide", `${wide}px`]);
    return { id: preset.id, css: `html[data-brand-theme="${preset.id}"]{${values.map(([key, value]) => `--theme-${key}:${value}`).join(";")}}` };
  } catch (error) {
    throw new Error(`Site settings → Theme: ${(error as Error).message}`);
  }
}
