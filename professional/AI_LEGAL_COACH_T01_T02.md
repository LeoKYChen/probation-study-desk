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

### 在自己的電腦執行瀏覽器驗收

請從本專案的**隔離實驗分支**執行，避免把原型誤認為正式站功能：

```sh
git clone --depth 1 --single-branch --branch experiment/study30-ai-legal-coach-t01-t02-20261201 https://github.com/LeoKYChen/probation-study-desk.git probation-study-desk-ai-coach-qa
cd probation-study-desk-ai-coach-qa
node --version
npm install --no-save --package-lock=false playwright
npx playwright install chromium webkit
node verification/study30-ai-legal-coach-browser.cjs .
```

- 建議在獨立測試目錄執行上述複製命令，不使用平常存有作答紀錄的工作目錄。專案要求 Node.js 22.13.0 以上。`playwright` 是獨立瀏覽器測試所需的額外依賴，沒有加入正式站打包內容。
- 在部分 Linux 電腦，Playwright 可能另需瀏覽器系統函式庫；依其實際錯誤訊息安裝，不要為測試而更動正式部署設定。
- 腳本會啟動僅綁定 `127.0.0.1` 的暫存 HTTP 伺服器、使用全新瀏覽器 context、以 Playwright 時鐘模擬 `2026-11-13 08:00 +08:00` 的刑法練習；**不必修改作業系統日期**，也不會碰觸日常瀏覽器內的學習紀錄。
- 預期有四行 `PASS`：Chromium／WebKit × 根目錄網址／`/probation-study-desk/` 子目錄網址。若缺少任一行或程序非零結束，不能標成通過。

腳本驗證項目：

| 項目 | 預期結果 |
| --- | --- |
| 預設關閉 | 無 `aiLegalCoach=mock` 時沒有原型區塊 |
| 題目來源隔離 | 今日刑法題目取自每日練習；自由選科切到心理學不會替換教練題目 |
| 第 1–4 階段 | 草稿不足時按鈕不可按；達門檻後才出現固定示範追問；換階段會重新套用門檻 |
| 避免誤認為 AI 批改 | 頁面明示固定示範內容，未連線 AI、未查法條 |
| 保存邊界 | `aiLegalCoachV1`／既有 `aiReviewTexts` 不因示範操作寫入當日練習紀錄 |
| 網路邊界 | 操作期間無 POST 請求 |
| 手機排版 | 320px、390px 視窗沒有全頁水平溢位 |
| 不相干科目 | 犯罪學等非法律科目仍使用原本結構教練，不顯示此原型 |
| JavaScript 錯誤 | 沒有未處理的頁面錯誤 |

### 人工補充驗收（自動化沒有涵蓋）

1. 在測試用、無真實個案資料的瀏覽器設定檔中操作。確認鍵盤 Tab 順序可抵達「顯示模擬追問」「複製外部 AI 追問提示詞」，焦點清楚可見。
2. 使用螢幕閱讀器確認「結構自查提示」與「值得自己回答的兩個追問」各自對應正確清單；放大文字後再次檢視按鈕與提示詞文字方塊。
3. 從複製功能的手動備援路徑檢查提示詞可選取、複製，並確認警示禁止貼入少年個案、卷證與個資。
4. 在測試資料中另行完成一個原本的 30 分鐘練習，重新載入後確認草稿、階段、計時及 JSON 備份沒有受到原型影響；此項需人工核對，腳本僅做 AI 欄位未寫入的檢查。

### 驗收紀錄規則

把以下狀態分開報告，不可把 Node 測試的成功當成瀏覽器驗收成功：

- `npm test`：記錄通過數與執行日期。
- `study30-ai-legal-coach-browser.cjs`：記錄 Chromium、WebKit 各兩種網址路徑的實際輸出；缺少瀏覽器或環境禁止下載時標為**阻擋／未執行**。
- 人工鍵盤、螢幕閱讀器與保存／備份檢查：逐項記錄通過、失敗或尚未執行。
- 任一項失敗先保留重現步驟、瀏覽器版本與螢幕寬度，不要直接合併 `main` 或開啟正式功能。

## 安全與邊界

- 示範回饋完全固定，不分析答案內容、不確認任何法律條文，也不提供百分制評分。
- 僅在法律科、30 分鐘結構模式、未完成、題目存在且本階段草稿達最低門檻時顯示。
- 不能藉由示範回饋解鎖原本的階段；`readyForPhase()` 照常運作。
- 「複製提示詞」只操作使用者自己的剪貼簿，不傳送網路；**自行貼至外部 AI 前必須去除個資、未公開卷證及真實少年個案資料**。
- 未建立後端、不使用模型金鑰、不開啟雲端同步、不變更正式站或部署。
