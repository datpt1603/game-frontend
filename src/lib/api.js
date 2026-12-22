export function getGameSlug() {
  const configuredSlug = process.env.NEXT_PUBLIC_GAME_SLUG?.trim();
  if (configuredSlug) return configuredSlug;
  if (typeof window === "undefined") return "";
  return window.location.hostname.split(".")[0] || "";
}

export async function apiRequest(path, options = {}) {
  const tg = typeof window !== "undefined" ? window.Telegram?.WebApp : null;
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  headers.set("X-Game-Slug", getGameSlug());
  if (tg?.initData) headers.set("X-Telegram-Init-Data", tg.initData);
  if (tg?.platform) headers.set("X-TG-Platform", tg.platform);

  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(`/api/proxy${path.startsWith("/") ? path : `/${path}`}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error("Không thể kết nối. Vui lòng kiểm tra mạng.");
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!response.ok) {
    const message = data && typeof data === "object" ? data.message || data.error : null;
    throw new Error(message || `Yêu cầu thất bại (${response.status}).`);
  }
  return data;
}
