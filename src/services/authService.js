import { apiRequest } from "@/lib/api";

export function getMe() {
  return apiRequest("/auth/me", { method: "POST", body: JSON.stringify({}) });
}

export function checkChannels() {
  return apiRequest("/auth/check-channels", {
    method: "POST",
    body: JSON.stringify({}),
  });
}
