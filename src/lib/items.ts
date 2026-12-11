export const itemKinds = {
  service: "services", product: "products", project: "projects", person: "people",
  listing: "listings", trip: "trips", class: "classes", work: "works",
} as const;

export function itemHref(item: { id: string; data: { kind: keyof typeof itemKinds } }) {
  return `/${itemKinds[item.data.kind]}/${item.id.split("/").at(-1)}/`;
}
