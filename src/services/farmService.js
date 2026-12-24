import { apiRequest } from "@/lib/api";

export function harvest() {
  return apiRequest("/farm/harvest", { method: "POST", body: JSON.stringify({}) });
}

export function upgrade() {
  return apiRequest("/farm/upgrade", { method: "POST", body: JSON.stringify({}) });
}

export function exchange(subAmount) {
  return apiRequest("/shop/exchange", {
    method: "POST",
    body: JSON.stringify({ sub_amount: subAmount }),
  });
}

export function redeemGiftcode(code) {
  return apiRequest("/shop/giftcode", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export function getReferrals() {
  return apiRequest("/referrals", { method: "GET" });
}

export function getReferralLeaderboard(period = "week") {
  const params = new URLSearchParams({ period });
  return apiRequest(`/referrals/leaderboard?${params.toString()}`, { method: "GET" });
}
