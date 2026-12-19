export function buildWatchPath(id: string, title?: string): string {
  const slug = (title || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)
    .replace(/-$/g, "");
  return slug ? `/watch/${slug}-${id}` : `/watch/${id}`;
}
