import type { CollectionEntry } from "astro:content";

export const postsPerPage = 12;
type Post = CollectionEntry<"posts">;

export function topics(posts: Post[]) {
  const tags = new Map<string, { title: string; posts: Post[] }>();
  for (const post of posts) for (const title of post.data.tags) {
    const key = title.trim().toLowerCase();
    if (!key) continue;
    const group = tags.get(key) ?? { title: title.trim(), posts: [] };
    if (!group.posts.includes(post)) group.posts.push(post);
    tags.set(key, group);
  }
  const used = new Set<string>();
  return [...tags.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, group]) => {
    const base = key.normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "topic";
    let slug = base;
    for (let index = 2; used.has(slug); index++) slug = `${base}-${index}`;
    used.add(slug);
    return { ...group, slug };
  });
}

export function archivePage(base: string, page: number) {
  return page <= 1 ? base : `${base}/page/${page}`;
}
