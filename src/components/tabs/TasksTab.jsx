"use client";

import { useEffect, useState } from "react";
import { createMonetagYmid, isMonetagEnabled, showGameAd, showMonetag } from "@/lib/gameAds";
import { resolveGameIcons, UI_ICONS } from "@/lib/gameIcons";
import { claimChannelTask, getChannelTasks } from "@/services/channelTaskService";
import { formatCountdown, formatNumber } from "@/utils/format";

const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function AdRewardButton({ initialCooldownSeconds, busy, exhausted, adAvailable, onClick }) {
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
      disabled={Boolean(busy) || exhausted || isCoolingDown || !adAvailable}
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

function PopBonusButton({ initialCooldownSeconds, busy, onClick }) {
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
      className="button-secondary mt-3 w-full"
      disabled={Boolean(busy) || isCoolingDown}
      onClick={onClick}
      type="button"
    >
      {busy === "pop-bonus"
        ? "Đang mở ưu đãi..."
        : isCoolingDown
          ? `Vui lòng chờ ${formatCountdown(cooldownSeconds * 1000)}`
          : "Mở ưu đãi nhận thưởng"}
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
  const [localPopCooldown, setLocalPopCooldown] = useState({ seconds: 0, version: 0 });
  const views = Number(user.ad_views_today ?? user.ad_views_count ?? 0);
  const dailyLimit = Number(game.ad_daily_limit ?? user.ad_daily_limit ?? 0);
  const rawReward = game.ad_reward_amount;
  const parsedReward = rawReward == null ? Number.NaN : Number(rawReward);
  const reward = Number.isFinite(parsedReward) ? parsedReward : null;
  const exhausted = dailyLimit > 0 && views >= dailyLimit;
  const cooldownSeconds = Math.max(0, Number(user.ad_cooldown_remaining_seconds) || 0);
  const serverPopCooldownSeconds = Math.max(
    0,
    Number(user.pop_bonus_cooldown_remaining_seconds) || 0,
  );
  const popCooldownSeconds =
    serverPopCooldownSeconds > 0 ? serverPopCooldownSeconds : localPopCooldown.seconds;
  const popCooldownKey =
    serverPopCooldownSeconds > 0
      ? `server-${serverPopCooldownSeconds}`
      : `local-${localPopCooldown.version}`;
  const monetagAvailable = isMonetagEnabled(game);
  const adAvailable = Boolean(game.adsgram_reward_block_id) || monetagAvailable;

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
      await showGameAd({
        game,
        telegramId: user.telegram_id,
        placement: "main",
        adsgramBlockId: game.adsgram_reward_block_id,
      });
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
        "Lượt quảng cáo này chưa đủ điều kiện nhận thưởng.",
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

  async function openRewardPopup() {
    setBusy("pop-bonus");
    try {
      const ymid = createMonetagYmid(game, user.telegram_id, "pop_bonus");
      const result = await showMonetag({
        game,
        telegramId: user.telegram_id,
        placement: "pop_bonus",
        type: "pop",
        ymid,
      });

      if (result?.reward_event_type !== "valued") {
        notify("Ưu đãi chưa đủ điều kiện nhận thưởng. Vui lòng thử lại.", "error");
        return;
      }

      await wait(1800);
      const refreshed = await refreshSession();
      const nextServerPopCooldown = Math.max(
        0,
        Number(refreshed?.user?.pop_bonus_cooldown_remaining_seconds) || 0,
      );
      const configuredCooldownSeconds = Math.max(
        0,
        (Number(game.ad_cooldown_minutes) || 0) * 60,
      );
      if (nextServerPopCooldown === 0 && configuredCooldownSeconds > 0) {
        setLocalPopCooldown((current) => ({
          seconds: configuredCooldownSeconds,
          version: current.version + 1,
        }));
      } else {
        setLocalPopCooldown({ seconds: 0, version: 0 });
      }
      const nextBalance = Number(refreshed?.user?.main_balance ?? refreshed?.user?.main_currency_balance);
      const currentBalance = Number(user.main_balance ?? user.main_currency_balance ?? 0);
      notify(
        refreshed && Number.isFinite(nextBalance) && nextBalance > currentBalance
          ? "Đã nhận thưởng ưu đãi!"
          : "Đã xem ưu đãi; số dư chưa cập nhật, vui lòng tải lại sau.",
        refreshed && Number.isFinite(nextBalance) && nextBalance > currentBalance ? "success" : "error",
      );
    } catch {
      notify("Hiện chưa có ưu đãi quảng cáo. Vui lòng thử lại sau.", "error");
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
          adAvailable={adAvailable}
          key={cooldownSeconds}
          onClick={watchAd}
        />
        {monetagAvailable && (
          <PopBonusButton
            busy={busy}
            initialCooldownSeconds={popCooldownSeconds}
            key={popCooldownKey}
            onClick={openRewardPopup}
          />
        )}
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
