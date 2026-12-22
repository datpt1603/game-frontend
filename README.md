# Telegram Multi-Game Frontend

Frontend Next.js App Router cho nhiều game Telegram, cấu hình tên game, tiền tệ,
công trình, màu sắc, giới hạn quảng cáo và kênh cộng đồng từ Laravel API.

## Cấu hình môi trường

Sao chép `.env.example` thành `.env.local`, sau đó cập nhật:

```env
LARAVEL_API_URL=https://gametele.test/api
NEXT_PUBLIC_GAME_SLUG=coffee
NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_cloudflare_turnstile_site_key
NEXT_PUBLIC_MOBILE_ONLY=true
```

`LARAVEL_API_URL` chỉ được dùng phía server trong Next.js Proxy API; không đổi
tên biến thành `NEXT_PUBLIC_*`. Để xác định game theo subdomain, bỏ trống
`NEXT_PUBLIC_GAME_SLUG`. Khi phát triển trên máy tính, có thể đặt
`NEXT_PUBLIC_MOBILE_ONLY=false`.

Laravel API cần xác thực Telegram Init Data và hỗ trợ các endpoint:

- `POST /auth/me`, `POST /auth/check-channels`
- `POST /farm/harvest`, `POST /farm/upgrade`
- `POST /shop/exchange`, `POST /shop/giftcode`
- `POST /tasks/watch-ad`, `GET /referrals`
- `GET /withdrawals`, `POST /withdrawals`

## Chạy ứng dụng

```bash
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Build và chạy production:

```bash
npm run build && npm start
```
