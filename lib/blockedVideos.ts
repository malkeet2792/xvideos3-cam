export const BLOCKED_VIDEO_IDS = new Set<string>([
  'AxviUHsVRA4',
]);

export function isBlockedVideoId(id?: string | null): boolean {
  if (!id) return false;
  const clean = String(id).trim().replace(/^tg-/i, '');
  return BLOCKED_VIDEO_IDS.has(String(id).trim()) || BLOCKED_VIDEO_IDS.has(clean);
}
