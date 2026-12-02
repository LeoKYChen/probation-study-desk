# 觀護人學習平臺｜開發歷程（Development History）

> 歷史整理基準：2026-12-02（Asia/Taipei）；第二次整理補入早期對話與 Git 提交證據。本文件是可追溯的專案史，而非新功能規格、即時部署狀態或正式 Release 公告。專案為個人開源學習工具，非政府機關官方網站。

[目前功能與操作](README.md) · [逐項變更](CHANGELOG.md) · [PR 歷史](https://github.com/LeoKYChen/probation-study-desk/pulls?q=is%3Apr) · [main 提交](https://github.com/LeoKYChen/probation-study-desk/commits/main/) · [Releases](https://github.com/LeoKYChen/probation-study-desk/releases)

## 1. 起源與核心理念

專案起初以「觀護人練習臺」為名，面向司法特考三等觀護人的歷屆試題與申論練習，逐步加入每日練習、學習管理、反覆回想、研究閱讀與 AI 輔助訂正。目標不是追求題量或自動分數，而是把「讀過」轉化為「寫得出來」，建立選題、作答、核對、訂正、再回想的完整循環。

開發史反覆出現四項需求：手機與電腦都能使用、歷史學習紀錄不因改版遺失、題源與回饋可信、內容能持續維護。後期因應在職備考，加入彈性讀書計畫與通勤練習，避免把排定任務誤認為已完成學習。

### 查證方法與狀態用語

- 主要依據：GitHub 歷代 README、CHANGELOG、PR、main 提交、凍結決策及發布驗收文件；部分 Apps Script 執行結果及使用者回報另標示來源層級。
- 日期以臺灣時間或文件明載的日期呈現；區間表示開發期，不代表同一天全部合併。早期提交搜尋不等於全 Git 歷史掃描。早期聊天資料為重新檢索到的歷史對話摘錄及當時的助理回報，並非完整逐字稿；已能交叉核對者附 Git SHA。
- **已合併**：有 main 提交或文件可追溯；**已發布**：有特定 Release／部署證據；**已測試**：僅指明載的測試範圍；**實驗／草稿**：尚未合併或驗收；**暫停／封存**：保留資產但不等於功能上線。
- 部分舊 CHANGELOG 標題仍寫「待合併」，後來已由 main 提交或 README 確認整合；不以歷史草稿的標籤取代後續狀態。
- 不收錄私人作答、個人備份、API 金鑰、個案卷證或其他敏感資訊。本文件也不取代逐題人工核稿及最新站點驗收。

## 2. 開發時間軸

| 時期 | 主要里程碑 | 證據與界線 |
| --- | --- | --- |
| 2026-06-28 至 09-15 | 建站前史：備考主線、知識庫／知識地圖、讀書規劃 Skill、晚間摘要、AI 備考助理 | 歷史對話摘錄；不等同網站已建成 |
| 09-29 至 09-30 | 已有 190 題 GitHub Pages 正式站；漸進提示、相關類科擴充及漏題修復，合成 426 題 | [提示提交](https://github.com/LeoKYChen/probation-study-desk/commit/218e4bf194577ff3bd6e98f914dc5514f4e513e1)、[擴充提交](https://github.com/LeoKYChen/probation-study-desk/commit/66a83cb5cf422e8fe6a15dd877934866a2255972)、[修復提交](https://github.com/LeoKYChen/probation-study-desk/commit/628d5ffae02d312a7ee16c2942bcd300c1782c57)；首建時間仍待查 |
| 10-03 至 10-05 | v2.0 README、v2.4 上傳與固定 preview | [v2/README.md 建立提交](https://github.com/LeoKYChen/probation-study-desk/commit/d3c2a8d42d8921de9d9973e960d72bf7b56b77e2)、[preview 提交](https://github.com/LeoKYChen/probation-study-desk/commit/73dfe989b191af988ca66d22dabaa28ed8028f29)；10/09 README 明載 10/05 整理完成 |
| 10-07 至 10-09 | v2.5 與每日模擬題、自動參考評分、逐點核對 | [10/09 README](https://github.com/LeoKYChen/probation-study-desk/blob/1e1259ba8266/README.md) |
| 10-15 至 10-18 | 每日30分鐘、共同科目、四格草稿、AI 提示詞、作文與多站整合 | [PR #1–#40](https://github.com/LeoKYChen/probation-study-desk/pulls?q=is%3Apr+created%3A2026-10-15..2026-10-18)；部分為獨立預覽 |
| 10-18 至 10-22 | 函授管理、週報修復、霧藍書房 UI、備考書桌、雙 AI 交接 | [10/22 README 快照](docs/README_ARCHIVE_2026-10-22.md)、[CHANGELOG](CHANGELOG.md) |
| 10-23 至 10-24 | 553 題整合、A–N 凍結、安全發布、v2026.10.0、iPhone 核心驗收 | [#71](https://github.com/LeoKYChen/probation-study-desk/pull/71)、[#78](https://github.com/LeoKYChen/probation-study-desk/pull/78)、[#82](https://github.com/LeoKYChen/probation-study-desk/pull/82)、[#90](https://github.com/LeoKYChen/probation-study-desk/pull/90) |
| 10-25 至 10-31 | 儲存防護、全科試評、申論評分參考、學習管理、回想卡；IndexedDB／同步及學習島實驗 | [#98–#120](https://github.com/LeoKYChen/probation-study-desk/pulls?q=is%3Apr+created%3A2026-10-25..2026-10-31)；不將實驗視為正式版 |
| 11-02 至 11-08 | 新聞分檔、三輪 AI 教練、553 題命題者視角 | [#121](https://github.com/LeoKYChen/probation-study-desk/pull/121)、[#124](https://github.com/LeoKYChen/probation-study-desk/pull/124)、[#148](https://github.com/LeoKYChen/probation-study-desk/pull/148) |
| 11-09 至 11-14 | 歷史月曆、六科整理、弱點地圖、通勤模式、結構教練、律司模組 | [#149–#174](https://github.com/LeoKYChen/probation-study-desk/pulls?q=is%3Apr+created%3A2026-11-08..2026-11-14)；11/14 有 Cloudflare 發布紀錄 |
| 11-15 至 11-30 | 今日題組、在職讀書計畫、彈性進度、離線與週報同步 | [#176–#180](https://github.com/LeoKYChen/probation-study-desk/pulls?q=is%3Apr+created%3A2026-11-15..2026-11-30)、[11/29 提交](https://github.com/LeoKYChen/probation-study-desk/commit/b28f02ad90d605708455757b0bdc586cec9547e3) |
| 12-01 至 12-02 | 月份封存、跨裝置自評復原、README 更新；BYOK 法學教練隔離 QA | [#181](https://github.com/LeoKYChen/probation-study-desk/pull/181)、[#182](https://github.com/LeoKYChen/probation-study-desk/pull/182) |

## 3. 第一階段：備考工具前史、早期練習臺與 v2.5（6 月下旬至 10 月上旬）

### 3.1 建站前史（尚非網站開發）

以下為歷史對話摘錄所支持的學習需求與工具規劃，不能據此主張已有網站程式或正式部署：

| 日期（臺灣時間） | 需求與產物 |
| --- | --- |
| 06/28 | 確立觀護人考試為主要學習目標，程式學習為副線；計畫須保留因應工作負荷的彈性。 |
| 07/23 | 116 年觀護人 Master Plan 知識庫：108–114 年逐題考點、出處、高頻統計、命題趨勢、優先順序、Markdown；規劃可延伸律司與薦任升等的知識地圖、核心法條／理論與跨科連結。 |
| 07/30 | 確立晚間 21:00 司法／少年司法摘要及每日申論題需求，涵蓋國際準則、犯罪學、心理學、諮商與治療。這是後來晚間學習室內容供應的前置需求，不證明當時已串接 GitHub。 |
| 07/31 | 當時助理回報交付「觀護人考試讀書規劃 Skill v0.1」，包含規劃規則、科目地圖、輸出模板、學習狀態與週誌；尚非網站版本。 |
| 08/17 | 討論函授、薄筆記、閉書回想、列答題骨架及完整寫題的學習流程，為後續學習管理與主動回憶設計提供背景。 |
| 09/15 | 依 09/14 23:25 UTC（臺灣時間翌日）對話，規劃以觀護人備考為主、AI 為輔的十週自學路線，包括 Skill、HTML／前端複習工具及 GitHub Pages；自動化延後至流程穩定。屬規劃，非上線證據。 |

### 3.2 9 月 29 日：首批可追溯的正式站與互動需求

- 09/29 下午：使用者回報完成 GitHub 檔案上傳及 Pages 設定；當時助理回報正式站已有 `index.html`、`questions.js`、108–115 年六科 190 題、作答保存及初評功能。這是目前找到最早的網站部署對話證據，並非已確認的首次建站日期。
- 隨後使用者要求提示放在「待複習」星號旁，以驚嘆號表示、點擊才展開。助理回報實作三層漸進式提示、切題收合及新版 HTML；Git 提交 [218e4bf19457](https://github.com/LeoKYChen/probation-study-desk/commit/218e4bf194577ff3bd6e98f914dc5514f4e513e1)（Implement hint panel and toolbar actions，09/29 15:31 臺灣時間）確認 `index.html` 的提示／工具列改動。逐題刷題王引導及年度試卷備援也見同日對話回報；未另查當時網站實際渲染結果。

### 3.3 9 月 29 日晚至 30 日凌晨：相關類科擴充與第一次已知漏題事件

使用者要求將心理測驗員、心理輔導員、家事調查官與觀護人重疊科目納入正式站。Git [66a83cb5cf42](https://github.com/LeoKYChen/probation-study-desk/commit/66a83cb5cf422e8fe6a15dd877934866a2255972)（Expand question bank with related judicial exam classes，09/29 23:29 臺灣時間）確認改動 `index.html` 與 `related-questions.js`。當時助理回報題庫從觀護人 190 題增加至 242 題（新增 52 題），並有題源類科篩選器。

然而，原有 374 題版本中的 184 題相關類科題遭遺漏。當時回報已找回資料，合併後組成如下：

| 題源類科 | 題數 |
| --- | ---: |
| 觀護人 | 190 |
| 監獄官 | 96 |
| 監所管理員 | 24 |
| 薦任升等（矯正） | 64 |
| 心理測驗員／心理輔導員／家事調查官相關科目 | 52 |
| **合計** | **426** |

[628d5ffae02d](https://github.com/LeoKYChen/probation-study-desk/commit/628d5ffae02d312a7ee16c2942bcd300c1782c57)（Restore correctional exam question banks，09/30 00:13 臺灣時間）確認修復提交及 `index.html`、`questions.js` 改動。當時對話說明修復版本仍待發布授權；不能把提交時間當作修復已部署時間。10/09 README 已記載 426 題，提供後續交叉證據。

此事件說明早期題庫擴充已有覆蓋既有資料的風險。從歷史經驗看，後來穩定 ID、增量整合、題源核對及保留舊資料的設計原則有實際背景；這是回顧性分析，不是當時明示的全部因果。

### 3.4 10 月 3–9 日：v2、v2.4、固定測試站與 v2.5

- 10/03：Git [d3c2a8d42d89](https://github.com/LeoKYChen/probation-study-desk/commit/d3c2a8d42d8921de9d9973e960d72bf7b56b77e2) 確認建立的是 `v2/README.md`，提交訊息包含「2.0版練習臺」，不是根目錄 README。檔案正文讀回為空白，不能重建所有 v2.0 功能。
- 10/04：歷史對話中使用者要求保留 `v2.4/reference-notes/` 完整目錄，確認共 32 檔（reference-notes 7 檔）；助理回報 v2.4 網頁已上線且原站與 `/v2/` 不變。當時每日模擬題仍連獨立測試站，另規劃固定來源同步、檢查及發布。這是當時回報，不是本次重新驗收。
- 10/04 22:57 的 [73dfe989b191](https://github.com/LeoKYChen/probation-study-desk/commit/73dfe989b191af988ca66d22dabaa28ed8028f29) 已建立 `preview/README.md`，10/09 README 再記載 10/05 建立完整固定測試站；兩者可分別理解為初始目錄提交與完成整理的歷史紀錄。
- 10/06 的「觀護人練習站3.0整合開發基準」在歷史檢索中被辨識為曾討論 2.2 刑事法練習站與 3.0 整合的文件線索。因尚未讀回全文、缺乏相應發布證據，保留為待查線索，不認定 2.2 或 3.0 已正式部署。


10/09 的 README 保留了兩代說明。早期「觀護人練習臺」已有 108–115 年考古題、爭點整理、系統初評、考科重點地圖、刷題王與阿摩參考入口。根目錄曾載入 v2.4，另有舊 `v2/`、Markdown 每日題測試目錄及 `preview/`。10/05 建立固定測試站，整理重複包裝目錄並保留正式站依賴的 v2.4。

v2.5 加入科目入口、一鍵選今日題、逐點核對、誤判回饋、補強清單及分科每日模擬題。當時記載 426 題（主題庫 374、相關題庫 52）、310 題自動參考評分待校準、每日模擬題 30 題（歷史快照，非現況）。考古題及模擬題各自備份；瀏覽器儲存與網域相互獨立。自動分數是線索辨識，而非內容正確性或官方閱卷。

10/07–08 有 v2.5 與 Apps Script 操作指南的歷史文件線索；尚未取得全文，不作部署成功證據。10/09 README 可確認 v2.5 的具體功能及 426 題規模。此後 10/09 的 [3b4e0a84e867](https://github.com/LeoKYChen/probation-study-desk/commit/3b4e0a84e867) 提交訊息記載移除 v2.4 目錄，屬歷史變更，不代表刪除瀏覽器私人作答。仍未取得最早 v1.0 的原始開發對話及首次 repo 建立時間；不補造首發日期。

## 4. 第二階段：每日學習、多模組與行動化（10 月中旬）

10/15 的 [PR #1](https://github.com/LeoKYChen/probation-study-desk/pull/1) 已合併，晚間學習室預設顯示每日模擬題，新聞介面暫隱而保留資料。其後 v2.5.4 專業練習與晚間學習室增加 30 分鐘計時、四格草稿、完整申論、AI 批改複製與評語貼回、Markdown 匯出；修正手機間距與題源標示（[#10](https://github.com/LeoKYChen/probation-study-desk/pull/10)、[#13–#19](https://github.com/LeoKYChen/probation-study-desk/pulls?q=is%3Apr+%22v2.5.4%22)、[#21](https://github.com/LeoKYChen/probation-study-desk/pull/21)）。

共同科目另建獨立模組，先試作英文、國文作文與初稿對照，作文分批增加至 120 題改編練習，後續支援循序選題、弱點回練及 AI 訂正。Staresto 英文資源曾探索從外站連結到題庫整合；[#12](https://github.com/LeoKYChen/probation-study-desk/pull/12) 的 668 題穩定 ID 品質驗收提案並非已上線題庫，後因來源／權利與驗收風險暫緩，保留外站連結（[#38](https://github.com/LeoKYChen/probation-study-desk/pull/38)）。共同科目早期 PR 見 [#2](https://github.com/LeoKYChen/probation-study-desk/pull/2)、[#24](https://github.com/LeoKYChen/probation-study-desk/pull/24)、[#27](https://github.com/LeoKYChen/probation-study-desk/pull/27)、[#28](https://github.com/LeoKYChen/probation-study-desk/pull/28)。

為解決 GitHub Pages 與 Cloudflare 版本不一、手機導覽與舊資料相容問題，陸續提出隔離鏡像、統一首頁、版面驗收、單一 JSON 備份、A4 列印、離線 ZIP 與 PWA 路線（[#29](https://github.com/LeoKYChen/probation-study-desk/pull/29) 至 [#37](https://github.com/LeoKYChen/probation-study-desk/pull/37)）。此區間含測試與待核准 PR，不能將所有階段視為當天正式發布。10/18 的 [#40](https://github.com/LeoKYChen/probation-study-desk/pull/40) 隱藏完整重點整理與補強清單的視覺區塊，不刪原始資料；當日兩站部署成功記載於 [歷史 README](docs/README_ARCHIVE_2026-10-22.md)。

## 5. 第三階段：研究內容、備考書桌與安全凍結（10/18–10/24）

- 函授管理增加自訂多科排課、月曆、行動版與備份；當時支援 7–90 天排程（[#39](https://github.com/LeoKYChen/probation-study-desk/pull/39)）。少年司法週報發生 10/18 未同步事件，後續提出獨立同步、補期與安全匯入流程（[#42](https://github.com/LeoKYChen/probation-study-desk/pull/42)、[#44](https://github.com/LeoKYChen/probation-study-desk/pull/44)–[#46](https://github.com/LeoKYChen/probation-study-desk/pull/46)）；每日模擬題訂正 9 題並增待分類審查區（[#43](https://github.com/LeoKYChen/probation-study-desk/pull/43)）。
- 曾試作考科互動關聯圖（[#47](https://github.com/LeoKYChen/probation-study-desk/pull/47)、[#48](https://github.com/LeoKYChen/probation-study-desk/pull/48)），其後封存。霧藍書房、溫暖圓體及手機按鈕／快取調整見 [#49](https://github.com/LeoKYChen/probation-study-desk/pull/49)–[#51](https://github.com/LeoKYChen/probation-study-desk/pull/51)。
- 10/22 已有備考書桌本機版：IndexedDB 保存多次作答、回饋、訂正、回想、Markdown，依函授已學內容及本人確認的弱點提供選題理由。外部 AI 回饋需確認，舊模組不自動併入。開發由單次作答轉向跨題長期學習（[書桌 README](study-desk/README.md)、[#54](https://github.com/LeoKYChen/probation-study-desk/pull/54)、[#64](https://github.com/LeoKYChen/probation-study-desk/pull/64)、[#65](https://github.com/LeoKYChen/probation-study-desk/pull/65)）。
- AI 路線由完整批改提示詞擴至不評分的答題方向、自訂各科規則，再與獨立雙 AI 工作臺交換題目及回饋；新增併發去重、答案版本核對與 iPhone 交接修正（[#52](https://github.com/LeoKYChen/probation-study-desk/pull/52)、[#53](https://github.com/LeoKYChen/probation-study-desk/pull/53)、[#57](https://github.com/LeoKYChen/probation-study-desk/pull/57)、[#60](https://github.com/LeoKYChen/probation-study-desk/pull/60)–[#70](https://github.com/LeoKYChen/probation-study-desk/pull/70)）。
- 10/23 [#71](https://github.com/LeoKYChen/probation-study-desk/pull/71) 合併：108–115 年警察特考指定四科 32 份官方原卷、127 題，原 426 題 ID 不變，v2.5 與書桌增加為 553 題；當日 `professional/` 仍 426 題，後續 README 記載亦可載入 553 題。撤回改編題充數的路線（[#55](https://github.com/LeoKYChen/probation-study-desk/pull/55)、[#63](https://github.com/LeoKYChen/probation-study-desk/pull/63)）。AI 輔助 PDF 圖文來源比對與程式核准載入不代表人工逐卷核稿。
- 10/23 A–N 凍結決策確立：保留核心服務、暫緩部分擴充、封存實驗；建立 `archive/stability-baseline-20261023` 指向 `d46ea4b219e6c8cb4fb38627662b4c79a424a932`。新增穩定性契約與受控 Cloudflare 發布（[Issue #77](https://github.com/LeoKYChen/probation-study-desk/issues/77)、[#78](https://github.com/LeoKYChen/probation-study-desk/pull/78)、[凍結文件](docs/STABILITY_FREEZE_20261023.md)）。

### 首個已核實的全站正式版本

- 2026-10-23：[v2026.10.0](https://github.com/LeoKYChen/probation-study-desk/releases/tag/v2026.10.0)，固定提交 `b924bd6e2ef12c18275e4fbf446e5ca1f7f643d1`。[#82](https://github.com/LeoKYChen/probation-study-desk/pull/82) 設定一次性固定版本發布；[Release Notes](docs/releases/v2026.10.0.md) 與發布驗收文件確認已建立。
- 10/24：使用者 iPhone 回報首頁、書桌保存、考古題、雙 AI 交接、少年司法週報五項通過；未提供精確部署 SHA、瀏覽器或 OS 版本，不等同固定 Release 全功能驗收。見 [#90](https://github.com/LeoKYChen/probation-study-desk/pull/90)、[實機驗收詳表](docs/acceptance/v2026.10.0-iphone-2026-10-24.md)。
- 當時 Cloudflare 曾因安裝瀏覽器逾時而取消發布，故 GitHub Pages 更新與 Cloudflare 發布分開驗證；取消及略過不得視為通過。見 [發布前驗收紀錄](docs/RELEASE_READINESS_20261023.md)。

## 6. 第四階段：從自動初評走向自主評量（10/25–10/31）

| 時間 | 主線功能／改進 | 來源 |
| --- | --- | --- |
| 10/25–26 | 儲存滿額提示、先寫入成功才換資料、Cache Storage 題庫快取、雙 AI 重開補寫回、刪除未引用副本、建立測試流程 | [#98](https://github.com/LeoKYChen/probation-study-desk/pull/98)、[#99](https://github.com/LeoKYChen/probation-study-desk/pull/99) |
| 10/26 | 11 科 426 題全科試評；觀護人六科 190 題另增補充試評版本，保存原版與各自回饋 | [#101](https://github.com/LeoKYChen/probation-study-desk/pull/101)、[#104](https://github.com/LeoKYChen/probation-study-desk/pull/104) |
| 10/26–27 | 新增 `law-scoring/` 190 題學習用評分要點，擴至全 553 題；外部作答網址欄位 | [#103](https://github.com/LeoKYChen/probation-study-desk/pull/103)、[#105](https://github.com/LeoKYChen/probation-study-desk/pull/105)、[#107](https://github.com/LeoKYChen/probation-study-desk/pull/107)、[#108](https://github.com/LeoKYChen/probation-study-desk/pull/108) |
| 10/27 | 函授管理改為學習管理；取消 90 天限制、跨年排程、月曆逐項編輯、部分完成及實際時間 | [#106](https://github.com/LeoKYChen/probation-study-desk/pull/106)、[操作文件](docs/LEARNING_MANAGEMENT_20261027.md) |
| 10/28–31 | 失分統計與回想卡、自評完整備份、取消 50 字限制、來源與書目核對、手機排版 | [#112](https://github.com/LeoKYChen/probation-study-desk/pull/112)、[#113](https://github.com/LeoKYChen/probation-study-desk/pull/113)、[#115](https://github.com/LeoKYChen/probation-study-desk/pull/115)、[#116](https://github.com/LeoKYChen/probation-study-desk/pull/116)、[#120](https://github.com/LeoKYChen/probation-study-desk/pull/120) |

此時另開跨裝置 JSON 安全合併、衝突版本、Google Drive OAuth 私人同步及全站 IndexedDB 遷移（[#109](https://github.com/LeoKYChen/probation-study-desk/pull/109)、[#110](https://github.com/LeoKYChen/probation-study-desk/pull/110)、[#111](https://github.com/LeoKYChen/probation-study-desk/pull/111)、[#114](https://github.com/LeoKYChen/probation-study-desk/pull/114)）。實際測試曾出現重新整理後答案未顯示、切題後才讀回的問題。#114 仍為草稿，其他大型模組未全部遷移，未完成正式 UI 與真實雙裝置驗收；不能稱全站 IndexedDB 化或雲端同步上線。

同月另有獨立觀護人專業科目綜合重點整理／閱讀書房的規劃與教材製作；與 11 月主站六科重點整理頁分開理解，不據此宣稱已併入主站。另試作「觀護學習島」v3／v4（原創場景、角色探索、採集、家具及本機存檔，[#117](https://github.com/LeoKYChen/probation-study-desk/pull/117)–[#119](https://github.com/LeoKYChen/probation-study-desk/pull/119)），截至本次檢索仍是開啟的 PR，非正式功能。

## 7. 第五階段：AI 教學、命題者視角與學習閉環（11/02–11/14）

- 11/02–03：新聞分檔及離線原子修復，AI 國考教練省 Token 流程、三輪結案與教學總結（[#121](https://github.com/LeoKYChen/probation-study-desk/pull/121)–[#124](https://github.com/LeoKYChen/probation-study-desk/pull/124)）。11/05–06 手機批改區改為易操作卡片，新增逐題外部作答連結（[#127](https://github.com/LeoKYChen/probation-study-desk/pull/127)）。
- 11/07–08：由心理學試作命題者視角，分為題幹要求、命題結構、命題意圖；先完成觀護人六科，再擴至相關類科，最後整合 553 題、20 個類科科目組合（[#128](https://github.com/LeoKYChen/probation-study-desk/pull/128)–[#148](https://github.com/LeoKYChen/probation-study-desk/pull/148)）。題幹可確認要求與研究者推論應分開，不稱官方標準。
- 11/09：使用者發現月曆將空白草稿當作已練習；修正判斷並新增按舊日期接續原題與草稿（[#150](https://github.com/LeoKYChen/probation-study-desk/pull/150)、[#152](https://github.com/LeoKYChen/probation-study-desk/pull/152)）。六科重點整理依主題歸納歷屆考點（[#149](https://github.com/LeoKYChen/probation-study-desk/pull/149)）。
- 11/10–11：弱點地圖、失分類型、考點回想、通勤模式、法律骨架與限時拆題核對逐步整合。六科 178 考點、法律三科 72 個骨架、六科 843 張要點卡（[#153](https://github.com/LeoKYChen/probation-study-desk/pull/153)–[#163](https://github.com/LeoKYChen/probation-study-desk/pull/163)）。同時修復離線 ZIP 過期每日資料與部分內容勘誤。
- 11/11：每日30分鐘「申論結構教練 Phase 1」加入爭點、標題骨架、規範與涵攝、自評等階段，保留既有草稿與紀錄，後續修正切換階段及犯罪學入口（[#164](https://github.com/LeoKYChen/probation-study-desk/pull/164)–[#166](https://github.com/LeoKYChen/probation-study-desk/pull/166)）。此為既有結構教練，不等同 12 月 BYOK AI 法學三段論實驗。
- 11/13：Capacitor 封裝 iOS／Android App 的 [#167](https://github.com/LeoKYChen/probation-study-desk/pull/167) 仍開啟，未證明已上架。
- 11/14：作答歷程、二刷日期、今日清單、限時表現（[#168](https://github.com/LeoKYChen/probation-study-desk/pull/168)–[#170](https://github.com/LeoKYChen/probation-study-desk/pull/170)）。低分依設計提醒重寫，不應把自評當官方閱卷。

### 11/14 律師・司法官備考整合

原獨立律司網站以 `lawyer-judge/` 併入主站，開關預設關閉；第一試 107–115 年 2,700 題，第二試 107–114 年 199 題，其中考選部評分要點 185 題。使用 `lj::` 命名空間隔離紀錄；另做通勤選擇題、刑法／刑訴章節篩選及錯題摘要、手機版面調整。章節由關鍵字與條號自動歸類，非人工審定。

來源：[#171](https://github.com/LeoKYChen/probation-study-desk/pull/171)–[#173](https://github.com/LeoKYChen/probation-study-desk/pull/173)。歷史 CHANGELOG 記載律司測試 39 通過、2 失敗、2 略過（失敗為原先既有）；不寫成全測試通過。主 README 記載當日 Cloudflare 發布 `a8946e8234df` 成功。後來 main 的功能不當然包含在該部署。

## 8. 第六階段：彈性在職備考與內容維護（11/15–11/30）

- 11/15 今日題組：觀護人 190 題 × 5 輪、相關類科 363 題 × 3 輪＝2,039 題次，另每日一題 AI 模擬題。由完整骨架逐輪縮減提示；可跳過、回想、重練及續做。依回饋改成跨科輪流、同日可重練、清除本頁紀錄（[#176](https://github.com/LeoKYChen/probation-study-desk/pull/176)、[#178](https://github.com/LeoKYChen/probation-study-desk/pull/178)）。
- 11/15 每日30分鐘優先出尚未實際練過的觀護人題；單純自動排題不計完成，舊題仍可手動安排（[#177](https://github.com/LeoKYChen/probation-study-desk/pull/177)）。
- 11/16（臺灣時間）在職讀書計畫合併：打底、穩固、衝刺三階段，結合本週題組、模擬題、完整寫題紀錄，手動追蹤函授與講義重讀、五個檢核點（[#179](https://github.com/LeoKYChen/probation-study-desk/pull/179)）。
- 11/23 因固定進度會不斷累積落後，改為各輪每日 1–60 題可調、週日休息可加開、落後不累積，改以預計完成日提示；檢核點日期可調整（[#180](https://github.com/LeoKYChen/probation-study-desk/pull/180)）。
- 11/29–30 少年司法週報持續更新，標準 JSON 同步網頁及離線來源（[`b28f02ad90d6`](https://github.com/LeoKYChen/probation-study-desk/commit/b28f02ad90d605708455757b0bdc586cec9547e3)）。資料同步成功不代表研究與試題已全面人工審查。

11/05 提出的月份分片、手動增量同步及安全切換 [#126](https://github.com/LeoKYChen/probation-study-desk/pull/126) 截至本次盤點仍為草稿，不應與 12/01 已有的月份封存提交混同。

## 9. 第七階段：資料復原、月份封存及法學教練實驗（12/01–12/02）

### 12/01 自動化資料維護

- [`73a261bf8d00`](https://github.com/LeoKYChen/probation-study-desk/commit/73a261bf8d00)：彈性 Markdown 解析。
- [`b25e418d86de`](https://github.com/LeoKYChen/probation-study-desk/commit/b25e418d86de)：修復每日離線檔。
- [`ff75482bc02f`](https://github.com/LeoKYChen/probation-study-desk/commit/ff75482bc02f)：封存 2026-11 已發布每日題庫至 `daily-simulation/archives/2026-11.json`。使用者提供的 Apps Script 12/01 日誌記載封存並讀回核對 303 題；另一週報預覽／同步日誌記載 18 期、鏡像和離線產物已核對且無變更。這是執行日誌證據，不是此次重新執行或人工逐題驗收。

### 12/01 跨裝置自評衝突復原

[#181](https://github.com/LeoKYChen/probation-study-desk/pull/181) 已合併，main 提交 `77c5bb3ed85a`。原因為本機優先合併保留空白自評，另一裝置的有效自評留在衝突版本。修復方式：只讓本人明確勾選同日同題的自評、時間、補強原因及非重複筆記，保留本機答案、草稿、計時與函授進度；先下載保護備份，異動時停止。PR 記載 npm test 41/41、備份單元測試通過，新增瀏覽器測試但當時缺可啟動的 Chromium；尚須獨立驗收，未遠端改寫私人資料。

[`06c52375c2df`](https://github.com/LeoKYChen/probation-study-desk/commit/06c52375c2df9f8f97a3984b290f3617a0267ab3) 更新 README 彙整 11 月，為本次文件核對的 main 基準提交。

### 12/01–02 AI 法學三段論教練（實驗）

以 tw-legal-syllogism-workbench 的法律分析思路探索與 `professional/` 每日30分鐘教練整合；首階段 T01/T02 採純前端原型與隔離瀏覽器驗收，優先支援手機／iPad 網頁使用。

[#182](https://github.com/LeoKYChen/probation-study-desk/pull/182) 於 12/02 建立，**Draft、未合併**，head 為 `experiment/study30-ai-legal-coach-t01-t02-20261201`，base 為 `experiment/legal-coach-qa-base-20261202`，兩者皆是隔離實驗分支。QA 僅使用虛構資料、合成金鑰與攔截 API 回應；不得使用真實金鑰、付費模型或外部服務，人工驗收尚未完成。使用者曾回報可見教練但按鈕呈灰色，不代表功能可用或正式上線。與 11/11 不需 AI API 的既有結構教練應嚴格區分。

## 10. 技術架構的演進與重大決策

| 議題 | 歷史演進 | 基準狀態 |
| --- | --- | --- |
| 網站發布 | 靜態 GitHub Pages → preview → Cloudflare 鏡像 → 受控發布 | GitHub Pages 由 main 根目錄；Cloudflare 正式發布須人工觸發並確認 RELEASE |
| 本機儲存 | 各模組 localStorage／sessionStorage → 書桌 IndexedDB、快取分離 → 全站遷移實驗 | 混合儲存仍存在；#114 未合併 |
| 備份 | 各模組匯出 → 完整 JSON → 匯入預覽／衝突保留 → 明確自評復原 | 網域、裝置互不自動同步；私人備份不進 Git |
| AI | 複製提示詞 → 自訂規則／答題方向 → 外部雙 AI → 三輪教學 → BYOK 實驗 | 分數皆學習參考，12 月實驗不發布 |
| 題庫 | 426 原有題 → 新增官方來源 127 題 → 553 題評分參考與命題者拆解 | 穩定 ID、來源分級、人工核稿另計 |
| 學習 | 選題與初評 → 作答版本／訂正／回想 → 弱點地圖與通勤 → 今日題組與彈性計畫 | 排程不算完成；各模組紀錄不能無條件合併 |
| 自動化 | Apps Script 內容同步 → JSON 來源、鏡像、離線產物檢查 → 月封存 | 程式／內容發布與真人來源核對分開 |
| 測試 | preview 與人工試用 → npm test／CI／Chromium、WebKit → 隔離分支與回復基準 | 各版本各自核對 CI、實機及發布，不概括為全通過 |

### A–N 凍結決策（2026-10-23 的歷史基準）

| 路線 | 當時決策 |
| --- | --- |
| A 每日模擬／晚間學習室、B 雙 AI、C 自訂 AI、D 週報、E 主動回憶、L 列印／PDF／離線 | 保留 |
| F 116 年專題題庫、G Staresto 整合、K 雲端同步 | 暫停擴充；保留既有資料 |
| H 知識關聯圖、N v2.6 舊 UI | 封存實驗 |
| I 完整重點與補強清單 | 維持隱藏，不刪內容 |
| J v2.7 法律檢索／MCP、M JCIS 展示 | 獨立專案方向；尚未完成搬移者不得宣稱已獨立 |

其後經使用需求增加多項主線功能，不能用舊凍結文件否定其後已合併的內容；也不能以新增功能推定所有暫停項目已解凍。詳見 [原始決策](docs/STABILITY_FREEZE_20261023.md) 與 [Issue #77](https://github.com/LeoKYChen/probation-study-desk/issues/77)。

## 11. 截至 2026-12-02 的規模快照

| 指標 | 可核對範圍 | 注意 |
| --- | --- | --- |
| 553 題 | 原 426＋警察原題 127；觀護人 190＋相關 363 | 非 553 題均有專家校準 |
| 426 題／190 題 | 原版全科試評／觀護人補充版試評 | 190 題為重疊子集，不加總 |
| 553 題、20 類科科目組合 | 申論評分參考與命題者視角 | 非官方閱卷 |
| 178 考點、72 法律骨架、843 要點卡 | 六科整理及通勤練習 | 不當作新增考古題數 |
| 2,039 題次 | 190×5＋363×3 | 輪次，不是不同題目 |
| 2,700／199／185 題 | 律司一試／二試／二試官方評分要點覆蓋 | 律司資料獨立，185 不另加 |
| 303 題／18 期 | 11 月封存題數／12/01 週報同步日誌 | 歷史日誌數字，不是最新即時題庫總量 |

## 12. 尚未完成與待驗收事項

| 項目 | 狀態／後續證據 |
| --- | --- |
| 早期版本首發及建站日期 | 已補 09/29 正式站對話及提示提交、擴充／漏題修復 SHA、10/03 v2 README 路徑、10/04 v2.4 回報與 preview 提交；09/29 以前的實際建站、v1.0、2.2／3.0 詳細實作與發布仍需原始對話、完整 Git 歷史或舊 ZIP 核對 |
| 警察原題品質 | 32 份官方原卷仍待真人逐卷校稿，見 [人工核稿清單](police-exams/reviews/OFFICIAL_32_PAPER_CHECKLIST.md) |
| 雙裝置自評復原 | #181 已合併，但部署與實際復原另驗收 |
| Google Drive／Firebase／全站 IndexedDB | [#84](https://github.com/LeoKYChen/probation-study-desk/pull/84)、#109–#111、#114 為開發／草稿；自動同步仍暫緩 |
| 手動增量與分片完整切換 | #126 為草稿；不等同已封存單月資料 |
| 觀護學習島、原生 App | #117–#119、#167 開啟；未正式上線 |
| AI 法學三段論 | #182 草稿，禁止合併正式站；隔離 QA 尚未完成人工驗收 |
| 正式站與離線 | 11/14 為 README 明載的最近 Cloudflare 發布基準；本次未逐筆重新查 Actions、未重跑 CI／實機測試，兩站目前版本、WebKit 與已安裝離線版仍須確認 |
| 封存／拆出專案 | 知識圖譜、v2.6、法律檢索與 JCIS 依凍結文件保全；後續搬移、授權及資安需各自驗證 |

## 13. 維護這份歷史的方式

README 回答「現在如何使用」；CHANGELOG 回答「每次改了什麼」；本文件回答「為什麼改、如何演進、哪些曾失敗或暫停、何時及以何種證據確認成果」。保留歷史快照，不覆蓋曾經的限制；重要決策補 PR、commit、Release 或驗收文件。

建議每月追加一節，並以日期、變更動機、實作範圍、測試、發布、未完成事項六欄記錄。合併、部署、真人核稿與 Release 分別確認。新開發首先保護舊 ID、紀錄及既有 URL，再以隔離分支和合成資料驗收。保留 rollback SHA；不以 Git Release 取代使用者的私人 JSON 備份。

## 14. 來源索引

- [09/29 提示面板提交](https://github.com/LeoKYChen/probation-study-desk/commit/218e4bf194577ff3bd6e98f914dc5514f4e513e1)
- [09/29 類科擴充](https://github.com/LeoKYChen/probation-study-desk/commit/66a83cb5cf422e8fe6a15dd877934866a2255972)／[09/30 漏題修復](https://github.com/LeoKYChen/probation-study-desk/commit/628d5ffae02d312a7ee16c2942bcd300c1782c57)
- [10/03 v2 README 提交](https://github.com/LeoKYChen/probation-study-desk/commit/d3c2a8d42d8921de9d9973e960d72bf7b56b77e2)／[10/04 preview 提交](https://github.com/LeoKYChen/probation-study-desk/commit/73dfe989b191af988ca66d22dabaa28ed8028f29)
- 06/28、07/23、07/30–31、08/17、09/15、09/29–30、10/04 的歷史對話摘錄：未取得完整逐字稿及可公開連結，僅保留與專案直接相關且可回溯到日期的事實；不公開私人對話原文或個人資料。
- [10/09 歷史 README（v2.4／v2.5）](https://github.com/LeoKYChen/probation-study-desk/blob/1e1259ba8266/README.md)
- [10/22 README 快照](docs/README_ARCHIVE_2026-10-22.md)
- [CHANGELOG](CHANGELOG.md)
- [穩定版凍結與安全整併](docs/STABILITY_FREEZE_20261023.md)
- [發布前與 iPhone 驗收](docs/RELEASE_READINESS_20261023.md)
- [Release 維護指引](docs/RELEASE_PROCESS.md)
- [v2026.10.0](https://github.com/LeoKYChen/probation-study-desk/releases/tag/v2026.10.0)
- [備考書桌](study-desk/README.md)
- [學習管理](docs/LEARNING_MANAGEMENT_20261027.md)
- [申論評分參考](docs/LAW_SCORING_REFERENCE.md)
- [2026-12-01 README 基準](https://github.com/LeoKYChen/probation-study-desk/blob/06c52375c2df9f8f97a3984b290f3617a0267ab3/README.md)
- [全部 PR](https://github.com/LeoKYChen/probation-study-desk/pulls?q=is%3Apr)／[main 提交](https://github.com/LeoKYChen/probation-study-desk/commits/main/)／[Actions](https://github.com/LeoKYChen/probation-study-desk/actions)

---

本次為歷史總整理第二次修訂（補足 6 月至 10 月上旬前史與早期網站證據），並非每筆 commit／PR 的逐一稽核。早期源碼、舊 UI、個別開發分支及發布日誌尚有缺口；後續應以確實找到的證據增補，而不是推定歷史。本文不包含任何私人備份內容。
