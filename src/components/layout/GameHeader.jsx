"use client";

import { formatNumber } from "@/utils/format";

export default function GameHeader({ session }) {
  const { game, user } = session;
  const mainName = game.main_currency_name || "Tiền chính";
  const subName = game.sub_currency_name || "Tiền phụ";
  const level = user.level ?? user.current_level ?? 1;

  return (
    <header className="px-4 pb-4 pt-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            {game.name || "Trò chơi"}
          </p>
          <h1 className="truncate text-lg font-extrabold">
            Xin chào, {user.first_name || user.name || "bạn"} 👋
          </h1>
        </div>
        <div className="shrink-0 rounded-full bg-white px-3 py-2 text-sm font-bold shadow-sm">
          Cấp {formatNumber(level)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-3 shadow-sm">
          <p className="truncate text-xs text-slate-500">{mainName}</p>
          <p className="mt-1 truncate text-base font-extrabold">
            🪙 {formatNumber(user.main_balance ?? user.main_currency_balance)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-3 shadow-sm">
          <p className="truncate text-xs text-slate-500">{subName}</p>
          <p className="mt-1 truncate text-base font-extrabold">
            💎 {formatNumber(user.sub_balance ?? user.sub_currency_balance)}
          </p>
        </div>
      </div>
    </header>
  );
}
