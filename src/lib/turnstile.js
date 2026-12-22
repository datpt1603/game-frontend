export function getTurnstileSiteKey() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

  return /^(your_|placeholder|replace[-_ ]?me)/i.test(siteKey) ? "" : siteKey;
}
