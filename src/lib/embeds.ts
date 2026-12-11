// Turns what editors type into Google Maps, YouTube and GoatCounter addresses.
// Used by src/content.config.ts (to stop the build on bad values) and by the components.

const ID = /^[A-Za-z0-9_-]{11}$/;

/** A YouTube video ID from a watch, share, embed or Shorts address, or a bare ID. Undefined if none. */
export function youtubeId(value: string | undefined | null): string | undefined {
  const v = (value ?? "").trim();
  if (ID.test(v)) return v;
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); } catch { return undefined; }
  const host = u.hostname.replace(/^(www\.|m\.)/, "");
  let id: string | null | undefined;
  if (host === "youtu.be") id = u.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/)?.[1];
  }
  return id && ID.test(id) ? id : undefined;
}

export const youtube = (id: string) => ({
  embed: `https://www.youtube-nocookie.com/embed/${id}`,
  watch: `https://www.youtube.com/watch?v=${id}`,
});

/** A Google Maps embed address, from the address itself or the whole <iframe> code Google gives you. */
export function mapEmbedUrl(value: string | undefined | null): string | undefined {
  const v = (value ?? "").trim();
  if (!v) return undefined;
  const src = v.match(/src\s*=\s*["']([^"']+)["']/i)?.[1] ?? v;
  let u: URL;
  try { u = new URL(src.replace(/&amp;/g, "&")); } catch { return undefined; }
  const google = u.protocol === "https:" && /^(www\.|maps\.)?google\.[a-z.]+$/.test(u.hostname);
  return google && u.pathname.startsWith("/maps") ? u.href : undefined;
}

/** Embed and link addresses for a map block. A pasted embed address wins over the place search. */
export function googleMap(place: string, embedUrl?: string, link?: string) {
  const q = encodeURIComponent(place.trim());
  return {
    embed: mapEmbedUrl(embedUrl) ?? `https://www.google.com/maps?q=${q}&output=embed`,
    open: link?.trim() || `https://www.google.com/maps/search/?api=1&query=${q}`,
  };
}

/** GoatCounter's count endpoint from a site code ("riverside") or a full address. Undefined if empty or invalid. */
export function goatcounterEndpoint(value: string | undefined | null): string | undefined {
  const v = (value ?? "").trim();
  if (!v) return undefined;
  if (/^[a-z0-9-]+$/i.test(v)) return `https://${v.toLowerCase()}.goatcounter.com/count`;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:") return undefined;
    if (u.pathname === "/" || u.pathname === "") u.pathname = "/count";
    return u.href;
  } catch { return undefined; }
}

export const PRIVACY = {
  google: "https://policies.google.com/privacy",
};
