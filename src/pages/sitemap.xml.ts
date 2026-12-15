// sitemap.xml (UR-020): every public page and news post, as absolute addresses that include the
// base path, in the same form as each page's canonical link. Pages marked "Hide from search
// engines" (noindex), items and events marked the same way, the 404 page, an empty news page, draft posts and posts dated in the future (UR-072) are
// left out.
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { itemHref } from "../lib/items";
import { eventBuildTime, eventOccurrences } from "../lib/event-dates";
import { absolute } from "../lib/search";
import { isLivePost } from "../lib/post-dates";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const GET: APIRoute = async ({ site }) => {
  const pages = await getCollection("pages", (p) => p.id !== "404" && !p.data.noindex);
  const posts = await getCollection("posts", isLivePost);
  const items = await getCollection("items", (item) => Boolean(item.body?.trim()) && !item.data.noindex);
  const events = await getCollection("events", (event) => !event.data.noindex);
  const eventEntries = eventOccurrences(events);
  const paths = [
    ...eventEntries.map(({ href }) => href),
    ...(eventEntries.some(({ end }) => end < eventBuildTime) ? ["/events/archive/"] : []),
    ...items.map(itemHref),
    ...pages.map((p) => (p.id === "index" ? "/" : `/${p.id}/`)),
    // The news page only once there's a post to show (an empty news page isn't worth indexing).
    ...(posts.length ? ["/blog/"] : []),
    ...posts.map((p) => `/blog/${p.id}/`),
  ];
  const urls = [...new Set(paths)].sort().map((p) => `  <url><loc>${escape(absolute(p, site))}</loc></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
