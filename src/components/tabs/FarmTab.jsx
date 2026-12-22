"use client";

import Image from "next/image";
import { useState } from "react";
import { harvest, upgrade } from "@/services/farmService";
import { showAdsgramAd } from "@/lib/adsgram";
import { useCountdown } from "@/hooks/useCountdown";
import { formatNumber } from "@/utils/format";

const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

export default function FarmTab({ session, notify, refreshSession }) {
  const { game, user, level_config: levelConfig } = session;
  const [busy, setBusy] = useState("");
  const level = Number(user.level ?? user.current_level ?? 1);
  const readyAt = user.harvest_ready_at || levelConfig.harvest_ready_at;
  const { canHarvest, formattedCountdown } = useCountdown(readyAt);
  const upgradeCost = Number(levelConfig.upgrade_sub_cost ?? game.upgrade_sub_cost ?? 0);
  const subBalance = Number(user.sub_balance ?? user.sub_currency_balance ?? 0);
  const maxLevel = Number(levelConfig.max_level ?? game.max_level ?? Infinity);
  const production = levelConfig.production_per_shift ?? levelConfig.harvest_amount ?? user.production_per_shift ?? 0;
  const speedupMinutes = Number(game.adsgram_speedup_minutes ?? game.speedup_minutes ?? 5);
  const atMaxLevel = level >= maxLevel;

  async function runAction(action, operation, successMessage) {
    setBusy(action);
    try {
      await operation();
      const refreshed = await refreshSession();
      notify(
        refreshed ? successMessage : "Đã xử lý thành công nhưng chưa tải được dữ liệu mới.",
        refreshed ? "success" : "error",
      );
    } catch (error) {
      notify(error.message || "Thao tác chưa thành công.", "error");
    } finally {
      setBusy("");
    }
  }

  function onHarvest() {
    return runAction("harvest", harvest, "Thu hoạch thành công!");
  }

  function onUpgrade() {
    return runAction("upgrade", upgrade, "Nâng cấp thành công!");
  }

  async function onSpeedup() {
    setBusy("ad");
    try {
      await showAdsgramAd(game.adsgram_speedup_block_id);
      await wait(2000);
      const refreshed = await refreshSession();
      notify(
        refreshed ? "Đã cập nhật thời gian chờ." : "Đã xem quảng cáo nhưng chưa tải được trạng thái mới.",
        refreshed ? "success" : "error",
      );
    } catch (error) {
      notify(error.message || "Không thể phát quảng cáo.", "error");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="farm-tab">
      <section className="farm-hero">
        <Image
          alt="Vườn cà phê"
          className="farm-hero-image"
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          src="/images/coffee-farm-bg.png"
        />
        {canHarvest && (
          <div className="harvest-bubble">
            🌾 Sẵn sàng thu hoạch!
          </div>
        )}
      </section>

      <section className="production-card">
        <div className="production-ribbon">
          {`CÔNG TRÌNH CẤP ${formatNumber(level)} - ${game.building_name || "NÔNG TRẠI"}`}
        </div>
        <div className="production-summary">
          <span>Sản lượng: {formatNumber(production)} / giờ</span>
          <strong>{formatNumber(production)} {game.main_currency_name || ""}</strong>
        </div>
        <div
          aria-label="Tiến độ thu hoạch"
          aria-valuemax="100"
          aria-valuemin="0"
          aria-valuenow="75"
          className="harvest-progress"
          role="progressbar"
        >
          <span />
          <b>75%</b>
        </div>
        <p className="harvest-countdown">
          {canHarvest
            ? "Đã sẵn sàng thu hoạch"
            : `Sắp đến ca thu hoạch (${formattedCountdown})`}
        </p>
      </section>

      <section className="upgrade-card">
        <div className="upgrade-copy">
          <h2>Nâng cấp công trình (Cấp {formatNumber(level)} → {formatNumber(level + 1)})</h2>
          <p>+50 {game.main_currency_name || "sản lượng"} / giờ</p>
          <strong>💎 {formatNumber(upgradeCost)} {game.sub_currency_name || ""}</strong>
          {subBalance < upgradeCost && !atMaxLevel && (
            <small>Còn thiếu {formatNumber(upgradeCost - subBalance)} {game.sub_currency_name || ""}</small>
          )}
        </div>
        <button
          className="upgrade-button"
          disabled={Boolean(busy) || atMaxLevel || subBalance < upgradeCost}
          onClick={onUpgrade}
          type="button"
        >
          {busy === "upgrade"
            ? "ĐANG NÂNG..."
            : atMaxLevel
              ? "ĐẠT CẤP TỐI ĐA"
              : subBalance < upgradeCost
                ? "THIẾU PHÂN BÓN"
                : "NÂNG CẤP NGAY"}
        </button>
      </section>

      <div className="farm-actions">
        <button
          className="farm-action-button ad-action"
          disabled={!canHarvest || Boolean(busy)}
          onClick={onHarvest}
          type="button"
        >
          <span aria-hidden="true">🌾</span>
          <span>
            <strong>{busy === "harvest" ? "ĐANG THU..." : "THU HOẠCH"}</strong>
            <small>{canHarvest ? "Thu hoạch ngay" : "Chưa đến ca"}</small>
          </span>
        </button>
        <button
          className="farm-action-button speed-action"
          disabled={canHarvest || Boolean(busy)}
          onClick={onSpeedup}
          type="button"
        >
          <span aria-hidden="true">⏱️</span>
          <span>
            <strong>{busy === "ad" ? "ĐANG TẢI..." : "TĂNG TỐC"}</strong>
            <small>{`📺 Xem QC · giảm ${formatNumber(speedupMinutes)} phút`}</small>
          </span>
        </button>
      </div>
    </div>
  );
}
