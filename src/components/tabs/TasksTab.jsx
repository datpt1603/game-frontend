"use client";

import { useState } from "react";
import { claimAdReward } from "@/services/farmService";
import { showAdsgramAd } from "@/lib/adsgram";
import { resolveGameIcons, UI_ICONS } from "@/lib/gameIcons";
import { formatNumber } from "@/utils/format";

export default function TasksTab({ session, notify, refreshSession }) {
  const { game, user } = session;
  const MainCurrencyIcon = resolveGameIcons(game).mainCurrency;
  const GiftIcon = UI_ICONS.tasks;
  const PlayIcon = UI_ICONS.ad;
  const [busy, setBusy] = useState(false);
  const views = Number(user.ad_views_today ?? user.ad_views_count ?? 0);
  const dailyLimit = Number(game.ad_daily_limit ?? user.ad_daily_limit ?? 0);
  const reward = Number(game.ad_reward ?? game.task_ad_reward ?? 0);
  const exhausted = dailyLimit > 0 && views >= dailyLimit;

  async function watchAd() {
    setBusy(true);
    try {
      await showAdsgramAd(game.adsgram_reward_block_id);
      await claimAdReward();
      const refreshed = await refreshSession();
      notify(
        refreshed ? "Đã nhận thưởng quảng cáo!" : "Đã ghi nhận quảng cáo nhưng chưa tải được số dư mới.",
        refreshed ? "success" : "error",
      );
    } catch (error) {
      notify(error.message || "Không thể nhận thưởng lúc này.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="panel text-center">
        <div className="mb-3 flex justify-center" aria-hidden="true">
          <GiftIcon size={42} strokeWidth={1.7} />
        </div>
        <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Nhiệm vụ hôm nay</p>
        <h2 className="mt-1 text-xl font-extrabold">Xem quảng cáo nhận thưởng</h2>
        <p className="muted mt-2">Xem trọn video để nhận phần thưởng vào tài khoản.</p>
        <div className="my-5 rounded-2xl bg-amber-50 px-4 py-5">
          <p className="text-sm text-amber-900">Phần thưởng mỗi lượt</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-900">
            <MainCurrencyIcon aria-hidden="true" className="mr-1 inline" size={20} />
            {formatNumber(reward)} {game.main_currency_name || ""}
          </p>
        </div>
        <p className="mb-4 text-sm font-semibold text-slate-600">
          Lượt xem hôm nay: {formatNumber(views)} / {dailyLimit > 0 ? formatNumber(dailyLimit) : "∞"}
        </p>
        <button
          className="button-primary w-full"
          disabled={busy || exhausted}
          onClick={watchAd}
          type="button"
        >
          {busy ? "Đang xử lý quảng cáo..." : exhausted ? "Đã hết lượt hôm nay" : (
            <>
              <PlayIcon aria-hidden="true" size={16} />
              Xem quảng cáo
            </>
          )}
        </button>
      </section>
    </div>
  );
}
