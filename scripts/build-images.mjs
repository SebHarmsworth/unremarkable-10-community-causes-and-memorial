// Makes smaller copies of the photos clients upload, so phones don't download a 5 MB original (UR-017, UR-022).
//
// Reads every image in public/images (the Pages CMS media folder) and writes AVIF, WebP and JPEG
// (PNG for images with transparency) copies at a few widths to public/generated-images, plus
// manifest.json with each image's width and height. src/components/Img.astro reads the manifest.
//
// Runs before `astro build` (see package.json), so every host that runs `npm run build` gets the
// copies. The folder is not committed (.gitignore); unchanged images are skipped on the next run.
// If an image can't be read, or sharp isn't available, the site still builds and uses the original.

import { createRequire } from "node:module";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "public/images");
const OUT = path.join(ROOT, "public/generated-images");
const MANIFEST = path.join(OUT, "manifest.json");
const VERSION = 1; // Bump when the settings below change, to rebuild every image.

// Candidate widths from UR-017. An image is never enlarged: widths above its own are skipped.
const WIDTHS = [240, 480, 768, 1280];
const QUALITY = { avif: 50, webp: 72, jpeg: 76, png: 80 };
const WARN_BYTES = 5 * 1024 * 1024; // UR-017: photo uploads up to 5 MB.
const RASTER = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff"]);

/** sharp comes with Astro (an optional dependency). Load it from Astro's own folder if it isn't hoisted. */
async function loadSharp() {
  try {
    return (await import("sharp")).default;
  } catch {
    try {
      const fromAstro = createRequire(createRequire(import.meta.url).resolve("astro/package.json"));
      return fromAstro("sharp");
    } catch {
      return null;
    }
  }
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

async function main() {
  const started = Date.now();
  const sharp = await loadSharp();
  const old = JSON.parse(await readFile(MANIFEST, "utf8").catch(() => "{}"));
  const previous = old.version === VERSION ? old.images ?? {} : {};
  const images = {};
  let made = 0, kept = 0, skipped = 0;

  if (!sharp) console.warn("[images] sharp isn't installed, so images are published as uploaded. Run npm ci to fix.");

  for (const file of await walk(SRC)) {
    const rel = path.relative(SRC, file).split(path.sep).join("/");
    const key = "/images/" + rel; // As Pages CMS saves it in content.
    const ext = path.extname(file).toLowerCase();
    const info = await stat(file);
    if (info.size > WARN_BYTES) console.warn(`[images] ${key} is ${(info.size / 1048576).toFixed(1)} MB. Uploads should be under 5 MB.`);

    const stamp = `${info.size}-${Math.round(info.mtimeMs)}`;
    const before = previous[key];
    if (before?.stamp === stamp && (await allExist(before))) { images[key] = before; kept++; continue; }

    if (!sharp) { skipped++; continue; }
    try {
      if (ext === ".svg") {
        // Vector: no copies, but record the shape so the page can reserve the right space.
        const m = await sharp(file).metadata();
        if (m.width && m.height) images[key] = { stamp, width: m.width, height: m.height, vector: true };
        continue;
      }
      if (!RASTER.has(ext)) { skipped++; continue; } // GIF and others: published as uploaded.

      const m = await sharp(file).metadata();
      const turned = (m.orientation ?? 1) >= 5; // Camera photos taken on their side.
      const width = turned ? m.height : m.width, height = turned ? m.width : m.height;
      if (!width || !height) throw new Error("no dimensions");

      const alpha = m.hasAlpha && (await hasTransparency(sharp, file));
      const fallback = alpha ? "png" : "jpeg";
      const sizes = WIDTHS.filter((w) => w < width);
      if (width <= WIDTHS.at(-1)) sizes.push(width); // Small image: its own width is the largest copy.
      else sizes.push(WIDTHS.at(-1));

      const base = rel.replace(/\.[^.]+$/, "");
      const variants = { avif: [], webp: [], [fallback]: [] };
      for (const w of [...new Set(sizes)]) {
        for (const format of Object.keys(variants)) {
          const name = `${base}-${w}.${format === "jpeg" ? "jpg" : format}`;
          const dest = path.join(OUT, name);
          await mkdir(path.dirname(dest), { recursive: true });
          let pipe = sharp(file).rotate().resize({ width: w, withoutEnlargement: true });
          if (format === "jpeg") pipe = pipe.flatten({ background: "#ffffff" }).jpeg({ quality: QUALITY.jpeg, mozjpeg: true });
          if (format === "png") pipe = pipe.png({ quality: QUALITY.png, palette: true, compressionLevel: 9 });
          if (format === "webp") pipe = pipe.webp({ quality: QUALITY.webp, alphaQuality: 90 });
          if (format === "avif") pipe = pipe.avif({ quality: QUALITY.avif });
          const result = await pipe.toFile(dest); // Camera metadata (location, device) is not copied.
          variants[format].push({ w: result.width, src: "/generated-images/" + name, bytes: result.size });
        }
      }
      images[key] = { stamp, width, height, fallback, variants };
      made++;
    } catch (err) {
      console.warn(`[images] Couldn't make copies of ${key} (${err.message}). The original will be used.`);
      skipped++;
    }
  }

  // Remove copies of images that were deleted or replaced.
  const wanted = new Set(Object.values(images).flatMap((i) => Object.values(i.variants ?? {}).flat().map((v) => v.src)));
  for (const f of await walk(OUT)) {
    const src = "/generated-images/" + path.relative(OUT, f).split(path.sep).join("/");
    if (f !== MANIFEST && !wanted.has(src)) await rm(f);
  }

  await mkdir(OUT, { recursive: true });
  await writeFile(MANIFEST, JSON.stringify({ version: VERSION, images }, null, 1));
  console.log(`[images] ${made} made, ${kept} unchanged, ${skipped} used as uploaded (${((Date.now() - started) / 1000).toFixed(1)} s)`);
}

async function allExist(entry) {
  const files = Object.values(entry.variants ?? {}).flat();
  for (const v of files) if (!(await stat(path.join(ROOT, "public", v.src)).catch(() => null))) return false;
  return true;
}

/** True if any pixel is see-through (many PNG photos have an alpha channel they don't use). */
async function hasTransparency(sharp, file) {
  const { channels } = await sharp(file).stats();
  return channels.length === 4 && channels[3].min < 255;
}

await main();
