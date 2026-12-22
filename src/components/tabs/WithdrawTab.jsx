"use client";

import { useCallback, useEffect, useState } from "react";
import { BANKS } from "@/constants/banks";
import { createWithdrawal, getWithdrawals } from "@/services/withdrawService";
import TurnstileWidget from "@/components/ui/TurnstileWidget";
import { formatNumber, formatVnd } from "@/utils/format";

const WITHDRAWAL_STATUS = {
  pending: { label: "Chờ duyệt", className: "bg-amber-50 text-amber-800" },
  approved: { label: "Đã chuyển", className: "bg-emerald-50 text-emerald-800" },
  paid: { label: "Đã chuyển", className: "bg-emerald-50 text-emerald-800" },
  rejected: { label: "Từ chối", className: "bg-red-50 text-red-700" },
};

function getWithdrawalList(response) {
  const data = response?.data || response || [];
  return Array.isArray(data) ? data : data.withdrawals || data.items || [];
}

export default function WithdrawTab({ session, notify, refreshSession }) {
  const minimum = Number(session.game.min_withdraw_vnd || 0);
  const [amount, setAmount] = useState("");
  const [bankCode, setBankCode] = useState(BANKS[0].value);
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [widgetVersion, setWidgetVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const numericAmount = Number(amount) || 0;

  const loadHistory = useCallback(async () => {
    try {
      setHistory(getWithdrawalList(await getWithdrawals()));
      setHistoryError("");
    } catch (error) {
      setHistoryError(error.message || "Không thể tải lịch sử rút tiền.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadHistory, 0);
    return () => window.clearTimeout(timer);
  }, [loadHistory]);

  const handleToken = useCallback((token) => setTurnstileToken(token), []);

  async function submitWithdrawal(event) {
    event.preventDefault();
    if (numericAmount <= 0 || numericAmount < minimum) {
      notify(`Số tiền rút tối thiểu là ${formatVnd(minimum)}.`, "error");
      return;
    }
    if (numericAmount % 5000 !== 0) {
      notify("Số tiền rút phải là bội số của 5.000 ₫.", "error");
      return;
    }
    if (!accountNumber.trim() || !accountName.trim()) {
      notify("Vui lòng nhập đầy đủ thông tin tài khoản.", "error");
      return;
    }
    if (!turnstileToken) {
      notify("Vui lòng hoàn tất xác minh.", "error");
      return;
    }

    setBusy(true);
    try {
      await createWithdrawal({
        amount: numericAmount,
        bank_code: bankCode,
        account_number: accountNumber.trim(),
        account_name: accountName.trim().toUpperCase(),
        turnstile_token: turnstileToken,
      });
      notify("Đã gửi yêu cầu rút tiền.", "success");
      setAmount("");
      setAccountNumber("");
      setAccountName("");
      setTurnstileToken("");
      setWidgetVersion((version) => version + 1);
      setHistoryLoading(true);
      const [, refreshed] = await Promise.all([loadHistory(), refreshSession()]);
      if (!refreshed) notify("Đã gửi yêu cầu nhưng chưa tải được số dư mới.", "error");
    } catch (error) {
      notify(error.message || "Không thể gửi yêu cầu rút tiền.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="panel">
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Thanh toán</p>
          <h2 className="mt-1 text-lg font-extrabold">Rút tiền về tài khoản</h2>
          <p className="muted mt-1">
            Tối thiểu {formatVnd(minimum)} · Số tiền là bội số của 5.000 ₫.
          </p>
        </div>
        <form className="space-y-3" onSubmit={submitWithdrawal}>
          <div>
            <label className="mb-1.5 block text-sm font-semibold" htmlFor="withdraw-amount">Số tiền (VNĐ)</label>
            <input
              className="field"
              id="withdraw-amount"
              inputMode="numeric"
              min={minimum}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Ví dụ: 50000"
              step="5000"
              type="number"
              value={amount}
            />
            {numericAmount > 0 && (
              <p className="muted mt-1">Tương đương {formatNumber(numericAmount)} ₫</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold" htmlFor="withdraw-bank">Ngân hàng / Ví</label>
            <select className="field" id="withdraw-bank" onChange={(event) => setBankCode(event.target.value)} value={bankCode}>
              {BANKS.map((bank) => <option key={bank.value} value={bank.value}>{bank.label}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold" htmlFor="account-number">Số tài khoản / Số ví</label>
            <input
              autoComplete="off"
              className="field"
              id="account-number"
              onChange={(event) => setAccountNumber(event.target.value)}
              placeholder="Nhập số tài khoản"
              value={accountNumber}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold" htmlFor="account-name">Tên chủ tài khoản</label>
            <input
              autoComplete="name"
              className="field uppercase"
              id="account-name"
              onChange={(event) => setAccountName(event.target.value.toUpperCase())}
              placeholder="NGUYEN VAN A"
              value={accountName}
            />
          </div>
          <TurnstileWidget key={widgetVersion} onToken={handleToken} />
          <button
            className="button-primary w-full"
            disabled={busy || numericAmount <= 0 || numericAmount < minimum || numericAmount % 5000 !== 0 || !turnstileToken}
            type="submit"
          >
            {busy ? "Đang gửi yêu cầu..." : "Gửi yêu cầu rút"}
          </button>
        </form>
      </section>

      <section className="panel">
        <h3 className="mb-3 text-lg font-extrabold">Lịch sử rút tiền</h3>
        {historyLoading ? (
          <div className="flex items-center justify-center gap-2 py-5 text-sm text-slate-500">
            <span className="loading-spinner !h-5 !w-5 !border-2" /> Đang tải lịch sử...
          </div>
        ) : historyError ? (
          <p className="py-3 text-sm text-red-600" role="alert">{historyError}</p>
        ) : history.length ? (
          <ul className="divide-y divide-slate-100">
            {history.map((item, index) => {
              const status = WITHDRAWAL_STATUS[String(item.status || "").toLowerCase()] || {
                label: item.status || "Đang xử lý",
                className: "bg-slate-100 text-slate-700",
              };
              return (
                <li className="flex items-center justify-between gap-3 py-3" key={item.id || index}>
                  <div>
                    <p className="font-bold">{formatVnd(item.amount)}</p>
                    <p className="text-xs text-slate-500">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString("vi-VN") : ""}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${status.className}`}>
                    {status.label}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-4 text-center text-sm text-slate-500">Chưa có giao dịch rút tiền.</p>
        )}
      </section>
    </div>
  );
}
