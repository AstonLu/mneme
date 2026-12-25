# Nudge

Swipe what matters

把喜歡的短句和圖文存成卡片，有空時左右滑，常常提醒自己。

| 指令 | 用途 |
| --- | --- |
| `npm run demo` | 用模擬卡片開發，只存在記憶體，不連後端 |
| `npm run dev` | 本機 Cloudflare 環境，用本機資料庫 |
| `npm run deploy` | 驗證後上架到 Cloudflare |
| `./verify` | lint、單元測試、production build |

每個 PR 會在 GitHub 自動跑 `./verify`，紅燈就不要合併。

不用 Mac 也能上架：GitHub 的 Actions 分頁選 Deploy，按 Run workflow（只在 main 執行）。要先在 repo 設好兩個 secret：`CLOUDFLARE_API_TOKEN`（帳號的 Workers Scripts、D1、Workers KV 編輯權限）與 `CLOUDFLARE_ACCOUNT_ID`。有新的 D1 migration 時勾選 migrate。
