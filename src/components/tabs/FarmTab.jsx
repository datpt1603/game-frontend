"use client";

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
    <div className="space-y-4">
      <section className="panel overflow-hidden">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-3xl" aria-hidden="true">
            {game.icon_building || "🏠"}
          </div>
          <div className="min-w-0">
            <p className="muted">Công trình cấp {formatNumber(level)}</p>
            <h2 className="truncate text-xl font-extrabold">{game.building_name || "Công trình"}</h2>
          </div>
        </div>
        <div className="rounded-2xl bg-emerald-50 px-4 py-5 text-center">
          <p className="text-sm font-medium text-emerald-800">Sản lượng mỗi ca</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-900">
            {formatNumber(production)} {game.main_currency_name || ""}
          </p>
          <div className="mt-4 text-sm text-slate-600">
            {canHarvest ? "Đã sẵn sàng thu hoạch" : `Ca tiếp theo sau ${formattedCountdown}`}
          </div>
        </div>
        <button
          className="button-primary mt-4 w-full"
          disabled={!canHarvest || Boolean(busy)}
          onClick={onHarvest}
          type="button"
        >
          {busy === "harvest" ? "Đang thu hoạch..." : "🌾 Thu hoạch ngay"}
        </button>
        {!canHarvest && (
          <button
            className="button-secondary mt-2 w-full"
            disabled={Boolean(busy)}
            onClick={onSpeedup}
            type="button"
          >
            {busy === "ad" ? "Đang tải quảng cáo..." : `📺 Xem QC giảm ${speedupMinutes} phút chờ`}
          </button>
        )}
      </section>

      <section className="panel">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Phát triển</p>
            <h3 className="mt-1 text-lg font-extrabold">Nâng cấp công trình</h3>
            <p className="muted mt-1">Tăng sản lượng cho những ca tiếp theo.</p>
          </div>
          <span className="text-3xl" aria-hidden="true">⬆️</span>
        </div>
        <div className="my-4 flex items-center justify-between rounded-xl bg-amber-50 p-3 text-sm">
          <span>Chi phí nâng cấp</span>
          <strong>💎 {formatNumber(upgradeCost)} {game.sub_currency_name || ""}</strong>
        </div>
        <button
          className="button-secondary w-full"
          disabled={Boolean(busy) || atMaxLevel || subBalance < upgradeCost}
          onClick={onUpgrade}
          type="button"
        >
          {busy === "upgrade"
            ? "Đang nâng cấp..."
            : atMaxLevel
              ? "Đã đạt cấp tối đa"
              : subBalance < upgradeCost
                ? "Không đủ tiền phụ"
                : "Nâng cấp"}
        </button>
      </section>
    </div>
  );
}
