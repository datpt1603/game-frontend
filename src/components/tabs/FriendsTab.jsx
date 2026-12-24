"use client";

import { useEffect, useMemo, useState } from "react";
import { getReferralLeaderboard, getReferrals } from "@/services/farmService";
import { resolveGameIcons, UI_ICONS } from "@/lib/gameIcons";
import { formatNumber } from "@/utils/format";

const LEADERBOARD_PERIODS = [
  { key: "week", label: "Tuần" },
  { key: "month", label: "Tháng" },
];

function rankBadgeClass(rank) {
  if (rank === 1) return "bg-amber-400 text-amber-950";
  if (rank === 2) return "bg-slate-300 text-slate-800";
  if (rank === 3) return "bg-orange-300 text-orange-950";
  return "bg-slate-100 text-slate-600";
}

function formatDateRange(start, end) {
  if (!start || !end) return "";
  const format = (value) =>
    new Date(value).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    });
  return `${format(start)} - ${format(end)}`;
}

export default function FriendsTab({ session, notify }) {
  const { game, user } = session;
  const FriendsIcon = UI_ICONS.friends;
  const FriendIcon = UI_ICONS.friend;
  const TrophyIcon = UI_ICONS.trophy;
  const MainCurrencyIcon = resolveGameIcons(game).mainCurrency;

  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [period, setPeriod] = useState("week");
  const [leaderboard, setLeaderboard] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [periodRange, setPeriodRange] = useState("");
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState("");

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

  useEffect(() => {
    let active = true;
    getReferralLeaderboard(period)
      .then((response) => {
        if (!active) return;
        setLeaderboard(Array.isArray(response?.leaderboard) ? response.leaderboard : []);
        setMyRank(response?.me || null);
        setPeriodRange(formatDateRange(response?.period_start, response?.period_end));
        setLeaderboardError("");
      })
      .catch((requestError) => {
        if (active) {
          setLeaderboardError(requestError.message || "Không thể tải bảng xếp hạng.");
        }
      })
      .finally(() => {
        if (active) setLeaderboardLoading(false);
      });
    return () => { active = false; };
  }, [period]);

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
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-amber-700">
              <TrophyIcon aria-hidden="true" size={14} /> Bảng xếp hạng
            </p>
            <h3 className="mt-1 text-lg font-extrabold">Top mời bạn</h3>
            {periodRange && (
              <p className="text-xs text-slate-500">Kỳ hiện tại: {periodRange}</p>
            )}
          </div>
          <div className="inline-flex shrink-0 rounded-xl bg-slate-100 p-1">
            {LEADERBOARD_PERIODS.map((item) => (
              <button
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  period === item.key
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
                key={item.key}
                onClick={() => {
                  if (item.key !== period) {
                    setLeaderboardLoading(true);
                    setLeaderboardError("");
                    setPeriod(item.key);
                  }
                }}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {myRank && !myRank.excluded && (
          <div className="mb-3 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            <span className="font-semibold">
              {myRank.rank ? `Hạng của bạn: #${formatNumber(myRank.rank)}` : "Bạn chưa có lượt mời trong kỳ này"}
            </span>
            <span className="font-bold">
              {formatNumber(myRank.referrals_count ?? 0)} bạn
            </span>
          </div>
        )}

        {leaderboardLoading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <span className="loading-spinner !h-5 !w-5 !border-2" /> Đang tải bảng xếp hạng...
          </div>
        ) : leaderboardError ? (
          <p className="py-4 text-center text-sm text-red-600" role="alert">{leaderboardError}</p>
        ) : leaderboard.length ? (
          <ul className="divide-y divide-slate-100">
            {leaderboard.map((entry) => (
              <li
                className={`flex items-center gap-3 rounded-lg px-2 py-2.5 ${
                  entry.is_me ? "bg-amber-50/70" : ""
                }`}
                key={entry.telegram_id}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${rankBadgeClass(entry.rank)}`}
                >
                  {entry.rank}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {entry.first_name || entry.username || "Người chơi"}
                    {entry.is_me && (
                      <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        Bạn
                      </span>
                    )}
                  </p>
                  {entry.username && (
                    <p className="truncate text-xs text-slate-400">@{entry.username}</p>
                  )}
                </div>
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-900">
                  {formatNumber(entry.referrals_count)} bạn
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-5 text-center text-sm text-slate-500">
            Chưa có ai mời bạn trong {period === "month" ? "tháng" : "tuần"} này.
          </p>
        )}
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
