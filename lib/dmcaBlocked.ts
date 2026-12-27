export const DMCA_BLOCKED_IDS = new Set<string>([
  "HWA7a2YO8wc",
  "KYoVyvnCE9t",
  "xpTv5Agih1l",
  "NuxCEzL7ngM",
  "e3xfaDOwgND",
  "NGpJ4ZVnv6i",
  "5heNXCcOO9B",
  "QINWG3GFxax",
  "3TtTw0K9aML",
  "0UEPRxh3MbT",
  "LAwDGcPTJqt",
  "yj2wv4DkuQ7",
  "YYfNjenY9oS",
  "oP0ZtSTnWi2",
  "LgJtnkloKH8",
  "lJ6qjKqTVGM",
  "8lcXSg7RD0v",
  "VhhXfUuwqw1",
  "sceERb6sb8I",
  "79UWW8D2e1J",
  "dnlFNT7wDK3",
  "sA5dcIOdTUL",
  "aSmnN0Nvk4k",
  "KHNoEuqrfSZ",
  "cy2MiRf2US1",
  "vv2cOtuRcJI",
  "zTBM0xtt2Nb",
  "1fIn2vVFhUe",
  "NpVk1vQSV3q",
  "YDjEPN30Tvr",
]);

export const DMCA_BLOCKED_UPLOADERS = new Set<string>([
  "aja420",
]);

export function isDmcaBlockedId(id?: string | null): boolean {
  if (!id) return false;
  return DMCA_BLOCKED_IDS.has(String(id).trim());
}

export function isDmcaBlockedUploader(uploader?: string | null): boolean {
  if (!uploader) return false;
  return DMCA_BLOCKED_UPLOADERS.has(String(uploader).trim().toLowerCase());
}

export function filterDmcaVideos<T extends Record<string, any>>(videos?: T[] | null): T[] {
  if (!Array.isArray(videos)) return [];
  return videos.filter(
    (v) =>
      !isDmcaBlockedId(v?.id) &&
      !isDmcaBlockedUploader(v?.uploader || v?.author || v?.username)
  );
}
