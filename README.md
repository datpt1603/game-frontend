# Telegram Multi-Game Frontend

Frontend Next.js App Router cho nhiều game Telegram, cấu hình tên game, tiền tệ,
công trình, màu sắc, giới hạn quảng cáo và kênh cộng đồng từ Laravel API.

## Cấu hình môi trường

Sao chép `.env.example` thành `.env.local`, sau đó cập nhật:

```env
LARAVEL_API_URL=https://gametele.test/api
NEXT_PUBLIC_GAME_SLUG=coffee
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
NEXT_PUBLIC_MOBILE_ONLY=true
```

`LARAVEL_API_URL` chỉ được dùng phía server trong Next.js Proxy API; không đổi
tên biến thành `NEXT_PUBLIC_*`. Để xác định game theo subdomain, bỏ trống
`NEXT_PUBLIC_GAME_SLUG`. Khi phát triển trên máy tính, có thể đặt
`NEXT_PUBLIC_MOBILE_ONLY=false`.

Turnstile là tùy chọn. Nếu `NEXT_PUBLIC_TURNSTILE_SITE_KEY` và
`TURNSTILE_SECRET_KEY` chưa được cấu hình, yêu cầu rút vẫn được xử lý và backend
ghi cảnh báo rằng kiểm tra chống bot đang tắt. Khi bật Turnstile, lấy Site Key
và Secret Key theo cùng một widget, đồng thời khai báo hostname Mini App trong
Cloudflare. Site Key được Next.js đóng vào bundle lúc `npm run build`, nên cần
cấu hình trước khi build và build lại sau khi đổi.

Laravel API cần xác thực Telegram Init Data và hỗ trợ các endpoint:

- `POST /auth/me`, `POST /auth/check-channels`
- `GET /channel-tasks`, `POST /channel-tasks/claim`
- `POST /farm/harvest`, `POST /farm/upgrade`
- `POST /shop/exchange`, `POST /shop/giftcode`
- `GET /game-config`, `GET /referrals`
- `GET /withdrawals`, `POST /withdrawals`

Phần thưởng quảng cáo được xác nhận qua AdsGram S2S callback; frontend không
gọi endpoint nhận thưởng. Sau khi quảng cáo hoàn tất, ứng dụng tải lại trạng
thái người chơi qua `POST /auth/me`. Callback cần có `event_id` để ngăn xử lý
lặp. Phần thưởng nhiệm vụ tham gia kênh lấy từ `required_channels[].reward_main`
cho channel có `chat_id` trùng với `community_chat_id` hoặc `payout_channel_id`;
mỗi người chơi chỉ nhận một lần cho từng `task_key`. Cấu hình ID kênh trong
backend `.env` bằng `TELEGRAM_COFFEE_COMMUNITY_CHAT_ID` và
`TELEGRAM_COFFEE_PAYOUT_CHANNEL_ID`, sau đó chạy seeder để lưu vào bảng `games`.
`GameSeeder` đồng bộ mọi key trong `services.telegram.games.{slug}` nếu tên key
trùng với field được phép lưu của model `Game`; các cấu hình global như
`TURNSTILE_SECRET_KEY` không thuộc dữ liệu game nên không được ghi vào bảng này.

## Chạy ứng dụng

```bash
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Build và chạy production:

```bash
npm run build && npm start
```
