"use client";

import { NAV_ITEMS } from "@/constants/banks";

export default function BottomNav({ activeTab, onChange }) {
  return (
    <nav
      aria-label="Điều hướng trò chơi"
      className="game-bottom-nav fixed bottom-0 left-1/2 z-20 grid w-full max-w-md -translate-x-1/2 grid-cols-5 px-2 pt-2"
    >
      {NAV_ITEMS.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            aria-current={active ? "page" : undefined}
            className={`nav-item flex min-w-0 flex-col items-center gap-1 ${
              active ? "nav-item-active" : ""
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
