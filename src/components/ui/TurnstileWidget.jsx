"use client";

import { useEffect, useRef, useState } from "react";
import { getTurnstileSiteKey } from "@/lib/turnstile";

export default function TurnstileWidget({ onToken }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const [error, setError] = useState("");
  const siteKey = getTurnstileSiteKey();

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
            setError("Turnstile không chấp nhận Site Key hoặc tên miền hiện tại. Hãy kiểm tra cấu hình Cloudflare.");
            onToken("");
          },
        });
        return true;
      } catch {
        setError("Không thể khởi tạo Turnstile. Hãy kiểm tra Site Key và tên miền đã đăng ký trên Cloudflare.");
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
      {error ? (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : !siteKey ? (
        <p className="mt-2 text-xs text-amber-800" role="status">
          Turnstile chưa bật. Yêu cầu rút chỉ được xử lý nếu Secret Key phía máy chủ cũng chưa cấu hình.
        </p>
      ) : null}
    </div>
  );
}
