# AI 法學三段論教練｜獨立預覽部署（未啟用）

## 目前實作與範圍

- 僅限 `experiment/study30-ai-legal-coach-t01-t02-20261201`。
- Vercel Node.js Web Handler：`api/legal-coach.mjs`。非指定 Git preview 分支，一律回傳 503。
- 目前正式網站和 GitHub Pages 不變。未建立 AI Gateway 金鑰、未建立 Redis 資源、未選定模型，也沒有 live API 呼叫。
- 身分機制是單一使用者的隨機存取權杖，不是多人帳號系統。不得把權杖貼到聊天、URL、程式碼、README 或 GitHub。伺服器只設定 SHA-256 摘要，前端正式串接時僅在記憶體暫存。
- 只有先完成本人作答、明確同意傳送後才可提出請求。真實少年個案、卷證及個資不得送出。
- 額度以臺灣日曆日與整個測試期的請求次數限制，非保證金額上限；須另行核對模型價格、Gateway 的硬性預算控制與資料處理政策。

## 啟用前必要伺服器端設定

以下皆為設定名稱，不包含任何值或憑證。僅在獨立 preview 環境設定，不設定 production。

| 名稱 | 用途 |
| --- | --- |
| LEGAL_COACH_ENABLED | 最後才設 true；其他值皆停用 |
| LEGAL_COACH_ORIGIN | 完整且精確的 HTTPS 預覽網站 origin，不含路徑 |
| LEGAL_COACH_OWNER_TOKEN_SHA256 | 隨機 32 bytes 權杖（64 個小寫十六進位字元）的 SHA-256 摘要 |
| UPSTASH_REDIS_REST_URL | 專屬 Redis HTTPS REST 端點 |
| UPSTASH_REDIS_REST_TOKEN | 僅伺服器使用 |
| LEGAL_COACH_QUOTA_NAMESPACE | 專屬、穩定的測試額度命名空間，不得任意重設 |
| LEGAL_COACH_DAILY_LIMIT | 正整數，每日請求數 |
| LEGAL_COACH_TOTAL_LIMIT | 正整數，測試期累計請求數 |
| LEGAL_COACH_MODEL | 實際 Gateway 模型清單中的 provider/model ID；須支援結構化輸出 |
| AI_GATEWAY_API_KEY 或 VERCEL_OIDC_TOKEN | Gateway 伺服器端驗證；優先評估 Vercel 原生 OIDC |

必須先確認預覽站保護、服務費用、資料保存與刪除政策、模型支援狀態及實際帳戶額度。不要在未經使用者同意前建立付費資源或呼叫模型。

## 上線閘門

1. 完整 `npm test` 通過，官方法規快照取得並驗證；若仍沒有快照，只能清楚標示結構引導、不得聲稱查法條。
2. 實際 preview 部署預設 503，非預覽分支一律 503。
3. 前端實際同意流程、資料傳送、過期回應拒絕、回饋保存及完整備份還原，通過 Chromium 與 WebKit 驗證。
4. 真實 Redis 並行請求、重複請求、額度耗盡、異常回應測試；額度保留採原子 Lua 腳本，不在模型請求失敗時自動退款。
5. 在取得費用與資料處理授權後，選定確切模型，僅使用完全虛構題目執行一次有界 live 請求。
6. 集中人工驗收前不合併、不發布正式站。

## 參考文件

- 法務部中文法律資料檔：https://data.gov.tw/dataset/18289
- Vercel Node.js Functions：https://vercel.com/docs/functions/runtimes/node-js
- Vercel Gateway structured outputs：https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-chat-completions/structured-outputs
- Upstash REST：https://upstash.com/docs/redis/features/restapi
