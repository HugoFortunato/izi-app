const HANDLE_RE = /^[A-Za-z0-9._]{1,30}$/;

export function normalizeInstagramHandle(value: string): string {
  let handle = value.trim();

  handle = handle.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "");
  handle = handle.split(/[/?#]/)[0] ?? "";
  handle = handle.replace(/^@/, "").trim();

  return handle;
}

export function isValidInstagramHandle(handle: string): boolean {
  return HANDLE_RE.test(handle);
}

export function instagramProfileUrl(handle: string): string {
  return `https://instagram.com/${handle}`;
}
