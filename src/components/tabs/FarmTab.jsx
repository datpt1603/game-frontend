"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { harvest, upgrade } from "@/services/farmService";
import { isMonetagEnabled, showGameAd } from "@/lib/gameAds";
import { resolveGameIcons, UI_ICONS } from "@/lib/gameIcons";
import { useCountdown } from "@/hooks/useCountdown";
import { formatCountdown, formatNumber } from "@/utils/format";

const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function SpeedupButton({
  initialCooldownSeconds,
  canHarvest,
  busy,
  adReduceMinutes,
  disabled,
  onClick,
}) {
  const SpeedupIcon = UI_ICONS.speedup;
  const AdIcon = UI_ICONS.ad;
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
      className="farm-action-button speed-action"
      disabled={canHarvest || Boolean(busy) || isCoolingDown || disabled}
      onClick={onClick}
      type="button"
    >
      <span aria-hidden="true"><SpeedupIcon size={18} /></span>
      <span>
        <strong>
          {busy === "ad"
            ? "ĐANG TẢI..."
            : isCoolingDown
              ? `CHỜ ${formatCountdown(cooldownSeconds * 1000)}`
              : "TĂNG TỐC"}
        </strong>
        <small className="ad-caption">
          <AdIcon aria-hidden="true" size={11} />
          {adReduceMinutes === null
            ? "Chưa có cấu hình quảng cáo"
            : `Xem QC · giảm ${formatNumber(adReduceMinutes)} phút`}
        </small>
      </span>
    </button>
  );
}

export default function FarmTab({ session, notify, refreshSession }) {
  const { game, user, level_config: levelConfig } = session;
  const icons = resolveGameIcons(game);
  const BuildingIcon = icons.building;
  const MainCurrencyIcon = icons.mainCurrency;
  const SubCurrencyIcon = icons.subCurrency;
  const HarvestIcon = UI_ICONS.harvest;
  const [busy, setBusy] = useState("");
  const [localSpeedupCooldown, setLocalSpeedupCooldown] = useState({ seconds: 0, version: 0 });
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
  const serverSpeedupCooldownSeconds = Math.max(
    0,
    Number(user.speedup_cooldown_remaining_seconds) || 0,
  );
  const speedupCooldownSeconds =
    serverSpeedupCooldownSeconds > 0
      ? serverSpeedupCooldownSeconds
      : localSpeedupCooldown.seconds;
  const speedupCooldownKey =
    serverSpeedupCooldownSeconds > 0
      ? `server-${serverSpeedupCooldownSeconds}`
      : `local-${localSpeedupCooldown.version}`;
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

  async function onHarvest() {
    if (game.require_ad_on_harvest !== true) {
      return runAction("harvest", harvest, "Thu hoạch thành công!");
    }

    const monetagAvailable = isMonetagEnabled(game);
    if (!game.adsgram_harvest_block_id && !monetagAvailable) {
      notify("Quảng cáo thu hoạch chưa được cấu hình.", "error");
      return;
    }

    const startingBalance = mainBalance;
    const startingReadyAt = readyAt;
    setBusy("harvest-ad");

    try {
      await showGameAd({
        game,
        telegramId: user.telegram_id,
        placement: "harvest",
        adsgramBlockId: game.adsgram_harvest_block_id,
      });
    } catch (error) {
      const knownMessages = [
        "Quảng cáo chưa được cấu hình.",
        "Bạn chưa xem hết quảng cáo.",
        "Lượt quảng cáo này chưa đủ điều kiện nhận thưởng.",
      ];
      notify(
        knownMessages.includes(error.message)
          ? error.message
          : "Hiện chưa có quảng cáo khả dụng. Vui lòng thử lại sau.",
        "error",
      );
      setBusy("");
      return;
    }

    setBusy("harvest-confirming");
    try {
      await wait(1800);
      const refreshed = await refreshSession();
      const refreshedBalance = Number(refreshed?.user?.main_balance);
      const balanceIncreased =
        startingBalance !== null &&
        Number.isFinite(refreshedBalance) &&
        refreshedBalance > startingBalance;
      const nextReadyAt = refreshed?.user?.harvest_ready_at;
      const shiftReset = Boolean(nextReadyAt && nextReadyAt !== startingReadyAt);

      if (refreshed && (balanceIncreased || shiftReset)) {
        notify("Thu hoạch thành công!", "success");
      } else {
        notify(
          "Chưa xác nhận được thu hoạch. Vui lòng tải lại sau vài giây.",
          "error",
        );
      }
    } catch (error) {
      notify(error.message || "Chưa xác nhận được thu hoạch. Vui lòng tải lại sau vài giây.", "error");
    } finally {
      setBusy("");
    }
  }

  function onUpgrade() {
    return runAction("upgrade", upgrade, "Nâng cấp thành công!");
  }

  async function onSpeedup() {
    setBusy("ad");
    try {
      await showGameAd({
        game,
        telegramId: user.telegram_id,
        placement: "speedup",
        adsgramBlockId: game.adsgram_speedup_block_id,
      });
      await wait(2000);
      const refreshed = await refreshSession();
      const nextServerCooldown = Math.max(
        0,
        Number(refreshed?.user?.speedup_cooldown_remaining_seconds) || 0,
      );
      const configuredCooldownSeconds = Math.max(
        0,
        (Number(game.ad_cooldown_minutes) || 0) * 60,
      );
      if (nextServerCooldown === 0 && configuredCooldownSeconds > 0) {
        setLocalSpeedupCooldown((current) => ({
          seconds: configuredCooldownSeconds,
          version: current.version + 1,
        }));
      } else {
        setLocalSpeedupCooldown({ seconds: 0, version: 0 });
      }
      notify(
        refreshed ? "Đã cập nhật thời gian chờ." : "Đã xem quảng cáo nhưng chưa tải được trạng thái mới.",
        refreshed ? "success" : "error",
      );
    } catch (error) {
      const knownMessages = [
        "Quảng cáo chưa được cấu hình.",
        "Bạn chưa xem hết quảng cáo.",
        "Lượt quảng cáo này chưa đủ điều kiện nhận thưởng.",
      ];
      notify(
        knownMessages.includes(error.message)
          ? error.message
          : "Hiện chưa có quảng cáo khả dụng. Vui lòng thử lại sau.",
        "error",
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="farm-tab">
      <section className="farm-hero">
        {icons.farmBg ? (
          <Image
            alt={game.name || game.building_name || "Game farm"}
            className="farm-hero-image"
            fill
            priority
            sizes="(max-width: 448px) 100vw, 448px"
            src={icons.farmBg}
          />
        ) : (
          <div className="farm-hero-placeholder" aria-hidden="true">
            <BuildingIcon size={52} strokeWidth={1.5} />
          </div>
        )}
        {canHarvest && (
          <div className="harvest-bubble">
            <HarvestIcon aria-hidden="true" size={15} />
            Sẵn sàng thu hoạch!
          </div>
        )}
      </section>

      <section className="production-card">
        <div className="production-ribbon">
          <BuildingIcon aria-hidden="true" size={13} />
          <span>
            {`CÔNG TRÌNH CẤP ${level === null ? "—" : formatNumber(level)} - ${game.building_name || "—"}`}
          </span>
        </div>
        <div className="production-summary">
          <span>
            Sản lượng: {productionPerHour === null ? "—" : formatNumber(productionPerHour, 2)} / giờ
          </span>
          <strong>
            <MainCurrencyIcon aria-hidden="true" size={14} />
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
          <strong>
            <SubCurrencyIcon aria-hidden="true" size={15} />
            {upgradeCost === null ? "—" : formatNumber(upgradeCost)} {game.sub_currency_name || ""}
          </strong>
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
          <span aria-hidden="true"><HarvestIcon size={18} /></span>
          <span>
            <strong>
              {busy === "harvest-confirming"
                ? "Đang xác nhận thu hoạch..."
                : busy === "harvest-ad"
                  ? "ĐANG XEM QC..."
                  : "THU HOẠCH"}
            </strong>
            <small>
              {canHarvest
                ? game.require_ad_on_harvest
                  ? "Xem quảng cáo để thu hoạch"
                  : "Thu hoạch ngay"
                : "Chưa đến ca"}
            </small>
          </span>
        </button>
        <SpeedupButton
          adReduceMinutes={adReduceMinutes}
          busy={busy}
          canHarvest={canHarvest}
          disabled={
            adReduceMinutes === null ||
            (!game.adsgram_speedup_block_id && !isMonetagEnabled(game))
          }
          initialCooldownSeconds={speedupCooldownSeconds}
          key={speedupCooldownKey}
          onClick={onSpeedup}
        />
      </div>
    </div>
  );
}
