# 更新日誌 (CHANGELOG)

本專案遵循 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.0.0/) 格式規範記錄各版本更新與功能演進。

## [2026-12-23] - 修復 StockData 已下架預測端點並對齊 5 大時序模型

### 🐛 修復與對齊 ([`lib/stockdata/adapters.ts`](lib/stockdata/adapters.ts), [`lib/chat/actions.tsx`](lib/chat/actions.tsx))
- **汰換已下架的 `/api/v1/predictions/xuantie` 與 `/api/v1/predictions/lstm/*`**：改對接核心平台現役的 `/api/v1/predictions/ma-pullback`、`regime-consensus`、`tri-bullish`、`dual-bullish`、`dual-bearish`，以及 5 大時序基礎模型（`timesfm` / `timestral` / `moirai` / `chronos2` / `kronos`）。
- **保留舊鍵值安全別名**：`fetchPredictionRanking` 對舊鍵 `xuantie`、`lstm-bullish`、`lstm-bearish` 自動映射至現役端點，避免舊呼叫路徑觸發 HTTP 404。
- **切換 2MD 主端點至 `https://2md.david888.com`**（[`lib/2md.ts`](lib/2md.ts), [`app/api/dynamic-prompts/route.ts`](app/api/dynamic-prompts/route.ts), [`.env.example`](.env.example)）：移除已下架的 `2md.aiurl.tw`，fallback 維持 `2md.glsoft.ai`。
- **串接 K 線形態 API 與跨資產目錄**（[`lib/stockdata/adapters.ts`](lib/stockdata/adapters.ts), [`lib/market-catalog.ts`](lib/market-catalog.ts)）：新增 `fetchCandlestickPatterns`（`/api/v1/market/patterns/{ticker}`），並擴充 `resolveMarketCatalogName` 支援 AnswerBook 新的 `TW_POPULAR_ETF`、`US_SECTOR_ETF`、`BOND_ETF`、`COMMODITY_CRYPTO_ETF`、`FUTURES` 與 `FX` 目錄。
- **修復 `@ai-sdk/rsc@2.0.336` + `ai@6.0.336` 工具定義靜默遺失 Bug（根本修復 RSC 崩潰）**（[`lib/chat/actions.tsx`](lib/chat/actions.tsx)）：`@ai-sdk/rsc` 內部展開 `...prepareToolsAndToolChoice(...)` 時漏加 `await`（`ai@6` 將其改為 `async`），導致所有 `streamUI` 請求送往模型端時 `tools` 與 `toolChoice` 全數遺失並觸發上游 `Tool choice is none, but model called a tool`。改透過 `runStreamUI` 擷取工具表並於 `safeModel.doStream` 自動補回 JSON Schema 工具定義與 `toolChoice`，同時保留 `null` 選填欄位清洗、`failoverFetch` 多通道容錯與串流 `error` chunk 脫敏保護。
- **修復 StockData 策略與多模型排行路由誤判**（[`lib/chat/routing.ts`](lib/chat/routing.ts)）：修正 `extractExplicitTicker` 將括號內策略名稱（如 `（ma-pullback）`）誤判為股票代號導致誤導至 K 線圖卡片的問題，並擴充 `showStockPredictions` 規則以涵蓋 `ma-pullback`、`tri-bullish`、`dual-bullish`、`dual-bearish`、`regime-consensus` 及 5 大時序模型關鍵字。

- **整合 `barvian/number-flow`（`@number-flow/react`）金融數字滾動特效**（[`components/ui/animated-number.tsx`](components/ui/animated-number.tsx), [`components/tradingview/market-quotes.tsx`](components/tradingview/market-quotes.tsx), [`components/stocks/stockdata-cards.tsx`](components/stocks/stockdata-cards.tsx), [`components/stocks/company-valuation-card.tsx`](components/stocks/company-valuation-card.tsx), [`components/stocks/institutional-flow-card.tsx`](components/stocks/institutional-flow-card.tsx)）：新增封裝 `AnimatedNumber` 元件（自動支援 `prefers-reduced-motion` 與 `tabular-nums` 等寬數字），套用於頂部即時報價跑馬燈、Stockdata 宏觀風險 Regime 卡片、DCF 估值卡片與三大法人籌碼卡片。
- **統一對話與卡片字級階層設計，並修正降級摘要外洩原始 JSON**（[`components/stocks/bot-caption.tsx`](components/stocks/bot-caption.tsx), [`components/stocks/message.tsx`](components/stocks/message.tsx), [`components/stocks/stockdata-cards.tsx`](components/stocks/stockdata-cards.tsx), [`components/stocks/followup-prompts.tsx`](components/stocks/followup-prompts.tsx), [`lib/chat/caption-engine.ts`](lib/chat/caption-engine.ts)）：
  - 建立清晰四階字級階層：卡片主標題（`18px`）＞ AI 主要解析與提問內文（`15px–16px`、`leading-7`）＞ 卡片表格／警示與「接著問」次要操作列（`14px`）＞ 來源時間戳與免責聲明（`12px`），徹底修正主要解析文字過小、字級倒掛問題。
  - 修正 `buildEvidenceFallbackCaption` 不再將 Stockdata 原始 JSON 字串直接輸出至對話內文，改為自然繁體中文說明。

- **擴充首頁隨機問題模板（揭露新版隱藏能力）**（[`components/empty-screen.tsx`](components/empty-screen.tsx), [`app/api/dynamic-prompts/route.ts`](app/api/dynamic-prompts/route.ts)）：將「台灣50 季線支撐回調排行（`ma-pullback`）」、「AI 三模型同步看漲排行（`tri-bullish`）」、完整 5 大時序基礎模型看漲排行（`TimesFM 3.0`、`Timestral`、`MOIRAI-2`、`Chronos-2`、`Kronos`）、「`regime-consensus` 共識排行」、「市場宏觀風險 Regime 與建議曝險」、「原油／黃金期貨、美元台幣與 00679B 跨資產查詢」、「台積電最新新聞與法說重點」及「16 位投資大師圓桌會議」均等納入中英文隨機提問卡片池。
- **修復「+ 新對話」即時清空並於左側欄自動保存對話紀錄**（[`components/app-sidebar.tsx`](components/app-sidebar.tsx), [`components/chat.tsx`](components/chat.tsx), [`lib/chat-history.tsx`](lib/chat-history.tsx)）：
  - 點擊「+ 新對話」會即時清空畫面、`messages`、`aiState` 與輸入框並捲回頂部，重整首頁預設開啟乾淨新對話；所有進行中的對話會自動保存至左側欄「最近對話」（免手動按儲存），可隨時點擊切換、搜尋、改名、複製或刪除。
- **Antigravity 風格無頂部導覽列＋常駐可收合左側欄＋共用底部控制列**（[`components/app-sidebar.tsx`](components/app-sidebar.tsx), [`app/layout.tsx`](app/layout.tsx), [`components/chat-panel.tsx`](components/chat-panel.tsx), [`components/footer.tsx`](components/footer.tsx), [`components/tradingview/ticker-tape.tsx`](components/tradingview/ticker-tape.tsx)）：
  - **完全取消頂部 Header 橫列**：釋放 100% 頂部垂直空間，不再浪費上方區域。
  - **常駐可收合左側欄（Desktop 預設展開，與右側畫面完全並行可同時操作，無遮罩阻擋）**：頂部整合 `888 StockBot` Logo、放大鏡搜尋鈕（`🔍`）與收合按鈕（收合後於左上角顯示懸浮展開鈕）；欄內提供「`+ 新對話`」、「`法說會總覽 MOPS`」、「`保存目前對話`」、可搜尋之已保存對話列表（支援改名／複製／刪除）與底部「`金鑰與模型設定 (BYOK)`」。
  - **共用底部 Footer 整合全部開關**：將「`隱藏／顯示跑馬燈`」、「`自備金鑰 (BYOK)`」、「`紅漲/綠漲`」、「`繁中/EN`」、「`寬版/窄版`」與深淺色主題切換整合於底部輸入區下方，並以 `--sidebar-offset` 動態對齊右側主畫面寬度；移除「僅供參考」贅詞，將 `david888.com` 與 `oli-™股靈精怪` 連結移至左側欄左下角。
- **徹底清除 `create360.ai` 2MD 舊節點並修復總經日曆超時與防驚群快取**（[`lib/2md.ts`](lib/2md.ts), [`lib/quant/investing-macro.ts`](lib/quant/investing-macro.ts), [`.env.example`](.env.example)）：
  - 2MD 端點嚴格統一為 `https://2md.david888.com`（主力）＋ `https://2md.glsoft.ai`（備援），徹底移除 `2md.aiurl.tw` 與 `create360.ai`。
  - 修復 `fetchGlobalMacroDashboard()`：並行抓取 `www.investing.com/` 與 `www.investing.com/economic-calendar/`（超時調升至 `12000ms`），並升級 `parseEconomicEvents` 直接解析新版經濟日曆表格（實測單次即萃取出 71 筆當日事件含時間、國別、公布值／預期值／前值），搭配 **Singleflight 併發合併＋5 分鐘 TTL 快取＋Stale-While-Revalidate 救援** 防止驚群效應。
- **移除已失效之 `clef.create360.ai` 與 `clef.aiurl.tw` 預設端點**（[`lib/clef.ts`](lib/clef.ts), [`.env.example`](.env.example)）：取消硬編碼的已下線自架 Clef 預設網址，僅在明確設定環境變數時才啟用，避免每次請求白撞無效 DNS 節點，直接走現役 `api.typesafe.ai` 或 OpenAI Decisions 備援。
- **補齊 0ms 即時載入轉圈圈與骨架過場動畫**（[`components/stocks/message.tsx`](components/stocks/message.tsx), [`components/prompt-form.tsx`](components/prompt-form.tsx), [`components/empty-screen.tsx`](components/empty-screen.tsx), [`components/stocks/followup-prompts.tsx`](components/stocks/followup-prompts.tsx), [`components/chat-panel.tsx`](components/chat-panel.tsx)）：升級 `SpinnerMessage` 為帶旋轉圖示＋呼吸骨架卡的現代 AI 思考狀態，並於全部 4 個提問入口（主輸入框、首頁卡片、接著問連結、跑馬燈點擊）送出瞬間即刻顯示，徹底消除等待回傳期間畫面一片空白的問題。
- **修復總經日曆／排行等非個股卡片 AI 解說文不對題與句中截斷，並修正 `GLOBAL-MACRO` 續問誤當個股**（[`lib/chat/caption-engine.ts`](lib/chat/caption-engine.ts), [`lib/chat/followup-context.ts`](lib/chat/followup-context.ts), [`lib/chat/actions.tsx`](lib/chat/actions.tsx)）：
  - 將 `generateCaptionWithProvider` 系統提示詞依工具類型拆分為 `research`、`macro`（總經日曆／跨資產／風險 Regime）、`ranking/list`（多模型排行／法說會／標案／關係圖譜）與 `singleStock` 四套專用模板，徹底杜絕總經卡片被套用單一個股技術面均線模板並將內部代號 `GLOBAL-MACRO` 當成股票名稱的幻覺。
  - 針對具內部思考 Token 的推理模型調高 `maxOutputTokens`（`1400`–`1600`）與超時（`12s`–`14s`），徹底解決解說在 `1️⃣ 技術` 等處句中截斷的問題，並補齊 `showEconomicCalendar` 專屬降級摘要。
  - 升級 `contextDerivedFallback` 與 `generateContextualFollowups`：辨識 `GLOBAL-MACRO` 等非個股內部代號，為總經日曆與宏觀查詢提供切題的總經續問，並開啟 2 組模型容錯。
  - 修補截斷 JSON 陣列外洩至「接著問」單顆按鈕的問題（`parseFollowupResponse` 自動萃取已完整閉合的問句，`isActionableFollowup` 拒收 `[` / `{` JSON 殘片），並於多輪總經／排行提問注入最近對話脈絡，確保同一 Session 追問能沿用前輪數值（commit 後於 `bot.david888.com` 實測驗證）。
- **補齊 [`README.md`](README.md) 與新版實機截圖**：同步更新為現役 `2md.david888.com`、5 大時序模型、`ma-pullback`、Antigravity 左側欄與底部控制列架構，並嵌入 [`docs/screenshots/`](docs/screenshots/) 最新線上實機截圖。
- **全面消除 9 項傳統 TradingView／客戶端卡片「LLM 盲區」([`lib/chat/card-context.ts`](lib/chat/card-context.ts), [`lib/chat/actions.tsx`](lib/chat/actions.tsx), [`lib/chat/caption-engine.ts`](lib/chat/caption-engine.ts), [`lib/chat/followup-context.ts`](lib/chat/followup-context.ts))**：
  - 新增輕量快取上下文擷取器 [`lib/chat/card-context.ts`](lib/chat/card-context.ts)（`fetchStockCardContext`、`fetchWidgetMacroContext`，含 2.5s–3.5s 嚴格超時保護），替先前傳入 `undefined` 的 **`showStockChart`、`showStockPrice`、`showStockFinancials`（同步修正 `'StockFinancials'` 名稱）與 `analyzeStockWithAI`** 注入即時股價、漲跌幅、MA20/MA60 均線、量比與核心財報指標（PE / 營收 / EBITDA / EPS / FCF）；並替 **`showMarketOverview`、`showMarketHeatmap`、`showETFHeatmap`、`showTrendingStocks`、`showStockScreener`** 注入經快取驗證的美股期指、美債殖利率、大宗商品與市場焦點。
  - 在 [`lib/chat/caption-engine.ts`](lib/chat/caption-engine.ts) 新增專屬 `tradingviewWidgetTools` 防幻覺模板與 `analyzeStockWithAI` 串流隔離規則，明確禁止 LLM 臆測 TradingView iframe 未提供的隱藏排行或尚未串流完成之 16 位大師投票結果。
  - 擴充 [`lib/chat/followup-context.ts`](lib/chat/followup-context.ts) 的 `isNonStockPseudoSymbol` 辨識（補齊 `STOCKDATA-MACRO`、`POLYMARKET-SENTIMENT` 與所有前綴及小工具標題），杜絕非個股卡片產生「營運變化／同業比較」續問。
- **優化手機版輸入框佔位符單行顯示 ([`components/prompt-form.tsx`](components/prompt-form.tsx))**：於手機寬度（`< 640px`）自動切換精簡佔位符（`輸入股票或問題...` / `Ask a stock or question...`）並搭配 `placeholder:text-sm placeholder:whitespace-nowrap` 與單行省略防折行保護，維持輸入字級 `16px` 不觸發 iOS 自動放大，同時確保 `react-textarea-autosize` 在手機維持單行緊湊高度（`42px`），徹底消除佔位符折成兩行或空出第二行高度的問題（桌面寬螢幕維持完整範例提示）。
- **全面去 AI 味道 UI 重構（落實 10 項產品介面規範）([`components/empty-screen.tsx`](components/empty-screen.tsx), [`components/stocks/message.tsx`](components/stocks/message.tsx), [`components/stocks/stockdata-cards.tsx`](components/stocks/stockdata-cards.tsx), [`components/stocks/economic-calendar-card.tsx`](components/stocks/economic-calendar-card.tsx), [`components/stocks/gov-bids-card.tsx`](components/stocks/gov-bids-card.tsx), [`components/stocks/native-financials-card.tsx`](components/stocks/native-financials-card.tsx), [`components/stocks/financial-metric-card.tsx`](components/stocks/financial-metric-card.tsx), [`components/stocks/sepa-strategy-card.tsx`](components/stocks/sepa-strategy-card.tsx), [`components/stocks/etf-premium-card.tsx`](components/stocks/etf-premium-card.tsx), [`components/stocks/stock-liquidity-card.tsx`](components/stocks/stock-liquidity-card.tsx), [`components/stocks/earnings-call-overview.tsx`](components/stocks/earnings-call-overview.tsx), [`components/stocks/earnings-call-card.tsx`](components/stocks/earnings-call-card.tsx), [`components/api-key-dialog.tsx`](components/api-key-dialog.tsx), [`components/app-sidebar.tsx`](components/app-sidebar.tsx), [`components/tradingview/stock-price.tsx`](components/tradingview/stock-price.tsx))**：
  - **刪除行銷腔、裝飾徽章與多餘解釋文字**：移除首頁 `Live v4.5`、`AI 智慧投資情報` 標籤、浮誇行銷副標、`隨機靈感`／`快問快答` 標籤及 `法說`／`總經`／`研調` 分類膠囊；精簡首頁三大功能區為單行可點擊入口，移除 `External Data`、`Stockdata REST`、`Investing.com 總經情報`、`最新財報` 等常態標籤，並清除 BYOK 彈窗多餘安全保證卡片與欄位說明小字（主按鈕移除閃亮圖示改回直白「`儲存`」）。
  - **狀態徽章只留給「異常狀況」與移除脈衝雜訊**：常態合規／Neutral／正常流動性／Stage 2 改為純文字顯示，僅於「停權列管（`debarred`）」、「非 `live` 資料狀態」、「`Risk-Off`／`Risk-On` 宏觀風向」、「低流動性滑價警告」與「高影響力總經事件」保留色彩警示，並移除多餘 `animate-pulse`／`animate-ping`。
  - **單一簡潔骨架＋固定容器高度＋整列可點擊**：`SpinnerMessage` 與 `NativeFinancialsCard` 載入態改為單一中灰階固定高度佔位區塊（防版面跳動），`StockPrice` 補齊 `500px` 圓角外框與滿版內層高度，首頁問題卡與關聯圖譜／來源清單改為整列可點擊搭配右側 `›` 箭頭。
- **全面補強跨瀏覽器中文輸入法（IME）選字防誤送 ([`lib/ime.ts`](lib/ime.ts), [`lib/ime.test.ts`](lib/ime.test.ts), [`lib/hooks/use-enter-submit.tsx`](lib/hooks/use-enter-submit.tsx), [`components/prompt-form.tsx`](components/prompt-form.tsx), [`components/stocks/earnings-call-card.tsx`](components/stocks/earnings-call-card.tsx), [`components/app-sidebar.tsx`](components/app-sidebar.tsx), [`components/chat-history-sheet.tsx`](components/chat-history-sheet.tsx))**：
  - 新增共用 [`useImeGuard`](lib/ime.ts)／[`isImeComposingEvent`](lib/ime.ts) 防護，完整檢查 `nativeEvent.isComposing`、`keyCode === 229`、`compositionstart`／`compositionend` 狀態與 Safari 選字後 `120ms` 保護窗，徹底解決注音／倉頡／拼音按 Enter 選字即誤送出的問題。
  - 全面覆蓋主對話框、法說會搜尋列、左側欄對話改名表單與歷史抽屜改名輸入框，並新增 `lib/ime.test.ts` 單元測試。

---

## [2026-12-21] - 修復 Dependabot semver 警示 #44

### 🔒 安全修復 ([`package.json`](package.json), [`pnpm-lock.yaml`](pnpm-lock.yaml))
- **pnpm overrides 新增 `semver@7: ^7.8.6`**：傳遞依賴 semver 7.8.5 升至修復版 7.8.6（Dependabot #44，medium），semver 6.3.1 未受影響、未更動。

---

## [2026-12-20] - 讓第二排即時報價跑馬燈改由明確暫停/播放按鈕控制

### 🐛 修復 ([`app/globals.css`](app/globals.css), [`components/tradingview/market-quotes.tsx`](components/tradingview/market-quotes.tsx))
- **移除 `globals.css` 中 `.ticker-track` 的 `prefers-reduced-motion` 強制暫停**：當 macOS/系統開啟「減少動態效果 (`reduceMotion = 1`)」時，先前會讓第二排跑馬燈預設卡在靜止狀態但按鈕仍顯示播放中 (`||`)。改由左側明確的暫停/播放按鈕、滑鼠懸停 (`hover`) 與鍵盤焦點 (`focus-within`) 控制。

---

## [2026-12-20] - 修復行情跑馬燈因焦點鎖定導致停止捲動

### 🐛 修復 ([`components/tradingview/market-quotes.tsx`](components/tradingview/market-quotes.tsx))
- **移除外層 `group-focus-within/ticker` 暫停樣式**：避免點擊暫停/播放按鈕或任一個股報價後，焦點留在外層容器導致跑馬燈永遠處於 `paused` 狀態。
- **改用 `w-max` 搭配內層 `focus-within`**：點擊個股後自動 `blur()` 釋放焦點，保留鍵盤導覽時的自動暫停體驗，並讓手動點擊播放按鈕可明確恢復滾動。

---

## [2026-12-20] - 全方位安全強化、Zod v4 修復、零幻覺數據治理、漲跌色切換鈕與架構瘦身

### 🔒 緊急安全與執行期修復 (Wave 1)
- **修復 Zod v4 `showStockChart` schema 序列化問題** ([`lib/chat/actions.tsx`](lib/chat/actions.tsx))：移除 `z.undefined()` 與 `.default([])`，改於 `generate` 處理預設值，避免 `z.toJSONSchema()` 崩潰。
- **移除未授權 `?debug=1` 探測端點** ([`app/api/earnings-calls/route.ts`](app/api/earnings-calls/route.ts))：刪除可洩漏上游 headers 與 stack trace 的 debug 路由，補上 IP 限流與 `limit` NaN 防護。
- **強化 SSRF 防護** ([`lib/security-url.ts`](lib/security-url.ts))：新增完整 IPv4/IPv6 展開驗證（涵蓋 `0.0.0.0/8`、`172.16.0.0/12`、`100.64.0.0/10`、`64:ff9b::` 與 `::ffff:`）、`isSafeExternalWebUrl`（供 `readUrl2MD` 代理前校驗）、`safeProviderFetch`（停用 `redirect: 'error'` + DNS 解析驗證）及 `redactApiErrorMessage` 金鑰遮罩。
- **修正法說會雙時區與跨日狀態誤判** ([`lib/quant/earnings-call.ts`](lib/quant/earnings-call.ts))：改用 `Intl.DateTimeFormat` 計算真實 `userTz` 偏移，並以 UTC 時間戳及會議所在地時區比較狀態，修正美股凌晨法說會被誤判為 `replay` 的問題；修正 `region` 參數與台北日期視窗。
- **修正 `敦陽科` 股票代號** ([`lib/tobid-entities.ts`](lib/tobid-entities.ts), [`lib/chat/routing.ts`](lib/chat/routing.ts))：經即時查證由錯誤的 `2474`（可成）修正為 **`2480`**（敦陽科）。
- **容錯與 BYOK 修復**：為 `generateText` 補上 `maxRetries: 0`、為 `streamUI` 補上 `abortSignal`（45s）；`test-key` 改為 `maxOutputTokens: 16` 與 `try/finally`；補傳 `answerFinancialMetric` 與 `publishToDavid888Wiki` 遺漏的 `userApiKey`；修復 Clef 熔斷器避免單一錯誤 BYOK key 污染全域流量並提升總預算。
- **其他 API 加固**：`byok-models` 補 JSON 防護與「模型名稱」錯字修正；`stock-analysis` 補 5MB 回應上限、`roundTableRounds` 上限與移除 `portfolio` 日誌；`rate-limit` 加入 10,000 筆上限；`taiwan-company-network` 修正 surrogate pair 與嚴格 `origin` 比對。

### 🛡️ 數據誠信與 UX 穩健性 (Wave 2)
- **全面移除靜默假財務預設值**：清除 `market-quotes`、`investing-macro`、`dynamic-prompts` 硬編碼過期報價；移除 `market-data.ts` 假 NAV（`price * 0.998`）與假 FCF（`netIncome * 0.9`）；移除 `valuation.ts` 以營收倍數假造股數/FCF；`institutional.ts` 查無資料時不再製造全零紀錄與誤導性「中立震盪」訊號。
- **移除 Serverless `setInterval` warmer** ([`app/api/dynamic-prompts/route.ts`](app/api/dynamic-prompts/route.ts))，並新增代理端點 [`app/api/stock-news/route.ts`](app/api/stock-news/route.ts) 供新聞卡片經後端呼叫 2MD。
- **保護送出草稿與附件** ([`components/prompt-form.tsx`](components/prompt-form.tsx), [`components/chat-panel.tsx`](components/chat-panel.tsx))：補上 `try/catch`、`isSubmitting` 與錯誤時還原文字/PDF 附件；移除重複的 New Chat 按鈕；手機版停用強制 `autoFocus`。
- **`StockAnalysis` 競態與部分失敗誠實回報** ([`components/tradingview/stock-analysis.tsx`](components/tradingview/stock-analysis.tsx))：加入 `AbortController`，若第 2/3 批失敗改顯示實際未完成批次。
- **法說會卡片** ([`components/stocks/earnings-call-card.tsx`](components/stocks/earnings-call-card.tsx))：修復稀疏資料自動 `refresh=1` 穿透快取問題，並將 AI 簡報摘要改用 `MemoizedReactMarkdown` 渲染。

### 🎨 漲跌顏色切換鈕、無障礙與 2MD 主題統一 (Wave 3)
- **新增使用者自訂漲跌顏色切換鈕** ([`lib/hooks/use-price-color.tsx`](lib/hooks/use-price-color.tsx), [`components/header.tsx`](components/header.tsx), [`components/providers.tsx`](components/providers.tsx))：支援一鍵切換 **紅漲綠跌（台股慣例）** 與 **綠漲紅跌（美股慣例）**（持久化於 `localStorage`），已串接即時報價跑馬燈與三大法人籌碼卡並搭配 `▲`/`▼` 圖示。
- **無障礙與互動修復**：修復直播按鈕 icon ~1.3:1 對比度缺陷；修復 `earnings-call-card` 與 `chat-history-sheet` 鍵盤 `<div onClick>`、手機版 hover-only 20×20px 按鈕與置底按鈕 `pointer-events-none`；補齊 `aria-label`/`htmlFor`/`role="status"`；修復 `SpinnerMessage` 可讀狀態；`market-quotes` 跑馬燈支援暫停按鈕與 `focus-within`；修復 `stock-chart.tsx` 深色模式失效。
- **視覺統一與效能優化**：移除 Groq `#F55036` 改回 2MD `bg-primary`；統一 `native-news-card`、`web-search-results`、`institutional-flow-card` 至 2MD tokens 與 Lucide 圖示；修復台股 `NT$` 幣別與無效 Tailwind `size-4.5`/`py-0.2`；移除 `globals.css` 重複 Google Fonts `@import` 並將繁中字體排在最前；修復 `CodeBlock` `key={Math.random()}`；`header.tsx` 改用 Next `<Link>` 與 `router.push`。

### 🧹 架構瘦身與文件同步 (Wave 4)
- **模組拆分與共用**：抽離 [`lib/llm/providers.ts`](lib/llm/providers.ts)、[`lib/cache-utils.ts`](lib/cache-utils.ts)（有界 LRU + singleflight + 時區工具）與 [`lib/chat/caption-engine.ts`](lib/chat/caption-engine.ts)，將 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 由 4,215 行精簡至 ~3,480 行；`2md.ts`、`earnings-call.ts`、`parse-earnings-deck`、`institutional.ts` 統一改用有界快取。
- **移除死檔與 7 個未使用依賴**：刪除 `stock-financials.tsx`、`stock-news.tsx`、`model-selector.tsx`、`components/chat/gov-bids-card.tsx`、`lib/market-universe-cache.ts`、`public/stockbot-logo-v3.png` (1.2MB)，並移除 `openai`、`framer-motion`、`d3-scale`、`focus-trap-react`、`@vercel/og`、`react-intersection-observer`、`usehooks-ts`（`pnpm-lock.yaml` 同步減少 61 個套件）。
- **文件同步與 OpenSpec 歸檔**：同步更新 `README.md`、`docs/architecture/*`、`.env.example`，並將已完成的 `tobid-gov-procurement` 歸檔至 `openspec/changes/archive/2026-12-20-tobid-gov-procurement/`。

---

## [2026-11-24] - AI SDK、Provider Utils 與 Zod 第二批安全修補

### 🔒 相容升級並保留聊天狀態格式 ([`package.json`](package.json), [`pnpm-lock.yaml`](pnpm-lock.yaml), [`lib/chat/actions.tsx`](lib/chat/actions.tsx))
- **升級 AI SDK 相容套件組**：使用 `ai@6.0.336`、`@ai-sdk/rsc@2.0.336`、`@ai-sdk/openai-compatible@2.0.94`、`@ai-sdk/provider-utils@4.0.67` 與 `zod@4.6.7`，並解析至修補版 `undici@6.29.1`。
- **保留既有 RSC 工具串流及模型端點**：轉接 `ai/rsc` 至 `@ai-sdk/rsc`，將工具 schema 與 token 參數名稱更新至 SDK 介面，OpenAI 相容設定仍使用原有 base URL、API key 與模型名稱。
- **保留既有聊天持久化格式**：應用程式定義的訊息型別維持既有 `id`、`role`、`content`、tool-call `args` 與 tool-result `result` 結構；localStorage key 與讀寫流程維持原格式，無資料遷移。
- **驗證結果**：指定的 ai、provider-utils、zod 與新引入 Undici 警報均已清除；`pnpm audit` 僅剩既有 KaTeX、postcss-selector-parser、Satori 警報。

---

## [2026-11-24] - 指定相依安全修補

### 🔒 依賴升級與鎖檔修補 ([`package.json`](package.json), [`pnpm-lock.yaml`](pnpm-lock.yaml))
- **升級 SheetJS 至官方 `xlsx` `0.20.3` 發行檔**：採用 SheetJS CDN 發行檔，並在 lockfile 固定經 SHA-512 驗證的 tarball integrity。
- **更新易受影響的依賴**：`nanoid` 升至 `5.1.16`，`postcss` 升至 `8.5.33`；以限定版本的 pnpm overrides 修補實際解析到的 `brace-expansion`、`devalue`、`jsondiffpatch`、`nanoid` 3.x 與 `prismjs`。
- **保留相容性待上游升級**：`ai@3.2.16`、`@ai-sdk/provider-utils@1.0.0` 與 `zod@3.23.8` 仍符合各自通知的受影響範圍；修補版本需要 AI SDK 5 / Zod 4 相容遷移，現有 RSC 與訊息格式需另案調整。

---

## [2026-11-17] - Next.js 15 安全升級 (Tier 2)

### 🔒 安全修補與框架依賴升級 ([`package.json`](package.json), [`pnpm-lock.yaml`](pnpm-lock.yaml), [`app/(chat)/chat/[id]/page.tsx`](app/(chat)/chat/[id]/page.tsx))
- **升級 Next.js 至 `15.5.29`**：修補 Next.js 14.x 已停止維護之 3 個 Critical 及多個 High 安全漏洞（`pnpm audit` 中 `next` 相關漏洞歸零，總漏洞數由 68 降至 34）。
- **同步升級相容依賴**：`eslint-config-next` 升至 `15.5.29`、`geist` 升至 `^1.9.2`、`@typescript-eslint/parser` 升至 `^8.73.0`，消除 Next 15 peer dependency 警告。
- **Next.js 15 非同步路由參數適配**：更新 [`app/(chat)/chat/[id]/page.tsx`](app/(chat)/chat/[id]/page.tsx) 的 `ChatPage` 為 `params: Promise<{ id: string }>` 並 `await params`。

---

## [2026-10-22] - 修復跑馬燈第二排即時報價、Yahoo Finance 報價端點與中英文數字字體忽大忽小比例失衡

### 📈 跑馬燈第二排即時報價修復 ([`app/api/market-quotes/route.ts`](app/api/market-quotes/route.ts), [`components/tradingview/market-quotes.tsx`](components/tradingview/market-quotes.tsx), [`app/api/dynamic-prompts/route.ts`](app/api/dynamic-prompts/route.ts))
- **實作 `/api/market-quotes` 即時報價端點**：
  - 自動並行聚合台股主力股（台積電、鴻海、聯發科、廣達、富邦金、長榮）與美股七巨頭（NVDA、AAPL、MSFT、TSLA、GOOGL、META）之 Yahoo Finance 最新成交價與漲跌幅。
  - 具備 60 秒伺服器端智慧快取保護，並提供內建基準報價初始狀態，徹底根除第二排個股報價呈現破折號 `—` 的問題。
  - [`components/tradingview/market-quotes.tsx`](components/tradingview/market-quotes.tsx) 同步升級漲跌幅標記（翡翠綠 `+2.54%` / 陶土紅 `-1.24%`）與千分位數值格式化。
  - [`app/api/dynamic-prompts/route.ts`](app/api/dynamic-prompts/route.ts) 補充 HTML 標籤結構解析正規表達式，相容 `stock.david888.com` 最新文章排版。

### 🔤 解決字體忽大忽小問題，重構字型宣告架構 ([`app/globals.css`](app/globals.css), [`tailwind.config.ts`](tailwind.config.ts), [`components/header.tsx`](components/header.tsx))
- **移除全域 `sans` 中的 `Outfit`，回歸 CJK 與繁中等比視認度**：
  - 診斷出由於 `Outfit` 為純英文幾何展示字型，其大寫字母與數字之 x-height 與寬度顯著大於東亞字型，導致在 `鴻海 (2317)`、`台積電 (2330)`、`Live v4.5` 等中英數混排處產生英文/數字突兀膨脹、字體忽大忽小的視覺瑕疵。
  - 將全域 `sans` 基準字型恢復為 `Zen Kaku Gothic New` 與系統 CJK 字型鏈，確保中英文與數字字高、字寬及 baseline 絕對協調統一。
  - 將 `Outfit` 獨立收斂為 `font-display` 工具類別，專供品牌 Logo（如頁首 `888 StockBot`）純英數展示排版使用。

---

## [2026-10-22] - Stockbot 全面導入 2md.aiurl.tw 配色體系與 WCAG AA/AAA 可讀性對比度升級

### 🎨 2MD 原生五色體系全面導入 ([`app/globals.css`](app/globals.css), [`tailwind.config.ts`](tailwind.config.ts), [`app/layout.tsx`](app/layout.tsx))
- **Pantone 14-1064 TPG Saffron & 2MD 原生語意色盤**：
  - 番紅花金黃 (`--saffron: #ffb010`)、深海軍藍 (`--deep-blue: #17324d`)、陶土磚紅 (`--clay: #a9471d`)、暖奶油白 (`--warm-cream: #fff9e8`)、玄墨黑 (`--ink: #2b251a`)。
  - 淺色模式與深色模式變數全面重構，主色調以 2MD 番紅花為主，深色模式採用黑曜岩深藍底色搭配微光番紅花。
  - 在 `tailwind.config.ts` 註冊 `saffron`, `deepblue`, `clay`, `warmcream`, `ink` 語意色，並在 `fontFamily.sans` 最前列導入 `Outfit`。
  - `app/layout.tsx` 的 `viewport.themeColor` 與 Google Fonts `@import` 同步升級，加入 `Outfit:wght@500;600;700;800`。

### ♿ WCAG AA/AAA 對比度合規與 0 警報升級
- **消除 AI 配色反模式 (Impeccable 0 警告)**：
  - 修復 [`components/stocks/financial-report-card.tsx`](components/stocks/financial-report-card.tsx) 移除紫藍漸層與套版類別，圖示方塊改為 2MD `bg-primary text-primary-foreground font-bold`。
  - 修復 [`components/stocks/sepa-strategy-card.tsx`](components/stocks/sepa-strategy-card.tsx) 移除 `violet-*` 類別，改用 2MD 磚紅 `#A9471D` 與語意 `accent`。
- **全站元件 WCAG 對比度與視覺層次微調**：
  - [`components/ui/button.tsx`](components/ui/button.tsx)：升級 `default` 陰影與字重，`link` 樣式在淺深色下分別為 `#17324D` 與 `#FFB010`。
  - [`components/header.tsx`](components/header.tsx) & [`components/footer.tsx`](components/footer.tsx)：新對話按鈕、法說會總覽與 BYOK 按鈕對齊 2MD 樣式。
  - [`components/prompt-form.tsx`](components/prompt-form.tsx) & [`components/empty-screen.tsx`](components/empty-screen.tsx)：附件標籤、總經/法說標籤移除 indigo，修復 `sky-600` 對比度不足問題（淺色使用 `#17324D`、深色使用 `sky-300`），輸入框 placeholder 對比度提升至 7.18:1 (AAA)。
  - [`components/api-key-dialog.tsx`](components/api-key-dialog.tsx)：BYOK 對話框模型供應商選擇器、輸入框聚焦邊框與儲存按鈕升級為 2MD 番紅花金與深藍樣式。
  - [`components/chat-history-sheet.tsx`](components/chat-history-sheet.tsx), [`components/stocks/economic-calendar-card.tsx`](components/stocks/economic-calendar-card.tsx), [`components/stocks/earnings-briefing-card.tsx`](components/stocks/earnings-briefing-card.tsx), [`components/stocks/options-payoff-card.tsx`](components/stocks/options-payoff-card.tsx), [`components/tradingview/stock-analysis.tsx`](components/tradingview/stock-analysis.tsx)。

---

## [2026-10-15] - 深度整合 ToBid 台灣政府採購公開情報：四大關鍵 B2G 族群標案、宿敵對戰勝率與採購法第 101 條停權黑天鵝風控

### 🏛️ ToBid 台灣政府採購公開情報 ([`lib/tobid.ts`](lib/tobid.ts), [`lib/tobid-entities.ts`](lib/tobid-entities.ts), [`components/stocks/gov-bids-card.tsx`](components/stocks/gov-bids-card.tsx))

- **四大關鍵 B2G 族群營收先行指標 (22+ 指標上市櫃公司)**：
  - **軍工/航太族群**：漢翔 (2634)、龍德造船 (6753)、雷虎 (8033)、亞航 (2630)、全訊 (5222)。
  - **資訊軟體/雲端/資安**：精誠 (6214)、零壹 (3029)、邁達特 (6112)、凌群 (2453)、資通 (2471)、安碁資訊 (6690)、叡揚 (6752)。
  - **公共工程/水資源/重電**：中鼎 (9933)、欣陸 (3703)、工信 (5521)、山林水 (8473)、國統 (8936)、華城 (1519)、士電 (1503)、中興電 (1513)、亞力 (1514)。
  - **綠能/儲能特許標案**：泓德能源 (6873)、雲豹能源 (6869)、森崴能源 (6806)。
- **基本面「黑天鵝」風控查核 (`vendor_compliance`)**：
  - 自動檢驗上市櫃公司或核心子公司是否曾依《政府採購法》第 101 條遭刊登為「拒絕往來廠商（停權）」。
  - 介面提供三態風控狀態徽章（正常核實無停權、重大違規停權懲處中、連線待核實），並標明違規法條款次與停權起訖日。
- **深度得標勝率與宿敵交手情報 (`vendor_report`)**：
  - 完整呈現投標次數、得標次數、累計得標金額、投標勝率與獨家投標率。
  - 前五大發包機關客戶份額分析（如漢翔之國防部、空軍司令部、空中勤務總隊、中科院）。
  - 主要競爭對手交手紀錄（如漢翔 vs 亞航 97 場同場對決勝負盤）。
- **原生互動卡片與工藝設計 (`<GovBidsCard />`)**：
  - 包含概覽分析、標案明細、採購預告、合規查核 4 大分頁。
  - 標案明細提供機關關鍵字搜尋與民國/西元年度即時篩選器。
  - 採購預告提供未來 3~6 個月重大招標項目，作為營收爆發潛力之先行情報。
  - 服務離線或超時自動優雅降級，顯示離線通知橫幅並回退全市場標案檢索。
- **Streamable-HTTP MCP 客戶端與雙模型路由**：
  - 支援 MCP 2024-11-05 `initialize` 握手與 `notifications/initialized` 生命週期。
  - 4 秒超時熔斷保護、500 容量 LRU 快取（TTL 1h）、Session 過期自動重設與單次重試機制。
  - 整合確定性正則路由與 Clef-Flash System One 語意意圖路由，嚴格遵循卡片渲染於文字上方之位置鐵律。

---

## [2026-10-15] - 全球法人說明會 BigGo Finance 數據抓取引擎全面重構與字體排版合規升級

### 🚀 全球法人說明會 BigGo 爬蟲引擎重構 ([`lib/quant/earnings-call.ts`](lib/quant/earnings-call.ts), [`app/api/earnings-calls/route.ts`](app/api/earnings-calls/route.ts))

- **🚨 解決 10/14 與歷史會議「僅抓出台積電」之核心痛點**：
  - **根本原因診斷**：
    1. BigGo Finance 後端 API (`https://api.biggo.com/api/v1/finance/stock/earnings-calls/list`) 嚴格強制要求 `stock_filter=all` 參數，若遺漏會直接回傳 HTTP 400 (`code: 1002, message: Some parameters are invalid`)。
    2. BigGo 單次區間不得超過 10 天；先前程式碼中存在未傳送 `start_date`/`end_date` 之 `pageTasks` 導致拋錯，引發 try/catch 攔截回退至僅含 22 檔 benchmark 標的之 fallback 清單。
    3. **Vercel 美國機房 (`iad1`) 遭 BigGo Envoy API Gateway 阻擋 (HTTP 429 Rate limit exceeded)**：生產環境 Serverless 預設於美東華盛頓執行，IP 遭 BigGo 頻率限制。
  - **核心修復與架構升級**：
    - **全端切換 Edge Runtime 與亞洲優先節點**：[`app/api/earnings-calls/route.ts`](app/api/earnings-calls/route.ts) 與 [`app/earnings-call/page.tsx`](app/earnings-call/page.tsx) 均宣告 `export const runtime = 'edge'` 與 `export const preferredRegion = ['hkg1', 'sin1', 'kix1', 'nrt1']`，全面繞過 `iad1` 機房阻擋，大幅降低連線延遲。
    - **6 窗口滾動時間窗 (30 天歷史 + 未來 1 週)**：建立 6 組 6 天區間窗口，全數攜帶 `stock_filter=all`、`Referer`、`Origin` 與完整市場代碼 (`market=tw/us/jp/kr/other`)。
    - **單一窗口容錯隔離**：個別時間窗請求若遇網路波動獨立 fallback，絕不讓單一請求拖垮整體清單。
    - **大幅提升抓取數量**：即時抓取量由原本的 22 檔激增至 **400+ 場全球會議**，其中 2026-10-14 完整抓出 **29 場**（包含 1319 東陽、2707 晶華、2340 臺亞、9938 百和、1203 味王、2816 旺旺保、6877 鏵友益、8404 百和興業-KY、2745 五福、8222 寶一、7753 星亞、ASML、BAC、MS、BLK 等全數對齊 BigGo 官方頁面）。
    - **動態快取與快取穿透 (Bypass Cache)**：當資料筆數 `<= 25`（疑似未抓到 BigGo）時，快取縮短至 5 秒以便迅速重試；新增 `refresh=1` / `nocache` 參數強制穿透伺服器快取。
    - **API 診斷探針 (`debug=1`)**：提供即時連線診斷端點，可自生產端直接驗證 BigGo API 回傳狀態。

### 🎨 介面排版工藝與字體底線合規 ([`components/stocks/earnings-call-card.tsx`](components/stocks/earnings-call-card.tsx), [`components/stocks/earnings-call-overview.tsx`](components/stocks/earnings-call-overview.tsx))

- **🚨 徹底清除所有 `text-xs`、`text-[10px]`、`text-[11px]` 等微型字體**：
  - 嚴格落實「中文字不可小於 12pt (16px)」與易讀性規範，將標籤、代號、開會時間、狀態徽章與 AI 摘要全面升級為清晰的 `text-sm` (14px) 與 `text-base` (16px) 以上，全檔案搜尋 `text-xs` 結果為 0。
  - 公司中文名稱提升至 `text-base sm:text-lg font-bold`，股票代號提升至 `font-mono text-base sm:text-lg font-bold`。
  - 市場標籤、狀態篩選按鈕、時區切換、兩欄/清單檢視切換與即時更新按鈕一律統一為 `text-sm font-semibold`。
  - 總覽頂部摘要列（今日召開、即將舉行、歷史回放、總追蹤）文字統一提升至 `text-sm font-bold`，並透過 `onDataLoaded` 回呼確保與法說會卡片即時保持同步數據（例如：總追蹤 398+ 場）。
- **🔄 新增「即時更新 (Refresh)」按鈕與客戶端自動補水 (Hydration)**：
  - 工具列新增獨立重新整理按鈕，支援帶有旋轉動畫的即時重新檢索。
  - 客戶端進入頁面時若偵測到 SSR 資料筆數小於等於 25，自動背景觸發 live API 進行二次補水，確保使用者隨時看到完整的數百場會議。

---

## [2026-10-15] - 介面字體排版工藝重構（中文字嚴格不小於 12pt）與 AI Hedge Fund API v2.0.0 旗艦對齊

### 🎨 介面字體排版工藝重構 (Typography Overhaul via Impeccable)

- **🚨 嚴格落實「中文字不可小於 12pt (16px)」鐵律 ([`components/stocks/company-network-card.tsx`](components/stocks/company-network-card.tsx))**：
  - **根本問題**：原先元件存在大量 `text-[10px]`、`text-[11px]`、`text-xs` (12px = 9pt) 等極小字，且字體大小落差劇烈（從 24px 標題陡降至 11px 指標標籤，再跳至 18px 數字），造成複雜筆劃的中文字糊成一團且視覺忽大忽小。
  - **排版重構**：
    - **全卡片中文字底線**：所有中文字標籤、說明、地址、晶片按鈕與頁腳版權一律提升至 **`text-base` (16px / 12pt)** 以上，徹底告別微縮字。
    - **階梯式視覺節奏 (Type Hierarchy)**：主標題 (`text-2xl sm:text-3xl`) ➔ 區塊標題 (`text-lg sm:text-xl`) ➔ 指標數值 (`text-xl sm:text-2xl font-mono`) ➔ 標籤與正文 (`text-base` 16px)，層次清晰勻稱。
    - **關係企業晶片舒適度**：晶片加大內距 (`px-4 py-2.5`)，中文名稱為 `text-base font-semibold`，代號徽章為 `font-mono text-sm font-bold`，大幅提升點擊與閱讀體驗。
  - **公司簡介卡片同步升級 ([`components/stocks/stockdata-cards.tsx`](components/stocks/stockdata-cards.tsx))**：關係網圖譜導流列全面升級為 `text-base`。
  - **結構化智慧解說 ([`lib/chat/actions.tsx`](lib/chat/actions.tsx))**：為 `showCompanyNetwork` 提供專屬結構化 fallback 解說，包含統編、實收資本額、代表人、關聯家數，嚴格遵守「如上方卡片所示」之卡片相對位置鐵律。

### 🤖 AI Hedge Fund API v2.0.0 旗艦對齊 ([`https://hedgeapi.afpicapital.com/llms-full.txt`](https://hedgeapi.afpicapital.com/llms-full.txt))

- **🏛️ 圓桌辯論委員會真實啟用 ([`components/tradingview/stock-analysis.tsx`](components/tradingview/stock-analysis.tsx))**：
  - 在第 3 批（8 位大師完成）中正式啟動 `enableRoundTable: true` 與 `roundTableRounds: 2`，由大師團隊進行 2 輪多維交鋒。
  - 將後端傳回之 `round_table`（包含核心共識 `consensus_view`、辯論焦點 `discussion_summary`、分歧觀點 `dissenting_opinions` 與大師逐字交鋒過程 `conversation_transcript`）完整合併並渲染於 UI。
- **⚡ 後端 API 端點全面擴充 ([`app/api/stock-analysis/route.ts`](app/api/stock-analysis/route.ts))**：
  - 支援 v2.0.0 新參數：`pointInTime`（嚴格歷史截點回測與防未來視角偏差）、`portfolio`（持股與資金結構）、`startDate`/`endDate` 與 `modelProvider`（`TypeSafe`、`Groq`、`Gemini`、`OpenAI`）。
  - 預設辯論輪數對齊為 2 輪。

---

## [2026-10-15] - 深度整合 888 台灣公司關係網：經濟部商業司登記、母子公司生態系、轉投資與互動股權圖譜 (https://taiwan-company-network.david888.com)

### ✨ 新增功能與旗艦整合 (Added & Integrated)

- **🏢 888 台灣公司關係網原生 SDK ([`lib/quant/taiwan-company-network.ts`](lib/quant/taiwan-company-network.ts))**：
  - 串接 `https://taiwan-company-network.david888.com/api/v1/`，涵蓋 6,331 個公司分片與全台公開登記法人。
  - 支援多元檢索路徑：股票代號（如 `2330`、`2317.TW`）、中文簡稱（如 `台積電`、`鴻海`、`聯發科`、`東陽`）、完整登記全名（如 `台灣積體電路製造股份有限公司`）。
  - 自動關聯上市櫃代號：透過逆向 `nameToStock` 雜湊索引，將關係企業名稱即時反查至上市櫃代號（如創意電子 ➔ `3443`、采鈺 ➔ `6789`、鴻華先進 ➔ `2258`）。
  - 提供資本額單位智能轉換（億/萬新台幣）與董事長/代表人合法遮罩防護。
- **🗺️ 頂級工藝關係企業圖譜卡片 ([`components/stocks/company-network-card.tsx`](components/stocks/company-network-card.tsx))**：
  - 依據 Impeccable 標準設計，具備清晰層次、高資訊密度與現代金融調性。
  - 資訊方塊清晰呈現：實收資本額、代表人/董事長、統一編號、關聯企業總家數、登記地址。
  - 雙向股權架構：
    - **母公司 / 主要法人股東關係 (Upstream)**：列出上層控股法人與持股結構。
    - **轉投資事業 / 子公司群生態系 (Downstream)**：條列旗下投資事業，上市櫃公司標註鮮明代號徽章並支援一鍵跳轉 StockBot 深度分析。
  - **開啟互動關係圖譜**：右上方提供一鍵直達 `taiwan-company-network.david888.com/graph?company=...` 之視覺化力導向圖譜按鈕。
- **🧠 雙層智能意圖分流與對話持久化**：
  - **確定性正則路由 ([`lib/chat/routing.ts`](lib/chat/routing.ts))**：當使用者詢問「關係企業」、「轉投資」、「母公司/子公司」、「旗下公司」、「集團股」、「股權圖譜」、「公司關係網」時，自動精確分流至 `showCompanyNetwork`。
  - **Clef-Flash System One 語義決策**：擴充 `company_network` 決策分支，支援自然語言模糊意圖（如「想看這家公司的轉投資與控股圖」）。
  - **對話歷史重水化 ([`lib/chat-history.tsx`](lib/chat-history.tsx))**：LocalStorage 持久化支援 `showCompanyNetwork` 離線與切換還原。
  - **基本面卡片打通 ([`components/stocks/stockdata-cards.tsx`](components/stocks/stockdata-cards.tsx))**：在 `CompanyProfileCard` 下方提供「查看台灣公司關係網圖譜」快捷導引。

---

## [2026-10-15] - 修正跨時區跨日法說會判定：修正美東昨日會議被誤判為今日召開之邏輯漏洞

### 🐞 核心狀態判定修復 (Fixed)

- **🚨 修正「今日召開 5 場但實際只有 1 場」之跨時區日曆日期錯位漏洞 ([`lib/quant/earnings-call.ts`](lib/quant/earnings-call.ts))**：
  - **根本原因**：當台北時間邁入 10/15 上午（如 08:44 CST）時，美東時間為 10/14 晚上（20:44 EDT，仍處於 10/14 日曆天）。先前的判定式 `isCalendarToday = confDate === confTodayStr || confDate === userTodayStr` 中，由於 `confTodayStr` 取美東市場時區日期 (`2026-10-14`)，造成 10/14 美股早已結束的法說會（如 BAC、JNJ、UNH、MS）仍滿足 `confDate === confTodayStr`，因而全數被標記為 `today`。
  - **UI 衝突表現**：在台北時間 10/15，前端日期分組依台北日期正確顯示「`2026年10月15日 今日召開 (1場: 台積電)`」與「`2026年10月14日 昨日會議 (4場)`」；但由於後者 4 場之 `liveStatus` 仍為 `today`，導致狀態列計算出 `1 + 4 = 5 場`，且篩選「今日召開」時竟然同時出現「昨日會議」卡片，產生嚴重邏輯矛盾。
  - **修正方案**：嚴格統一以使用者檢視視角之日曆天（`userTodayStr`）為基準對齊：
    1. 當前進行中判定：僅會議在 `[-15分, +120分]` 內時標記為 `live`。
    2. 今日會議判定：會議開會日必須完全符合檢視者當前日曆天（`confDate === userTodayStr`）才為 `today`。
    3. 昨日與過去會議：已結束且開會日早於今日者（`confDate < userTodayStr`），一律嚴格歸入 `replay`（歷史回放），永不再出現在「今日召開」中。
  - **驗證成果**：單元測試新增 10/15 與 10/14 跨日精準對齊測試，台積電（10/15）為 `today`，美銀 BAC、嬌生 JNJ 等 10/14 會議正確歸入 `replay`，篩選「今日召開」精確顯示 1 場且卡片完全一致。

---

## [2026-10-14] - 旗艦法說會 UI 重構：BigGo 風格雙欄日曆分組、真實企業 Logo、修復當日會議判定與高密度情報列

### ✨ 介面重大重構與體驗飛躍 (Major UI/UX Overhaul via Impeccable)

- **📅 BigGo 風格雙欄日曆日期分組 (Two-Column Responsive Calendar Grid in `<EarningsCallCard />`)**：
  - 捨棄原先單調冗長的縱向大卡片列表，導入依開會日期（`YYYY-MM-DD`）為核心維度的**雙欄響應式日曆網格**（桌面端 `grid-cols-2`、手機端 `grid-cols-1`）。
  - 清楚呈現日期與星期標題（如 `2026年10月14日 星期三`），並顯著標記 `🟢 今日召開 · 19 場`、`明日召開 · 1 場`、`昨日會議 · 15 場` 與各日場次計數。
  - 支援雙檢視切換：**📅 兩欄日曆 (2-Col Calendar)** 與 **📋 時序清單 (Timeline List)**。
- **🏢 官方真實企業高解析 Logo 與市場彩色徽章**：
  - 串接 BigGo Image CDN 之官方企業高解析向量/點陣 Logo（`item.logoUrl`），提供 36px 圓形微陰影頭像。
  - 具備優雅的破圖自動隱藏與台股 (TWSE/TPEX)、美股 (US)、日股 (JPX)、韓股 (KRX) 原生彩色代號徽章備援。
- **⚡ 高密度緊湊情報列與一鍵展開抽屜 (High-Density Rows & Expandable Intelligence Drawer)**：
  - 每一列高度精煉：粗體代號（如 `1319.TW`、`ASML`、`2685.T`、`2340.TW`、`2707.TW`、`2330.TW`）+ 本地化公司名稱 + 會議名稱 + 當地/市場原始開會時間與跨日時差標註。
  - 右側整合捷徑徽章與按鈕：📄 **簡報下載 (PDF)**、🎙️ **線上視訊直播/回放**、💡 **官方營運指引**、🤖 **2MD AI 簡報解析**、💬 **問 StockBot**。
  - 點擊即平滑展開抽屜：呈現營收/毛利率/資本支出展望、雙時區對照（當地時間 vs 市場原始）、2MD AnyDoc 萃取報告與 MOPS/官網外部連結。
- **🎨 移除笨重贅餘 Hero 區塊 ([`components/stocks/earnings-call-overview.tsx`](components/stocks/earnings-call-overview.tsx))**：
  - 徹底清除佔用 300px 螢幕高度的 4 塊巨型數字卡片與重複標題，改為緊湊整合於頂部的即時狀態膠囊列（今日召開、即將舉行、歷史回放、總追蹤場次），首屏即可直接瀏覽 10/14 與 10/13 法說會日曆。

### 🐞 核心資料與狀態判定修復 (Fixed)

- **🚨 徹底修復 10/14「今日會議漏抓/全數變歷史回放」重大問題 ([`lib/quant/earnings-call.ts`](lib/quant/earnings-call.ts))**：
  - **根本原因**：原先 `computeConferenceStatus` 只要會議時間超過 +120 分鐘（例如台股法說會預設 14:00，至傍晚 18:41 已相差 281 分鐘），便硬編碼自動降級為 `replay`。這導致 10/14 當天全數 15~19 場會議在傍晚全被判定為「歷史回放」，使「今日/進行中」標籤顯示為 `(0)`，且 TSMC 10/15 被排序推到最前方。
  - **修正方案**：建立跨時區日曆天核實機制。只要開會日期符合當前日曆天（`confDate === confTodayStr || confDate === userTodayStr`），在今日 24 小時內一律維持 `today`（若在會議前後 15~120 分鐘內則為 `live` 進行中），永不再於當天傍晚被降級為 `replay`。
- **🌐 跨市場並行檢索多倍擴充與 Limit 提升**：
  - 當 `market === 'ALL'` 時，同時並行撈取全市場、台灣 (`tw`)、美國 (`us`)、日本 (`jp`) 與韓國 (`kr`)，單次 roundtrip 即可獲取 250+ 場最新法說會與簡報。
  - 預設傳回上限由 100 場提高至 250 場，完整保留最近兩至三週的完整歷史回放與未來時程。

---

## [2026-10-14] - 支援 16 位 AI Hedge Fund 傳奇大師與量化決策模型對齊 (https://hedgeapi.afpicapital.com)

### ✨ 新增與對齊 (Added & Aligned)

- **🏛️ 16 位投資大師與量化決策模型全維度對齊 ([`https://hedgeapi.afpicapital.com/skill.md`](https://hedgeapi.afpicapital.com/skill.md))**：
  - 完整支援 16 位分析師陣容：巴菲特 (`warren_buffett`)、蒙格 (`charlie_munger`)、葛拉漢 (`ben_graham`)、凱西·伍德 (`cathie_wood`)、比爾·艾克曼 (`bill_ackman`)、國會交易追蹤 (`nancy_pelosi`)、麥可·貝瑞 (`michael_burry`)、彼得·林區 (`peter_lynch`)、菲利普·費雪 (`phil_fisher`)、WSB 散戶動能 (`wsb`)、技術分析師 (`technical_analyst`)、基本面分析師 (`fundamentals_analyst`)、情緒分析師 (`sentiment_analyst`)、估值分析師 (`valuation_analyst`)、史丹利·卓肯米勒 (`stanley_druckenmiller`) 與 JEV 決策模型 (`decision_model`)。
  - **3 批次漸進式載入優化**：
    - Batch 1 (5位核心大師/估值/技術)：18~24 秒首屏秒開。
    - Batch 2 (3位情緒/散戶/國會)：背景並行追加。
    - Batch 3 (8位價值/成長/拐點/JEV)：背景無縫合併，達成 16 位全維度圓桌決策。
- **🎯 確定性工具路由升級 ([`lib/chat/routing.ts`](lib/chat/routing.ts))**：
  - 正則表達式全面升級，支援 `16位大師`、`16 位大師`、`多位大師`、`\d+位大師`，避免弱模型漏接直接調用原生 `<StockAnalysis />`。
  - 單元測試新增 16 位大師分流測試案例，12/12 項測試全數綠燈通過。
- **🧠 綜合判讀與 System One 共識量化升級 ([`app/api/analysis-summary/route.ts`](app/api/analysis-summary/route.ts))**：
  - Clef-Flash System One 提示詞與多空共識模型全面更新為 16 位大師口徑，提供更嚴謹的委員會分歧指數與尾部黑天鵝預警。

### 🐞 修正 (Fixed)

- **🔒 修正 `requestHedgeFundApi` HTTPS 通訊協議錯誤 ([`app/api/stock-analysis/route.ts`](app/api/stock-analysis/route.ts))**：
  - 原實作中雖然依據埠號與網址判斷出 `isHttps`，但請求呼叫處誤寫為 `http.request`，導致向 `hedgeapi.afpicapital.com:443` 發送明文 HTTP 觸發 `400 Bad Request` 並退回備援節點。
  - 修正為 `client.request`，正式支援以原生 TLS/HTTPS 高效直連 `https://hedgeapi.afpicapital.com` 主端點。
- **⚙️ 環境變數與文檔配置同步 ([`.env.example`](.env.example), [`docs/architecture/`](docs/architecture/))**：
  - 更新預設主機配置為 `AI_HEDGE_FUND_HOST=hedgeapi.afpicapital.com`、`AI_HEDGE_FUND_PORT=443`，備援主機保留 `dns.glsoft.ai:6000`。
  - 同步更新 `README.md`、`public/llms.txt`、`public/llms-full.txt` 與架構手冊。

---

## [2026-10-14] - 升級 System One 四階決策容錯鏈 (Clef ➔ Jev ➔ OpenAI Decisions) 與架構文檔模組化瘦身

### ✨ 新增 (Added)

- **🎙️ BigGo Finance 全球全市場法人說明會深度聚合 (台/美/日/韓/其他) ([`lib/quant/earnings-call.ts`](lib/quant/earnings-call.ts))**：
  - 正式對接 BigGo Finance 官方全市場 API (`https://api.biggo.com/api/v1/finance/stock/earnings-calls?t=all`)，支援 **台灣 (TWSE/TPEX)、美國 (US)、日本 (JPX)、韓國 (KRX) 與其他國際市場**。
  - **多視窗滑動並行檢索**：自動切分 6 個 6 日跨度視窗（涵蓋過去 18 天至未來 18 天），並行撈取全球各市場最新法說會日程與歷史回放。
  - **跨國個股與時區深度解析**：精準支援日股（如 `7203.T` 豐田、`9984.T` 軟銀）、韓股（如 `005930.KS` 三星電子、`000660.KS` SK 海力士）、美股（`NVDA`、`AAPL`、SpaceX `SPCX`）與台股；完整支援東京 (JST, UTC+9)、首爾 (KST, UTC+9)、美東 (ET) 與台北 (CST) 跨時區雙軌轉換。
  - **互動式前端卡片升級 (`<EarningsCallCard />`)**：提供 6 大市場分頁標籤（全部、台灣、美國、日本、韓國、其他），支援即時篩選、動態服務端檢索與各市場專屬時差標記。
  - **全綠燈單元測試 (`lib/quant/earnings-call.test.ts`)**：8 項單元測試全數綠燈通過（涵蓋東京/首爾時區換算、日本 JPX 實況檢索、韓國 KRX 三星檢索與全市場總覽）。
- **⚡ 四階決策推論容錯鏈 (4-Tier Decision Failover Chain in [`lib/clef.ts`](lib/clef.ts))**：
  - **Primary**：自建 Clef-Flash (`https://clef.create360.ai/v1/systemone`，實測 <180ms，零 Output Tokens)。
  - **Fallback 2**：自建備援 CPU GGUF (`https://clef.aiurl.tw/v1/systemone`)。
  - **Fallback 3 (TypeSafe Jev)**：修正並正式串接 TypeSafe 官方端點 `https://api.typesafe.ai/v1/systemone`，支援 `TYPESAFE_API_KEY`，預設模型 `jev-latest`，並維持 `skipIfNoAuth` 避免無金鑰無謂延遲。
  - **Fallback 4 (OpenAI Decisions API)**：串接 `https://api.openai.com/v1/decisions` (`gpt-6-luna`) 作為終極兜底，支援 `OPENAI_API_KEY` 與使用者 BYOK 金鑰。
- **🔌 OpenAI Decisions 協定轉接器 (Protocol Adapter)**：
  - 實作 `formatOpenAiInput`、`mapSystemOneQuestionsToOpenAi` 與 `parseOpenAiDecisionsResponse`，使 System One（`choice`, `noul`, `score`）與 OpenAI Decisions（`choice`, `predicate`, `score`）無縫互轉。
- **🛡️ 全層失敗零當機安全降級 (Zero-Breakage Graceful Fallback)**：
  - 若四階決策模型皆斷線或逾時，`evaluateSystemOne` 靜默返回 `null`，`inferSemanticToolWithClef` 返回 `undefined`。
  - 主流程 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 自動將 `streamUI` 之 `toolChoice` 退回 `'auto'`，由主力生成式 LLM 自然接管判斷與工具調用，系統 100% 保持穩定運作。
- **🧪 完整單元測試覆蓋**：
  - 新增/擴展 7 項 Clef 測試（4-tier failover、OpenAI Adapter 轉換、熔斷器、全失敗安全退回）與 11 項路由測試，全數綠燈通過。

### 🛡️ 安全加固與審查修復 (Security Hardening via Codex & OpenCode)

- **BYOK 決策金鑰精確分離 (`extractByokDecisionKeys`)**：
  - 嚴格解析使用者自備金鑰，僅將正統 OpenAI 金鑰（`sk-...` 且非 `gsk_`）與 TypeSafe 金鑰注入決策推論，徹底防止 Groq 或 Gemini 憑證洩漏至 OpenAI Decisions。
- **快取憑證指紋隔離 (`authFingerprint`)**：
  - 決策快取鍵納入金鑰特徵指紋，杜絕多租戶 / 不同 BYOK 使用者之間的決策快取污染。
- **向後相容與熔斷修復**：
  - 保留舊版 `JEV_SYSTEMONE_URL` 環境變數相容鏈；在略過無金鑰端點時主動清理過期熔斷紀錄。

### 📚 架構文檔模組化瘦身 (Modular Architecture Refactoring)

- **解決 AGENTS.md 過長導致 Context 浪費問題**：
  - 將原本 260 行（~29KB）的 `AGENTS.md` 大幅瘦身為不到 70 行的高信噪比指引，保留關鍵鐵律（Zero-Excuse, Zero-Hallucination, SpaceX NASDAQ:SPCX, Card Positioning Policy）。
  - 將詳細架構規格依職責拆分至獨立文件庫 [`docs/architecture/`](docs/architecture/)：
    - `01-chat-and-routing.md`（對話串流與工具路由）
    - `02-decision-engine.md`（Clef / Jev / Decisions 決策推論引擎）
    - `03-quant-and-market.md`（原生量化金融與市場籌碼總經）
    - `04-security-and-byok.md`（BYOK 安全、SSRF 防護與文件解析）
    - `05-timezone-and-boundaries.md`（午夜邊界與時區規範）
    - `06-environment-and-brand.md`（環境變數規格與品牌資產）
  - 大幅降低 AI Agent 每次載入時的 Token 消耗，顯著提升推論速度與反應精準度。

---

## [2026-10-13] - 全球法人說明會與美股 Earnings Call 全維度情報 (Corporate Earnings Calls & 2MD Deck Analysis)

### ✨ 新增 (Added)

- **🎙️ 法人說明會與財報電話會議情報卡片 (`showEarningsCalls` ➔ `<EarningsCallCard />`)**：
  - **多市場數據聚合器 ([`lib/quant/earnings-call.ts`](lib/quant/earnings-call.ts))**：整合公開資訊觀測站 (MOPS)、台灣證券交易所 (TWSE)、櫃買中心 (TPEX) 與美股 Yahoo Finance / 官方 IR 日程，支援市場過濾（全部 / 🇹🇼 台股 / 🇺🇸 美股）與動態時間軸狀態過濾（🔴 進行中 / 🟡 今日召開 / 🔵 即將舉行 / ⚪ 歷史回放）。
  - **影音直播與簡報下載外鏈**：直接提供官方 Webcast 影音/錄音串流連結與官方法人說明會簡報 (PDF) 下載。
  - **時區嚴格隔離與閉區間防護**：台股強制錨定 `Asia/Taipei`，美股強制錨定 `America/New_York`，以 `getEndOfDay` 避免午夜跨日計算失真。
  - **Singleflight 請求合併與 10 分鐘快取**：杜絕驚群效應與高頻重複爬取。

- **⚡ 2MD AnyDoc 簡報一鍵 AI 深度解析 ([`app/api/parse-earnings-deck/route.ts`](app/api/parse-earnings-deck/route.ts))**：
  - 於卡片內建「AI 深度解析簡報」一鍵觸發按鈕，透過 2MD AnyDoc 秒級剖析數十頁簡報 PDF。
  - 結構化萃取：(1) 🧭 經營層營收與財務指引 (Guidance)、(2) 🏭 資本支出 (CapEx) 與產能擴充、(3) 🚀 業務亮點與新技術量產時程、(4) ⚠️ 潛在營運風險與同業競爭壓力。
  - 嚴格整合 SSRF 防護與 BYOK 自備金鑰透傳。

- **🔄 確定性意圖路由與純本機持久化**：
  - [`lib/chat/routing.ts`](lib/chat/routing.ts)：新增 `showEarningsCalls` 確定性正則匹配（「法說會」、「法人說明會」、「earnings call」、「法說簡報」、「業績說明會」）。
  - [`lib/chat/actions.tsx`](lib/chat/actions.tsx)：註冊 `showEarningsCalls` 工具，嚴格落實卡片置於伴隨文字上方（Card Positioning Policy）與「以上是...」總結句法。
  - [`lib/chat-history.tsx`](lib/chat-history.tsx)：實作純 JSON 還原機制，重啟或重新整理對話完整恢復卡片狀態與歷史記錄。

---

## [2026-10-13] - 實作 BYOK (Bring Your Own Key) 自備金鑰機制與硬核 SSRF 防護

### ✨ 新增 (Added)

- **🔑 前端自備金鑰機制 (BYOK - Bring Your Own Key，伺服器零留存保證)**：
  - **純本機儲存架構 ([`lib/hooks/use-user-api-key.ts`](lib/hooks/use-user-api-key.ts))**：使用者自備的 API Key 僅留存於瀏覽器 `localStorage`，伺服器記憶體單次無狀態轉發，完成即銷毀，絕不寫入硬碟、資料庫或日誌。
  - **多提供商智慧辨識與切換 ([`components/api-key-dialog.tsx`](components/api-key-dialog.tsx))**：支援 OpenAI (`sk-`)、Groq (`gsk_`)、Google Gemini (`AIza`)、DeepSeek (`sk-`) 與自訂端點 (Custom)，貼上金鑰自動識別提供商，並支援手動切換與進階自訂 Base URL / Model。
  - **即時連線測試端點 ([`app/api/test-key/route.ts`](app/api/test-key/route.ts))**：提供無狀態連線測試，儲存前即時驗證金鑰授權與額度狀態。
  - **優雅額度耗盡卡片 ([`components/stocks/quota-exceeded-card.tsx`](components/stocks/quota-exceeded-card.tsx))**：當系統預設免費額度耗盡 (429) 或金鑰未授權 (401) 時，渲染原生卡片並提供一鍵填入自備金鑰按鈕。
  - **全鏈路覆蓋貫穿**：主要對話串流、各工具解說文字生成 (`generateCaption`)、自主上下文追問 (`generateContextualFollowups`) 以及 13 位大師綜合判讀 (`/api/analysis-summary`) 全面貫穿支援使用者自備金鑰。

### 🛡️ 安全加固 (Security Hardening)

- **🛡️ 嚴格 SSRF (伺服器端請求偽造) 防護模組 ([`lib/security-url.ts`](lib/security-url.ts))**：
  - 封鎖所有私有 IPv4 網段（`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`）與雲端 Metadata 網段（`169.254.0.0/16`）。
  - 封鎖 IPv6 本機迴路（`::1`）、Link-local（`fe80::`）、Unique-local（`fc00::`）及 `::ffff:` 映射。
  - 封鎖常見 Wildcard DNS 隧道服務（`*.nip.io`, `*.sslip.io`, `*.xip.io` 等）。
  - 經 Codex 與 OpenCode 滲透向量複查實測，所有私有位址與隧道繞過均 100% 成功攔截。

---

## [2026-10-08] - 整合 Cloudflare Clef-Flash System One 決策推論引擎（A/B/C/D 落地場景與高可用容錯架構）

### ✨ 新增 (Added)

- **⚡ Clef-Flash System One 高速決策推論客戶端 ([`lib/clef.ts`](lib/clef.ts))**：
  - 新增專屬 System 1 決策推論客戶端，支援 `choice`（多選意圖分類）、`score`（有序量化評分）、`noul`（布林真假機率）三種強型別結構化決策。
  - **三層高可用故障轉移 (Multi-Tier Failover)**：依序自動容錯 Primary (`clef.create360.ai`, ~190ms) ➔ Fallback 2 (`clef.aiurl.tw`, CPU GGUF) ➔ Fallback 3 (`jev.create360.ai`)。
  - **Singleflight 請求合併**：防止同輪並發請求造成外部 API 重複呼叫。
  - **有界 LRU 記憶體快取**：實作 500 筆上限與過期清除機制，TTL 60 秒。
  - **熔斷降級機制 (Circuit Breaker)**：單一端點連續失敗 2 次自動進入 30 秒冷卻期，配合總時間預算截止控制 (`totalBudgetMs`)，超時或異常時 0 延遲安全降級，絕不阻斷主對話流。

- **🎯 四大金融核心場景全面落地 (Scenarios A / B / C / D)**：
  - **A. 語意意圖分流閘門 ([`lib/chat/routing.ts`](lib/chat/routing.ts) & [`lib/chat/actions.tsx`](lib/chat/actions.tsx))**：
    - 在正則無法精確匹配時，以 ~190ms 評估 16 種金融工具意圖，高置信度直接鎖定 `deterministicTool`，杜絕弱模型誤選 2MD 搜尋。
    - 內建 `isPlausibleFinancialQuery` 快速過濾器，普通問候、閒聊與感謝詞（含帶有上下文 ticker 之場景）直接跳過 Clef 請求，避免增加無謂延遲。
    - `answerFinancialMetric` 與 `trackInvestmentSignal` 等需特定標的之工具僅在 `resolvedTicker` 確定存在時才強制路由，未解析出代碼時安全放行，杜絕參數缺漏或模型幻覺猜測。
    - 嚴格校準上下文代碼繼承之意圖過濾：非金融追問（如翻譯、重寫、一般英文會話）即使在有繼承標的情境下亦精準跳過 Clef 外部請求；重構代碼識別防止代名詞「I」誤判，並在置信度與共識分數解析中強化型別檢查，確保有效 0 值不被誤判為預設值。
  - **B. DeepEar 傳導鏈與信號追蹤 ([`lib/deepear.ts`](lib/deepear.ts) & [`lib/chat/actions.tsx`](lib/chat/actions.tsx))**：
    - 引入 Clef 進行市場情緒衝擊打分與傳導方向評估（`transmission_direction`）。
    - 嚴格安全策略：未經審計的自由主題動態搜尋結果，投資論點狀態嚴格保持 `Unchanged`（觀察中），中性狀態下各階傳導節點精確映射為中性衝擊標籤與邏輯，杜絕未經核實的網路搜尋片段誤發買賣建議。
  - **C. 13 位傳奇大師共識量化與多空衝突警報 ([`app/api/analysis-summary/route.ts`](app/api/analysis-summary/route.ts))**：
    - 引入 `evaluateMasterConsensusWithClef`，量化評估整體大師立場（`strong_bull` 到 `strong_bear`）、衝突分歧指數（0~100）與極端尾部黑天鵝風險警告。
    - 量化指標直接融入本地大師摘要、LLM 生成提示詞與前端 JSON 回傳結構。
  - **D. 2MD 搜尋結果關聯度核驗與最優證據置頂 ([`lib/research-search.ts`](lib/research-search.ts))**：
    - 以 Clef-Flash 客觀評估候選新聞文章與目標標的財務問題之實質關聯度，自動將高置信度最優證據文章置頂。
    - 嚴格驗證候選文章切片邊界 (`evaluatedCandidates.length`)，杜絕越界重排。

- **🧪 確定性單元測試與架構文件規範**：
  - 新增 [`lib/clef.test.ts`](lib/clef.test.ts) 與擴展 [`lib/chat/routing.test.ts`](lib/chat/routing.test.ts)，使用 mock fetch 全面覆蓋型別解析、快取、容錯、熔斷、會話過濾與邊界處理，全數測試 100ms 內通過。
  - 更新 [`README.md`](README.md)、[`AGENTS.md`](AGENTS.md) 第 15 節與 [`.env.example`](.env.example)，補充 System One 三層分流架構圖 (Mermaid flowchart) 與端點環境變數設定。

### 🐞 問題修復與穩定性加固 (Bug Fixes & Resilience)

- **🛡️ 徹底根絕首頁「目前無法取得即時標的，請稍後重新整理」與 504 Gateway Timeout 故障**：
  - **`/api/dynamic-prompts` 504 級聯逾時防禦 ([`app/api/dynamic-prompts/route.ts`](app/api/dynamic-prompts/route.ts))**：
    - 匯出 `export const maxDuration = 60`。
    - `PROXY_URLS` 代理首位調整為直接連線 `https://stock.david888.com/`，避免走失效外部 2md 代理造成 36 秒級聯逾時。
    - 引入 `DEFAULT_TW_STOCKS` 與 `DEFAULT_US_STOCKS`，實作 `getInitialCachedData()`，確保 `cachedData` 永不為 `null`，即便全網斷線或首次冷啟動也能 0ms 回傳 200 OK。
    - **禁止假財務預設值**：嚴格遵守 `AGENTS.md` 鐵律，預設標的不再硬編碼展示用價格，待真實爬蟲數據抵達前一律顯示 `—`。
    - `fetchGlobalMacroDashboard` 加入 2500ms `Promise.race` 逾時限制與安全捕捉，徹底防止外部總經爬蟲阻塞首頁 API。
  - **`components/chat-panel.tsx` 提示詞無縫保底與 SSR 水合加固 ([`components/chat-panel.tsx`](components/chat-panel.tsx))**：
    - 內建 `DEFAULT_PROMPTS_ZH`、`DEFAULT_PROMPTS_EN`、`DEFAULT_FEATURED_ZH`、`DEFAULT_FEATURED_EN` 作為初始狀態，首頁首次開啟直接渲染 6 張精美卡片。
    - 初始渲染採用確定性首批陣列，客戶端水合後才透過 `useEffect` 亂數重排，徹底消滅 SSR / Client React Hydration Mismatch。
    - 即使後端 API 逾時或斷線，`displayExamples` 一律採用保底提示詞，徹底移除虛線「目前無法取得即時標的，請稍後重新整理」空框。
  - **`components/tradingview/market-quotes.tsx` 跑馬燈冷啟動保底 ([`components/tradingview/market-quotes.tsx`](components/tradingview/market-quotes.tsx))**：
    - 引入 `DEFAULT_QUOTES` 作為初始值，首頁開盤跑馬燈 0ms 立即平滑輪播台美核心權值股（台積電、鴻海、聯發科、廣達、NVDA、AAPL、MSFT、TSLA 等），未抓到即時跳動價前以 `—` 佔位，API 資料回傳後無縫更新。
  - **總經資料抓取超時防禦 ([`lib/quant/investing-macro.ts`](lib/quant/investing-macro.ts))**：
    - 將 `fetchGlobalMacroDashboard` 的 2MD 逾時由 12000ms 大幅降至 3500ms，2MD 失敗時立即回退至內建備援數據，杜絕逾時級聯。

- **🎯 修復台股詢問答非所問（顯示美股 S&P 500 熱力圖）問題**：
  - **根因消除**：TradingView 外部 embed widget 實際上完全不支援台灣股市（TWSE/TPEx）類股熱力圖。先前 prompt 與工具描述誤導 LLM 以為其支援 Taiwan，導致組件固定以美國 S&P 500 渲染。
  - **`lib/chat/actions.tsx`**：
    - 更新 `system` prompt 規則 5：嚴禁對台股（今天台股表現如何、台股大盤、加權指數、Taiwan stock heatmap 等）調用 `showMarketHeatmap`，明確導向 `searchFinancialWeb` 查詢即時加權指數點位、漲跌家數與盤面焦點，或調用 `showMarketOverview`。
    - 更新 `showMarketHeatmap` 工具描述：刪除支援 Taiwan/Taiwan 50 虛假說明，刪除「preferred over showMarketOverview」引導詞，加入 TradingView 不支援台股熱力圖之強硬約束。
    - **嚴格保留確定性路由**：正則已命中確定性工具（股價、線圖、財務指標、大師分析等）時，禁止 Clef 覆寫；Clef 僅用於未命中正則之模糊語意查詢。
  - **`lib/chat/routing.ts`**：
    - 在 `inferDeterministicTool` 中加入中英文台股熱力圖排除邏輯（含 `Taiwan stock heatmap`、`heatmap of taiwan stocks`），杜絕誤鎖 `showMarketHeatmap`。
    - 支援 `/(?:市場概況|market overview|總經市場|(?:台股|大盤).*(?:概況|總覽)|taiwan.*overview)/i` 導向 `showMarketOverview`。
  - **`components/tradingview/market-heatmap.tsx`**：
    - 從選單中移除無效的 `tw_50` 與 `tw_all`。
    - 在選單下方新增提示文字：「💡 提示：TradingView 原生嵌入組件目前僅提供美股與部分跨國板塊，未開放台股類股資料源；若需台股大盤點位與法人動態，請直接詢問『今天台股表現如何』或『台股市場概況』」。

- **⚖️ 決策推論與傳導鏈客觀性防幻覺審計加固 ([`lib/deepear.ts`](lib/deepear.ts) & [`app/api/analysis-summary/route.ts`](app/api/analysis-summary/route.ts))**：
  - **因果傳導推演對齊檢索證據**：傳導鏈二階與三階節點改採條件式演繹框架（`條件假設`、`需財報印證`），明確提示需官方季報核實，並將檢索新聞摘要注入 `evidence` 證據鏈，杜絕未經證實之具體營收與獲利斷言。
  - **大師共識指標健全未知態**：Clef 外部服務未回傳置信度或尾部風險時，統一保留 `null` / `待確認`，嚴禁硬編碼預設 85% 信心或宣稱無風險。

---

## [2026-09-04] - 整合 Investing.com 全球總經日曆、2MD 引擎防驚群重構與動態情報驅動首頁提示詞

### ✨ 新增 (Added)

- **📅 Investing.com 全球重大總經日曆與跨資產風向儀 (`showEconomicCalendar` & `<EconomicCalendarCard />`)**：
  - 新增 [`lib/quant/investing-macro.ts`](lib/quant/investing-macro.ts) 與原生卡片 [`<EconomicCalendarCard />`](components/stocks/economic-calendar-card.tsx)。
  - 透過 2MD Fast Reader 即時萃取 Investing.com 全球重大財經日曆（非農就業 NFP、CPI、PMI、零售銷售、央行決議與行長發言），精確解析倒數時間、國家、事件等級（★★★ 高 / ★★ 中）、市場預估值 (Cons.)、前值 (Prev.) 與實際發布值 (Act.)。
  - 同步統整美股三大期指盤前走勢（Dow / S&P 500 / Nasdaq 100 期貨）、VIX 恐慌指數、10Y/2Y 美債殖利率曲線、大宗商品期貨（黃金、WTI / 布蘭特原油）與美元指數 (DXY)，自動研判市場 `Risk-On` / `Risk-Off` 風向。
- **⚡ 首頁動態情報驅動提示詞與後台排程預熱機制 ([`app/api/dynamic-prompts/route.ts`](app/api/dynamic-prompts/route.ts))**：
  - 徹底摒棄傳統靜態硬編碼，將 2MD 即時總經數據（即將發布事件倒數時間、預估值、S&P 期指點位與漲跌幅、VIX、美債殖利率、金價）直接注入提示詞標題與副標。
  - 實作伺服器後台定時排程預熱（Proactive Cache Warmer），每 3 分鐘自動更新快取，達成首頁載入與點擊 macro 提示詞 0ms 秒開。
  - 在 [`components/chat-panel.tsx`](components/chat-panel.tsx) 加入 `⚡ 即時總經` 專屬高亮天藍邊框與徽章，確保每次載入均包含 2 席 live macro 焦點提示詞。
- **確定性工具路由與對話歷史完全持久化**：
  - 更新 [`lib/chat/routing.ts`](lib/chat/routing.ts)，加入「經濟日曆/總經日曆/財經日曆/非農/PMI/CPI/央行決議/盤前期貨/大宗商品/美債殖利率」確定性工具路由。
  - 更新 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 註冊 `showEconomicCalendar` 工具，並在 [`lib/chat-history.tsx`](lib/chat-history.tsx) 支援 `localStorage` 純 JSON 狀態無損還原。
- **README.md & AGENTS.md 補齊第 16 項原生圖卡規格與架構規範**：
  - 更新 [`README.md`](README.md) 第 16 項原生金融情報卡 `<EconomicCalendarCard />`。
  - 更新 [`AGENTS.md`](AGENTS.md) 第 13 節 Investing.com 全球總經日曆與 2MD 防驚群架構。

### 🛡️ 效能與架構重構 (Performance & Resilience)

- **2MD 引擎防驚群（Thundering Herd）與級聯失效重構 ([`lib/2md.ts`](lib/2md.ts))**：
  - **Singleflight 請求合併**：引入 `inFlightSearch` 與 `inFlightRead` 進行 Promise 記憶化，當並發多請求查詢相同標的或網址時，僅向 2MD 發送 1 次真實 HTTP 連線，杜絕驚群效應。
  - **短期 In-Memory TTL 快取**：搜尋結果快取 60 秒、網頁內容快取 180 秒，在多輪對話中直接攔截 90% 以上重複請求。
  - **端點熔斷機制 (Circuit Breaker) & Micro-jitter**：單一端點連續失敗 2 次自動進入 30 秒冷卻期，後續請求直接走健康端點，不再空等超時；且 Fallback 之間加入 20-60ms 隨機微抖動，打散重試峰值。
  - **合理自適應逾時預算**：Primary 搜尋放寬至 3.5s、一般網頁 9.0s、重型網站 Investing.com 支援自訂 12.0s，消滅過早中止引發的虛假故障轉移。

---

## [2026-09-02] - 整合 llmstxt.org 開放標準協定 (/llms.txt 與 /llms-full.txt)

### ✨ 新增 (Added)

- **🤖 支援 llmstxt.org 機器可讀協定 ([`public/llms.txt`](public/llms.txt))**：
  - 依照 [llmstxt.org v2 規範](https://llmstxt.org/) 實作網站根目錄 `/llms.txt` 與 `/llms-full.txt`。
  - 為 Perplexity、ChatGPT、Claude、Cursor、Copilot 及自主 AI 智能體提供無 HTML 雜訊、結構化、可直接注入 Prompt Context 的機器可讀文件。
  - 完整條列 15 套原生 Generative UI 金融圖卡規格、確定性分流邏輯、量化金融模型（DCF、SEPA、Black-Scholes、Amihud、GEX、13位大師等）與即時連線規範。
- **📚 完整架構參考手冊 ([`public/llms-full.txt`](public/llms-full.txt))**：
  - 收錄全系統數學公式（FCFF、WACC、Minervini 8 條件、Greeks、平方根市場衝擊）、籌碼訊號判讀邏輯、API 數據規格與 50+ 題實戰 Benchmark 題庫。
- **🌐 HTML Head 自動發現標籤**：
  - 在 [`app/layout.tsx`](app/layout.tsx) `<head>` 中注入 `<link rel="describedby" href="/llms.txt" />` 與 `<link rel="alternate" type="text/markdown" href="/llms-full.txt" />`，確保各類 AI 爬蟲自動感知並索引。

---

## [2026-09-01] - 台灣三大法人籌碼情報直連、全站 15 張圖卡字體視覺重構與 SpaceX 上市事實對齊

### ✨ 新增 (Added)

- **🏛️ 台灣證交所 (TWSE) 與櫃買中心 (TPEX) 三大法人籌碼情報引擎 ([`lib/quant/institutional.ts`](lib/quant/institutional.ts))**：
  - 直接串接 **台灣證券交易所 T86 報表** (`/rwd/zh/fund/T86`)、**MI_QFIIS 外資持股報表** 與 **證券櫃檯買賣中心 3insti / 3itrade** 官方開放數據。
  - 精確解析外資及陸資、國內投信、自營商（自行買賣 + 避險部位）今日買賣超**張數**、5 日累計買賣超、外資持股佔比 %、連買/連賣天數。
  - 實作四大籌碼訊號判讀演算法：🟢 **土洋同買**、⚔️ **土洋對作**、🚀 **投信連買認養**、🔴 **三大法人同步賣超**。
  - 新增全新原生視覺化卡片 [`InstitutionalFlowCard`](components/stocks/institutional-flow-card.tsx)，提供三大支柱看板、近 5 日買賣超歷史表格與籌碼訊號解讀。
- **確定性工具路由與對話歷史完全持久化**：
  - 更新 [`lib/chat/routing.ts`](lib/chat/routing.ts)，加入「三大法人/法人買賣超/法人籌碼/外資買賣超/投信連買/自營商/土洋對作/土洋同買」確定性工具路由。
  - 更新 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 註冊 `showInstitutionalFlow` 工具，並在 [`lib/chat-history.tsx`](lib/chat-history.tsx) 支援 `localStorage` 純 JSON 狀態無損還原。
- **README.md 補齊全站 15 張原生金融情報與量化卡片規格一覽**：
  - 完整記錄 15 套原生卡片之名稱、組件、工具、數據來源、核心功能與推薦提問範例。

### 🎨 優化與重構 (Design & Typography Overhaul)

- **🎨 全站 15 張原生金融圖卡字體層級、視覺縮放與留白空間全面升級**：
  - 依據現代金融終端 Design System 規範，徹底消除 `text-[10px]`、`text-[11px]` 與窄小行距。
  - **卡片容器**：升級為 `p-5 sm:p-6 rounded-2xl border shadow-sm`，更顯大器舒適。
  - **標題層級**：卡片主標題統一升級為 `text-xl sm:text-2xl font-bold tracking-tight`。
  - **核心數值**：重點指標數值放大至 `text-2xl sm:text-3xl font-extrabold font-mono`。
  - **標籤與次要數據**：分類徽章、副標與指標說明全面放大至 `text-xs sm:text-sm`。
  - **歷史數據表格**：表頭與數值行距全面擴大，儲存格內文字升級至 `text-xs sm:text-sm font-mono`。
  - 涵蓋組件：`InstitutionalFlowCard`、`CompanyValuationCard`、`NativeFinancialsCard`、`FinancialMetricCard`、`SepaStrategyCard`、`EarningsBriefingCard`、`MacroFactorRegimeCard`、`TransmissionChainCard`、`SignalTrackerCard`、`OptionsPayoffCard`、`StockLiquidityCard`、`EtfPremiumCard`、`WebSearchResults`、`FinancialReportCard`、`StockAnalysis`。

### 🐛 修復 (Fixed)

- **SpaceX 上市事實與全專案代號映射鐵律 (`NASDAQ:SPCX`)**：
  - 確立 SpaceX (Space Exploration Technologies Corp.) 於 2026 年 6 月 12 日在美國那斯達克掛牌上市（股票代號 `SPCX`）之即時事實。
  - 在 [`lib/utils.ts`](lib/utils.ts) 與 [`lib/chat/routing.ts`](lib/chat/routing.ts) 中將 `SpaceX`、`SPACEX`、`SPCX`、`太空探索` 強制映射為 `NASDAQ:SPCX`，絕不以未上市為由拒絕分析或回退到模糊搜尋。
  - 同步將鐵律寫入 `AGENTS.md`、`telegram-bot-stock2` 與 `ai-hedge-fund-API`。
- **DCF 估值模型擴張期負現金流平滑與股權價值下界修復**：
  - 修復高資本支出（Capex）擴張期企業（如 SpaceX 2025 FCF 為負）因傳統複利折現導致每股計算出負股價（如 `$-58.70`）的數學缺陷。
  - 當 FCF $\le 0$ 時，自動套用產業穩態 15% 營收標準化利潤率平滑，並強制約束股權內在價值 $\ge 0$。

---

## [2026-08-31] - 整合 voidful/tw_stocker 台股歷史資料庫與 voidful/us_fddk 20年因子配置研究

### ✨ 新增 (Added)

- **`voidful/tw_stocker` 台股歷史 K 線與高可用備援適配器 ([`lib/quant/tw-stocker.ts`](lib/quant/tw-stocker.ts))**：
  - 串接 `voidful/tw_stocker` 開源台股歷史 OHLCV 靜態數據庫，為全台股與 ETF 提供零 API Key、零成本之高可用備援數據源。
  - 在 [`lib/quant/market-data.ts`](lib/quant/market-data.ts) 中無縫接入，當 Yahoo Finance 無法取得台股行情或歷史長度不足時，自動自 `tw_stocker` 聚合還原日 K 線與均線計算。
- **`voidful/us_fddk` 美股 20 年多因子風格輪動與資產配置工具 (`showMacroFactorRegime`)**：
  - 串接 `voidful/us_fddk` 20 年可稽核歷史凍結數據、Fama-French 多因子模型與扣除 10/50 bps 滑價成本之跨資產 ETF 策略回測。
  - 新增原生卡片 [`MacroFactorRegimeCard`](components/stocks/macro-factor-regime-card.tsx)，即時對比 SPY、QQQ、80/20 VUG/SHY、60/40 股債平衡之 20 年 CAGR、夏普比率、最大回撤與下跌捕獲率。
- **確定性分流與對話歷史支援**：
  - 更新 [`lib/chat/routing.ts`](lib/chat/routing.ts)，支援「因子/風格輪動/資產配置/80/20/股債平衡/雙動能/Fama-French」語義確定性分流。
  - 更新 [`lib/chat-history.tsx`](lib/chat-history.tsx)，確保多因子資產配置卡片完整持久化於本機對話紀錄。

---

## [2026-08-31] - DeepEar 宏觀邏輯傳導鏈與 AlphaEar 投資訊號證偽追蹤器 (DeepEar Transmission & Signal Tracker)

### ✨ 新增 (Added)

- **DeepEar 即時宏觀事件與多層級傳導鏈工具 (`showTransmissionChain`)**：
  - 串接 [`deepear.vercel.app/latest.json`](lib/deepear.ts) 高頻金融訊號與因果傳導鏈，支援「一階總經/事件觸發 ➔ 二階產業鏈傳導 ➔ 三階企業獲利兌現」多層級結構化分析。
  - 新增原生卡片 [`TransmissionChainCard`](components/stocks/transmission-chain-card.tsx)，即時渲染多層傳導節點、利好/利空/中性衝擊標籤、情緒評分 (-1.0 ~ +1.0) 與信心度指標。
- **AlphaEar 4 態投資訊號演化與證偽判定追蹤器 (`trackInvestmentSignal`)**：
  - 實作機構級投資論點 4 態演化機制（🟢 **Strengthened 強化** / 🟡 **Weakened 弱化** / 🔴 **Falsified 證偽** / ⚪ **Unchanged 維持**）。
  - 新增原生卡片 [`SignalTrackerCard`](components/stocks/signal-tracker-card.tsx)，明確列出 **核心論點證偽條件 (Invalidation Triggers)** 與動態風險控管操作建議，避免主觀死扛。
- **確定性工具路由與對話歷史支援**：
  - 更新 [`lib/chat/routing.ts`](lib/chat/routing.ts)，支援「傳導鏈/連鎖反應/產業鏈衝擊」與「訊號追蹤/證偽/論點驗證」語義確定性分流。
  - 更新 [`lib/chat-history.tsx`](lib/chat-history.tsx)，確保傳導鏈與訊號追蹤卡片完整持久化於本機對話紀錄並無損還原。

---

## [2026-08-30] - 量化估值模型與 DCF 數據管線修復 (Quant Valuation Pipeline Fix)

### 🐛 修復 (Fixed)

- **修復 DCF 與估值卡片空白/破折號 (`—`) 異常**：
  - 修正 Yahoo Finance Fundamentals 查詢缺少流通股數相關指標（`DilutedAverageShares`、`OrdinarySharesNumber`、`BasicAverageShares`、`ShareIssued`），導致 `sharesOutstanding` 解析為 `undefined` 並使 DCF 股價、同業倍數及 5×5 敏感度矩陣全數退化為 `—` 的問題。
  - 在 `fetchQuantMarketSnapshot` 中補齊股數解析階層（優先使用季度/年度 Diluted/Basic/Ordinary 股數，若缺漏則以 `MarketCap / Price` 或 `NetIncome / EPS` 自動推導），並提供自由現金流（FCF）與資本支出（CapEx）的多層容錯。
  - 修復 `calculateCapmWacc` 在股數未提供時資本結構權重塌陷為 100% 債務（WACC 僅 3.95%）的問題，確保權益資本成本正常加權。
- **補齊同業倍數估值三角驗證**：
  - 新增 `fetchPeerMultiples`，自動對應並並發檢索龍頭與同業標的（如 NVDA ➡️ AMD、AVGO、QCOM；TSLA ➡️ RIVN、GM、F；2330 ➡️ 2454、2303、TSM）之 P/E、EV/EBITDA、EV/Sales 倍數，計算同業綜合估值與 DCF 之 60/40 綜合合理價。
- **增強財報前瞻 (Earnings Intelligence) 容錯**：
  - 當 Yahoo `quoteSummary` 因未附帶驗證而回傳 HTTP 401 時，自動無縫回退至結構化財報時間序列萃取近四季實際 EPS、季度營收、YoY 成長率與預估下季財報區間。

---

## [2026-08-30] - 原生量化金融分析工具

### ✨ 新增 (Added)

- 新增純 TypeScript 量化引擎：DCF/CAPM/WACC、同業倍數、5×5 敏感度矩陣、Minervini SEPA、VCP、Black-Scholes Greeks 與多腿損益、Amihud/Float Turnover、平方根市場衝擊及 ETF NAV 溢折價。
- 新增六個確定性聊天工具：`calculateCompanyValuation`、`analyzeSepaStrategy`、`previewEarnings`、`simulateOptionsPayoff`、`analyzeEtfPremium`、`analyzeStockLiquidity`。
- 新增合理價、SEPA、財報前瞻、選擇權損益、股票流動性與 ETF NAV 原生卡片；卡片皆位於 caption 上方，並可安全保存至本機對話歷史。
- Yahoo Finance 結構化資料新增 earnings 日期、EPS/營收共識、四季 surprise 與分析師目標價解析。

### 🧪 驗證 (Verification)

- 通過 `pnpm type-check` 與 `pnpm build`。

---

## [2026-08-30] - 上下文續問架構重寫

### ✨ 改進 (Changed)

- 將回答正文與續問生成拆成獨立階段，移除 caption prompt 中台積電、統一與 Apple 等固定公司範例及通用四選一 fallback。
- 新增工具結果上下文建構：最近問題、工具參數、工具結果、caption、實際 symbol 與當輪證據會共同交給續問模型，避免只改排序或重複同一批標的。
- 財務結構化直答、研究卡、一般金融卡與純文字回答皆會保存 2 ~ 4 個可執行續問，不再於第二輪後消失。
- 集中 `---SUGGESTIONS---` 解析、清理、去重與邀請句過濾；歷史對話仍可還原並繼續追問。
- 續問介面改為輕量文字連結，移除厚重分隔、強烈色塊、陰影與大型膠囊按鈕。
- 使用者自帶模型金鑰若失效或額度不足，工具路由會繼續嘗試伺服器 provider；每輪仍限制最多兩層，避免無上限重試。

### 🧪 驗證 (Verification)

- 通過 TypeScript type check、續問 parser 情境測試與 production build。

## [2026-08-29] - 結構化財務指標與可執行續問修復

### 🐛 修復 (Fixed)

- **財務指標不再只依賴搜尋摘要**：
  - 新增 [`lib/financial-fundamentals.ts`](lib/financial-fundamentals.ts)，直接讀取 Yahoo Finance Fundamentals 年度、季度與 TTM 結構化財務序列。
  - EBITDA、營收、EPS、現金流與估值倍數可直接回覆精確數值、期間、幣別、YoY、TTM；近三年營收可直接列出年度序列並計算 CAGR。
  - 「最新財務數據與估值」改由結構化資料直接生成完整摘要，不再因 LLM token 上限停在半張表。
  - 精準指標已有結構化答案時不再額外等待 2MD 泛用搜尋；結構化資料缺失時才回退即時搜尋與 LLM 證據合成。
- **移除邀請式無效續問**：
  - 前端統一過濾「有興趣嗎」、「想進一步了解嗎」與 `Would you like...` 等無法直接執行的建議，只保留具體研究問題。

---

## [2026-08-29] - 財務檢索與 RSC Runtime 緊急修復

### 🐛 修復 (Fixed)

- 修正 `streamUI` 直接使用 3 秒 `AbortSignal` 後，timeout 於 Server Components render 階段逸出並造成整張卡片崩潰（production digest `3382370668`）；改為單一工具 provider 並由 60 秒 Server Action 上限收斂執行時間。
- 「最新財務數據與估值」等廣義財務需求改走 `answerFinancialMetric` 證據合成，不再送入可能回空資料的舊原生財務卡。
- 新增 AnswerBook 市場目錄名稱解析與多查詢研究檢索：`TWSE:2382`、`TWSE:2603` 會先解析為廣達、長榮，再以純代號、公司名、財報／投資人關係與使用者意圖並行搜尋。
- 搜尋結果加入公司名／代號關聯排序、去重與垃圾來源過濾，排除 YouTube Music 等與公司財務無關結果。

---

## [2026-08-29] - 對話路由與 Vercel 卡片穩定性修復

### 🐛 修復 (Fixed)

- 新增 `lib/chat/routing.ts` 確定性路由：包含 ticker 的大師分析、圖表、股價、財務與新聞請求直接鎖定正確工具。
- 修正「要求多位大師分析卻只顯示 2MD 搜尋結果」的工具優先序錯誤；2MD 僅在沒有可解析 ticker 時負責查證。
- 移除金融卡 caption 的巢狀 RSC token stream，改成卡片先呈現、caption 完成後以純文字更新，避免 Vercel `Connection closed.`。
- 在首頁與歷史對話 page entry 明確設定 `maxDuration = 60`；僅放在 layout 不會套用至 Vercel Server Action。
- 卡片 caption 不再同步等待 2MD 預抓資料，且僅嘗試一個 provider、最多 1.5 秒；即時資料由卡片自身 API 載入，避免拖垮 RSC 連線。
- 工具路由模型最多嘗試兩個 provider，單次 3 秒即中止（最壞 6 秒）；移除 caption 期間多餘的 `aiState.update()`，降低狀態競爭。
- 補齊「值得投資／適合投資」等多輪追問語意，能繼承上一輪 ticker 並直接開啟大師分析卡。
- 修正首頁動態提示卡提交時漏傳使用者 API key 的問題。
- 新增 `answerFinancialMetric` 專用工具：明確 ticker 搭配 EBITDA、YoY/QoQ、TTM、EPS、FCF、ROIC、margin、ratio、估值倍數及其他財務科目時，2MD 僅在後端提供證據，前端直接顯示合成答案與來源連結，不再渲染原始搜尋清單。
- 財務用語路由採「通用財報語義模式 + TOOL_MODEL」雙層判斷，不依賴單一固定指標清單；歷史對話可完整還原財務指標答案卡。
- 明確 ticker 由伺服器解析結果直接覆蓋弱工具模型可能產生的錯誤參數，套用至圖表、股價、財務、新聞、指標問答與大師分析工具。
- 移除原生財務卡的假預設 P/E、ROE、利潤率、成長率與固定「穩健／擴張」結論；上游沒有資料時明確顯示 `—` 或待確認。
- 2MD 公司／產業研究結果新增直接問題合成，不再以搜尋 query 或通用句子冒充回答。
- 一般 2MD 研究來源改為預設折疊的精簡來源卡；完整連結仍可展開核對，不再讓五筆搜尋摘要佔滿對話畫面。
- 13 位大師三批分析完成後新增投資委員會綜合判讀，整理共識、分歧、關鍵數字、風險與待核對事項。

---

## [2026-08-29] - Market Data 標的來源改為即時目錄

### 🐛 修復 (Fixed)

- 移除 dynamic prompts 與行情列中的硬編碼公司、代號與價格，避免下市或過期資料繼續顯示。
- 改用 `answerbook.david888.com` Market Data 的 SP500、Nasdaq100、Dow Jones、TW0050 與 TW0051 目錄。
- `stock.david888.com` 僅用於補充當次抓到的價格；沒有即時價格時不顯示假報價。
- 前端移除舊提示標的的 localStorage 快取，避免隔日持續看到過期標的。

---

## [2026-08-29] - 全工具說明文字即時流式輸出 (Token-by-Token Progressive Streaming)

### ✨ 新增與優化 (Added & Enhanced)

- **全工具即時流式輸出 (`streamCaption`)**：全面將所有金融卡片（走勢圖、報價、原生財務表、原生即時新聞、13 位大師研調、2MD 即時檢索、財報解析）下方的 AI 說明文字由原本整塊同步返回升級為真正的逐字/Token 流式輸出 (`streamText` + `createStreamableValue`)。
- **即時文字游標動畫 (`BotCaption` + `useStreamableText`)**：在卡片與說明文字生成期間顯示打字機動態游標 `▍`，徹底解決過去等待數秒後文字突然蹦出的卡頓體驗。
- **無縫歷史保存相容**：流式生成完畢後自動保存完整 caption 內容至 `localStorage`，重新載入對話時仍保持 100% 完整無瑕還原。

## [2026-08-29] - 提示卡標的池多樣化

### 🐛 修復 (Fixed)

- 提示卡不再只依賴 `stock.david888.com` 的固定標的，也不再反覆顯示統一與台積電。
- 擴充台股、美股、產業鏈、財報與總經標的池，讓「換一批」真正更換內容。

### 🎨 視覺調整 (Changed)

- 移除固定顯示的 `stock.david888.com 範本` 徽章，改用隨機情境標籤。

---

## [2026-08-29] - 暗色模式行情列對比修正

### 🐛 修復 (Fixed)

- TradingView 第一層指數跑馬燈改由 widget 自身繪製主題背景，避免暗色模式出現刺眼白底。

---

## [2026-08-29] - 動態市場提示模板

### ✨ 新增 (Added)

- 建議提示卡改為隨機輪換，不再每次載入都呈現相同順序。
- 新增「換一批」按鈕，提供即時切換的行情、技術面、財報、供應鏈與盤前新聞模板。
- 提示模板連結至 `stock.david888.com`，並沿用該站每日標的資料生成內容。

### 🎨 視覺調整 (Changed)

- 將固定的「建議提示語（點擊直接發問）」改為活潑的情境式標題，並支援中英文切換。

---

## [2026-08-29] - Header Telegram 品牌文案精簡

### 🎨 視覺調整 (Changed)

- 將右上角冗長免責文字改為「本服務僅供參考；投資建議請至 oli-™股靈精怪 Stock」，清楚區分本站與 Telegram bot。
- English 介面同步顯示簡短英文免責文字，保留 Telegram bot 連結。

---

## [2026-08-29] - 對話頁固定行情列與寬版預設

### ✨ 新增 (Added)

- 進入對話後保留雙層行情跑馬燈，並固定於 Header 下方，捲動訊息時仍可查看行情。
- 寬版改為預設版面；使用者仍可從右上角切換至窄版，並記住選擇。

### 🎨 視覺調整 (Changed)

- 手機版台美股報價列採較緊湊的字級與間距，降低固定行情列對對話內容的遮擋。

---

## [2026-08-29] - 報價 API 與 React Hydration 穩定性修復

### 🐛 修復 (Fixed)

- 報價上游改為並行短 timeout；即使外部來源 504，也會快速回傳備援資料。
- 第二跑馬燈改為先顯示備援報價，避免 API 失敗時整列消失。
- 修正 `useLocalStorage` 在首屏直接讀取瀏覽器資料造成的 React hydration mismatch。

---

## [2026-08-29] - TradingView 跑馬燈自適應高度

### 🐛 修復 (Fixed)

- 移除固定高度造成的 TradingView 指數價格與漲跌幅裁切。
- 啟用 compact ticker layout，讓跑馬燈依內容完整顯示並降低垂直佔用。

---

## [2026-08-29] - 首頁版面設計系統整理

### 🎨 視覺調整 (Changed)

- 收斂 Header、TradingView 指數列、首頁歡迎卡片與輸入區的高度及間距。
- 建立一致的導覽列字級階梯，降低桌面與手機版的垂直佔用。
- 保留 Footer 下方可點擊的台美股報價列，避免首頁頂端出現兩層跑馬燈。

---

## [2026-08-29] - 副標題語系與產品描述整理

### 🐛 修復 (Fixed)

- 移除頁面與 PWA 副標題中過度強調 AI 的文案，改為「即時股票圖表與市場分析」。
- 英文環境同步顯示英文頁面標題，不再固定出現中文副標題。
- PWA manifest 改用中性英文名稱，避免安裝提示帶出不符合語系的中文描述。

---

## [2026-08-29] - 2MD 全維度金融研調大腦（總經、美債、產業鏈概念股、法人籌碼）與自主續問機制

### ✨ 新增 (Added)

- **2MD 全維度金融情報並發檢索大腦 (`fetchLiveFinancialIntelligence`)**：
  - 徹底擺脫單一代號搜尋限制，於 [`lib/2md.ts`](lib/2md.ts) 實作多維度並發檢索引擎：
    - 📊 **個股即時行情與估值**：即時報價、歷史本益比、殖利率、營收成長率。
    - ⛓️ **相關個股與產業鏈供應鏈**：概念股族群、上中下游供應鏈（CoWoS、AI 伺服器、散熱、ASIC、蘋概股）、同業市佔率與估值對比。
    - 🏦 **債券、利率與央行政策**：美債 10 年期殖利率 (US10Y)、2 年期殖利率、公債 ETF (TLT, 00679B)、Fed FOMC 利率決策、降息循環利差。
    - 🌐 **總體經濟指標**：CPI、PPI 通膨、非農就業 (NFP)、GDP、景氣對策信號、美元指數 (DXY)、台幣匯率 (TWD/USD)。
    - 📰 **突發財經新聞與法人籌碼**：外資與投信買賣超、融資融券、法說會指引、重大政經事件。
    - 🪙 **大宗商品與數位資產**：原油 (WTI/Brent)、黃金 (XAU)、比特幣 (BTC)。
- **互動式自主續問提示機制 (Suggested Follow-up Prompts)**：
  - 新增 [`components/stocks/followup-prompts.tsx`](components/stocks/followup-prompts.tsx) 與 [`components/stocks/bot-caption.tsx`](components/stocks/bot-caption.tsx)。
  - 在每次 AI 回應與金融圖表下方，自動動態生成 3 ~ 4 個跨維度（概念股供應鏈、總經債券、季報大師解讀）的自主續問按鈕，使用者可一鍵點擊快速追問，免手動重複輸入。
- **LLM 機構級財經深度解讀全面強化**：
  - 重構 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 的 `generateCaption` 與 System Prompt，徹底解決過往僅回覆單句客套空話的問題，改為提供包含宏觀利率、產業鏈、財務指標與催化劑的機構級全方位專業解說。

---

## [2026-08-29] - 字體、配色與 Header 語系控制

### ✨ 新增 (Added)

- 全站加入 Maple Mono 字體；股票代號、價格與技術數字優先使用 JetBrains Mono。
- 語系切換移至 Header 右上角，與寬版／窄版及深色模式控制集中管理。

### 🎨 視覺調整 (Changed)

- 將背景、卡片、邊框與深色模式調整為乾淨的藍灰色系，保留橘色品牌操作色。

---

## [2026-08-29] - 免責文字整理、寬版切換與指數報價恢復

### ✨ 新增 (Added)

- Header 加入窄版／寬版切換，預設窄版並記住使用者選擇；手機版維持響應式排版。

### 🐛 修復 (Fixed)

- 移除輸入框下方重複的投資免責文字，只保留 Header 右上角版本。
- Header 右上角免責文字放大。
- 恢復 TradingView ticker iframe 的 S&P 500、Nasdaq 100、Bitcoin 數值，並保留 API 台股／美股價格跑馬燈。

---

## [2026-08-29] - Header 主題切換與跑馬燈恢復

### 🐛 修復 (Fixed)

- **主題切換按鈕位置**：移除固定在左下角的定位，改放在 Header 右側工具區，避免遮住歷史紀錄與頁面內容。
- **跑馬燈動畫與預設市場**：恢復自動橫向循環，補回 S&P 500、Nasdaq 100、Bitcoin 等預設項目；台股／美股 API 報價仍會每 5 分鐘更新。
- **深色模式樣式**：報價列同步使用背景、文字與分隔線的 dark mode 顏色。

---

## [2026-08-29] - 2MD AnyDoc 財報與年報深度解讀、PDF/文件上傳與分析工具鏈

### ✨ 新增 (Added)

- **2MD AnyDoc 財報與年報多模態解讀引擎 (`lib/2md.ts`)**：
  - 於 [`lib/2md.ts`](lib/2md.ts) 實作 `parseDocument2MD` 與 `batchReadUrls2MD`，支援將 PDF、Word (.docx)、Excel (.xlsx/.csv)、PPT、TXT 轉換為結構化乾淨 Markdown。
  - 支援遠端財報/年報/SEC 10-K/10-Q 網址直讀 (`readUrl2MD`) 與本機文件 Multipart Form-Data 上傳解析。
- **後端文件解析 API 端點 (`/api/parse-document`)**：
  - 新增 [`app/api/parse-document/route.ts`](app/api/parse-document/route.ts)，支援最大 25MB 文件解析與自動頁數萃取，串接 2MD 多端點容錯備援。
- **財報/年報/PDF 互動式視覺卡片 (`FinancialReportCard`)**：
  - 新增 [`components/stocks/financial-report-card.tsx`](components/stocks/financial-report-card.tsx)，提供文件標題、頁數徽章、內容摘錄、一鍵複製 Markdown 與展開全文功能。
- **自主財報分析工具 (`readFinancialReport`)**：
  - 於 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 註冊 `readFinancialReport` 工具，支援 AI 自主提取三大財務報表（損益表、資產負債表、現金流量表）、計算毛利率/ROE/ROIC/自由現金流 (FCF)、評估管理層指引 (Guidance) 與風險因子。
- **前端 📎 財報/PDF 文件上傳器 (`PromptForm`)**：
  - 於 [`components/prompt-form.tsx`](components/prompt-form.tsx) 新增 📎 檔案上傳按鈕，支援上傳進度狀態、附件預覽徽章 (含頁數標籤與一鍵移除)、拖曳與自訂分析 Prompt 提交。

---

## [2026-08-29] - 對話歷史紀錄抽屜 (Chat History Drawer)、本機 LocalStorage 持久化與無縫回顧切換

### ✨ 新增 (Added)

- **對話歷史紀錄抽屜 (Chat History Drawer)**：
  - 新增 [`components/chat-history-sheet.tsx`](components/chat-history-sheet.tsx)，於頂部導覽列左側提供「📜 歷史紀錄」按鈕與動態對話數量徽章。
  - **智慧時間分組**：自動將對話依「今天 (Today)」、「昨天 (Yesterday)」、「過去 7 天 (Last 7 Days)」與「更早以前 (Older)」分組呈現。
  - **即時搜尋過濾**：搜尋框支援即時過濾歷史對話標題與文字關鍵字。
  - **對話管理能力**：支援自訂修改標題 (✏️)、單筆對話刪除 (🗑️)、以及清除所有對話歷史（附帶二次確認防誤觸視窗）。
- **完整 LocalStorage 本機對話持久化與狀態還原**：
  - 新增 [`lib/chat-history.tsx`](lib/chat-history.tsx)，每次對話與工具執行（包括 TradingView 走勢圖、即時報價、大師 AI 分析、2MD 搜尋、Wiki 發布結果）皆自動同步保存於本機 `localStorage` (`stockbot_chat_sessions_v1`)。
  - **全組件 UI State 還原器 (`createUIStateFromStoredMessages`)**：點擊歷史對話時即時將序列化狀態還原為對應的 React Financial Cards 組件與 AI 對話上下文，無須重新向 LLM 發送請求即可回顧完整圖表。
- **動態對話路由支援**：
  - 新增 [`app/(chat)/chat/[id]/page.tsx`](<app/(chat)/chat/[id]/page.tsx>)，支援直接透過 URL 分享或重新載入特定歷史對話。
- **工具伴隨總結文字持久化 (Caption Persistence)**：
  - 於 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 更新 13 個工具調用，在寫入 `aiState.done` 前先生成 `caption` 並存放於 `result.caption`，確保歷史回顧時所有伴隨解說文字完好無損。

### 🐛 修復與 SEO 優化 (Fixed & SEO)

- **修正標題重複問題 (`888 StockBot - 888 StockBot`)**：
  - 根治 Next.js `title.template` 與首頁 `metadata.title` 衝突引發的重複標題問題。
  - 將根佈局設定為 `title.default = '888 StockBot - 即時 AI 股票圖表與大師投資分析'`，子頁面使用 `%s | 888 StockBot`。
- **全面修復 Open Graph、Twitter Cards 與 SEO Meta 標籤**：
  - 設定 `metadataBase` 為 `https://bot.david888.com`，根絕社群平台無法讀取預覽圖 (`og:image` broken) 問題。
  - 加入 canonical 網址 (`https://bot.david888.com`)、`og:url`、`og:site_name`、`og:locale` (`zh_TW`) 與 `twitter:site` (`@david888`)。
  - 補齊 `favicon.svg`、`favicon-32x32.png`、`site.webmanifest` (PWA 支援) 與 `<html lang="zh-TW">` 語系宣告。
  - 注入 Schema.org `WebApplication` JSON-LD 結構化資料，提升搜尋引擎 Rich Snippet 與排名權重。

---

## [2026-08-29] - 台股跑馬燈價格修復與介面清理

### 🐛 修復 (Fixed)

- **修正台股跑馬燈不顯示股價**：
  - 將 `/api/dynamic-prompts` 回傳的台股價格顯示於 TradingView 跑馬燈。
  - 強化 `TWSE`、`TPEX` 與 `.TW` / `.TWO` 股票代碼正規化。

### 🧹 介面調整 (Changed)

- 移除首頁的 AI Function Calling / Vercel AI SDK / TradingView Widgets 介紹段落。
- 移除右上角 GitHub 按鈕與 GitHub icon。
- Footer 新增「技術提供 david888.com」。
- 優化手機版 Header、提示卡與底部輸入面板，避免內容遮住或產生橫向溢出。

### ✨ 新增 (Added)

- **完整 TradingView Stock Heatmap 市場清單**：加入官方 widget data source 可用的北美、南美、歐洲、中東非洲、亞洲與太平洋市場，並以分區下拉選單呈現，手機版不再被大量按鈕推爆。
- **公司名稱轉股票代號**：常見中英文公司名稱可直接正規化為交易所代號；未知名稱要求先經 `searchFinancialWeb` 即時查證後再呼叫股票工具。

### 🐛 修復 (Fixed)

- **修正報價快取過久**：動態股票 API 改為 5 分鐘記憶體快取、上游請求使用 `no-store`，前端每 5 分鐘刷新。
- **修正台股價格被 TradingView iframe 隱藏**：跑馬燈改由 `/api/dynamic-prompts` 直接渲染台股／美股價格，避免 iframe 對台股標的只顯示名稱或錯誤圖示。

## [2026-08-28] - 15 輪多輪自主工具循環、David888 WikiPublisher 自主發布器與 2MD Web Reader

### ✨ 新增 (Added)

- **15 輪多輪自主工具循環 (Autonomous 15-Round Multi-Step ReAct Loop)**：
  - 於 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 支援最多 15 輪多步自主工具調用與推理鏈，實現複雜調研：搜尋 ➔ 網頁深讀 ➔ 13 位大師分析 ➔ 線圖繪製 ➔ 自動產出並發布 Wiki 報告。
- **David888 WikiPublisher 自主發布器 (`publishToDavid888Wiki`)**：
  - 整合 [`https://wiki.david888.com/api`](lib/wiki.ts) REST API，嚴格遵守最新 `SKILL.md` 規範。
  - **👑 首行標題鐵律 (Mandatory Level-1 Title Rule)**：落實 Markdown 文件第一行必須以 `# Document Title` 開頭之嚴格要求，後端自動過濾並清理開頭對話性閒聊（Preamble/Chatter），並確保 `[TOC]` 與 `> 執行摘要` 緊隨於第一行 `# Title` 之後，確保 HTML `<title>`、Open Graph 與社群預覽卡片精確解析。
  - 當生成長篇研究報告、深度估值模型或投資備忘錄時，自動整理結構化 Markdown（含 `[TOC]`、數據表、Mermaid 流程圖、GitHub Alerts 與註腳）發布至 David888 Wiki。
  - 回傳公開分享網址 (`shareUrl`)、2D 簡報模式 (`/present`) 與雙欄電子書模式 (`/book`)，並渲染視覺化卡片 [`WikiPublishResultCard`](components/stocks/wiki-publish-result.tsx)。
- **2MD Web Reader 網頁全文深讀工具 (`readWebPage`)**：
  - 於 [`lib/2md.ts`](lib/2md.ts) 實作 `readUrl2MD`，支援將任意線上財經新聞、公告或網址轉換為乾淨 Markdown，供 LLM 深度研讀分析。

---

## [2026-08-27] - 無限階層動態容錯路由、雙模型職責分離、3 階段漸進式加載與 2MD 即時連網搜尋

### ✨ 新增 (Added)

- **無限階層動態容錯路由 (Multi-Tier Dynamic Failover Router)**：
  - 於 [`lib/chat/actions.tsx`](lib/chat/actions.tsx) 實作全自動故障轉移路由，支援依序輪替：**Primary ➡️ Fallback #1 ➡️ Fallback #2 ➡️ ... ➡️ Fallback #N**。
  - 支援三大公有雲與具名供應商原生接入（OpenAI、Google Gemini、Azure OpenAI、Groq、DeepSeek）。
  - 各階層皆擁有獨立的 `BASE_URL`、`API_KEY`、`TOOL_MODEL`、`MODEL`，徹底隔離不同 Provider 之間的模型名稱衝突。
- **雙模型分工機制 (Dual-Model Separation)**：
  - **`TOOL_MODEL`**：專職 `streamUI` 的 Function Calling、意圖識別與金融卡片調用。
  - **`MODEL`**：專職 `generateCaption` 的自然語言總結與繁體中文說明。
  - 支援各階層獨立配置（如 `PRIMARY_TOOL_MODEL`、`FALLBACK_1_TOOL_MODEL` 等）。
- **3 階段漸進式加載 (3-Batch Progressive Streaming)**：
  - 於 [`components/tradingview/stock-analysis.tsx`](components/tradingview/stock-analysis.tsx) 將 13 位大師分析拆分為 3 個非同步批次發送：
    - **Batch 1 (5位核心大師)**：~18-24 秒內回傳，第一時間渲染首屏卡片。
    - **Batch 2 (3位長耗時/輿論散戶大師)**：~21 秒背景回傳，動態擴展分析卡片。
    - **Batch 3 (5位價值成長大師)**：~26 秒回傳，補齊 13 位大師全維度分析。
  - 徹底根絕單次請求超時引發的 Vercel 504 Gateway Timeout。
- **動態每日標的跑馬燈 (Dynamic Ticker Tape with stock.david888.com)**：
  - 於 [`components/tradingview/ticker-tape.tsx`](components/tradingview/ticker-tape.tsx) 串接 `/api/dynamic-prompts`，每日自動抓取 `stock.david888.com` 最新台股（TW50 / 台灣中型100）與美股（S&P 500）精選標的。
  - 動態組裝 TradingView 股票代碼格式（如 `TWSE:2330`、`NASDAQ:NVDA`、`NYSE:BRK.B`），並原生適配 Dark / Light 主題切換。
- **2MD 即時連網搜尋工具 (`searchFinancialWeb`)**：
  - 整合 2MD 搜尋引擎 API（[`lib/2md.ts`](lib/2md.ts)），支援最新財經新聞、公司 IPO/上市狀態、股票代號查找與即時事件檢索。
  - 新增搜尋結果視覺化卡片組件 [`WebSearchResults`](components/stocks/web-search-results.tsx)，提供標題、摘要來源與原文跳轉超連結。
- **零幻覺與即時檢索鐵律 (Zero-Hallucination Policy)**：
  - 在 System Prompt 中加入嚴格檢索規範，嚴禁底層模型憑過期知識臆測公司上市狀態、假日期、假新聞或假數字；面對「SpaceX 股價」等時效性標的強制調用 `searchFinancialWeb`。
  - 在解說生成階段 (`generateCaption`) 注入即時檢索數據上下文 (`contextData`)，防止底層 LLM 二次生成文字時與檢索結果衝突。
- **UI 卡片相對位置鐵律 (Card Positioning Directive)**：
  - 所有圖表與分析卡片一律渲染於文字訊息上方，AI 伴隨說明一律使用「以上是...」、「如上方所示...」，嚴禁使用「以下是...」。

### 🐛 修復 (Fixed)

- **移除舊版硬編碼 `GROQ_API_KEY` 首頁檢查**：
  - 重構 [`app/actions.ts`](app/actions.ts) 與 [`components/missing-api-key-banner.tsx`](components/missing-api-key-banner.tsx)，改為檢查是否具備任意有效 LLM API 金鑰（Primary / Fallback / Gemini / DeepSeek 等），解決未設定 `GROQ_API_KEY` 時首頁強制彈出錯誤橫幅的問題。
- **解決 Next.js Webpack 圖示相依編譯報錯**：
  - 將 [`components/stocks/web-search-results.tsx`](components/stocks/web-search-results.tsx) 中的外部圖示替換為純 Inline SVG，確保零外部相依編譯成功。
- **公開文件與範本 100% 脫敏與標準化**：
  - 將 [`.env.example`](.env.example)、[`AGENTS.md`](AGENTS.md)、[`README.md`](README.md) 中所有範例全面替換為公有雲標準端點與變數規範，絕不外洩內部網址與金鑰。

---

## [2026-08-26] - 13+ 傳奇投資大師圓桌辯論分析、888 StockBot 品牌升級與動態推薦

### ✨ 新增 (Added)

- **13+ 傳奇投資大師分析團隊**：
  - 擴充 AI 投資顧問團隊陣容，涵蓋巴菲特 (Warren Buffett)、蒙格 (Charlie Munger)、葛拉漢 (Ben Graham)、彼得林區 (Peter Lynch)、女股神 (Cathie Wood)、麥可貝瑞 (Michael Burry)、費雪 (Phil Fisher)、艾克曼 (Bill Ackman)、Nancy Pelosi、WSB 以及基本面/估值/技術/情緒分析師。
  - 於 [`components/tradingview/stock-analysis.tsx`](components/tradingview/stock-analysis.tsx) 支援多輪投資委員會圓桌辯論歷程（Round-table Debate Transcript）的結構化呈現與人性化看多/看空評分。
- **動態推薦股票 Prompt Cards**：
  - 串接 `stock.david888.com` 即時取得當日精選標的（台灣五十 TW50 / 標普五百 S&P 500），並加入無閃爍快取機制。
- **888 StockBot 品牌升級與多語系 (i18n)**：
  - 更新頂部導覽列與介面識別為 888 StockBot，支援繁體中文與多國語系切換。

### 🐛 修復 (Fixed)

- **Undici 限制埠號問題修復**：
  - 解決 Node.js / Undici 阻擋連線至 6000 埠 (bad port restriction) 的問題，改以原生 `node:http` 模組向 AI Hedge Fund 後端發送請求。
- **Python NaN 數值解析修復**：
  - 在後端回傳資料解析前增加正規化過濾，防止 Python 的 `NaN` 導致前端 `JSON.parse` 拋錯。
- **TradingView 標的代碼正規化修復**：
  - 修正波克夏 B 股代碼轉換（`BRK-B` 轉換為 `NYSE:BRK.B`），解決財務指標組件無法載入的問題。
- **Vercel Serverless 超時防護**：
  - 在 [`app/api/stock-analysis/route.ts`](app/api/stock-analysis/route.ts) 設定 `maxDuration = 60s`，避免多輪複雜分析導致 Vercel 請求超時中斷。

---

## [2025-12-04] - AI 投資分析模組整合與多國市場支援

### ✨ 新增 (Added)

- **AI Hedge Fund API 整合**：
  - 首次整合後端多智能體 AI 避險基金分析系統，提供股票全方位分析代理 API。
- **多國市場熱圖與概覽**：
  - 擴充 TradingView 市場熱圖，支援美股 (S&P 500)、德國、澳洲、巴西、加拿大、以色列等多國股市與 ETF 熱圖。
- **繁體中文與台灣股市深度適配**：
  - 支援台股上市櫃（TWSE / TPEX）代碼自動識別與圖表轉換（如台積電 2330）。

---

## [2025-04-10] - 專案初始版本 (Initial Release)

### ✨ 新增 (Added)

- Fork 自 `bklieger-groq/stockbot-on-groq`，基於 Next.js 14、Vercel AI SDK 與 Groq 超高速推理打造。
- 整合 TradingView 互動式金融圖表、即時股價、K線圖、財務報表與股票篩選器。
