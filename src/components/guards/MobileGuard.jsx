"use client";

import { useEffect, useState } from "react";
import { UI_ICONS } from "@/lib/gameIcons";

const ALLOWED_TG_PLATFORMS = new Set(["android", "ios", "android_x"]);
const BLOCKED_SHORTCUTS = new Set(["i", "j", "c", "u"]);

function isAllowedDevice() {
  const platform = window.Telegram?.WebApp?.platform?.toLowerCase();
  if (platform) return ALLOWED_TG_PLATFORMS.has(platform);
  return /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
}

export default function MobileGuard({ children }) {
  const mobileOnly = process.env.NEXT_PUBLIC_MOBILE_ONLY !== "false";
  const [deviceStatus, setDeviceStatus] = useState("checking");

  useEffect(() => {
    if (!mobileOnly) return;
    const frame = window.requestAnimationFrame(() => {
      setDeviceStatus(isAllowedDevice() ? "allowed" : "blocked");
    });

    const preventContextMenu = (event) => event.preventDefault();
    const preventDevtoolsShortcuts = (event) => {
      const key = event.key.toLowerCase();
      const blockedShortcut =
        key === "f12" ||
        (event.ctrlKey && event.shiftKey && BLOCKED_SHORTCUTS.has(key)) ||
        (event.ctrlKey && key === "u");
      if (blockedShortcut) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    document.addEventListener("contextmenu", preventContextMenu);
    document.addEventListener("keydown", preventDevtoolsShortcuts, true);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("contextmenu", preventContextMenu);
      document.removeEventListener("keydown", preventDevtoolsShortcuts, true);
    };
  }, [mobileOnly]);

  if (mobileOnly && deviceStatus === "blocked") {
    return (
      <div className="screen-center bg-emerald-50 px-6">
        <div className="panel max-w-sm">
          <div className="mb-3 flex justify-center" aria-hidden="true">
            <UI_ICONS.mobile size={36} />
          </div>
          <h1 className="text-xl font-bold">Vui lòng mở game trên điện thoại</h1>
          <p className="muted mt-2">
            Trò chơi này chỉ hỗ trợ Telegram trên Android hoặc iOS.
          </p>
        </div>
      </div>
    );
  }

  if (mobileOnly && deviceStatus === "checking") {
    return (
      <div className="screen-center">
        <span className="loading-spinner" />
        <p>Đang kiểm tra thiết bị...</p>
      </div>
    );
  }

  return children;
}
