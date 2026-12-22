import { apiRequest } from "@/lib/api";

export function getWithdrawals() {
  return apiRequest("/withdrawals", { method: "GET" });
}

export function createWithdrawal(payload) {
  return apiRequest("/withdrawals", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
