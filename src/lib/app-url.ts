export function getAppUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === "production"
      ? "https://www.iziapp.co"
      : "http://localhost:3000");

  return url.replace(/\/$/, "");
}
