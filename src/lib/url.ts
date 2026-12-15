// Links and media paths that work both at a domain root and under a GitHub Pages project path.

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

/** An internal page link ("/about", "/blog/") or an external one ("https://…", "mailto:…", "#top"). */
export function url(path: string | undefined | null): string {
  if (!path) return base + "/";
  if (/^([a-z]+:|#|\?|\/\/)/i.test(path)) return path;

  const rootRelative = path.startsWith("/") ? path : `/${path}`;
  const suffixStart = rootRelative.search(/[?#]/);
  const pathname =
    suffixStart === -1 ? rootRelative : rootRelative.slice(0, suffixStart);
  const suffix = suffixStart === -1 ? "" : rootRelative.slice(suffixStart);
  const filename = pathname.slice(pathname.lastIndexOf("/") + 1);
  const isFile = filename.startsWith(".") || /\.[^/.]+$/.test(filename);
  const pagePath =
    pathname === "/" || pathname.endsWith("/") || isFile
      ? pathname
      : `${pathname}/`;

  return base + pagePath + suffix;
}

/** True for a link that leaves the site ("https://…", "//…"); not for mailto:, tel: or #anchors. */
export function isExternal(path: string | undefined | null): boolean {
  return !!path && /^(https?:)?\/\//i.test(path);
}

/** A media path written by Pages CMS ("/images/shop.jpg"). */
export const asset = url;

/** Rich text saved as HTML by Pages CMS: point root-relative src and href at the base path,
 *  and give root-relative page links a trailing slash, as url() does. */
export function html(content: string | undefined | null): string {
  if (!content) return "";
  return content.replace(/(src|href)="(\/(?!\/)[^"]*)"/g, (_, attr: string, path: string) =>
    `${attr}="${attr === "href" ? url(path) : base + path}"`);
}

/** True when `path` is the page being built (for aria-current). */
export function isCurrent(path: string, current: string): boolean {
  const clean = (s: string) => s.replace(base, "").replace(/\/$/, "") || "/";
  const a = clean(url(path)), b = clean(current);
  return a === "/" ? b === "/" : b === a || b.startsWith(a + "/");
}

/** A phone number as written on the page, for a tel: link: "+44 (0)1858 000000" → "tel:+441858000000". */
export function telHref(phone: string): string {
  return "tel:" + phone.replace(/\(0\)/g, "").replace(/[^\d+]/g, "");
}
