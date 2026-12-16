import { readFileSync } from "node:fs";

const css = readFileSync(
  new URL("../frontend/src/theme.css", import.meta.url),
  "utf8",
);
const pairs = [
  ["text", "background", 4.5],
  ["text", "surface", 4.5],
  ["muted", "background", 4.5],
  ["muted", "surface", 4.5],
  ["accent", "background", 4.5],
  ["accent", "surface", 4.5],
  ["on-accent", "accent", 4.5],
  ["focus", "background", 3],
  ["focus", "surface", 3],
  ["border", "background", 3],
  ["border", "surface", 3],
  ["accent", "background", 3, "Progress indicator"],
];

function luminance(hex) {
  const [red, green, blue] = hex.match(/\w{2}/g).map((channel) => {
    const srgb = parseInt(channel, 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

for (const theme of ["light", "dark", "sepia"]) {
  const block = css.split(`[data-theme="${theme}"] {`)[1]?.split("}")[0];
  if (!block) throw new Error(`Missing CSS block for ${theme}`);
  const colors = Object.fromEntries(
    [...block.matchAll(/--([\w-]+): #([\da-f]{6});/gi)].map(([, name, hex]) => [
      name,
      hex,
    ]),
  );
  for (const [foreground, background, minimum, label] of pairs) {
    if (!colors[foreground] || !colors[background]) {
      throw new Error(`Missing ${theme} token for ${foreground}/${background}`);
    }
    const a = luminance(colors[foreground]);
    const b = luminance(colors[background]);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const pass = ratio >= minimum;
    console.log(
      `${theme} ${label ?? `${foreground}/${background}`} ${ratio.toFixed(2)}:1 ≥ ${minimum}:1 ${pass ? "PASS" : "FAIL"}`,
    );
    if (!pass) process.exitCode = 1;
  }
}
