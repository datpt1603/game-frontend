"use client";

import { useState } from "react";
import { UI_ICONS } from "@/lib/gameIcons";

function isJoined(channel) {
  return Boolean(channel.is_member ?? channel.is_joined ?? channel.joined ?? channel.subscribed);
}

export default function JoinChannelGate({ channels = [], onCheckAgain }) {
  const CheckIcon = UI_ICONS.check;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function checkAgain() {
    setBusy(true);
    setMessage("");
    try {
      const joined = await onCheckAgain();
      if (!joined) setMessage("Bạn chưa tham gia đầy đủ các kênh yêu cầu.");
    } catch (error) {
      setMessage(error.message || "Không thể kiểm tra trạng thái tham gia.");
    } finally {
      setBusy(false);
    }
  }

  function openChannel(url) {
    if (!url) return;
    if (url.includes("t.me/") && window.Telegram?.WebApp?.openTelegramLink) {
      window.Telegram.WebApp.openTelegramLink(url);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="screen-center bg-emerald-50 px-4">
      <section className="panel w-full max-w-md text-left">
        <div className="mb-3 flex justify-center" aria-hidden="true">
          <UI_ICONS.channels size={36} />
        </div>
        <h1 className="text-center text-xl font-bold">Tham gia cộng đồng</h1>
        <p className="muted mb-5 mt-2 text-center">
          Hãy tham gia đầy đủ các nhóm/kênh để tiếp tục chơi.
        </p>
        <div className="space-y-3">
          {channels.map((channel, index) => {
            const joined = isJoined(channel);
            return (
              <div
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                key={channel.id || channel.username || channel.url || index}
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {channel.title || channel.name || channel.username || "Kênh cộng đồng"}
                  </p>
                  {channel.chat_id && (
                    <p className="truncate text-xs text-slate-500">{channel.chat_id}</p>
                  )}
                  <p className={`flex items-center gap-1 text-xs ${joined ? "text-emerald-700" : "text-amber-700"}`}>
                    {joined && <CheckIcon aria-hidden="true" size={13} />}
                    {joined ? "Đã tham gia" : "Chưa tham gia"}
                  </p>
                </div>
                {!joined && (
                  <button
                    className="button-secondary shrink-0"
                    onClick={() => openChannel(channel.url || channel.invite_link)}
                    type="button"
                  >
                    Tham gia
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {message && <p className="mt-3 text-sm text-red-600" role="alert">{message}</p>}
        <button
          className="button-primary mt-5 w-full"
          disabled={busy}
          onClick={checkAgain}
          type="button"
        >
          {busy ? "Đang kiểm tra..." : "Tôi đã tham gia — Kiểm tra lại"}
        </button>
      </section>
    </div>
  );
}
