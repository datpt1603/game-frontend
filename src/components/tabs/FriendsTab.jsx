"use client";

import { useEffect, useMemo, useState } from "react";
import { getReferrals } from "@/services/farmService";
import { resolveGameIcons, UI_ICONS } from "@/lib/gameIcons";
import { formatNumber } from "@/utils/format";

export default function FriendsTab({ session, notify }) {
  const { game, user } = session;
  const FriendsIcon = UI_ICONS.friends;
  const FriendIcon = UI_ICONS.friend;
  const MainCurrencyIcon = resolveGameIcons(game).mainCurrency;
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const referralUrl = useMemo(
    () => `https://t.me/${game.bot_username || ""}?startapp=ref_${user.telegram_id || ""}`,
    [game.bot_username, user.telegram_id],
  );

  useEffect(() => {
    let active = true;
    getReferrals()
      .then((response) => {
        const data = response?.data || response || [];
        const list = Array.isArray(data) ? data : data.referrals || data.items || [];
        if (active) setFriends(list);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Không thể tải danh sách bạn bè.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralUrl);
      notify("Đã sao chép link mời!", "success");
    } catch {
      notify("Không thể sao chép link. Hãy thử lại.", "error");
    }
  }

  return (
    <div className="space-y-4">
      <section className="panel text-center">
        <div className="mb-3 flex justify-center" aria-hidden="true">
          <FriendsIcon size={42} strokeWidth={1.7} />
        </div>
        <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Mời bạn bè</p>
        <h2 className="mt-1 text-xl font-extrabold">Cùng chơi, cùng nhận quà</h2>
        <p className="muted mt-2">Chia sẻ liên kết bên dưới để mời bạn tham gia.</p>
        <div className="my-4 break-all rounded-xl bg-slate-50 p-3 text-left text-xs text-slate-600">
          {referralUrl}
        </div>
        <button className="button-primary w-full" onClick={copyLink} type="button">
          Sao chép liên kết
        </button>
      </section>

      <section className="panel">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-extrabold">Bạn bè đã mời</h3>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-800">
            {formatNumber(friends.length)}
          </span>
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <span className="loading-spinner !h-5 !w-5 !border-2" /> Đang tải danh sách...
          </div>
        ) : error ? (
          <p className="py-4 text-center text-sm text-red-600" role="alert">{error}</p>
        ) : friends.length ? (
          <ul className="divide-y divide-slate-100">
            {friends.map((friend, index) => (
              <li className="flex items-center gap-3 py-3" key={friend.id || friend.telegram_id || index}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50" aria-hidden="true">
                  <FriendIcon size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {friend.first_name || friend.name || friend.username || "Người chơi"}
                  </p>
                  <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <MainCurrencyIcon aria-hidden="true" className="shrink-0" size={13} />
                      <span className="shrink-0 font-semibold text-slate-700">
                        {formatNumber(friend.main_balance ?? 0)}
                      </span>
                      <span className="truncate">{game.main_currency_name || ""}</span>
                    </span>
                    {friend.created_at && (
                      <span>
                        Tham gia: {new Date(friend.created_at).toLocaleDateString("vi-VN")}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-5 text-center text-sm text-slate-500">Chưa có bạn bè nào được mời.</p>
        )}
      </section>
    </div>
  );
}
