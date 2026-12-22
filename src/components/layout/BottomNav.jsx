"use client";

import { NAV_ITEMS } from "@/constants/banks";

export default function BottomNav({ activeTab, onChange }) {
  return (
    <nav
      aria-label="Điều hướng trò chơi"
      className="fixed bottom-0 left-1/2 z-20 grid w-full max-w-md -translate-x-1/2 grid-cols-5 border-t border-slate-100 bg-white/95 px-1 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur"
    >
      {NAV_ITEMS.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            aria-current={active ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center gap-1 py-1 text-[10px] font-semibold ${
              active ? "text-[var(--game-primary)]" : "text-slate-500"
            }`}
            key={item.id}
            onClick={() => onChange(item.id)}
            type="button"
          >
            <span className="text-lg leading-5" aria-hidden="true">{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
