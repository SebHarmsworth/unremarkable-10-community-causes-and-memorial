import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { httpsAddress } from "./lib/actions";
import { youtubeId, mapEmbedUrl } from "./lib/embeds";

import { eventSchema, eventsSection, timetableSection, termDatesSection } from "./lib/event-schema";

// Field names and shapes match .pages.yml, so what editors fill in is what the site reads.
const link = z.object({ label: z.string().optional(), link: z.string().optional() }).optional();
// How a photo is shown (UR-078): as it is, tinted in the theme colour, or with a soft film grain.
const treatment = z.enum(["natural", "duotone", "grain"]).optional();
const colour = z.enum(["plum", "coral", "mustard", "teal"]).optional();

const kinds = ["service", "product", "project", "person", "listing", "trip", "class", "work"] as const;

const galleryImage = z.object({
  image: z.string().trim().min(1),
  alt: z.string().trim().min(1),
  caption: z.string().optional(),
  credit: z.string().optional(),
});

const section = z.discriminatedUnion("_block", [
  eventsSection, timetableSection, termDatesSection,
  z.object({ _block: z.literal("hero"), eyebrow: z.string().optional(), title: z.string(), text: z.string().optional(),
    primary: link, secondary: link, image: z.string().optional(), image_alt: z.string().optional(),
    style: z.enum(["plain", "ink"]).optional(), layout: z.enum(["split", "full-bleed", "text-only", "image-strip", "phone", "sessions"]).optional(),
    treatment, note: z.string().optional(), events_link: z.string().optional() }),
  z.object({ _block: z.literal("features"), title: z.string().optional(), intro: z.string().optional(),
    columns: z.enum(["2", "3", "4"]).optional(), layout: z.enum(["dots", "icons", "images", "numbered"]).optional(),
    items: z.array(z.object({ title: z.string(), text: z.string().optional(), colour, icon: z.string().optional(), image: z.string().optional(), image_alt: z.string().optional() })).default([]) }),
  z.object({ _block: z.literal("steps"), title: z.string().optional(), intro: z.string().optional(),
    items: z.array(z.object({ title: z.string(), text: z.string().optional() })).default([]) }),
  z.object({ _block: z.literal("text"), title: z.string().optional(), body: z.string().optional(),
    width: z.enum(["narrow", "normal"]).optional() }),
  z.object({ _block: z.literal("media"), title: z.string().optional(), body: z.string().optional(),
    image: z.string().optional(), image_alt: z.string().optional(), image_side: z.enum(["left", "right"]).optional(), layout: z.enum(["side-by-side", "image-above", "overlap"]).optional(), button: link, treatment }),
  z.object({ _block: z.literal("price_list"), title: z.string().trim().min(1), intro: z.string().optional(),
    columns: z.enum(["1", "2"]).optional(), group_links: z.boolean().optional(),
    last_checked: z.coerce.date().optional(), charges_note: z.string().optional(), allergen_note: z.boolean().optional(),
    groups: z.array(z.object({
      title: z.string().trim().min(1),
      lines: z.array(z.object({
        item: z.string().trim().optional(), name: z.string().trim().optional(),
        description: z.string().optional(), price: z.string().trim().optional(), duration: z.string().optional(),
        labels: z.array(z.enum(["vegetarian", "vegan", "gluten-free", "new"])).optional(),
      }).refine((line) => Boolean(line.item || (line.name && line.price)),
        "Choose a reusable item or enter both a name and total price.")).min(1),
    })).min(1) }),
  z.object({ _block: z.literal("pricing"), title: z.string().optional(), intro: z.string().optional(),
    plans: z.array(z.object({ name: z.string(), subtitle: z.string().optional(), price: z.string(), period: z.string().optional(), description: z.string().optional(),
      features: z.array(z.string()).default([]), button: link, highlight: z.boolean().optional() })).default([]) }),
  z.object({ _block: z.literal("team"), title: z.string().optional(), intro: z.string().optional(),
    people: z.array(z.object({ name: z.string(), role: z.string().optional(), bio: z.string().optional(),
      photo: z.string().optional() })).default([]) }),
  z.object({ _block: z.literal("testimonials"), title: z.string().optional(), layout: z.enum(["standard", "large", "three", "strip"]).optional(),
    items: z.array(z.object({ quote: z.string(), name: z.string(), role: z.string().optional(),
      rating: z.number().int().min(1).max(5).optional(), source: z.string().optional() })).default([]) }),
  z.object({ _block: z.literal("faq"), title: z.string().optional(),
    items: z.array(z.object({ question: z.string(), answer: z.string() })).default([]) }),
  z.object({ _block: z.literal("cta"), title: z.string(), text: z.string().optional(), button: link, secondary: link,
    style: z.enum(["band", "full", "image", "inline"]).optional(), image: z.string().optional(), image_alt: z.string().optional(),
    note: z.string().optional() }),
  z.object({ _block: z.literal("hours"), title: z.string().optional(), text: z.string().optional(), layout: z.enum(["strip", "table"]).optional() }),
  z.object({ _block: z.literal("stats"), title: z.string().optional(),
    items: z.array(z.object({ value: z.string(), label: z.string() })).default([]) }),
  z.object({ _block: z.literal("logos"), title: z.string().optional(),
    items: z.array(z.object({ name: z.string(), image: z.string().optional(), link: z.string().optional() })).default([]) }),
  z.object({ _block: z.literal("contact"), title: z.string().optional(), text: z.string().optional(),
    show_details: z.boolean().optional() }),
  z.object({ _block: z.literal("newsletter"), title: z.string(), text: z.string().optional(), button_label: z.string().optional() }),
  z.object({ _block: z.literal("posts"), title: z.string().optional(), count: z.number().optional() }),
  z.object({ _block: z.literal("map"), title: z.string().optional(), text: z.string().optional(), place: z.string().min(1),
    embed_url: z.string().optional().refine((v) => !v || !!mapEmbedUrl(v),
      "Map embed: paste the Google Maps embed address or code (Share, then Embed a map), or leave it empty."),
    link: z.string().optional() }),
  z.object({ _block: z.literal("video"), title: z.string().optional(),
    video: z.string().refine((v) => !!youtubeId(v), "Video: use a YouTube address, such as https://www.youtube.com/watch?v=…, or the video ID."),
    caption: z.string().optional() }),
  z.object({ _block: z.literal("areas"), title: z.string().optional(), intro: z.string().optional() }),
  z.object({ _block: z.literal("downloads"), title: z.string(), intro: z.string().optional(),
    entries: z.array(z.object({ title: z.string(), description: z.string().optional(), file: z.string().min(1) })).default([]) }),
  z.object({ _block: z.literal("book_or_buy"), title: z.string(), intro: z.string().optional(),
    provider: z.string().trim().min(1), label: z.string().trim().min(1),
    link: z.string().refine((value) => !!httpsAddress(value), "Use an HTTPS provider link."),
    embed: z.string().optional().refine((value) => !value || !!httpsAddress(value), "Use an HTTPS iframe address."),
    privacy: z.string().optional().refine((value) => !value || !!httpsAddress(value), "Use an HTTPS privacy link.") }),
  z.object({ _block: z.literal("items"), title: z.string(), intro: z.string().optional(), kind: z.enum(kinds),
    tag: z.string().optional(), selected: z.array(z.string()).optional(),
    layout: z.enum(["cards", "list", "products", "tiles"]).optional(), more: link }),
  z.object({ _block: z.literal("credentials"), title: z.string().optional(),
    entries: z.array(z.object({ name: z.string(), detail: z.string().optional(), register: z.string().optional(),
      image: z.string().optional(), image_alt: z.string().optional() })).default([]) }),
  z.object({ _block: z.literal("regulated_information"), title: z.string(), information: z.string().optional() }),
  z.object({ _block: z.literal("gallery"), title: z.string(), intro: z.string().optional(),
    layout: z.enum(["grid", "masonry", "row"]).optional(), images: z.array(galleryImage).default([]) }),
  z.object({ _block: z.literal("before_after"), title: z.string(), intro: z.string().optional(),
    before: galleryImage, after: galleryImage }),
  z.object({ _block: z.literal("html"), html: z.string().min(1), heading: z.string().optional(),
    width: z.enum(["narrow", "normal"]).optional() }),
]);

const pages = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    noindex: z.boolean().optional(),
    sections: z.array(section).default([]),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    date: z.coerce.date(),
    image: z.string().optional(),
    image_alt: z.string().optional(),
    author: z.string().optional(),
    draft: z.boolean().optional(),
    tags: z.array(z.string()).default([]),
  }),
});

const items = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/items" }),
  schema: z.object({
    title: z.string(), kind: z.enum(kinds), summary: z.string().optional(),
    image: z.string().optional(), image_alt: z.string().optional(),
    price: z.string().optional(), duration: z.string().optional(),
    tags: z.array(z.string()).default([]), order: z.number().default(0),
    client: z.string().optional(), year: z.string().optional(), gallery: z.array(galleryImage).optional(),
    credits: z.string().optional(), role: z.string().optional(), qualifications: z.string().optional(),
    location: z.string().optional(), status: z.string().optional(),
    noindex: z.boolean().optional(),
    link: z.string().optional(), link_label: z.string().optional(),
  }),
});
const events = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/events" }),
  schema: eventSchema,
});
export const collections = { pages, posts, items, events };
export type Section = z.infer<typeof section>;
