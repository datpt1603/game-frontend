"use client";

import { useEffect, useState } from "react";
import { showAdsgramAd } from "@/lib/adsgram";
import { resolveGameIcons, UI_ICONS } from "@/lib/gameIcons";
import { claimChannelTask, getChannelTasks } from "@/services/channelTaskService";
import { formatCountdown, formatNumber } from "@/utils/format";

const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function AdRewardButton({ initialCooldownSeconds, busy, exhausted, onClick }) {
  const [cooldownSeconds, setCooldownSeconds] = useState(initialCooldownSeconds);
  const isCoolingDown = cooldownSeconds > 0;

  useEffect(() => {
    if (!isCoolingDown) return undefined;

    const timer = window.setInterval(() => {
      setCooldownSeconds((remaining) => Math.max(0, remaining - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isCoolingDown]);

  return (
    <button
      className="button-primary w-full"
      disabled={Boolean(busy) || exhausted || isCoolingDown}
      onClick={onClick}
      type="button"
    >
      {busy === "confirming"
        ? "Đang xác nhận phần thưởng..."
        : busy === "watching"
          ? "Đang mở quảng cáo..."
          : exhausted
            ? "Đã hết lượt hôm nay"
            : isCoolingDown
              ? `Vui lòng chờ ${formatCountdown(cooldownSeconds * 1000)}`
              : (
            <>
              <UI_ICONS.ad aria-hidden="true" size={16} />
              Xem quảng cáo
            </>
          )}
    </button>
  );
}

function openChannel(url) {
  if (!url) return;
  if (url.includes("t.me/") && window.Telegram?.WebApp?.openTelegramLink) {
    window.Telegram.WebApp.openTelegramLink(url);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export default function TasksTab({ session, notify, refreshSession }) {
  const { game, user } = session;
  const MainCurrencyIcon = resolveGameIcons(game).mainCurrency;
  const GiftIcon = UI_ICONS.tasks;
  const [busy, setBusy] = useState("");
  const [channelTasks, setChannelTasks] = useState([]);
  const [channelTasksLoading, setChannelTasksLoading] = useState(true);
  const [channelTasksError, setChannelTasksError] = useState("");
  const [channelTasksRefresh, setChannelTasksRefresh] = useState(0);
  const [claimingChannel, setClaimingChannel] = useState("");
  const views = Number(user.ad_views_today ?? user.ad_views_count ?? 0);
  const dailyLimit = Number(game.ad_daily_limit ?? user.ad_daily_limit ?? 0);
  const rawReward = game.ad_reward_amount;
  const parsedReward = rawReward == null ? Number.NaN : Number(rawReward);
  const reward = Number.isFinite(parsedReward) ? parsedReward : null;
  const exhausted = dailyLimit > 0 && views >= dailyLimit;
  const cooldownSeconds = Math.max(0, Number(user.ad_cooldown_remaining_seconds) || 0);

  useEffect(() => {
    let active = true;
    getChannelTasks()
      .then((response) => {
        if (!active) return;
        setChannelTasks(response?.tasks || []);
        setChannelTasksError("");
      })
      .catch((error) => {
        if (!active) return;
        setChannelTasksError(error.message || "Không thể tải nhiệm vụ tham gia kênh.");
      })
      .finally(() => {
        if (active) setChannelTasksLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channelTasksRefresh]);

  async function watchAd() {
    setBusy("watching");
    try {
      await showAdsgramAd(game.adsgram_reward_block_id);
      setBusy("confirming");
      await wait(1800);
      const refreshed = await refreshSession();
      if (!refreshed) {
        notify("Chưa tải được dữ liệu mới. Vui lòng thử lại sau vài giây.", "error");
        return;
      }

      const nextBalance = Number(refreshed.user?.main_balance ?? refreshed.user?.main_currency_balance);
      const nextViews = Number(refreshed.user?.ad_views_today ?? refreshed.user?.ad_views_count);
      if ((Number.isFinite(nextBalance) && nextBalance > Number(user.main_balance ?? user.main_currency_balance ?? 0))
        || (Number.isFinite(nextViews) && nextViews > views)) {
        notify("Đã xác nhận phần thưởng quảng cáo!", "success");
      } else {
        notify("Phần thưởng chưa cập nhật. Vui lòng tải lại sau vài giây.", "error");
      }
    } catch (error) {
      const knownMessages = [
        "Quảng cáo chưa được cấu hình.",
        "Quảng cáo chưa sẵn sàng. Vui lòng thử lại.",
        "Bạn chưa xem hết quảng cáo.",
      ];
      notify(
        knownMessages.includes(error.message)
          ? error.message
          : "Không thể phát quảng cáo lúc này. Vui lòng thử lại sau.",
        "error",
      );
    } finally {
      setBusy("");
    }
  }

  async function claimChannelReward(task) {
    setClaimingChannel(task.task_key);
    try {
      const result = await claimChannelTask(task.task_key);
      setChannelTasks((current) =>
        current.map((item) =>
          item.task_key === task.task_key ? { ...item, completed: true } : item,
        ),
      );
      const refreshed = await refreshSession();
      notify(
        result.already_claimed
          ? "Nhiệm vụ này đã được nhận thưởng trước đó."
          : refreshed
            ? "Đã nhận thưởng tham gia kênh!"
            : "Đã nhận thưởng nhưng chưa tải được số dư mới.",
        result.already_claimed || refreshed ? "success" : "error",
      );
    } catch (error) {
      notify(error.message || "Không thể nhận thưởng nhiệm vụ.", "error");
    } finally {
      setClaimingChannel("");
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
            {reward === null ? "Chưa có cấu hình thưởng" : `${formatNumber(reward)} ${game.main_currency_name || ""}`}
          </p>
        </div>
        <p className="mb-4 text-sm font-semibold text-slate-600">
          Lượt xem hôm nay: {formatNumber(views)} / {dailyLimit > 0 ? formatNumber(dailyLimit) : "∞"}
        </p>
        <AdRewardButton
          busy={busy}
          exhausted={exhausted}
          initialCooldownSeconds={cooldownSeconds}
          key={cooldownSeconds}
          onClick={watchAd}
        />
      </section>

      <section className="panel">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Cộng đồng</p>
            <h2 className="mt-1 text-lg font-extrabold">Nhiệm vụ tham gia kênh</h2>
          </div>
          <button
            className="button-secondary shrink-0"
            disabled={channelTasksLoading || Boolean(claimingChannel)}
            onClick={() => {
              setChannelTasksLoading(true);
              setChannelTasksRefresh((current) => current + 1);
            }}
            type="button"
          >
            Kiểm tra lại
          </button>
        </div>
        {channelTasksLoading ? (
          <p className="muted" role="status">Đang kiểm tra kênh...</p>
        ) : channelTasksError ? (
          <p className="text-sm text-red-700" role="alert">{channelTasksError}</p>
        ) : channelTasks.length === 0 ? (
          <p className="muted">Chưa có nhiệm vụ tham gia kênh được cấu hình.</p>
        ) : (
          <div className="space-y-3">
            {channelTasks.map((task) => (
              <article
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-amber-50 p-3"
                key={task.task_key}
              >
                <div className="min-w-0">
                  <h3 className="truncate font-bold">{task.title || "Kênh cộng đồng"}</h3>
                  <p className="truncate text-xs text-slate-500">{task.channel_id}</p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-amber-900">
                    <MainCurrencyIcon aria-hidden="true" size={15} />
                    {task.reward_main == null
                      ? "Chưa cấu hình mức thưởng"
                      : `${formatNumber(task.reward_main)} ${game.main_currency_name || ""}`}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {task.completed
                      ? "Đã nhận thưởng"
                      : task.is_member
                        ? "Đã tham gia"
                        : "Chưa tham gia"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-2">
                  <button
                    className="button-secondary px-2 py-2 text-xs"
                    disabled={task.completed}
                    onClick={() => openChannel(task.url)}
                    type="button"
                  >
                    Tham gia
                  </button>
                  <button
                    className="button-primary px-2 py-2 text-xs"
                    disabled={
                      task.completed ||
                      task.reward_main == null ||
                      Boolean(claimingChannel) ||
                      Boolean(busy)
                    }
                    onClick={() => claimChannelReward(task)}
                    type="button"
                  >
                    {task.completed
                      ? "Đã nhận"
                      : claimingChannel === task.task_key
                        ? "Đang kiểm tra..."
                        : "Kiểm tra & Nhận thưởng"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
