# 觀護人學習平臺｜Probation Study Desk

> 以臺灣司法特考三等觀護人為核心的開源自主學習網站：從考古題練習、申論作答、學習排程，到訂正、回想與學習紀錄，讓「讀過」逐步變成「寫得出來」。

[**GitHub Pages**](https://leokychen.github.io/probation-study-desk/) · [**Cloudflare 正式站**](https://probation-study30-test.pages.dev/) · [**備考書桌**](https://leokychen.github.io/probation-study-desk/study-desk/) · [**學習管理**](https://leokychen.github.io/probation-study-desk/lectures/) · [**申論評分參考**](https://leokychen.github.io/probation-study-desk/law-scoring/) · [**今日題組**](https://leokychen.github.io/probation-study-desk/law-scoring/rounds.html) · [**讀書計畫**](https://leokychen.github.io/probation-study-desk/law-scoring/plan.html) · [**律師・司法官備考**](https://probation-study30-test.pages.dev/lawyer-judge/) · [**更新紀錄**](CHANGELOG.md) · [**Releases**](https://github.com/LeoKYChen/probation-study-desk/releases) · [**問題回報**](https://github.com/LeoKYChen/probation-study-desk/issues)

**專案性質：** 個人開發、維護的學習輔助工具，**非**考選部、司法院或其他機關的官方網站。參考答案、AI 評語與自行記錄的分數都不是國家考試正式閱卷結果。

## 主要功能

| 入口 | 可以做什麼 |
| --- | --- |
| [**備考書桌**](study-desk/) | 保存多次作答、評語、訂正、再次回想與 Markdown 筆記；搭配函授已學主題、弱點及選題理由安排練習 |
| [專業科目練習](professional/) | 考古題、每日 30 分鐘、四格申論草稿、答案核對、複習與練習月曆；可從月曆接續舊日期練習，12/11 起以核心190題動態選題、支援短練與同日追加；法律科目可切換「申論結構教練」（爭點 → 標題骨架 → 規範與涵攝 → 自評） |
| [v2.5 考古題練習臺](v2.5/) | 553 題選題、作答與草稿、逐題作答連結、原有／補充版本試評、AI 批改交接及備份 |
| [共同科目](common-subjects/) | 國文作文、英文與其他共同科目練習 |
| [學習管理](lectures/) | 管理函授、閱讀、複習與申論；取消原有 90 天上限，支援跨年度排程及月曆逐項編輯、部分／全部完成；依 116 年政府行政機關辦公日曆標示放假及補假，與學習進度獨立 |
| [申論評分參考](law-scoring/) | 553 題學習用評分要點；先作答或貼上答案網址，再逐列自評、查看命題者視角並複製 AI 批改文字。另有今日清單、限時練習與拆題核對、作答歷程與二刷提醒 |
| [各科重點整理](law-scoring/summaries.html) | 六科跨類科主題歸納：出題紀錄、核心內容、答題骨架與常見混淆，題號連回申論評分參考。依自評紀錄顯示優先複習的主題（弱點地圖）、失分類型與限時表現 |
| [核心350考點](law-scoring/core350.html) | 七科各 50 考點，S／A／B 分級、歷屆題源與既有進度唯讀篩選；學習使用版 |
| [今日題組](law-scoring/rounds.html) | 觀護人 190 題練 5 輪、相關類科 363 題練 3 輪（合計 2,039 題次），另每天選 1 題模擬題；各科輪流、做過可重練，每輪每天題數可調整，週日可休息且落後不累積 |
| [116 年在職讀書計畫](law-scoring/plan.html) | 打底、穩固、衝刺三階段；本週清單彙整題組、模擬題及寫題紀錄，今天／進度／計畫分頁，自訂函授或講義單元、排程、順延、預估完成日及五個檢核點 |
| [失分回想／考點回想](law-scoring/review.html) | 沒勾到的得分點與六科 178 個考點，依間隔安排複習；法律三科可先看答題骨架 |
| [通勤模式](law-scoring/commute.html) | 手機單手操作的回想卡與要點卡（六科 843 張），中斷後回到上次位置 |
| [律師・司法官備考](lawyer-judge/) | 第一試選擇題 107–115 年 2,700 題（通勤練習、刑法與刑訴章節篩選、錯題本）、第二試申論 107–114 年 199 題與考選部評分要點 185 題。入口在申論評分參考頂端的開關，預設關閉；紀錄與觀護人平臺分開保存 |
| [每日模擬題／晚間學習室](daily-simulation/) | 分科選題、計時、申論練習、AI 批改提示詞與閱讀資料 |
| [少年司法週報](juvenile-news/) | 少年司法、CRC、國際標準、法制、研究與制度動態 |
| [主動回憶](active-recall/) | 先自行回想，再檢視參考要點 |
| [116 年觀護人專題練習](dongdong-time/) | 既有題庫保留，新增內容暫停；收錄不等於逐題驗收 |
| [警察特考 108–115 年原題](police-exams/) | 指定四科、32 份官方原卷的 127 題 AI 輔助來源比對題；v2.5／備考書桌／專業科目可載入，真人逐卷校稿尚未完成 |

其他工具：[完整 JSON 備份](backup/) · [列印／PDF](print/) · [離線閱讀](offline/) · [雙 AI 協作工作臺（外部網站）](https://leokychen.github.io/multi-ai-review-desk/)

### 一次練習的建議流程

1. 在[學習管理](lectures/)安排函授、閱讀、複習與申論，並在[讀書計畫](law-scoring/plan.html)檢視本週目標；再從備考書桌、[今日題組](law-scoring/rounds.html)或每日 30 分鐘選題。
2. **先自行作答**，再核對法條、題目要求、學理與參考架構；可從題目入口開啟「申論評分參考」，逐列檢查遺漏。
3. 取得人工或 AI 回饋；有需要時使用自訂 AI 批改提示詞，或依頁面支援範圍送交外部雙 AI 工作臺。
4. **自己確認錯誤並訂正**，保留原答案與新版本，安排再次回想。
5. 定期匯出 JSON 備份；重要筆記可另外下載 Markdown 或列印。

## 2026 年 12 月更新（12/01–12/31）

依臺灣時間、GitHub 主分支與 PR 紀錄彙整，截至本次文件更新前，12 月共 28 筆提交、11 個已合併 PR；另有一個隔離實驗 QA PR（[#182](https://github.com/LeoKYChen/probation-study-desk/pull/182)）未合併，不納入正式功能。最新功能提交為 `651f641`。以下「已合併」指主分支原始碼，不等於兩站正式部署或實機驗收。

### 核心考點與學習安排

- **核心350（12/05–12/06）**：新增[核心350考點](law-scoring/core350.html)，七科各 50 個考點，支援 S／A／B 分級、未練過篩選、歷屆題源連結，以及科目與等級按鈕等寬排版。讀取既有今日題組與自評進度，不新增掌握紀錄；考點內容為學習使用版，非官方核定命題範圍。[PR #184](https://github.com/LeoKYChen/probation-study-desk/pull/184)、[#185](https://github.com/LeoKYChen/probation-study-desk/pull/185)
- **每日30分鐘核心190題（12/11）**：新日期依六科接觸率、練習間隔、到期複習及參考考期動態選題，核心新題限定 108–115 年觀護人原題，完整 553 題仍可手動選題；既有已開始紀錄及較早日期的星期流程保留。新增 5／15 分鐘（保留 10／30 分鐘）、同日追加題與去重接觸率；未練習日不累積欠題。新增自評與完整寫題統計區分：完整寫題只計有完整草稿且標記完成的一般 30 分鐘題目，舊日期保留原統計口徑。自評非正式獨立申論能力。[PR #186](https://github.com/LeoKYChen/probation-study-desk/pull/186)
- **讀書計畫改版（12/12）**：今天／進度／計畫三分頁；可自訂科目、函授堂次或講義章次、時數、目標日和逐單元日期，支援一鍵排程、順延、完成／撤銷及預估完成日。已排定不等於已完成；相容既有紀錄。[PR #187](https://github.com/LeoKYChen/probation-study-desk/pull/187)
- **116 年辦公日曆（12/31 合併）**：[學習管理](lectures/)依人事行政總處[116 年辦公日曆表](https://www.dgpa.gov.tw/information?uid=30&pid=12982)標示公告假日（含補假）與週末，假日和學習狀態可同時顯示；365 個日期與 121 個放假日經逐日核對。其他年度僅標示週末，既有排程、資料格式與學習紀錄維持不變。[PR #192](https://github.com/LeoKYChen/probation-study-desk/pull/192)

### 跨裝置備份與資料安全

- **每日自評衝突復原（12/01）**：備份中心可由使用者選取同日期、同題號的衝突版本，找回自評及補強資訊；保留原答案、草稿、計時與函授進度。[PR #181](https://github.com/LeoKYChen/probation-study-desk/pull/181)
- **完整備份還原與快取修正（12/19）**：保留預設安全合併，新增經明確確認的完整備份覆蓋模式、函授堂數及觀看分鐘預覽、保護備份與衝突版本留存；修正測試 ESM 載入方式及新舊 HTML／JavaScript 快取混用。[PR #188](https://github.com/LeoKYChen/probation-study-desk/pull/188)、[#189](https://github.com/LeoKYChen/probation-study-desk/pull/189)、[#190](https://github.com/LeoKYChen/probation-study-desk/pull/190)
- **跨裝置同日不同題（12/19）**：安全合併保留同日不同題號的原題及匯入題作答，可由月曆分別查看與接續；同題不同版本仍保留衝突，重複匯入不重複新增，未開始題不算完成。[PR #191](https://github.com/LeoKYChen/probation-study-desk/pull/191)

### 資料與文件維護

- 12/01 封存 11 月每日模擬題 303 題（[封存檔](daily-simulation/archives/2026-11.json)）；12/01、12/19 更新每日模擬題及修復離線產物。查核時主分支每日模擬題共 322 題，最新題目日期為 12/18。
- 12/06 同步少年司法週報及離線產物；截至查核時，主分支最新一期為 12/06。12/28 回報的 GitHub HTTP 401 同步異常尚無後續成功提交可證實已排除，需另行檢查同步憑證及流程。
- 12/02 新增[完整開發歷程](DEVELOPMENT_HISTORY.md)，涵蓋 2026/06/28–12/02，區分主線、實驗、封存與正式發布。[PR #183](https://github.com/LeoKYChen/probation-study-desk/pull/183)

### 測試與部署

- 12/31 功能主線 `651f641` 的 [All checks](https://github.com/LeoKYChen/probation-study-desk/actions/runs/52861591980)、[凍結契約檢查](https://github.com/LeoKYChen/probation-study-desk/actions/runs/52861591914)及[隔離 Cloudflare 預覽站](https://github.com/LeoKYChen/probation-study-desk/actions/runs/52861591906)成功。
- 本次查核可確認的最近一次 Cloudflare 正式發布為 12/12 的 `2e63a97`（[正式部署與線上驗證](https://github.com/LeoKYChen/probation-study-desk/actions/runs/48947929863)）；12/19 及 12/31 功能已合併，但相關自動流程的正式發布步驟被跳過（[12/31 流程](https://github.com/LeoKYChen/probation-study-desk/actions/runs/52861591912)）。待明確核准後按[安全發布流程](docs/RELEASE_READINESS_20261023.md)手動部署。
- 未重新進行實體 iPhone、iPad 與已安裝離線版完整驗收。跨裝置資料操作前仍應匯出保護備份。

## 2026 年 11 月更新（11/01–11/30）

以下依 11 月的 GitHub 主分支提交整理主要功能與修正；詳細變更可對照 [CHANGELOG](CHANGELOG.md) 與各 PR。**已合併 `main` 不等於 Cloudflare 已部署或實體手機已驗收**。11/14 的 `a8946e8` 為 11 月彙整時確認的 Cloudflare 發布基準；後續部署查核見上方 12 月更新。

### 11/15–11/30：今日題組與彈性讀書計畫

- **今日題組**：新增[考古題輪次練習](law-scoring/rounds.html)，觀護人 190 題共 5 輪、相關類科 363 題共 3 輪（合計 2,039 題次），每天另帶 1 題待核對的 AI 模擬題；可先列骨架、翻面對照、自評、跳過與接續。[PR #176](https://github.com/LeoKYChen/probation-study-desk/pull/176)
- **今日題組依使用回饋調整**：改成跨科輪流出題、同日題目可重練、可清除本頁紀錄；各輪每天題數可自行設定為 1–60 題，週日休息（可加開）、未練不累積欠題，以預計完成日提醒進度。[PR #178](https://github.com/LeoKYChen/probation-study-desk/pull/178)、[#180](https://github.com/LeoKYChen/probation-study-desk/pull/180)
- **116 年在職讀書計畫**：新增[讀書計畫頁](law-scoring/plan.html)，分為打底、穩固、衝刺三階段；彙整本週題組、模擬題、完整寫題紀錄，另外手動記錄心理學函授堂數、四科講義重讀，並可自訂五個檢核點日期。[PR #179](https://github.com/LeoKYChen/probation-study-desk/pull/179)、[#180](https://github.com/LeoKYChen/probation-study-desk/pull/180)
- **每日 30 分鐘優先新題**：週一至週六優先安排當日科目尚未實際練過的觀護人考古題；自動配題但沒有計時、草稿或自評，不算已練過。舊題仍可從複習清單手動安排。[PR #177](https://github.com/LeoKYChen/probation-study-desk/pull/177)
- **週報與離線內容維護**：11 月持續更新每日資料、少年司法週報及離線來源；11/29 有從週報標準 JSON 同步網頁與離線閱讀資料的主分支提交。這屬資料與產物同步，並非新題目或法學內容全部通過人工驗收。[11/29 提交](https://github.com/LeoKYChen/probation-study-desk/commit/b28f02ad90d605708455757b0bdc586cec9547e3)

### 11/01–11/14：申論回饋、重點整理與通勤複習

- **命題者視角覆蓋 553 題**：先完成觀護人六科，再補齊相關類科；題幹要求、命題結構與命題意圖分層顯示，並修訂部分評分要點。拆解屬學習用分析，不能視為官方閱卷標準。[PR #128](https://github.com/LeoKYChen/probation-study-desk/pull/128)–[#148](https://github.com/LeoKYChen/probation-study-desk/pull/148)
- **AI 國考教練與手機作答**：每日 30 分鐘的 AI 批改提示詞改為較精簡、掌握度導向的三輪教練；手機版批改模式改成卡片，並支援逐題保存「我的作答連結」。[PR #122](https://github.com/LeoKYChen/probation-study-desk/pull/122)、[#127](https://github.com/LeoKYChen/probation-study-desk/pull/127)
- **月曆與歷史練習**：空白草稿不再被誤判為已有作答紀錄，且可從月曆返回指定日期接續當日練習。[PR #150](https://github.com/LeoKYChen/probation-study-desk/pull/150)、[#152](https://github.com/LeoKYChen/probation-study-desk/pull/152)
- **律師・司法官備考併入本站**：整站放在 `lawyer-judge/`，從申論評分參考頂端的開關進入，預設關閉。律司的紀錄一律存在 `lj::` 開頭的鍵，不會覆蓋觀護人的紀錄。選擇題新增通勤練習（一次 20 或 30 題，中途離開可續做）及刑法、刑訴章節篩選；仍在錯題本的刑法、刑訴條文與章節，會顯示在本站重點整理頁的「優先複習」。[PR #171](https://github.com/LeoKYChen/probation-study-desk/pull/171)、[#172](https://github.com/LeoKYChen/probation-study-desk/pull/172)、[#173](https://github.com/LeoKYChen/probation-study-desk/pull/173)
- **今日清單**：申論評分參考最上方，可收合；列出到期的回想卡、到二刷日的題目及一題建議新題。[PR #169](https://github.com/LeoKYChen/probation-study-desk/pull/169)
- **作答歷程與二刷**：按「存成一次紀錄」保存分數、用時與拆題步數；低於 60 分隔 7 天、60 到 79 分隔 14 天提醒重寫。[PR #168](https://github.com/LeoKYChen/probation-study-desk/pull/168)
- **限時練習與拆題核對**：依配分計時（每 1 分 1.2 分鐘，含拆題 3 分鐘），時間到只提醒；可與命題者視角的作答動作逐步核對。[PR #162](https://github.com/LeoKYChen/probation-study-desk/pull/162)
- **弱點地圖**：重點整理頁每科上方的「優先複習」，另顯示失分類型（刑法、刑訴、少事法）與限時表現。需要先有自評紀錄才會出現內容。[PR #153](https://github.com/LeoKYChen/probation-study-desk/pull/153)、[#161](https://github.com/LeoKYChen/probation-study-desk/pull/161)、[#170](https://github.com/LeoKYChen/probation-study-desk/pull/170)
- **答題骨架**：刑法、刑訴與保安處分、少事法共 72 個考點各一行骨架，考點回想可先「看骨架」。[PR #157](https://github.com/LeoKYChen/probation-study-desk/pull/157)、[#160](https://github.com/LeoKYChen/probation-study-desk/pull/160)
- **考點回想、通勤模式與要點卡**：六科 178 個考點可間隔複習；通勤模式提供手機單手操作與中斷續讀，要點卡涵蓋六科 843 張。[PR #154](https://github.com/LeoKYChen/probation-study-desk/pull/154)、[#155](https://github.com/LeoKYChen/probation-study-desk/pull/155)、[#163](https://github.com/LeoKYChen/probation-study-desk/pull/163)
- **申論結構教練（第一階段）**：每日 30 分鐘的法律科目可切換為四階段結構訓練，紀錄存在既有的每日紀錄內。[PR #164](https://github.com/LeoKYChen/probation-study-desk/pull/164)–[#166](https://github.com/LeoKYChen/probation-study-desk/pull/166)
- **六科主題整理**：[各科重點整理](law-scoring/summaries.html)跨類科歸納歷屆題目、考點、答題骨架及常見混淆。[PR #149](https://github.com/LeoKYChen/probation-study-desk/pull/149)

**測試與發布界線：** 11 月多項新功能已有自動化與 Chromium 測試，部分曾依 iPhone 使用回饋調整，但 WebKit／實體手機、已安裝離線版升級與 Cloudflare 後續版本仍須逐項驗收。律司選擇題章節依條號與關鍵字自動歸類，未經人工審定。12/1 的每月題庫封存與跨裝置自評衝突復原屬 **12 月變更**，不列入本月功能成果。

### 既有功能與操作

- **學習管理**：原「函授管理」改名，網址仍為 `lectures/`。可輸入預排天數或結束日期，支援超過 90 天及跨年度安排；點選月曆日期新增、編輯函授／閱讀／複習／申論項目，記錄完成比例、實際分鐘、重點疑問及複習標記。重新排程保留已編輯項目；完成狀態不會自動填入實際學習時間。另修正手機日期欄位溢位。見 [操作說明](docs/LEARNING_MANAGEMENT_20261027.md)。
- **申論評分參考**：`law-scoring/` 已收錄 553 題，包含觀護人六科 190 題及相關類科 363 題。可依「類科 → 科目 → 題目」選題；先作答（可寫在頁面、紙上或其他網站並貼上作答網址），再展開要點逐列自評並複製 AI 批改文字；沒勾到的得分點會成為「失分回想卡」。法律題的法規核對標示與學科題待對照教材的狀態須依逐題資料確認；**收錄不代表逐題人工核定**。
- **自動試評保留兩版**：v2.5 原有版本涵蓋既有 426 題；觀護人 108–115 年六科另有 190 題補充版本。答案與草稿共用，兩版試評、人工調分及回饋分別保存，切換版本不會自動重評。可用 [190 題試評清單](v2.5/probation-trial-review.html) 比較；該清單的試用不寫入正式練習紀錄。警察特考 127 題不在原有 426 題自動試評範圍內。
- **逐題作答連結**：v2.5 可為每題保存一個外部作答連結；申論評分參考亦有自己的作答網址欄。兩處屬於不同模組的本機紀錄。
- **保存與 AI 交接修正**：v2.5 寫入失敗時顯示尚未保存，備份中心顯示本機儲存空間用量；每日題庫快取移至 Cache Storage。雙 AI 評語回傳新增重新開啟原頁後補寫回的流程，仍需確認作答版本並搭配相容的外部工作臺。

### 題數與評量範圍

| 模組／機制 | 目前範圍 | 使用界線 |
| --- | --- | --- |
| v2.5／備考書桌／專業科目選題 | 既有 426 題＋警察特考 127 題，共 553 題 | 專業科目每日練習依當日科目選題，警察原題待人工逐卷複核 |
| v2.5 原有版本自動試評 | 既有 11 科 426 題 | 數字代表辨識的論述線索，尚未經專家答案集校準 |
| v2.5 觀護人補充版本試評 | 108–115 年六科 190 題 | 保留原有版本，逐題列出參考綱要與來源限制 |
| 申論評分參考 | 553 題 | AI 草擬要點、本人勾選自評；學科內容仍待教材核對 |
| 今日題組（練習次數，非新題數） | 觀護人 190 題 × 5 輪＋相關類科 363 題 × 3 輪＝2,039 題次 | 每輪可調整每日題數，模擬題另計；完成 2,039 題次不等於 2,039 道不同題目 |

**不同頁面的配分不完全相同**：申論評分參考的法律題採 20／25／35／20，學科題採 20／30／30／20；v2.5 完整 AI 批改提示詞的法律科目採 20／25／35／20，非法律科目維持 30／25／25／20。答題方向模式不評分，其他模組依各自頁面設定。上述均為學習工具的設計，非觀護人考試官方配分。

## 維護方向與凍結基準

使用者已核定 A–N 功能路線：核心練習、備考書桌、少年司法週報、AI 批改交接及備份／離線維持既有服務；部分題庫和雲端同步暫停，知識關聯圖及舊版 UI 封存，v2.7 法律檢索與 JCIS 分離處理。當時特許擴充的題庫範圍為警察特考歷屆官方原題；後續已合併的學習管理、試評及練習調整見上方 11、12 月更新與主分支提交。2026-10-23 已將其 127 題整合到 `main`（[PR #71](https://github.com/LeoKYChen/probation-study-desk/pull/71) 已合併）；原有 426 題 ID 保留，v2.5、備考書桌與專業科目練習皆可載入 **553 題**。**32 份試卷仍待真人逐卷核稿**，現階段的 AI／官方 PDF 來源比對不得視為人工驗收。

詳見 [穩定版凍結及安全整併計畫](docs/STABILITY_FREEZE_20261023.md)與 [決策 Issue #77](https://github.com/LeoKYChen/probation-study-desk/issues/77)。凍結前 `main` 的可追溯還原點是 `archive/stability-baseline-20261023`；**此分支不包含使用者瀏覽器中的私人學習紀錄**。任何程式合併、部署及 Release 仍須獨立完成 CI 與人工驗收。

## 使用中的功能界線與注意事項

- **備考書桌採本機保存**：作答版本與回想等記錄主要存於瀏覽器 IndexedDB；跨裝置自動雲端同步目前暫緩。不同裝置需由使用者手動備份／匯入。
- **不同模組不會自動合併紀錄**：從舊練習頁面接入書桌，需要使用者確認匯入，並保留來源及版本差異。
- **三種評量機制分開使用**：v2.5 自動試評辨識答案中的論述線索；申論評分參考由本人逐列勾選自評；外部 AI 批改產生待查證的文字回饋。三者的分數和結果不能互相視為正式成績。
- **AI 是輔助，不是官方閱卷**：「複製批改提示詞」與獨立雙 AI 工作臺是不同機制；外部 API 金鑰與模型費用由使用者自行管理。回傳評語不等於已完成法條或考古題來源查證。
- **學習追蹤不是能力診斷**：書桌的弱點分類、自評回想變化及選題推薦，依本人確認與既有紀錄運作，不推定正式考試分數。
- **考科重點地圖尚非 Obsidian 式關聯圖**：原有 v2.5 版是文字／列表介面；「完整重點整理」展開區和「補強清單」目前暫時隱藏視覺呈現，未刪除相關原始資料。
- **題庫品質需分級理解**：題目已收錄、程式測試通過、官方題源核對、法規正確性及國考申論品質驗收，不是同一件事。

GitHub Pages 從 `main` 根目錄發布。Cloudflare 使用獨立的發布流程，程式修正需經手動部署與驗收。兩站的發布結果以各自的 [GitHub Actions 紀錄](https://github.com/LeoKYChen/probation-study-desk/actions) 與網站實測為準。截至 2026-12-31 查核，可確認 Cloudflare 正式站已對 12/12 的 `2e63a97` 完成[發布及驗證](https://github.com/LeoKYChen/probation-study-desk/actions/runs/48947929863)；其後功能須依上方部署狀態確認，不以流程整體綠燈推定發布成功。

## 學習資料、隱私與備份

網站不要求註冊帳號，主要在目前的瀏覽器保存作答、草稿、自評和學習進度。依模組不同，使用 `localStorage`、`sessionStorage` 或 `IndexedDB`。

- **GitHub Pages 與 Cloudflare、不同瀏覽器和不同裝置，不會自動同步紀錄。** 請定期從 [備份中心](backup/) 或對應模組匯出 JSON，確認備份檔實際保存；匯入前預覽資料差異。
- **申論評分參考的紀錄**（`lawScoring.v2`、失分回想卡、考點回想、要點卡、今日題組、讀書計畫）已納入[備份中心](backup/)的 JSON 匯出；外部作答文件仍需自行保存。同一題在兩台裝置都有紀錄時，預設安全合併不會合併作答歷程，以本機為主，另一份保留在「衝突版本」。每日30分鐘的同日不同題可安全追加並分別接續；同日同題自評可經確認從衝突版本復原。備考書桌的 IndexedDB 紀錄請使用書桌自己的 JSON 匯出。
- **已核對的合併修復備份**：備份中心提供明確選擇「採用完整備份版本」，預覽各模組還原前後（含函授完成堂數與觀看分鐘），下載並確認保護備份、關閉其他分頁後才能執行。此模式以備份覆蓋其包含的模組（包括該模組內本機獨有的內容），未包含的模組及其他網站資料不受影響；一般匯入仍預設安全合併。
- **律師・司法官備考的紀錄另外保存**：請在 [`lawyer-judge/backup/`](lawyer-judge/backup/) 匯出；離線資料也要在律司頁面另外下載。
- 清除網站資料、切換裝置或使用無痕模式，可能使本機作答無法恢復；**GitHub Release 或原始碼 ZIP 不包含個人學習資料**。
- 請勿輸入或傳送**可識別少年個案、公務秘密、機密卷證、密碼或 API 金鑰**；也不得把私人備份公開貼至 Issues、PR 或儲存庫。
- 在 HTTPS 網站使用的 PWA 離線快照、GitHub 原始碼 ZIP 和本機 `study-desk/`，支援範圍不同；備考書桌不能直接以 `file://` 開啟使用。

## 開發與文件

本專案主要是 HTML／CSS／JavaScript 靜態頁面，**網站本身不需要打包**：GitHub Pages 直接發布 `main` 的檔案。少年司法週報另採 React、TypeScript 與 Vite，原始碼在 `juvenile-news/source/`。

開發環境需 **Node.js 22.13.0 以上及 Python 3**；根目錄檢查不需先執行 `npm install`。本機預覽可在根目錄啟動 HTTP 伺服器：

~~~bash
git clone https://github.com/LeoKYChen/probation-study-desk.git
cd probation-study-desk
npm test        # 執行不需瀏覽器的檢查
python3 -m http.server 8781
# 開啟 http://localhost:8781/；備考書桌在 /study-desk/
~~~

只有修改少年司法週報的 React 原始碼時才需要編譯，且必須在 `juvenile-news/source` 資料夾內執行；**不要在根目錄執行 `vite build`**，以免覆蓋根目錄的 `docs/` 文件：

~~~bash
cd juvenile-news/source
npm install
npm run check
npm run build   # 產物在 juvenile-news/source/docs/，確認後再複製到 juvenile-news/
~~~

每週新增週報不必編譯，請依 [週報說明](juvenile-news/README.md) 使用 `scripts/weekly-import.cjs`。瀏覽器端到端測試（`verification/*browser*.cjs`、`e2e-*.cjs`）需另行安裝 Playwright，由 GitHub Actions 執行。

維護與驗收文件：

- [詳細功能、技術、資料維護及品質原則](docs/PROJECT_GUIDE.md)
- [備考書桌使用與測試說明](study-desk/README.md)
- [學習管理操作、資料相容與驗證](docs/LEARNING_MANAGEMENT_20261027.md)
- [觀護人 190 題兩版試評與資料保存](docs/probation-trial-versions.md)
- [申論評分參考的框架與來源說明](docs/LAW_SCORING_REFERENCE.md)（含早期提案文字；目前合併範圍見本 README 與主分支）
- [變更紀錄：CHANGELOG](CHANGELOG.md)
- [GitHub Release 發布與回復指引](docs/RELEASE_PROCESS.md)
- [2026-10-23 穩定版部署、驗收與未完成事項](docs/RELEASE_READINESS_20261023.md)
- [32 份官方原卷人工核稿清單](police-exams/reviews/OFFICIAL_32_PAPER_CHECKLIST.md)
- [2026-10-22 整理前 README 完整快照](docs/README_ARCHIVE_2026-10-22.md)

如欲回報程式錯誤、功能建議或題庫勘誤，請至 [GitHub Issues](https://github.com/LeoKYChen/probation-study-desk/issues)，盡可能附頁面、重現步驟、題目年度與可核實的來源。對於未核對的考古題、法條、判決、研究或 AI 引據，不應標示為已驗收。

## 版本與授權

全站版本依 [發布指引](docs/RELEASE_PROCESS.md) 驗收並以日期命名。已封存的版本可從 [Releases](https://github.com/LeoKYChen/probation-study-desk/releases) 與 [Tags](https://github.com/LeoKYChen/probation-study-desk/tags) 查閱。`v2.5`、`v2.5.4` 是子模組版本。

本專案中可合法授權的原創程式碼以 [LICENSE](LICENSE)（GPL-3.0-only）為準。政府試題、新聞、學術文獻、外部教材和第三方圖片不會因收錄於此儲存庫而自動適用相同授權，須依各自原始來源確認。

---

維護者：[LeoKYChen](https://github.com/LeoKYChen) · [儲存庫](https://github.com/LeoKYChen/probation-study-desk) · **文件更新：2026-12-31（彙整 2026 年 12 月）**
