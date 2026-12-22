"use client";

import Image from "next/image";
import { formatNumber } from "@/utils/format";

export default function GameHeader({ session }) {
  const { game, user } = session;
  const mainName = game.main_currency_name || "Tiền chính";
  const subName = game.sub_currency_name || "Tiền phụ";
  const level = user.level ?? user.current_level ?? 1;

  return (
    <header className="game-header">
      <div className="game-greeting">
        <Image
          alt=""
          className="farmer-avatar"
          height={96}
          src="/images/avatar-farmer.png"
          width={96}
        />
        <div className="min-w-0">
          <p className="greeting-label">Xin chào,</p>
          <h1 className="player-name">
            {user.first_name || user.name || "bạn"} 👋
          </h1>
        </div>
        <div className="level-badge">
          <span aria-hidden="true">⭐</span> Cấp {formatNumber(level)}
        </div>
      </div>
      <div className="currency-hud">
        <div className="currency-pill">
          <span className="currency-icon" aria-hidden="true">🫘</span>
          <span className="currency-copy">
            <strong>{formatNumber(user.main_balance ?? user.main_currency_balance)}</strong>
            <small>{mainName}</small>
          </span>
          <span className="currency-add" aria-hidden="true">+</span>
        </div>
        <div className="currency-pill">
          <span className="currency-icon" aria-hidden="true">🧪</span>
          <span className="currency-copy">
            <strong>{formatNumber(user.sub_balance ?? user.sub_currency_balance)}</strong>
            <small>{subName}</small>
          </span>
          <span className="currency-add" aria-hidden="true">+</span>
        </div>
      </div>
    </header>
  );
}
