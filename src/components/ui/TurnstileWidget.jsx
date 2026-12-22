"use client";

import { useEffect, useRef, useState } from "react";

export default function TurnstileWidget({ onToken }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const [error, setError] = useState("");
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!siteKey) return undefined;

    let intervalId;
    let timeoutId;
    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !window.turnstile || !containerRef.current) return false;
      try {
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          callback: (token) => {
            setError("");
            onToken(token);
          },
          "expired-callback": () => onToken(""),
          "error-callback": () => {
            setError("Không thể xác minh. Vui lòng tải lại.");
            onToken("");
          },
        });
        return true;
      } catch {
        setError("Không thể tải xác minh. Vui lòng thử lại.");
        return true;
      }
    };

    if (!renderWidget()) {
      intervalId = window.setInterval(() => {
        if (renderWidget()) window.clearInterval(intervalId);
      }, 250);
      timeoutId = window.setTimeout(() => {
        window.clearInterval(intervalId);
        if (!window.turnstile) setError("Dịch vụ xác minh chưa sẵn sàng.");
      }, 10000);
    }

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
      }
      widgetIdRef.current = null;
    };
  }, [onToken, siteKey]);

  return (
    <div>
      <div ref={containerRef} />
      {(error || (!siteKey && "Chưa cấu hình mã xác minh.")) && (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {error || "Chưa cấu hình mã xác minh."}
        </p>
      )}
    </div>
  );
}
