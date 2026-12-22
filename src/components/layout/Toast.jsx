"use client";

export default function Toast({ toast }) {
  if (!toast) return null;
  const success = toast.type === "success";
  return (
    <div
      className={`toast-enter toast-safe-area fixed left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
        success ? "bg-emerald-700" : "bg-red-600"
      }`}
      role={success ? "status" : "alert"}
    >
      {toast.message}
    </div>
  );
}
