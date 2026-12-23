import createAdHandler from "monetag-tg-sdk";
import { showAdsgramAd } from "@/lib/adsgram";

const ADSGRAM_INCOMPLETE_MESSAGE = "Bạn chưa xem hết quảng cáo.";

function prepareTelegram() {
  if (typeof window !== "undefined") {
    window.Telegram?.WebApp?.ready();
  }
}

function telegramUserId(telegramId) {
  const id = telegramId ?? window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
  if (id == null) throw new Error("Không thể xác định tài khoản Telegram.");
  return String(id);
}

export function isMonetagEnabled(game) {
  return game?.monetag_enabled === true && Boolean(game?.monetag_zone_id);
}

export function createMonetagYmid(game, telegramId, placement) {
  const random = Math.random().toString(36).slice(2);
  return `${game.slug}_${telegramUserId(telegramId)}_${placement}_${Date.now()}_${random}`;
}

export function showMonetag({ game, telegramId, placement, type = "end", ymid, timeout }) {
  if (typeof window === "undefined") {
    throw new Error("Quảng cáo chưa sẵn sàng. Vui lòng thử lại.");
  }
  if (!isMonetagEnabled(game)) {
    throw new Error("Quảng cáo Monetag chưa được cấu hình.");
  }

  prepareTelegram();
  const showAd = createAdHandler(game.monetag_zone_id);
  const options = {
    type,
    ymid: ymid || createMonetagYmid(game, telegramId, placement),
    requestVar: placement,
  };
  if (timeout != null) {
    options.timeout = timeout;
  }

  return showAd(options);
}

export function preloadMonetag({ game, telegramId, placement, ymid, timeout = 5 }) {
  return showMonetag({
    game,
    telegramId,
    placement,
    type: "preload",
    ymid,
    timeout,
  });
}

export async function showGameAd({ game, telegramId, placement, adsgramBlockId, ymid }) {
  prepareTelegram();
  const resolvedYmid = ymid || createMonetagYmid(game, telegramId, placement);

  try {
    const result = await showAdsgramAd(adsgramBlockId);
    return { provider: "adsgram", result };
  } catch (adsgramError) {
    if (adsgramError?.message === ADSGRAM_INCOMPLETE_MESSAGE || !isMonetagEnabled(game)) {
      throw adsgramError;
    }

    const result = await showMonetag({
      game,
      telegramId,
      placement,
      ymid: resolvedYmid,
    });
    if (result?.reward_event_type !== "valued") {
      throw new Error("Lượt quảng cáo này chưa đủ điều kiện nhận thưởng.");
    }

    return { provider: "monetag", result };
  }
}
