// robots.txt (UR-020): lets every crawler in and names the sitemap's full address.
// Crawlers only read robots.txt at the root of a host (https://example.co.uk/robots.txt). On a
// GitHub Pages project site (https://name.github.io/repo/) this file is published at /repo/robots.txt
// and ignored; the sitemap still works when submitted in Google Search Console.
import type { APIRoute } from "astro";
import { absolute } from "../lib/search";

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${absolute("/sitemap.xml", site)}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
