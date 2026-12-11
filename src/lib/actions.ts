type Action = { label?: string; link?: string };

export function configuredAction(action: Action | undefined) {
  const label = action?.label?.trim();
  const link = action?.link?.trim();
  return label && link ? { label, link } : undefined;
}

export function httpsAddress(value: string | undefined): string | undefined {
  if (!value) return;
  try {
    const address = new URL(value);
    if (address.protocol === "https:" && !address.username && !address.password) return address.href;
  } catch {
    return;
  }
}
