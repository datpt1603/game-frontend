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
  const rawLevel = user.farm_level ?? user.level ?? user.current_level;
  const parsedLevel = rawLevel == null ? Number.NaN : Number(rawLevel);
  const level = Number.isFinite(parsedLevel) ? parsedLevel : null;
  const readyAt = user.harvest_ready_at;
  const { canHarvest, formattedCountdown, progressPercent } = useCountdown(
    readyAt,
    levelConfig.shift_minutes,
  );
  const shiftMinutes = Number(levelConfig.shift_minutes);
  const yieldPerShift = Number(levelConfig.yield_per_shift);
  const productionPerHour =
    Number.isFinite(yieldPerShift) && Number.isFinite(shiftMinutes) && shiftMinutes > 0
      ? (yieldPerShift * 60) / shiftMinutes
      : null;
  const rawUpgradeCost = levelConfig.upgrade_sub_cost ?? game.upgrade_sub_cost;
  const parsedUpgradeCost = rawUpgradeCost == null ? Number.NaN : Number(rawUpgradeCost);
  const upgradeCost = Number.isFinite(parsedUpgradeCost) ? parsedUpgradeCost : null;
  const rawSubBalance = user.sub_balance ?? user.sub_currency_balance;
  const parsedSubBalance = rawSubBalance == null ? Number.NaN : Number(rawSubBalance);
  const subBalance = Number.isFinite(parsedSubBalance) ? parsedSubBalance : null;
  const rawMainBalance = user.main_balance ?? user.main_currency_balance;
  const parsedMainBalance = rawMainBalance == null ? Number.NaN : Number(rawMainBalance);
  const mainBalance = Number.isFinite(parsedMainBalance) ? parsedMainBalance : null;
  const maxLevelValue = levelConfig.max_level ?? game.max_level;
  const parsedMaxLevel = maxLevelValue == null ? Number.NaN : Number(maxLevelValue);
  const maxLevel = Number.isFinite(parsedMaxLevel) ? parsedMaxLevel : null;
  const parsedAdReduceMinutes =
    game.ad_reduce_minutes == null ? Number.NaN : Number(game.ad_reduce_minutes);
  const adReduceMinutes = Number.isFinite(parsedAdReduceMinutes)
    ? parsedAdReduceMinutes
    : null;
  const atMaxLevel =
    (maxLevel !== null && level !== null && level >= maxLevel) || upgradeCost === 0;
  const canUpgrade =
    upgradeCost !== null &&
    Number.isFinite(upgradeCost) &&
    subBalance !== null &&
    subBalance >= upgradeCost;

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
          {`CÔNG TRÌNH CẤP ${level === null ? "—" : formatNumber(level)} - ${game.building_name || "—"}`}
        </div>
        <div className="production-summary">
          <span>
            Sản lượng: {productionPerHour === null ? "—" : formatNumber(productionPerHour, 2)} / giờ
          </span>
          <strong>
            {mainBalance === null ? "—" : formatNumber(mainBalance)} {game.main_currency_name || ""}
          </strong>
        </div>
        <div
          aria-label="Tiến độ thu hoạch"
          aria-valuemax="100"
          aria-valuemin="0"
          aria-valuenow={progressPercent === null ? undefined : Math.round(progressPercent)}
          className="harvest-progress"
          role="progressbar"
        >
          <span style={{ width: progressPercent === null ? "0%" : `${progressPercent}%` }} />
          <b>{progressPercent === null ? "—%" : `${Math.round(progressPercent)}%`}</b>
        </div>
        <p className="harvest-countdown">
          {canHarvest
            ? "Đã sẵn sàng thu hoạch"
            : `Sắp đến ca thu hoạch (${formattedCountdown})`}
        </p>
      </section>

      <section className="upgrade-card">
        <div className="upgrade-copy">
          <h2>
            Nâng cấp công trình (Cấp {level === null ? "—" : formatNumber(level)} →{" "}
            {level === null ? "—" : formatNumber(level + 1)})
          </h2>
          <p>Nâng cấp để tăng sản lượng</p>
          <strong>🌿 {upgradeCost === null ? "—" : formatNumber(upgradeCost)} {game.sub_currency_name || ""}</strong>
          {upgradeCost !== null && subBalance !== null && !canUpgrade && !atMaxLevel && (
            <small>
              Còn thiếu {formatNumber(Math.max(0, upgradeCost - subBalance))} {game.sub_currency_name || ""}
            </small>
          )}
        </div>
        <button
          className="upgrade-button"
          disabled={Boolean(busy) || atMaxLevel || !canUpgrade}
          onClick={onUpgrade}
          type="button"
        >
          {busy === "upgrade"
            ? "ĐANG NÂNG..."
            : atMaxLevel
              ? "ĐẠT CẤP TỐI ĐA"
              : upgradeCost === null
                ? "CHƯA CÓ CẤU HÌNH"
                : !canUpgrade
                ? `THIẾU ${game.sub_currency_name || "TIỀN PHỤ"}`.toLocaleUpperCase("vi-VN")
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
          disabled={
            canHarvest ||
            Boolean(busy) ||
            adReduceMinutes === null ||
            !game.adsgram_speedup_block_id
          }
          onClick={onSpeedup}
          type="button"
        >
          <span aria-hidden="true">⏱️</span>
          <span>
            <strong>{busy === "ad" ? "ĐANG TẢI..." : "TĂNG TỐC"}</strong>
            <small>
              {adReduceMinutes === null
                ? "Chưa có cấu hình quảng cáo"
                : `📺 Xem QC · giảm ${formatNumber(adReduceMinutes)} phút`}
            </small>
          </span>
        </button>
      </div>
    </div>
  );
}
