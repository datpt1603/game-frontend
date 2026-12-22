"use client";

import Image from "next/image";
import { formatNumber } from "@/utils/format";

export default function GameHeader({ session }) {
  const { game, user } = session;
  const mainName = game.main_currency_name || "—";
  const subName = game.sub_currency_name || "—";
  const level = user.farm_level ?? user.level ?? user.current_level;
  const mainBalance = user.main_balance ?? user.main_currency_balance;
  const subBalance = user.sub_balance ?? user.sub_currency_balance;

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
          <span aria-hidden="true">⭐</span> Cấp {level == null ? "—" : formatNumber(level)}
        </div>
      </div>
      <div className="currency-hud">
        <div className="currency-pill">
          <span className="currency-icon" aria-hidden="true">🫘</span>
          <span className="currency-copy">
            <strong>{mainBalance == null ? "—" : formatNumber(mainBalance)}</strong>
            <small>{mainName}</small>
          </span>
          <span className="currency-add" aria-hidden="true">+</span>
        </div>
        <div className="currency-pill">
          <span className="currency-icon" aria-hidden="true">🌿</span>
          <span className="currency-copy">
            <strong>{subBalance == null ? "—" : formatNumber(subBalance)}</strong>
            <small>{subName}</small>
          </span>
          <span className="currency-add" aria-hidden="true">+</span>
        </div>
      </div>
    </header>
  );
}
