import { apiRequest } from "@/lib/api";

export function harvest() {
  return apiRequest("/farm/harvest", { method: "POST", body: JSON.stringify({}) });
}

export function upgrade() {
  return apiRequest("/farm/upgrade", { method: "POST", body: JSON.stringify({}) });
}

export function exchange(amount) {
  return apiRequest("/shop/exchange", {
    method: "POST",
    body: JSON.stringify({ amount }),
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

export function claimAdReward() {
  return apiRequest("/tasks/watch-ad", {
    method: "POST",
    body: JSON.stringify({}),
  });
}
