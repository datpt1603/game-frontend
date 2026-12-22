"use client";

import { useMemo, useState } from "react";
import { exchange, redeemGiftcode } from "@/services/farmService";
import { UI_ICONS } from "@/lib/gameIcons";
import { formatNumber } from "@/utils/format";

export default function ShopTab({ session, notify, refreshSession }) {
  const { game, user } = session;
  const ExchangeIcon = UI_ICONS.exchange;
  const GiftcodeIcon = UI_ICONS.giftCode;
  const [subAmount, setSubAmount] = useState("");
  const [giftcode, setGiftcode] = useState("");
  const [busy, setBusy] = useState("");
  const amount = Math.max(0, Number(subAmount) || 0);
  const mainPerSub = Number(game.main_per_sub);
  const validRate = Number.isFinite(mainPerSub) && mainPerSub > 0;
  const mainCost = useMemo(
    () => (validRate ? amount * mainPerSub : Number.POSITIVE_INFINITY),
    [amount, mainPerSub, validRate],
  );
  const mainBalance = Number(user.main_balance ?? user.main_currency_balance ?? 0);
  const maxSubAmount =
    validRate && Number.isFinite(mainBalance)
      ? Math.floor(mainBalance / mainPerSub)
      : 0;

  function fillMaximumExchange() {
    setSubAmount(String(maxSubAmount));
  }

  async function submit(action, operation, successMessage) {
    setBusy(action);
    try {
      await operation();
      const refreshed = await refreshSession();
      notify(
        refreshed ? successMessage : "Đã xử lý thành công nhưng chưa tải được dữ liệu mới.",
        refreshed ? "success" : "error",
      );
      if (action === "exchange") setSubAmount("");
      if (action === "giftcode") setGiftcode("");
    } catch (error) {
      notify(error.message || "Thao tác chưa thành công.", "error");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-4">
      <section className="panel">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Quy đổi</p>
            <h2 className="mt-1 text-lg font-extrabold">Đổi tiền tệ</h2>
          </div>
          <ExchangeIcon aria-hidden="true" size={28} strokeWidth={1.8} />
        </div>
        <label className="mb-2 block text-sm font-semibold" htmlFor="exchange-amount">
          Số lượng {game.sub_currency_name || "tiền phụ"} nhận
        </label>
        <div className="exchange-input-wrap">
          <input
            className="field exchange-amount-input"
            id="exchange-amount"
            inputMode="numeric"
            min="0"
            onChange={(event) => setSubAmount(event.target.value)}
            placeholder="Nhập số lượng"
            step="1"
            type="number"
            value={subAmount}
          />
          <button
            aria-label="Điền số tiền tối đa có thể đổi"
            className="exchange-max-button"
            disabled={Boolean(busy) || maxSubAmount < 1}
            onClick={fillMaximumExchange}
            type="button"
          >
            Tất cả
          </button>
        </div>
        <div className="my-4 flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
          <span>Bạn sẽ thanh toán</span>
          <strong>
            {validRate ? formatNumber(mainCost) : "—"} {game.main_currency_name || ""}
          </strong>
        </div>
        <p className="muted mb-3">
          Tỷ lệ: 1 {game.sub_currency_name || "tiền phụ"} = {validRate ? formatNumber(mainPerSub) : "—"} {game.main_currency_name || "tiền chính"}
        </p>
        <button
          className="button-primary w-full"
          disabled={Boolean(busy) || !validRate || amount <= 0 || mainCost > mainBalance}
          onClick={() => submit("exchange", () => exchange(amount), "Đổi tiền thành công!")}
          type="button"
        >
          {busy === "exchange"
            ? "Đang xử lý..."
            : !validRate
              ? "Chưa có tỷ giá"
              : mainCost > mainBalance
              ? "Không đủ số dư"
              : "Đổi ngay"}
        </button>
      </section>

      <section className="panel">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Quà tặng</p>
            <h2 className="mt-1 text-lg font-extrabold">Đổi Giftcode</h2>
          </div>
          <GiftcodeIcon aria-hidden="true" size={28} strokeWidth={1.8} />
        </div>
        <label className="mb-2 block text-sm font-semibold" htmlFor="giftcode">Mã quà tặng</label>
        <input
          autoCapitalize="characters"
          className="field uppercase"
          id="giftcode"
          onChange={(event) => setGiftcode(event.target.value)}
          placeholder="Nhập mã Giftcode"
          value={giftcode}
        />
        <button
          className="button-secondary mt-3 w-full"
          disabled={Boolean(busy) || !giftcode.trim()}
          onClick={() => submit("giftcode", () => redeemGiftcode(giftcode.trim()), "Đổi Giftcode thành công!")}
          type="button"
        >
          {busy === "giftcode" ? "Đang kiểm tra..." : "Nhận quà"}
        </button>
      </section>
    </div>
  );
}
