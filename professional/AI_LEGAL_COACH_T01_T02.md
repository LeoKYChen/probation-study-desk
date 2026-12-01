# 每日 30 分鐘｜AI 法學三段論教練：T01／T02 隔離原型

這是一個**純前端、固定回饋**原型，不是已接通的 AI 法律分析或申論批改。
僅在獨立實驗分支測試，不應作為正式站的法條查核工具。

## 試用方式

1. 在本專案根目錄執行 `python3 -m http.server 8000`。
2. 開啟 `http://127.0.0.1:8000/professional/?aiLegalCoach=mock`。
3. 進入法律科目當日的「30 分鐘／申論結構教練」，先填寫該階段的基本草稿。
4. 按「顯示模擬追問」；也可按「複製外部 AI 追問提示詞」，自行決定是否貼至其他服務。

預設網址 `/professional/` 不顯示原型。網址參數 `aiLegalCoach=mock` 不寫入 localStorage／學習紀錄，也不啟用任何 API（但網址仍可能存在瀏覽器的瀏覽歷史中）。
若當天排程是心理學、犯罪學或諮商與輔導，AI 法律原型本來就不顯示；測試腳本用隔離的瀏覽器時鐘模擬 2026-11-13 的刑法練習，不需變更真實作答紀錄。

## 新增接點

| 模組 | 職責 |
| --- | --- |
| `legal-coach-model.js` | 讀取既有 `Study30App.structureCoachContext()` 與 `currentDailyQuestion()`、判斷適用範圍、驗證未來請求及固定示範回饋、產生可複製追問文字 |
| `legal-coach-ui.js` | 綁定原本 `study30:render`、在結構教練下方插入示範區、顯示固定追問／錯誤狀態 |
| `legal-coach.css` | 觸控操作及小螢幕排版 |
| `verification/study30-ai-legal-coach.cjs` | Node 契約、科目限制、階段草稿門檻與非捏造回饋測試；已納入 `npm test` |
| `verification/study30-ai-legal-coach-browser.cjs` | Chromium／WebKit 四階段、預設關閉、每日題目與自由選科隔離、無 POST 與手機排版端對端測試 |

`practice-session.js`、`structure-coach.js`、既有 localStorage key、答案、計時、階段通關及 JSON 備份均不修改。
目前示範回饋**沒有保存**；後續 T03 才會設計與驗證 `aiLegalCoachV1` 的 attempt 綁定、歷史紀錄及備份。

## 驗證指令

```sh
npm test
node verification/study30-ai-legal-coach.cjs
node verification/study30-ai-legal-coach-browser.cjs .
git diff --check
```

最後一項 Playwright 測試需先安裝 Chromium／WebKit 的對應瀏覽器執行檔；若環境缺少或禁止下載，應明確標為**未執行**，不能當成已通過。

## 安全與邊界

- 示範回饋完全固定，不分析答案內容、不確認任何法律條文，也不提供百分制評分。
- 僅在法律科、30 分鐘結構模式、未完成、題目存在且本階段草稿達最低門檻時顯示。
- 不能藉由示範回饋解鎖原本的階段；`readyForPhase()` 照常運作。
- 「複製提示詞」只操作使用者自己的剪貼簿，不傳送網路；**自行貼至外部 AI 前必須去除個資、未公開卷證及真實少年個案資料**。
- 未建立後端、不使用模型金鑰、不開啟雲端同步、不變更正式站或部署。
