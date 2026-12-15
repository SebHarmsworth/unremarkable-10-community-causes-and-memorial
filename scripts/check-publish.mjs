import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

async function files(root) {
  const paths = await readdir(root, { recursive: true, withFileTypes: true });
  return paths.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)).sort();
}

const sampleContact = /\b(?:01632\s?960\s?\d{3}|020\s?7946\s?0\d{3}|0113\s?496\s?0\d{3}|07700\s?900\s?\d{3}|(?<![\w.+-])(?:[\w.+-]+@)?(?:[\w-]+\.)*example\.com(?!-|\.[a-z]))\b/gi;
const placeholder = /\[\s*(?:fill\s+in\s*:|delete\b|keep\s+one\b)/gi;

export async function unfinishedContent(root = ".") {
  const results = [];
  const paths = (await Promise.all(["src/content", "src/data"].map((folder) => files(join(root, folder))))).flat();
  for (const path of paths.filter((name) => /\.(?:md|json|ya?ml)$/i.test(name))) {
    const source = await readFile(path, "utf8");
    const filename = relative(root, path).split(/[/\\]/).join("/");
    const opening = /^---\r?\n/.exec(source);
    const frontmatter = opening && source.slice(opening[0].length).split(/^---$/m, 1)[0];
    if (filename.startsWith("src/content/posts/") && /^draft[ \t]*:[ \t]+(?:true|True|TRUE)(?:[ \t]+#.*)?[ \t]*\r?$/m.test(frontmatter ?? "")) continue;

    const starts = [...source.matchAll(placeholder)].map((match) => match.index);
    if (filename.endsWith(".json")) {
      // JSON can encode brackets or whitespace without those characters in the file.
      for (const match of source.matchAll(/"(?:[^"\\]|\\.)*"/g)) {
        try {
          if ([...JSON.parse(match[0]).matchAll(placeholder)].length) starts.push(match.index);
        } catch { /* Astro reports invalid JSON separately. */ }
      }
    }
    // Starter samples (UR-080/081): Ofcom drama phone numbers and example.com addresses are never real.
    for (const match of source.matchAll(sampleContact)) starts.push(match.index);
    const lines = new Set(starts.map((index) => source.slice(0, index).split("\n").length));
    for (const line of [...lines].sort((a, b) => a - b)) {
      results.push(`${filename}:${line}: Replace or remove the unfinished template text.`);
    }
  }
  return results;
}

const attributes = (tag) => Object.fromEntries(
  // A bare attribute such as `alt` (how Astro writes alt="") counts as an empty value.
  [...tag.slice(1).matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)]
    .map(([, key, double, single, bare]) => [key.toLowerCase(), double ?? single ?? bare ?? ""]),
);
const decode = (value) => value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi, (entity) => {
  const named = { "&amp;": "&", "&quot;": '"', "&apos;": "'", "&lt;": "<", "&gt;": ">" };
  if (named[entity]) return named[entity];
  const number = entity[2]?.toLowerCase() === "x" ? parseInt(entity.slice(3), 16) : parseInt(entity.slice(2), 10);
  return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : entity;
});

// Live demos of the template repositories (UR-079): a placeholder may carry a worked example,
// "[fill in: confirmed opening hours | example: Tuesday to Sunday, 9am to 4pm]". The demo shows
// the example; a placeholder with no example shows its instruction quietly; "[delete …]" and
// "[keep one …]" editing notes are left out. Customer copies never run this: they still stop on
// any placeholder (unfinishedContent above), example or not.
const demoPlaceholder = /\[\s*(fill\s+in\s*:|delete\b|keep\s+one\b)([^\]]*)\]/gi;
const RAW = /^<(title|script|style|textarea)\b/i;

function demoReplacement(kind, rest, inText) {
  const [instruction, example] = rest.split(/\|\s*example\s*:/i);
  if (example !== undefined) return example.trim();
  if (!/^fill/i.test(kind)) return "";
  const note = instruction.replace(/^\s*:?\s*/, "").trim();
  return inText ? `<span class="template-note">${note}</span>` : note;
}

// A placeholder in body text that holds links or emphasis ("[fill in: read <a href=…>this guide</a>]").
const demoPlaceholderWithTags = /\[\s*(fill\s+in\s*:|delete\b|keep\s+one\b)((?:[^\]<]|<[^>]*>)*<[^>]*>(?:[^\]<]|<[^>]*>)*)\]/gi;

export function demoText(html) {
  let raw = null;
  html = html.replace(demoPlaceholderWithTags, (_, kind, rest) => demoReplacement(kind, rest, true));
  const out = html.split(/(<[^>]*>)/).map((part, index) => {
    if (index % 2) {
      const open = RAW.exec(part);
      if (open) raw = open[1].toLowerCase();
      else if (raw && part.toLowerCase().startsWith(`</${raw}`)) raw = null;
      return part.replace(demoPlaceholder, (_, kind, rest) => demoReplacement(kind, rest, false).replace(/"/g, "&quot;"));
    }
    return part.replace(demoPlaceholder, (_, kind, rest) => demoReplacement(kind, rest, !raw));
  }).join("");
  return out.replace(/<(p|li)>\s*<\/\1>/g, "");
}

export async function publishWarnings(root, base, site) {
  const paths = await files(root);
  const available = new Set(paths.map((path) => relative(root, path).split(/[/\\]/).join("/")));
  const prefix = "/" + base.split("/").filter(Boolean).join("/");
  const origin = new URL(site || "https://site.invalid").origin;
  const warnings = new Set();
  for (const path of paths.filter((path) => path.endsWith(".html"))) {
    const file = relative(root, path).split(/[/\\]/).join("/");
    const route = "/" + file.replace(/(^|\/)index\.html$/, "$1");
    const page = new URL((prefix === "/" ? "" : prefix) + route, origin);
    const html = (await readFile(path, "utf8")).replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
    const tags = [...html.matchAll(/<(meta|img|a)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)];
    const meta = tags.filter(([, name]) => name.toLowerCase() === "meta").map(([tag]) => attributes(tag));
    const description = decode(meta.find(({ name }) => name === "description")?.content ?? "").trim();
    if (referencePage(file) && !meta.some(({ name, content }) => name === "robots" && /\bnoindex\b/i.test(content))) {
      if (!description) warnings.add(`${route}: No search description. Add one if you want to suggest a search snippet.`);
      if ([...description].length > 160) warnings.add(`${route}: Search description is longer than 160 characters.`);
    }
    for (const [tag, name] of tags) {
      const fields = attributes(tag);
      if (name.toLowerCase() === "img" && (fields.alt === undefined || (fields.alt !== "" && !decode(fields.alt).trim())) && fields.role !== "presentation" && fields.role !== "none" && fields["aria-hidden"] !== "true") {
        warnings.add(`${route}: Image ${fields.src ?? "(no source)"} has no description.`);
      }
      if (name.toLowerCase() !== "a" || !fields.href || fields.href.startsWith("#")) continue;
      let target;
      let pathname;
      try {
        target = new URL(decode(fields.href), page);
        pathname = decodeURIComponent(target.pathname);
      } catch { continue; }
      if (target.origin !== origin || (prefix !== "/" && pathname !== prefix && !pathname.startsWith(prefix + "/"))) continue;
      const output = (prefix === "/" ? pathname : pathname.slice(prefix.length)).replace(/^\//, "");
      if (!available.has(output) && !available.has(output.replace(/\/$/, "") + "/index.html") && (output || !available.has("index.html"))) {
        warnings.add(`${route}: Internal link ${fields.href} does not lead to a built page or file.`);
      }
    }
  }
  return [...warnings];
}

function referencePage(file) {
  // Generated indexes intentionally have no entry description. Keep the
  // roadmap's no-duplicate-fallback convention for all other routes.
  return !/^blog\/(?:index\.html|(?:page|tag)\/)/.test(file);
}

export default function checkPublish() {
  let config;
  return {
    name: "site-publish-check",
    hooks: {
      "astro:config:done": ({ config: resolved }) => { config = resolved; },
      "astro:build:start": async () => {
        const sample = process.env.UNREMARKABLE_SAMPLE_BUILD === "1" && !process.env.CI && !process.env.SITE_URL;
        // The public template repositories publish their made-up sample as a live demo. The
        // deploy workflow sets this only when the repository is itself a template, so a
        // customer's copy still stops on unfinished template text.
        const demo = process.env.UNREMARKABLE_TEMPLATE_DEMO === "1";
        if (sample || demo) return;
        const issues = await unfinishedContent();
        if (issues.length) throw new Error(`Your site still has unfinished template text.\n${issues.join("\n")}`);
      },
      "astro:build:done": async ({ dir, logger }) => {
        if (process.env.UNREMARKABLE_TEMPLATE_DEMO === "1") {
          for (const path of (await files(fileURLToPath(dir))).filter((path) => /\.(?:html|xml)$/.test(path))) {
            const source = await readFile(path, "utf8");
            const shown = demoText(source);
            if (shown !== source) await writeFile(path, shown);
          }
        }
        for (const warning of await publishWarnings(fileURLToPath(dir), config.base, config.site)) logger.warn(warning);
      },
    },
  };
}
