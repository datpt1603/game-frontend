"use client";

import { useCallback, useEffect, useState } from "react";
import { checkChannels, getMe } from "@/services/authService";

function normalizeSession(response) {
  const data = response?.data || response || {};
  return {
    ...data,
    game: data.game || {},
    user: data.user || {},
    level_config: data.level_config || {},
  };
}

function areAllChannelsJoined(channels) {
  return channels.length > 0 && channels.every((channel) =>
    Boolean(channel.is_member ?? channel.is_joined ?? channel.joined ?? channel.subscribed),
  );
}

export function useGameSession() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSession = useCallback(async () => {
    try {
      const tg = window.Telegram?.WebApp;
      tg?.ready();
      tg?.expand();
      const nextSession = normalizeSession(await getMe());
      setError("");
      document.title = nextSession.game.name || "Multi-Game";
      const channels = nextSession.game.required_channels || [];
      const hasConfiguredTaskChannels =
        nextSession.game.community_chat_id || nextSession.game.payout_channel_id;
      if (channels.length || hasConfiguredTaskChannels) {
        const channelResult = await checkChannels();
        const checked = channelResult?.data || channelResult || {};
        nextSession.channels = checked.channels || channels;
        nextSession.channelsJoined = Boolean(
          checked.all_joined ?? checked.channels_joined ?? checked.joined ??
          areAllChannelsJoined(nextSession.channels),
        );
      } else {
        nextSession.channels = [];
        nextSession.channelsJoined = true;
      }
      setSession(nextSession);
      return nextSession;
    } catch (loadError) {
      setError(loadError.message || "Đã xảy ra lỗi khi tải trò chơi.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadSession, 0);
    return () => window.clearTimeout(timer);
  }, [loadSession]);

  const refreshSession = useCallback(() => loadSession(), [loadSession]);
  const retryChannels = useCallback(async () => {
    if (!session?.channels?.length) return true;
    setSession((current) => current && ({ ...current, channelsJoined: false }));
    const result = await checkChannels();
    const checked = result?.data || result || {};
    const channels = checked.channels || session?.channels || [];
    setSession((current) => current && ({
      ...current,
      channels,
      channelsJoined: Boolean(
        checked.all_joined ?? checked.channels_joined ?? checked.joined ??
        areAllChannelsJoined(channels),
      ),
    }));
    return Boolean(
      checked.all_joined ?? checked.channels_joined ?? checked.joined ??
      areAllChannelsJoined(channels),
    );
  }, [session?.channels]);

  useEffect(() => {
    if (!session?.channels?.length) return undefined;

    let wasHidden = document.visibilityState === "hidden";
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        wasHidden = true;
        return;
      }
      if (!wasHidden) return;

      wasHidden = false;
      retryChannels().catch((checkError) => {
        setError(checkError.message || "Không thể kiểm tra trạng thái tham gia kênh.");
      });
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [retryChannels, session?.channels?.length]);

  return { session, loading, error, refreshSession, retryChannels };
}
