// Local search (UR-014, UR-020): the business details in site settings, checked, and turned into
// LocalBusiness structured data (JSON-LD) for the home page.
// Google's rules: https://developers.google.com/search/docs/appearance/structured-data/local-business
import { z } from "astro/zod";
import site from "../data/site.json";
import { asset } from "./url";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
const time = z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "use 24-hour time, such as 08:30 or 17:00");
const coordinate = z.string().trim().regex(/^-?\d{1,3}\.\d{5,}$/, "use at least 5 decimal places, such as 52.47784")
  .optional().or(z.literal(""));
const text = z.string().trim().optional();

// Field names and shapes match `business` in .pages.yml and site.json. Everything is optional:
// with no address the site outputs no structured data at all.
const businessSchema = z.object({
  type: z.string().regex(/^[A-Za-z]+$/, "pick a business type from the list").default("LocalBusiness"),
  street_address: text,
  locality: text,
  region: text,
  postal_code: text,
  country: z.string().trim().regex(/^([A-Z]{2})?$/, "use a two-letter country code, such as GB").default("GB"),
  latitude: coordinate,
  longitude: coordinate,
  hours: z.array(z.object({ days: z.array(z.enum(DAYS)).min(1, "pick at least one day"), opens: time, closes: time }))
    .default([]),
  price_range: z.string().trim().max(99, "keep it under 100 characters, such as £ or £10 to £40").optional(),
}).default({});

const parsed = businessSchema.safeParse((site as { business?: unknown }).business);
if (!parsed.success) {
  const issue = parsed.error.issues[0];
  throw new Error(`Site settings, Business details (${issue.path.join(" → ")}): ${issue.message}.`);
}
export const business = parsed.data;

/** An absolute address on the live site for a page ("/about") or uploaded file ("/images/shop.jpg"). */
export function absolute(path: string, siteUrl: URL | undefined): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const withBase = base && (path === base || path.startsWith(base + "/")) ? path : asset(path);
  return new URL(withBase, siteUrl).href;
}

/** A UK number written as on the page ("01858 000000") in international form (+441858000000). */
export function internationalPhone(phone: string | undefined, country: string): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("00")) return "+" + digits.slice(2);
  if (country === "GB" && digits.startsWith("0")) return "+44" + digits.slice(1);
  return digits || undefined;
}

/** Drop empty strings, empty arrays and undefined, so the markup only says what's known. */
function compact<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) =>
    v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0))) as Partial<T>;
}

/**
 * LocalBusiness JSON-LD as a string that is safe inside <script>, or "" when there's no address
 * (Google requires name and address; we never invent an address).
 */
export function localBusinessJsonLd(siteUrl: URL | undefined): string {
  const b = business;
  const hasAddress = Boolean(b.street_address || b.locality || b.postal_code);
  if (!site.name || !hasAddress) return "";

  const home = absolute("/", siteUrl);
  const s = site as typeof site & { share_image?: string; contact?: { email?: string; phone?: string } };
  const address = compact({
    "@type": "PostalAddress",
    streetAddress: b.street_address,
    addressLocality: b.locality,
    addressRegion: b.region,
    postalCode: b.postal_code,
    addressCountry: b.country,
  });
  const geo = b.latitude && b.longitude
    ? { "@type": "GeoCoordinates", latitude: Number(b.latitude), longitude: Number(b.longitude) }
    : undefined;
  const hours = b.hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.days, opens: h.opens, closes: h.closes }));
  const sameAs = (site.social ?? []).map((x) => x.url).filter((u) => /^https:\/\/[^/]+\.[^/]+\/./.test(u));

  const data = compact({
    "@context": "https://schema.org",
    "@type": b.type,
    "@id": home + "#business",
    name: site.name,
    description: site.description,
    url: home,
    telephone: internationalPhone(s.contact?.phone, b.country),
    email: s.contact?.email,
    image: s.share_image ? absolute(s.share_image, siteUrl) : undefined,
    logo: site.logo ? absolute(site.logo, siteUrl) : undefined,
    priceRange: b.price_range,
    address,
    geo,
    openingHoursSpecification: hours,
    sameAs,
  });
  // "<" as <: still valid JSON, and "</script>" in a setting can't end the script element.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

